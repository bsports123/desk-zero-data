#!/usr/bin/env python3
"""Refresh the Desk Zero public lookup JSON files from the latest feed outputs.

Reads the newest output of each of the three Desk Zero feed pipelines:
  - FMCSA:   /workspace/trucking-lapse-feed/out/insurance_lapsed_YYYY-MM-DD.csv (7-day file)
  - Form D:  /workspace/sec-form-d-feed/out/form_d_leads_30d_YYYY-MM-DD.csv
  - FDA:     /workspace/fda-warning-letters-feed/drops/fda_warning_letters_latest.csv

Rebuilds the same masked lookup slices the directory serves (250 FMCSA carriers,
250 Form D issuers, every FDA letter), applies strict contact masking, scrubs
related-person names that leak into free-text Form D fields, then runs a masking
audit over the new JSON plus the public HTML, JS, CSV samples, llms.txt, robots and sitemap.

Every run also rebuilds data/latest_summary.json, a machine-readable summary of the
masked lookup records (record counts per feed, FDA letters whose estimated
15-business-day response window is still open, top 5 states per feed, dataset date
ranges, .gov sources and Whop links). The summary goes through the same masking
audit before anything is written.

Writes are atomic and idempotent: a file is replaced only when its content
changes, and nothing is written if the audit fails or a dataset would come back
empty. Standard library only.

Usage:
  python3 sync_from_feeds.py              # refresh, audit, write changed files
  python3 sync_from_feeds.py --dry-run    # refresh and audit in memory, write nothing
  python3 sync_from_feeds.py --audit-only # audit the files currently on disk

Exit codes: 0 clean, 1 audit failure or unsafe input, 2 missing source file.
"""
import argparse
import collections
import csv
import datetime
import glob
import json
import os
import re
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(HERE, "data")
WORKSPACE = os.path.dirname(HERE)

LOCK = "LOCKED \u2014 Included in Whop CSV"
NAME_LOCK = "[name locked]"
PUBLIC_EMAIL = "bsports455@mail.grokbot.com"

EMAIL = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
MASKED_EMAIL = re.compile(r"^[^\s@*]\*{3}@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
PHONE = re.compile(r"(?<!\d)(?:\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}(?!\d)")
PHONE_DIGITS = re.compile(r"(?<![\d\-])\d{10}(?![\d\-])")
DATE_LIKE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

csv.field_size_limit(10_000_000)


class SyncError(Exception):
    pass


def log(msg):
    print(msg, flush=True)


def load_csv(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def newest(pattern):
    files = sorted(glob.glob(pattern))
    dated = []
    for p in files:
        m = re.search(r"(\d{4}-\d{2}-\d{2})\.csv$", os.path.basename(p))
        if m:
            dated.append((m.group(1), p))
    if not dated:
        raise SyncError("no dated source file matches " + pattern)
    dated.sort()
    return dated[-1][1], dated[-1][0]


def lock_if(v):
    return LOCK if (v or "").strip() else ""


def scrub_emails(v):
    return EMAIL.sub(lambda m: m.group(0)[0] + "***@" + m.group(0).split("@", 1)[1], v or "")


def mask_email(v):
    v = (v or "").strip()
    if not v:
        return ""
    out = []
    for p in [p.strip() for p in re.split(r"[;,]", v) if p.strip()]:
        m = EMAIL.search(p)
        if not m:
            out.append(LOCK)
            continue
        e = m.group(0)
        local, _, dom = e.partition("@")
        out.append((local[0] if local else "*") + "***@" + dom)
    return "; ".join(out)


def num(v):
    try:
        return float(str(v).replace(",", "").replace("$", ""))
    except Exception:
        return None


def pu(r):
    try:
        return int(r["power_units"])
    except Exception:
        return 0


def need(rows, cols, label):
    if not rows:
        raise SyncError(label + " source file has no rows")
    missing = [c for c in cols if c not in rows[0]]
    if missing:
        raise SyncError(label + " source is missing columns: " + ", ".join(missing))


# ------------------------------------------------------------------ FMCSA
def build_fmcsa(src_dir):
    path, day = newest(os.path.join(src_dir, "insurance_lapsed_*.csv"))
    truck = load_csv(path)
    need(truck, ["event_date", "docket", "usdot", "legal_name", "dba_name", "state", "city", "zip", "phone",
                 "email", "officer", "power_units", "authority_type", "event_reason", "latest_status",
                 "latest_status_date", "reinstated_since_event", "last_bipd_insurer",
                 "last_bipd_cancel_effective", "last_bipd_filing_reason"], "FMCSA")
    inactivated = [r for r in truck if r["event_reason"].startswith("Inactivated")]
    reinstated = [r for r in truck if r["reinstated_since_event"] == "True" and r not in inactivated]
    still = [r for r in truck if r["reinstated_since_event"] == "False" and not r["event_reason"].startswith("Inactivated")]
    still_sorted = sorted(still, key=lambda r: (pu(r) >= 5, r["event_date"], pu(r)), reverse=True)
    picked, seen = [], set()
    for group in (inactivated, reinstated, still_sorted):
        for r in group:
            key = (r["usdot"], r["docket"])
            if key in seen:
                continue
            if len(picked) >= 250:
                break
            seen.add(key)
            picked.append(r)
    picked = sorted(picked, key=lambda r: (r["event_date"], pu(r)), reverse=True)

    rows = []
    for r in picked:
        reason = r["event_reason"]
        inact = reason.startswith("Inactivated")
        short = "Inactivated, 35-day period elapsed" if inact else (
            "Involuntary suspension" if reason.startswith("Involuntary") else reason)
        rows.append({
            "event_date": r["event_date"],
            "docket": r["docket"],
            "usdot": r["usdot"],
            "legal_name": scrub_emails(r["legal_name"]),
            "dba_name": scrub_emails(r["dba_name"]),
            "state": r["state"],
            "city": r["city"],
            "zip": lock_if(r["zip"]),
            "phone": lock_if(r["phone"]),
            "email": LOCK if r["email"].strip() else "",
            "officer": lock_if(r["officer"]),
            "power_units": r["power_units"],
            "authority_type": r["authority_type"],
            "event_reason": short,
            "event_reason_full": scrub_emails(reason),
            "latest_status": r["latest_status"],
            "latest_status_date": r["latest_status_date"],
            "reinstated_since_event": r["reinstated_since_event"],
            "last_bipd_insurer": r["last_bipd_insurer"],
            "last_bipd_cancel_effective": r["last_bipd_cancel_effective"],
            "last_bipd_filing_reason": r["last_bipd_filing_reason"],
            "source_url": "https://safer.fmcsa.dot.gov/query.asp?searchtype=ANY&query_type=queryCarrierSnapshot&query_param=USDOT&query_string=" + r["usdot"],
            "flag_revoked": inact,
            "flag_active_lapse": r["reinstated_since_event"] == "False",
            "flag_fleet5": pu(r) >= 5,
        })
    dates = sorted(r["event_date"] for r in truck if DATE_LIKE.match(r["event_date"] or ""))
    meta = {
        "dataset": "fmcsa",
        "updated": day,
        "source_rows": len(truck),
        "window": "7-day insurance-lapse file, events " + (dates[0] if dates else "?") + " to " + (dates[-1] if dates else "?"),
        "selection": "250 carriers from the 7-day insurance-lapse file: every inactivation after the 35-day period, every carrier reinstated since the event, then still-suspended carriers with fleets of 5+ and the most recent events.",
    }
    return path, meta, rows, {"source": truck}


# ------------------------------------------------------------------ SEC Form D
ENTITY_WORDS = re.compile(r"\b(LLC|L\.L\.C|Inc|Corp|Corporation|Company|Co|LP|L\.P|LLLP|Ltd|Limited|Partners|Partnership|Holdings|Trust|Fund|Group|N\.A|PLC|GmbH|S\.A|AG)\b\.?", re.I)
HONORIFIC = r"(?:Mr|Ms|Mrs|Miss|Dr)\.?"


def related_names(src):
    """Names of related persons, signer and executive for one Form D filing."""
    people, entities = set(), set()
    for part in (src.get("related_persons") or "").split("|"):
        part = part.strip()
        if not part:
            continue
        m = re.match(r"^(.*?)\s*\(", part)
        name = (m.group(1) if m else part).strip()
        if not name:
            continue
        (entities if ENTITY_WORDS.search(name) else people).add(name)
    for k in ("signer_name", "exec_name"):
        v = (src.get(k) or "").strip()
        if v:
            (entities if ENTITY_WORDS.search(v) else people).add(v)
    return people, entities


def name_variants(name):
    """Full name plus first-and-last when a middle name or initial is present."""
    out = {name}
    toks = name.split()
    if len(toks) >= 3 and not ENTITY_WORDS.search(name):
        out.add(toks[0] + " " + toks[-1])
    return {v for v in out if len(v) >= 5}


def scrub_person_names(text, people, entities):
    if not text:
        return text
    variants = set()
    for n in people | entities:
        variants |= name_variants(n) if n in people else {n}
    for v in sorted(variants, key=len, reverse=True):
        text = re.sub(r"(?<!\w)" + re.escape(v) + r"(?!\w)", NAME_LOCK, text, flags=re.I)
    # Surnames written with an honorific, e.g. "Mr. Roet is the Chief Executive Officer".
    surnames = set()
    for n in people:
        toks = [t for t in re.findall(r"[A-Za-z][A-Za-z'\-]+", n) if len(t) >= 3]
        if len(toks) >= 2:
            surnames.add(toks[-1])
    for s in sorted(surnames, key=len, reverse=True):
        text = re.sub(r"\b(" + HONORIFIC + r"\s+)" + re.escape(s) + r"\b", lambda m: m.group(1) + NAME_LOCK, text)
    return text


FORMD_TEXT_FIELDS = ["securities_offered", "exec_title", "signer_title"]


def build_formd(src_dir):
    path, day = newest(os.path.join(src_dir, "form_d_leads_30d_*.csv"))
    fd = load_csv(path)
    need(fd, ["filing_date", "issuer_name", "cik", "accession_number", "entity_type", "year_incorporated",
              "industry_group", "revenue_range", "street", "city", "state", "zip", "phone",
              "total_offering_amount", "total_amount_sold", "total_remaining", "investors_count",
              "minimum_investment", "securities_offered", "equity_offered", "date_of_first_sale",
              "federal_exemptions", "exec_name", "exec_title", "related_persons_count", "related_persons",
              "signer_name", "signer_title", "filings_by_issuer_in_window", "filing_url"], "Form D")
    fd_sorted = sorted(fd, key=lambda r: (r["filing_date"], num(r["total_amount_sold"]) or 0), reverse=True)[:250]
    rows, sources = [], {}
    for r in fd_sorted:
        off = num(r["total_offering_amount"])
        sold = num(r["total_amount_sold"]) or 0
        size = off if off is not None else sold
        people, entities = related_names(r)
        row = {
            "filing_date": r["filing_date"],
            "issuer_name": scrub_emails(r["issuer_name"]),
            "cik": r["cik"],
            "accession_number": r["accession_number"],
            "entity_type": r["entity_type"],
            "year_incorporated": r["year_incorporated"],
            "industry_group": r["industry_group"],
            "revenue_range": r["revenue_range"],
            "street": lock_if(r["street"]),
            "city": r["city"],
            "state": r["state"],
            "zip": lock_if(r["zip"]),
            "phone": lock_if(r["phone"]),
            "total_offering_amount": r["total_offering_amount"],
            "total_amount_sold": r["total_amount_sold"],
            "total_remaining": r["total_remaining"],
            "investors_count": r["investors_count"],
            "minimum_investment": r["minimum_investment"],
            "securities_offered": scrub_emails(r["securities_offered"]),
            "equity_offered": r["equity_offered"],
            "date_of_first_sale": r["date_of_first_sale"],
            "federal_exemptions": r["federal_exemptions"],
            "exec_name": lock_if(r["exec_name"]),
            "exec_title": scrub_emails(r["exec_title"]),
            "related_persons_count": r["related_persons_count"],
            "signer_title": scrub_emails(r["signer_title"]),
            "filings_by_issuer_in_window": r["filings_by_issuer_in_window"],
            "filing_url": r["filing_url"],
            "new_filing": True,
            "flag_1m": size >= 1_000_000,
            "flag_5m": size >= 5_000_000,
        }
        for k in FORMD_TEXT_FIELDS:
            row[k] = scrub_person_names(row[k], people, entities)
        rows.append(row)
        sources[r["accession_number"]] = (people, entities)
    dates = sorted(r["filing_date"] for r in fd if DATE_LIKE.match(r["filing_date"] or ""))
    meta = {
        "dataset": "form-d",
        "updated": day,
        "source_rows": len(fd),
        "window": "30-day operating-company Form D leads, filings " + (dates[0] if dates else "?") + " to " + (dates[-1] if dates else "?"),
        "selection": "250 most recent new operating-company Form D filings. Amendments, pooled funds and repeat issuer rows are already removed by the feed.",
    }
    return path, meta, rows, {"names": sources}


# ------------------------------------------------------------------ FDA
# Zero-PII lock for public hosting, identical to the rule used by
# /workspace/desk-zero-hf-datasets/build_hf_packages.py:
#   - recipient_name holds named individuals (e.g. "Mr. Nathan McFee"). Any non-empty
#     value is replaced with the LOCK marker, exactly like FMCSA officer / Form D exec_name.
#   - a company_name that is itself an individual's name (a sole practitioner named in the
#     letter, detected because the recipient surname appears in it next to a personal
#     credential such as M.D.) is replaced with the LOCK marker.
FDA_CREDENTIAL = re.compile(r"\b(M\.?D\.?|D\.?O\.?|D\.?D\.?S\.?|D\.?M\.?D\.?|FACC|Ph\.?D\.?)(?=\W|$)")
FDA_SAMPLE = "fda_warning_letters_sample_25_masked.csv"


def fda_surname_tokens(name):
    return [t for t in re.findall(r"[A-Za-z][A-Za-z'\-]+", name or "")
            if len(t) >= 3 and t.lower() not in ("from", "salutation", "the", "and")]


def fda_practitioner_company(company, recipient):
    cn = company or ""
    rn = (recipient or "").strip()
    if rn and FDA_CREDENTIAL.search(cn):
        return any(re.search(r"(?<!\w)" + re.escape(t) + r"(?!\w)", cn, re.I) for t in fda_surname_tokens(rn))
    return False


def lock_fda_names(row, raw_recipient, raw_company):
    """Apply the FDA recipient-name + practitioner lock to one row. Returns cells changed."""
    changed = 0
    rn = (row.get("recipient_name") or "").strip()
    if rn and rn != LOCK:
        row["recipient_name"] = LOCK
        changed += 1
    if fda_practitioner_company(raw_company, raw_recipient) and (row.get("company_name") or "") != LOCK:
        row["company_name"] = LOCK
        changed += 1
    return changed


def build_fda(path):
    if not os.path.exists(path):
        raise SyncError("FDA source file not found: " + path)
    fda = load_csv(path)
    need(fda, ["posted_date", "letter_issue_date", "response_deadline_est", "urgency_tier", "company_name",
               "issuing_office", "subject_category", "recipient_name", "recipient_title", "company_email",
               "company_address", "city", "state_or_country", "marcs_cms_number", "letter_url"], "FDA")
    rows = []
    raw_by_id = {}
    for r in sorted(fda, key=lambda r: (r["posted_date"], r["letter_issue_date"]), reverse=True):
        raw_by_id[r["marcs_cms_number"]] = r
        rows.append({
            "posted_date": r["posted_date"],
            "letter_issue_date": r["letter_issue_date"],
            "response_deadline_est": r["response_deadline_est"],
            "urgency_tier": r["urgency_tier"],
            "company_name": scrub_emails(r["company_name"]),
            "issuing_office": r["issuing_office"],
            "subject_category": r["subject_category"],
            "recipient_name": scrub_emails(r["recipient_name"]),
            "recipient_title": scrub_emails(r["recipient_title"]),
            "company_email": mask_email(r["company_email"]),
            "has_email": bool(r["company_email"].strip()),
            "company_address": lock_if(r["company_address"]),
            "city": r["city"],
            "state_or_country": r["state_or_country"],
            "marcs_cms_number": r["marcs_cms_number"],
            "letter_url": r["letter_url"],
            "flag_active_deadline": r["urgency_tier"] == "CRITICAL_ACTIVE",
            "flag_named_exec": bool(r["recipient_name"].strip()),
            "flag_has_email": bool(r["company_email"].strip()),
        })
    for row in rows:
        raw = raw_by_id[row["marcs_cms_number"]]
        lock_fda_names(row, raw["recipient_name"], raw["company_name"])
    dates = sorted(r["posted_date"] for r in fda if DATE_LIKE.match(r["posted_date"] or ""))
    m = re.search(r"(\d{4}-\d{2}-\d{2})", os.path.basename(path))
    if m:
        day = m.group(1)
    else:
        dated = sorted(re.findall(r"fda_warning_letters_(\d{4}-\d{2}-\d{2})\.csv$", os.path.basename(p))
                       for p in glob.glob(os.path.join(os.path.dirname(path), "fda_warning_letters_????-??-??.csv")))
        day = dated[-1][0] if dated else ""
    meta = {
        "dataset": "fda-warning-letters",
        "updated": day,
        "source_rows": len(fda),
        "window": "FDA warning letters posted " + (dates[0] if dates else "?") + " to " + (dates[-1] if dates else "?"),
        "selection": "All " + str(len(fda)) + " FDA warning letters in the latest drop.",
    }
    return path, meta, rows, {"fda_raw": raw_by_id}


def fda_raw_index(path):
    try:
        return {r["marcs_cms_number"]: r for r in load_csv(path)}
    except Exception:
        return {}


def sync_fda_sample(raw_by_id, write):
    """Mask recipient / practitioner names in the public 25-row FDA sample CSV.
    Returns (changed_cells, new_text or None)."""
    p = os.path.join(HERE, FDA_SAMPLE)
    if not os.path.exists(p):
        return 0, None
    with open(p, newline="", encoding="utf-8-sig") as f:
        rd = csv.DictReader(f)
        cols = rd.fieldnames
        rows = list(rd)
    with open(p, "rb") as f:
        lineterminator = "\r\n" if b"\r\n" in f.read() else "\n"
    changed = 0
    for r in rows:
        raw = raw_by_id.get(r.get("marcs_cms_number", ""), r)
        changed += lock_fda_names(r, raw.get("recipient_name", ""), raw.get("company_name", ""))
    import io
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=cols, lineterminator=lineterminator)
    w.writeheader()
    w.writerows(rows)
    return changed, buf.getvalue()


# ------------------------------------------------------------------ audit
LOCKED_FIELDS = {
    "fmcsa": ["zip", "phone", "email", "officer"],
    "form-d": ["street", "zip", "phone", "exec_name"],
    "fda-warning-letters": ["company_address", "recipient_name"],
}
ID_FIELDS = {"docket", "usdot", "cik", "accession_number", "marcs_cms_number", "source_url", "filing_url", "letter_url"}


def audit_rows(dataset, rows, extra, problems):
    for i, r in enumerate(rows):
        for k in LOCKED_FIELDS[dataset]:
            v = r.get(k, "")
            if v not in ("", LOCK):
                problems.append(f"{dataset} row {i}: locked field {k} is not masked")
        for k, v in r.items():
            if not isinstance(v, str):
                continue
            for e in EMAIL.findall(v):
                if k == "company_email" and MASKED_EMAIL.match(e):
                    continue
                problems.append(f"{dataset} row {i}: unmasked email in {k}")
            if k in ID_FIELDS or DATE_LIKE.match(v):
                continue
            if PHONE.search(v):
                problems.append(f"{dataset} row {i}: phone-like number in {k}")
            if k not in ("total_offering_amount", "total_amount_sold", "total_remaining", "minimum_investment") and PHONE_DIGITS.search(v):
                problems.append(f"{dataset} row {i}: 10-digit number in {k}")
        if dataset == "form-d":
            people, entities = extra["names"].get(r["accession_number"], (set(), set()))
            for k in FORMD_TEXT_FIELDS:
                v = r.get(k, "")
                for n in people | entities:
                    for var in (name_variants(n) if n in people else {n}):
                        if re.search(r"(?<!\w)" + re.escape(var) + r"(?!\w)", v, re.I):
                            problems.append(f"{dataset} row {i}: related-person name in {k}")
                for n in people:
                    toks = [t for t in re.findall(r"[A-Za-z][A-Za-z'\-]+", n) if len(t) >= 3]
                    if len(toks) >= 2 and re.search(r"\b" + HONORIFIC + r"\s+" + re.escape(toks[-1]) + r"\b", v):
                        problems.append(f"{dataset} row {i}: honorific + surname in {k}")
        if dataset == "fda-warning-letters":
            raw = (extra or {}).get("fda_raw", {}).get(r.get("marcs_cms_number"))
            if raw is not None and fda_practitioner_company(raw.get("company_name"), raw.get("recipient_name")) \
                    and (r.get("company_name") or "") != LOCK:
                problems.append(f"{dataset} row {i}: individual-practitioner company_name is not masked")
            v = r.get("company_email", "")
            if v and v != LOCK:
                for part in [p.strip() for p in v.split(";") if p.strip()]:
                    if not MASKED_EMAIL.match(part):
                        problems.append(f"{dataset} row {i}: company_email is not in masked form")


def audit_public_files(problems):
    files = ["index.html", "app.js", "robots.txt", "sitemap.xml", "README.md",
             "fmcsa_sample_25_anonymized.csv", "form_d_sample_25_anonymized.csv",
             "fda_warning_letters_sample_25_masked.csv", "llms.txt"]
    for f in files:
        p = os.path.join(HERE, f)
        if not os.path.exists(p):
            continue
        txt = open(p, encoding="utf-8", errors="replace").read()
        bad = [e for e in EMAIL.findall(txt) if e.lower() != PUBLIC_EMAIL and "***@" not in e and not re.search(r"\*", e)]
        if bad:
            problems.append(f"{f}: {len(bad)} unmasked email(s)")
        if re.search(r"\bOwen\b", txt):
            problems.append(f"{f}: personal name present")
    # Sample CSVs use partial masking (asterisks); flag any FDA sample email without an asterisk.
    p = os.path.join(HERE, "fda_warning_letters_sample_25_masked.csv")
    if os.path.exists(p):
        for r in load_csv(p):
            for part in [x.strip() for x in (r.get("company_email") or "").split(";") if x.strip()]:
                if "@" in part and "*" not in part:
                    problems.append("fda sample: unmasked email")
            rn = (r.get("recipient_name") or "").strip()
            if rn and rn != LOCK:
                problems.append("fda sample: recipient_name is not masked")



# ------------------------------------------------------------------ summary
SITE = "https://bsports123.github.io/desk-zero-data/"
SUMMARY_NAME = "latest_summary.json"

FEED_INFO = {
    "fmcsa": {
        "name": "FMCSA Trucking Insurance-Lapse & Authority-Suspension Feed",
        "lookup_tab": SITE + "#fmcsa",
        "lookup_data": SITE + "data/fmcsa_lookup.json",
        "sample_csv": SITE + "fmcsa_sample_25_anonymized.csv",
        "sample_repository": "https://github.com/bsports123/fmcsa-trucking-insurance-lapse-feed",
        "whop_url": "https://whop.com/desk-zero/trucking-insurance-lapse-feed/",
        "price": "$29/week or $89/month",
        "state_field": "state",
        "date_field": "event_date",
        "date_field_meaning": "date of the insurance-lapse suspension or inactivation",
        "primary_sources": [
            {"name": "US DOT Motus AuthHist - All With History", "url": "https://data.transportation.gov/d/yu5v-wbh6"},
            {"name": "US DOT Motus Complete Carrier - All With History", "url": "https://data.transportation.gov/d/b7hi-urve"},
            {"name": "US DOT Company Census File", "url": "https://data.transportation.gov/d/az4n-8mr2"},
            {"name": "US DOT Motus InsHist - All With History", "url": "https://data.transportation.gov/d/3uet-3z4i"},
            {"name": "FMCSA SAFER company snapshot", "url": "https://safer.fmcsa.dot.gov/"},
        ],
        "subscriber_columns": ["event_date", "docket", "usdot", "legal_name", "dba_name", "state", "city", "zip",
                               "phone", "email", "officer", "power_units", "authority_type", "event_reason",
                               "status_at_event", "latest_status", "latest_reason", "latest_status_date",
                               "reinstated_since_event", "last_bipd_insurer", "last_bipd_cancel_effective",
                               "last_bipd_filing_reason"],
    },
    "form-d": {
        "name": "SEC Form D Capital-Raise Lead Feed",
        "lookup_tab": SITE + "#form-d",
        "lookup_data": SITE + "data/form_d_lookup.json",
        "sample_csv": SITE + "form_d_sample_25_anonymized.csv",
        "sample_repository": "https://github.com/bsports123/sec-form-d-capital-raise-feed",
        "whop_url": "https://whop.com/desk-zero/sec-form-d-capital-raise-feed/",
        "price": "$39/week or $99/month",
        "state_field": "state",
        "date_field": "filing_date",
        "date_field_meaning": "date the Form D was filed on EDGAR",
        "primary_sources": [
            {"name": "SEC EDGAR full-text search, Form D", "url": "https://efts.sec.gov/LATEST/search-index?q=&forms=D"},
            {"name": "SEC EDGAR filing documents", "url": "https://www.sec.gov/Archives/edgar/data/"},
            {"name": "SEC Form D data sets", "url": "https://www.sec.gov/data-research/sec-markets-data/form-d-data-sets"},
        ],
        "subscriber_columns": ["filing_date", "issuer_name", "cik", "accession_number", "entity_type",
                               "year_incorporated", "industry_group", "revenue_range", "street", "city", "state",
                               "zip", "phone", "total_offering_amount", "total_amount_sold", "total_remaining",
                               "investors_count", "minimum_investment", "securities_offered", "equity_offered",
                               "date_of_first_sale", "first_sale_yet_to_occur", "federal_exemptions", "exec_name",
                               "exec_title", "exec_relationships", "related_persons_count", "related_persons",
                               "signer_name", "signer_title", "sales_compensation_recipients",
                               "filings_by_issuer_in_window", "filing_url"],
    },
    "fda-warning-letters": {
        "name": "FDA Warning Letters Compliance Lead Feed",
        "lookup_tab": SITE + "#fda-warning-letters",
        "lookup_data": SITE + "data/fda_warning_letters_lookup.json",
        "sample_csv": SITE + "fda_warning_letters_sample_25_masked.csv",
        "sample_repository": "https://github.com/bsports123/fda-warning-letters-lead-feed",
        "whop_url": "https://whop.com/desk-zero/fda-warning-letters-compliance-lead-feed/",
        "price": "$29/week or $99/month",
        "state_field": "state_or_country",
        "date_field": "posted_date",
        "date_field_meaning": "date FDA posted the letter",
        "primary_sources": [
            {"name": "FDA Warning Letters", "url": "https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/compliance-actions-and-activities/warning-letters"},
        ],
        "subscriber_columns": ["posted_date", "letter_issue_date", "response_deadline_est", "urgency_tier",
                               "company_name", "issuing_office", "subject_category", "recipient_name",
                               "recipient_title", "company_email", "company_address", "city", "state_or_country",
                               "marcs_cms_number", "letter_url"],
    },
}
FEED_ORDER = ["fmcsa", "form-d", "fda-warning-letters"]


def today_et():
    try:
        from zoneinfo import ZoneInfo
        return datetime.datetime.now(ZoneInfo("America/New_York")).date()
    except Exception:
        return datetime.date.today()


def top_states(rows, field, n=5):
    c = collections.Counter((r.get(field) or "").strip() for r in rows)
    blank = c.pop("", 0)
    ranked = sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))[:n]
    return [{"state": k, "records": v} for k, v in ranked], blank


def build_summary(built, as_of):
    feeds = []
    total = 0
    for ds in FEED_ORDER:
        info = FEED_INFO[ds]
        _, meta, rows, _ = built[ds]
        total += len(rows)
        dates = sorted(r[info["date_field"]] for r in rows if DATE_LIKE.match(r.get(info["date_field"]) or ""))
        states, blank = top_states(rows, info["state_field"])
        f = {
            "id": ds,
            "name": info["name"],
            "lookup_records": len(rows),
            "source_rows_in_feed_window": meta.get("source_rows"),
            "feed_updated": meta.get("updated"),
            "feed_window": meta.get("window"),
            "lookup_date_range": {
                "field": info["date_field"],
                "meaning": info["date_field_meaning"],
                "start": dates[0] if dates else None,
                "end": dates[-1] if dates else None,
            },
            "top_states": states,
            "records_without_state": blank,
            "primary_sources": info["primary_sources"],
            "subscriber_columns": info["subscriber_columns"],
            "lookup_tab": info["lookup_tab"],
            "lookup_data": info["lookup_data"],
            "sample_csv": info["sample_csv"],
            "sample_repository": info["sample_repository"],
            "whop_url": info["whop_url"],
            "price": info["price"],
        }
        if ds == "fmcsa":
            f["still_suspended_or_inactive"] = sum(1 for r in rows if r.get("reinstated_since_event") == "False")
            f["fleet_5_plus_power_units"] = sum(1 for r in rows if r.get("flag_fleet5") is True)
        if ds == "form-d":
            f["offering_1m_plus"] = sum(1 for r in rows if r.get("flag_1m") is True)
            f["offering_5m_plus"] = sum(1 for r in rows if r.get("flag_5m") is True)
        if ds == "fda-warning-letters":
            open_rows = [r for r in rows if DATE_LIKE.match(r.get("response_deadline_est") or "")
                         and r["response_deadline_est"] >= as_of.isoformat()]
            f["active_response_countdown"] = {
                "as_of": as_of.isoformat(),
                "letters_with_open_window": len(open_rows),
                "definition": "letters whose estimated response deadline (letter issue date + 15 US federal business days) is today or later, the same rule as the countdown board on the lookup tab",
                "soonest_deadline": min((r["response_deadline_est"] for r in open_rows), default=None),
                "latest_deadline": max((r["response_deadline_est"] for r in open_rows), default=None),
            }
            f["urgency_tiers"] = dict(sorted(collections.Counter(r.get("urgency_tier", "") for r in rows).items()))
            issue = sorted(r["letter_issue_date"] for r in rows if DATE_LIKE.match(r.get("letter_issue_date") or ""))
            f["letter_issue_date_range"] = {"start": issue[0] if issue else None, "end": issue[-1] if issue else None}
        feeds.append(f)
    return {
        "publisher": "Desk Zero",
        "directory": SITE,
        "llms_txt": SITE + "llms.txt",
        "description": "Live summary of the masked records in the Desk Zero federal-compliance lookup directory. Direct contact fields are masked in the lookup; subscriber CSVs on Whop carry the unmasked values.",
        "as_of": as_of.isoformat(),
        "delivery": "Weekday CSV drops, about 8:00 AM ET, through Whop",
        "contact": PUBLIC_EMAIL,
        "total_lookup_records": total,
        "feeds": feeds,
        "store": "https://whop.com/desk-zero/",
    }


def encode_summary(summary):
    return json.dumps(summary, ensure_ascii=False, indent=2) + "\n"


def audit_summary(summary, built, problems):
    text = encode_summary(summary)
    for e in EMAIL.findall(text):
        if e.lower() != PUBLIC_EMAIL:
            problems.append("latest_summary.json: unmasked email")
    if PHONE.search(text):
        problems.append("latest_summary.json: phone-like number")
    if re.search(r"\bOwen\b", text):
        problems.append("latest_summary.json: personal name present")
    by_id = {f["id"]: f for f in summary.get("feeds", [])}
    total = 0
    for ds in FEED_ORDER:
        rows = built[ds][2]
        total += len(rows)
        if by_id.get(ds, {}).get("lookup_records") != len(rows):
            problems.append("latest_summary.json: " + ds + " record count does not match lookup")
        # Aggregates only: no company name from the lookup records belongs in the summary.
        for r in rows:
            for k in ("legal_name", "issuer_name", "company_name"):
                v = (r.get(k) or "").strip()
                if len(v) >= 6 and v in text:
                    problems.append("latest_summary.json: " + ds + " record name present")
                    break
    if summary.get("total_lookup_records") != total:
        problems.append("latest_summary.json: total record count does not match lookup")
    extra = built["form-d"][3] or {}
    for people, entities in (extra.get("names") or {}).values():
        for n in people:
            for var in name_variants(n):
                if re.search(r"(?<!\w)" + re.escape(var) + r"(?!\w)", text, re.I):
                    problems.append("latest_summary.json: related-person name present")


def encode(meta, rows):
    return json.dumps({"meta": meta, "rows": rows}, ensure_ascii=False, separators=(",", ":"))


def atomic_write(path, text):
    d = os.path.dirname(path)
    fd, tmp = tempfile.mkstemp(prefix=".sync-", suffix=".tmp", dir=d)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)
    os.chmod(tmp, 0o644)
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser(description="Refresh masked Desk Zero lookup JSON from the latest feed outputs.")
    ap.add_argument("--dry-run", action="store_true", help="build and audit without writing")
    ap.add_argument("--audit-only", action="store_true", help="audit the JSON and public files currently on disk")
    ap.add_argument("--fmcsa-dir", default=os.path.join(WORKSPACE, "trucking-lapse-feed", "out"))
    ap.add_argument("--formd-dir", default=os.path.join(WORKSPACE, "sec-form-d-feed", "out"))
    ap.add_argument("--fda-file", default=os.path.join(WORKSPACE, "fda-warning-letters-feed", "drops", "fda_warning_letters_latest.csv"))
    ap.add_argument("--out-dir", default=DATA_DIR, help="directory holding the public lookup JSON files")
    args = ap.parse_args()

    targets = {
        "fmcsa": "fmcsa_lookup.json",
        "form-d": "form_d_lookup.json",
        "fda-warning-letters": "fda_warning_letters_lookup.json",
    }
    problems = []
    built = {}
    try:
        if args.audit_only:
            for ds, name in targets.items():
                p = os.path.join(args.out_dir, name)
                d = json.load(open(p, encoding="utf-8"))
                built[ds] = (p, d["meta"], d["rows"], {})
            # Name audit needs the Form D source to know the related-person names.
            try:
                src, _ = newest(os.path.join(args.formd_dir, "form_d_leads_30d_*.csv"))
                idx = {r["accession_number"]: related_names(r) for r in load_csv(src)}
                built["form-d"] = built["form-d"][:3] + ({"names": idx},)
            except SyncError:
                pass
            built["fda-warning-letters"] = built["fda-warning-letters"][:3] + (
                {"fda_raw": fda_raw_index(args.fda_file)},)
        else:
            p, meta, rows, extra = build_fmcsa(args.fmcsa_dir)
            built["fmcsa"] = (p, meta, rows, extra)
            p, meta, rows, extra = build_formd(args.formd_dir)
            built["form-d"] = (p, meta, rows, extra)
            p, meta, rows, extra = build_fda(args.fda_file)
            built["fda-warning-letters"] = (p, meta, rows, extra)
    except SyncError as e:
        log("ERROR: " + str(e))
        return 2 if "not found" in str(e) or "no dated" in str(e) else 1

    total = 0
    for ds, (src, meta, rows, extra) in built.items():
        total += len(rows)
        if not rows:
            problems.append(ds + ": zero rows")
        if extra is not None:
            audit_rows(ds, rows, extra if ("names" in extra or "fda_raw" in extra) else {"names": {}}, problems)
        log(f"{ds}: {len(rows)} rows from {os.path.relpath(src, WORKSPACE) if not args.audit_only else os.path.relpath(src, HERE)}")
    audit_public_files(problems)

    sample_changed, sample_text = 0, None
    if "fda-warning-letters" in built:
        raw_idx = built["fda-warning-letters"][3].get("fda_raw") or fda_raw_index(args.fda_file)
        sample_changed, sample_text = sync_fda_sample(raw_idx, False)
        if args.audit_only:
            if sample_changed:
                problems.append(f"{FDA_SAMPLE}: {sample_changed} FDA recipient/practitioner name cell(s) not masked")
        else:
            # A refresh masks the sample itself; audit the sample as it will be written.
            problems[:] = [p for p in problems if p != "fda sample: recipient_name is not masked"]
            if sample_text is not None:
                import io
                for r in csv.DictReader(io.StringIO(sample_text)):
                    rn = (r.get("recipient_name") or "").strip()
                    if rn and rn != LOCK:
                        problems.append("fda sample: recipient_name is not masked")

    summary_path = os.path.join(args.out_dir, SUMMARY_NAME)
    summary_text = None
    if len(built) == len(FEED_ORDER):
        as_of = today_et()
        if args.audit_only and os.path.exists(summary_path):
            try:
                as_of = datetime.date.fromisoformat(json.load(open(summary_path, encoding="utf-8")).get("as_of", ""))
            except Exception:
                problems.append(SUMMARY_NAME + ": missing or invalid as_of date")
        summary = build_summary(built, as_of)
        summary_text = encode_summary(summary)
        audit_summary(summary, built, problems)
        if args.audit_only:
            if not os.path.exists(summary_path):
                problems.append(SUMMARY_NAME + ": missing on disk")
            else:
                on_disk = open(summary_path, encoding="utf-8").read()
                try:
                    disk_summary = json.loads(on_disk)
                except Exception:
                    disk_summary = None
                    problems.append(SUMMARY_NAME + ": not valid JSON")
                if disk_summary is not None:
                    audit_summary(disk_summary, built, problems)
                    if on_disk != summary_text:
                        problems.append(SUMMARY_NAME + ": does not match the lookup files on disk")

    if problems:
        log("AUDIT FAILED: " + str(len(problems)) + " problem(s)")
        for p in problems[:50]:
            log("  - " + p)
        log("No files were written.")
        return 1
    log(f"AUDIT PASSED: {total} rows, locked contact fields masked, no unmasked emails or phones, no related-person names in Form D text")

    if args.audit_only or args.dry_run:
        for ds, (_, meta, rows, _) in built.items():
            out = os.path.join(args.out_dir, targets[ds])
            new = encode(meta, rows)
            old = open(out, encoding="utf-8").read() if os.path.exists(out) else None
            state = "missing on disk" if old is None else ("identical" if old == new else "would change")
            if args.audit_only:
                state = "on disk"
            log(f"  {targets[ds]}: {state}")
        if summary_text is not None:
            old_s = open(summary_path, encoding="utf-8").read() if os.path.exists(summary_path) else None
            st = "missing on disk" if old_s is None else ("identical" if old_s == summary_text else "would change")
            if args.audit_only:
                st = "on disk, matches lookup files"
            log(f"  data/{SUMMARY_NAME}: {st}")
        log("Dry run: nothing written." if args.dry_run else "Audit only: nothing written.")
        return 0

    changed = 0
    for ds, (_, meta, rows, _) in built.items():
        out = os.path.join(args.out_dir, targets[ds])
        new = encode(meta, rows)
        old = open(out, encoding="utf-8").read() if os.path.exists(out) else None
        if old == new:
            log(f"  {targets[ds]}: unchanged")
            continue
        atomic_write(out, new)
        changed += 1
        log(f"  {targets[ds]}: updated")
    if sample_text is not None and sample_changed:
        atomic_write(os.path.join(HERE, FDA_SAMPLE), sample_text)
        changed += 1
        log(f"  {FDA_SAMPLE}: updated ({sample_changed} name cell(s) locked)")
    if summary_text is not None:
        old_s = open(summary_path, encoding="utf-8").read() if os.path.exists(summary_path) else None
        if old_s == summary_text:
            log(f"  data/{SUMMARY_NAME}: unchanged")
        else:
            atomic_write(summary_path, summary_text)
            changed += 1
            log(f"  data/{SUMMARY_NAME}: updated")
    log(f"Done: {changed} file(s) updated.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

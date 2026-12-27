const LOCK = "LOCKED \u2014 Included in Whop CSV";

const FEEDS = {
  fmcsa: {
    hash: "#fmcsa",
    data: "data/fmcsa_lookup.json",
    sample: "fmcsa_sample_25_anonymized.csv",
    title: "FMCSA insurance-lapse & authority-suspension lookup",
    desc: "Motor carriers whose operating authority was suspended or inactivated after a liability-insurance cancellation. Carrier name, USDOT, docket, state and fleet size are visible. Phone, email, officer and ZIP are locked.",
    src: "Source: FMCSA public records<br>Slice: latest 7-day drop",
    stateCol: "state",
    dateCol: "event_date",
    defaultSort: ["event_date", -1],
    searchCols: ["legal_name","dba_name","usdot","docket","state","city","authority_type","event_reason","event_reason_full","latest_status","last_bipd_insurer","power_units"],
    columns: [
      ["event_date","Event", "dim"],
      ["legal_name","Carrier", "name"],
      ["usdot","USDOT", ""],
      ["state","State", ""],
      ["power_units","Units", "num"],
      ["event_reason","Reason", ""],
      ["latest_status","Status", ""]
    ],
    chips: [
      ["all","All", () => true],
      ["revoked","Authority Revoked / Suspended", r => r.flag_revoked],
      ["lapse","Active Insurance Lapse", r => r.flag_active_lapse],
      ["fleet","Fleet 5+ Power Units", r => r.flag_fleet5]
    ],
    kpis: rows => {
      const states = new Set(rows.map(r => r.state).filter(Boolean)).size;
      return [
        [String(rows.length), "Searchable carriers", false],
        [String(rows.filter(r => r.flag_active_lapse).length), "Still suspended for insurance lapse", true],
        [String(rows.filter(r => r.flag_fleet5).length), "Fleets with 5+ power units", false],
        [String(states), "States covered", false]
      ];
    },
    detailTitle: r => r.legal_name + (r.dba_name ? " d/b/a " + r.dba_name : ""),
    detailSub: r => "USDOT " + r.usdot + "  ·  " + r.docket + "  ·  " + (r.city ? r.city + ", " : "") + r.state,
    fields: [
      ["Event date","event_date"],
      ["USDOT","usdot"],
      ["Docket","docket"],
      ["State","state"],
      ["City","city"],
      ["Power units","power_units"],
      ["Authority","authority_type"],
      ["Reason","event_reason_full"],
      ["Latest status","latest_status"],
      ["Status date","latest_status_date"],
      ["Reinstated","reinstated_since_event"],
      ["Last BIPD insurer","last_bipd_insurer"],
      ["Cancel effective","last_bipd_cancel_effective"],
      ["Filing reason","last_bipd_filing_reason"],
      ["ZIP","zip", true],
      ["Phone","phone", true],
      ["Email","email", true],
      ["Officer","officer", true]
    ],
    source: r => [r.source_url, "Open FMCSA SAFER snapshot"],
    store: "https://whop.com/desk-zero/trucking-insurance-lapse-feed/",
    price: "$29/week or $89/month",
    ctaTitle: "Unlock phones, emails and officer names",
    ctaText: "The daily FMCSA drop includes the 7-day and 30-day insurance-lapse lists with contact fields unmasked. $29/week or $89/month.",
    visible: "<p><b>Visible here:</b> carrier legal name, DBA, USDOT, docket, city, state, power units, authority type, suspension reason, current status, reinstatement flag, and the last BIPD insurer.</p><p><b>Locked:</b> phone, email, officer and ZIP, shown as LOCKED — Included in Whop CSV when the source file has a value.</p><p>Each record links to the FMCSA SAFER company snapshot for that USDOT.</p>",
    notes: "<p><b>Insurance cancellation, not renewal noise.</b> This lookup is drawn from carriers whose authority was actually suspended or inactivated because insurance was cancelled. Routine TERM/REPL renewals are filtered out of the source feed.</p><p><b>Authority Revoked / Suspended</b> marks carriers inactivated after the 35-day insurance compliance period elapsed. <b>Active Insurance Lapse</b> marks carriers that have not been reinstated since the event.</p><p>The free lookup holds 250 carriers from the 7-day drop. The subscriber files carry the full 7-day and 30-day lists.</p>",
    legend: "250-carrier lookup slice · 25-row anonymized sample still downloadable"
  },
  formd: {
    hash: "#form-d",
    data: "data/form_d_lookup.json",
    sample: "form_d_sample_25_anonymized.csv",
    title: "SEC Form D capital-raise lookup",
    desc: "Operating companies that filed a new Form D notice of exempt offering. Issuer name, CIK, industry, raise size and the SEC filing link are visible. Street, phone, ZIP and executive names are locked.",
    src: "Source: SEC EDGAR Form D<br>Slice: 250 most recent leads",
    stateCol: "state",
    dateCol: "filing_date",
    defaultSort: ["filing_date", -1],
    searchCols: ["issuer_name","cik","accession_number","state","city","industry_group","entity_type","securities_offered","exec_title","revenue_range"],
    columns: [
      ["filing_date","Filed", "dim"],
      ["issuer_name","Issuer", "name"],
      ["cik","CIK", ""],
      ["state","State", ""],
      ["industry_group","Industry", "wrap"],
      ["total_offering_amount","Offering", "num"],
      ["total_amount_sold","Sold", "num"]
    ],
    chips: [
      ["all","All", () => true],
      ["m1","$1M+ Raises", r => r.flag_1m],
      ["m5","$5M+ Raises", r => r.flag_5m],
      ["new","New Filings (Non-Amendment)", r => r.new_filing]
    ],
    kpis: rows => {
      const states = new Set(rows.map(r => r.state).filter(Boolean)).size;
      return [
        [String(rows.length), "Searchable Form D issuers", false],
        [String(rows.filter(r => r.flag_1m).length), "Offerings of $1M or more", true],
        [String(rows.filter(r => r.flag_5m).length), "Offerings of $5M or more", false],
        [String(states), "States covered", false]
      ];
    },
    detailTitle: r => r.issuer_name,
    detailSub: r => "CIK " + r.cik + "  ·  " + r.accession_number + "  ·  " + (r.city ? r.city + ", " : "") + r.state,
    fields: [
      ["Filing date","filing_date"],
      ["CIK","cik"],
      ["Accession","accession_number"],
      ["Entity type","entity_type"],
      ["Industry","industry_group"],
      ["Revenue range","revenue_range"],
      ["City","city"],
      ["State","state"],
      ["Offering amount","total_offering_amount", false, "money"],
      ["Amount sold","total_amount_sold", false, "money"],
      ["Remaining","total_remaining", false, "money"],
      ["Investors","investors_count"],
      ["Securities","securities_offered"],
      ["First sale","date_of_first_sale"],
      ["Exemption","federal_exemptions"],
      ["Executive title","exec_title"],
      ["Related persons","related_persons_count"],
      ["Street","street", true],
      ["ZIP","zip", true],
      ["Phone","phone", true],
      ["Executive name","exec_name", true]
    ],
    source: r => [r.filing_url, "Open SEC EDGAR filing"],
    store: "https://whop.com/desk-zero/sec-form-d-capital-raise-feed/",
    price: "$39/week or $99/month",
    ctaTitle: "Unlock street, phone and executive names",
    ctaText: "The daily SEC Form D drop includes operating-company raises with address, phone and named executives unmasked. $39/week or $99/month.",
    visible: "<p><b>Visible here:</b> issuer name, CIK, accession number, city, state, industry, offering amount, amount sold, investor count, executive title and the SEC filing URL.</p><p><b>Locked:</b> street address, ZIP, phone and executive name.</p><p>Raise-size chips use the offering amount. If the offering is marked Indefinite, the amount sold is used instead.</p>",
    notes: "<p><b>Operating companies only.</b> The source feed removes pooled investment funds, Form D/A amendments and repeat filings by the same issuer, so every row in this lookup is a new filing rather than an amendment.</p><p>The free lookup holds the 250 most recent issuers from the 30-day lead file. The subscriber files carry the full 7-day and 30-day lists.</p>",
    legend: "250-issuer lookup slice · 25-row anonymized sample still downloadable",
    moneyCols: ["total_offering_amount","total_amount_sold","total_remaining"]
  },
  fda: {
    hash: "#fda-warning-letters",
    data: "data/fda_warning_letters_lookup.json",
    sample: "fda_warning_letters_sample_25_masked.csv",
    title: "FDA warning letters lookup",
    desc: "Companies that received an FDA warning letter. Company name, MARCS-CMS number, issuing office, violation category, estimated response deadline and the fda.gov letter are visible. Street address is locked, and emails are partially masked.",
    src: "Source: FDA warning letters<br>Slice: all 82 letters in the latest drop",
    stateCol: "state_or_country",
    dateCol: "posted_date",
    defaultSort: ["posted_date", -1],
    searchCols: ["company_name","marcs_cms_number","state_or_country","city","issuing_office","subject_category","recipient_name","recipient_title","urgency_tier","company_email"],
    columns: [
      ["posted_date","Posted", "dim"],
      ["company_name","Company", "name"],
      ["marcs_cms_number","CMS #", ""],
      ["state_or_country","State", "wrap"],
      ["issuing_office","Office", "wrap"],
      ["response_deadline_est","Deadline", "dim"]
    ],
    chips: [
      ["all","All", () => true],
      ["deadline","Active 15-Day Deadline", r => r.flag_active_deadline],
      ["exec","Has Named Exec", r => r.flag_named_exec],
      ["email","Has Email (Unlockable)", r => r.flag_has_email]
    ],
    kpis: rows => {
      const states = new Set(rows.map(r => r.state_or_country).filter(Boolean)).size;
      return [
        [String(rows.length), "Searchable warning letters", false],
        [String(rows.filter(r => r.flag_active_deadline).length), "Still inside the 15-day response window", true],
        [String(rows.filter(r => r.flag_named_exec).length), "Letters naming a recipient", false],
        [String(states), "States / countries covered", false]
      ];
    },
    detailTitle: r => r.company_name,
    detailSub: r => "CMS " + r.marcs_cms_number + "  ·  " + (r.state_or_country || "Location not stated"),
    fields: [
      ["Posted","posted_date"],
      ["Issued","letter_issue_date"],
      ["Response deadline","response_deadline_est"],
      ["Urgency","urgency_tier"],
      ["Issuing office","issuing_office"],
      ["Subject","subject_category"],
      ["Recipient","recipient_name"],
      ["Recipient title","recipient_title"],
      ["City","city"],
      ["State / country","state_or_country"],
      ["CMS number","marcs_cms_number"],
      ["Company email","company_email", true],
      ["Street address","company_address", true]
    ],
    source: r => [r.letter_url, "Open FDA warning letter"],
    store: "https://whop.com/desk-zero/fda-warning-letters-compliance-lead-feed/",
    price: "$29/week or $99/month",
    ctaTitle: "Unlock full emails and street addresses",
    ctaText: "The daily FDA Warning Letters drop includes the full company email and address wherever FDA published them. $29/week or $99/month.",
    visible: "<p><b>Visible here:</b> company name, posted and issue dates, estimated 15-business-day response deadline, urgency tier, issuing office, subject category, recipient name and title where FDA named one, city, state or country, MARCS-CMS number and the fda.gov letter.</p><p><b>Masked:</b> street address is locked. A published email is shown only as the first character plus the domain, for example j***@domain.com. The subscriber CSV has the full email.</p>",
    notes: "<p><b>Active 15-day deadline</b> is the CRITICAL_ACTIVE tier: the estimated response deadline is still ahead. FDA asks for a written response within 15 business days of the letter.</p><p><b>Has Named Exec</b> means the published letter names a recipient. <b>Has Email (Unlockable)</b> means FDA published a company email, shown here only in masked form.</p><p>This lookup includes all 82 letters posted from Nov 17 to Dec 22, 2026.</p>",
    legend: "82-letter lookup · 25-row masked sample still downloadable"
  }
};

const cache = {};
let current = "fmcsa";
let state = { q: "", st: "", chip: "all", sort: "event_date", dir: -1, sel: 0 };
let view = [];

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function fmtMoney(v) {
  if (v === "" || v == null) return "—";
  if (!/^\d+(\.\d+)?$/.test(String(v))) return String(v);
  const n = Number(v);
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.0+$/, "") + "M";
  return "$" + n.toLocaleString("en-US");
}
function isLocked(v) {
  return typeof v === "string" && v.indexOf("LOCKED") === 0;
}
function keyFromHash() {
  if (location.hash === "#form-d") return "formd";
  if (location.hash === "#fda-warning-letters") return "fda";
  return "fmcsa";
}

async function loadFeed(key) {
  if (cache[key]) return cache[key];
  const res = await fetch(FEEDS[key].data);
  if (!res.ok) throw new Error("Could not load " + FEEDS[key].data);
  const json = await res.json();
  cache[key] = json;
  return json;
}

function filtered(feed, rows) {
  const q = state.q.trim().toLowerCase();
  const chip = feed.chips.find(c => c[0] === state.chip) || feed.chips[0];
  let out = rows.filter(r => chip[2](r));
  if (state.st) out = out.filter(r => (r[feed.stateCol] || "") === state.st);
  if (q) {
    out = out.filter(r => feed.searchCols.some(c => String(r[c] == null ? "" : r[c]).toLowerCase().includes(q)));
  }
  const col = state.sort;
  const dir = state.dir;
  out = out.slice().sort((a, b) => {
    let av = a[col], bv = b[col];
    const an = Number(av), bn = Number(bv);
    const numeric = av !== "" && bv !== "" && !isNaN(an) && !isNaN(bn) && /^\d/.test(String(av)) && /^\d/.test(String(bv));
    if (numeric) return (an - bn) * dir;
    av = String(av == null ? "" : av).toLowerCase();
    bv = String(bv == null ? "" : bv).toLowerCase();
    if (av < bv) return -1 * dir;
    if (av > bv) return 1 * dir;
    return 0;
  });
  return out;
}

function cell(feed, r, col, cls) {
  let v = r[col];
  if (v === "" || v == null) return '<td class="' + cls + '"><span style="color:#4B5563">—</span></td>';
  if ((feed.moneyCols || []).includes(col)) v = fmtMoney(v);
  if (col === "urgency_tier") {
    const label = v === "CRITICAL_ACTIVE" ? "Active deadline" : v === "DEADLINE_PASSED" ? "Deadline passed" : "Recent";
    const klass = v === "CRITICAL_ACTIVE" ? "hot" : v === "RECENT_30D" ? "ok" : "";
    return '<td class="' + cls + '"><span class="tag ' + klass + '">' + esc(label) + "</span></td>";
  }
  if (col === "reinstated_since_event") v = v === "True" ? "Yes" : "No";
  return '<td class="' + cls + '">' + esc(v) + "</td>";
}

function renderDrawer(feed, row) {
  const el = document.getElementById("drawer");
  if (!row) {
    el.innerHTML = '<div class="dh"><span class="k">Record</span></div><p class="notes">Select a row to see the record and the unlock link.</p>';
    return;
  }
  const fields = feed.fields.map(([label, key, locked, kind]) => {
    let v = row[key];
    if (kind === "money") v = fmtMoney(v);
    if (key === "reinstated_since_event") v = v === "True" ? "Yes" : "No";
    const empty = v === "" || v == null;
    const lockCls = locked && !empty ? " locked" : "";
    const shown = empty ? "—" : v;
    return "<dt>" + esc(label) + "</dt><dd class=\"" + lockCls.trim() + "\">" + esc(shown) + "</dd>";
  }).join("");
  const src = feed.source(row);
  const srcOk = src[0] && /^https:\/\/(www\.)?(fda\.gov|sec\.gov|safer\.fmcsa\.dot\.gov)\//.test(src[0]);
  el.innerHTML =
    '<div class="dh"><span class="k">Record detail</span><span class="k">' + esc(feed.price) + "</span></div>" +
    "<h3>" + esc(feed.detailTitle(row)) + "</h3>" +
    '<div class="sub">' + esc(feed.detailSub(row)) + "</div>" +
    '<div class="unlock"><p>Contact fields marked LOCKED are in the daily subscriber CSV.</p><div class="acts">' +
    '<a class="primary" href="' + esc(feed.store) + '" target="_blank" rel="noopener">Unlock full CSV on Whop</a>' +
    (srcOk ? '<a class="secondary" href="' + esc(src[0]) + '" target="_blank" rel="noopener">' + esc(src[1]) + "</a>" : "") +
    "</div></div>" +
    '<dl class="kv">' + fields + "</dl>";
}

function render() {
  const feed = FEEDS[current];
  const pack = cache[current];
  if (!pack) return;
  const rows = pack.rows;
  view = filtered(feed, rows);
  if (state.sel >= view.length) state.sel = 0;

  document.getElementById("stats").innerHTML = feed.kpis(rows).map(([v, l, g]) =>
    '<div class="stat"><div class="v' + (g ? " g" : "") + '">' + esc(v) + '</div><div class="l">' + esc(l) + "</div></div>"
  ).join("");

  const counts = {};
  feed.chips.forEach(c => { counts[c[0]] = rows.filter(c[2]).length; });
  document.getElementById("chips").innerHTML = feed.chips.map(c =>
    '<button type="button" class="chip" data-chip="' + c[0] + '" aria-pressed="' + (state.chip === c[0] ? "true" : "false") + '">' +
    esc(c[1]) + '<span class="c">' + counts[c[0]] + "</span></button>"
  ).join("");

  const thead = document.querySelector("#tbl thead");
  thead.innerHTML = "<tr>" + feed.columns.map(([c, label, cls]) => {
    const arrow = state.sort === c ? (state.dir === 1 ? "↑" : "↓") : "";
    return '<th data-col="' + c + '" class="' + (cls === "num" ? "num" : "") + '"><span class="ar">' + arrow + "</span>" + esc(label) + "</th>";
  }).join("") + "</tr>";

  const tb = document.querySelector("#tbl tbody");
  tb.innerHTML = view.map((r, i) =>
    '<tr data-i="' + i + '"' + (i === state.sel ? ' class="sel"' : "") + ">" +
    feed.columns.map(([c, , cls]) => cell(feed, r, c, cls || "")).join("") +
    "</tr>"
  ).join("");
  document.getElementById("empty").hidden = view.length !== 0;
  document.getElementById("count").textContent = view.length + " of " + rows.length + " records";
  renderDrawer(feed, view[state.sel]);
}

function fillStates(feed, rows) {
  const sel = document.getElementById("fState");
  const states = Array.from(new Set(rows.map(r => r[feed.stateCol]).filter(Boolean))).sort();
  sel.innerHTML = '<option value="">All</option>' + states.map(s => '<option value="' + esc(s) + '">' + esc(s) + "</option>").join("");
  sel.value = state.st;
}

async function show(key, pushHash) {
  current = key;
  const feed = FEEDS[key];
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", t.dataset.feed === key ? "true" : "false"));
  document.getElementById("feedTitle").textContent = feed.title;
  document.getElementById("feedDesc").textContent = feed.desc;
  document.getElementById("feedSrc").innerHTML = feed.src;
  document.getElementById("visibleNotes").innerHTML = feed.visible;
  document.getElementById("notes").innerHTML = feed.notes;
  document.getElementById("legendRight").textContent = feed.legend;
  document.getElementById("dl").href = feed.sample;
  document.getElementById("ctaTitle").textContent = feed.ctaTitle;
  document.getElementById("ctaText").textContent = feed.ctaText;
  document.getElementById("ctaActs").innerHTML =
    '<a class="primary" href="' + feed.store + '" target="_blank" rel="noopener">Open on Whop · ' + esc(feed.price) + "</a>" +
    '<a class="secondary" href="' + feed.sample + '" download>Download 25-row sample</a>';
  if (pushHash && location.hash !== feed.hash) history.replaceState(null, "", feed.hash);
  state = { q: "", st: "", chip: "all", sort: feed.defaultSort[0], dir: feed.defaultSort[1], sel: 0 };
  document.getElementById("q").value = "";
  try {
    const pack = await loadFeed(key);
    if (current !== key) return;
    fillStates(feed, pack.rows);
    const updated = pack.meta && pack.meta.updated ? pack.meta.updated : "";
    if (updated) document.getElementById("feedSrc").innerHTML = feed.src + "<br>Updated " + esc(updated);
    render();
  } catch (err) {
    document.getElementById("empty").hidden = false;
    document.getElementById("empty").textContent = "Lookup data failed to load.";
  }
}

document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => show(t.dataset.feed, true)));
document.getElementById("q").addEventListener("input", e => { state.q = e.target.value; state.sel = 0; render(); });
document.getElementById("fState").addEventListener("change", e => { state.st = e.target.value; state.sel = 0; render(); });
document.getElementById("chips").addEventListener("click", e => {
  const b = e.target.closest("[data-chip]");
  if (!b) return;
  state.chip = b.dataset.chip;
  state.sel = 0;
  render();
});
document.getElementById("reset").addEventListener("click", () => {
  const f = FEEDS[current];
  state = { q: "", st: "", chip: "all", sort: f.defaultSort[0], dir: f.defaultSort[1], sel: 0 };
  document.getElementById("q").value = "";
  document.getElementById("fState").value = "";
  render();
});
document.querySelector("#tbl thead").addEventListener("click", e => {
  const th = e.target.closest("th");
  if (!th) return;
  const c = th.dataset.col;
  if (state.sort === c) state.dir = -state.dir;
  else { state.sort = c; state.dir = 1; }
  render();
});
document.querySelector("#tbl tbody").addEventListener("click", e => {
  const tr = e.target.closest("tr");
  if (!tr) return;
  state.sel = Number(tr.dataset.i);
  render();
});
window.addEventListener("hashchange", () => {
  const k = keyFromHash();
  if (k !== current) show(k, false);
});

show(keyFromHash(), false);

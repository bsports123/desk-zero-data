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
    visible: "<p><b>Visible here:</b> company name, posted and issue dates, estimated 15-business-day response deadline, urgency tier, issuing office, subject category, recipient title where FDA listed one (recipient names are locked), city, state or country, MARCS-CMS number and the fda.gov letter.</p><p><b>Masked:</b> street address is locked. A published email is shown only as the first character plus the domain, for example j***@domain.com. The subscriber CSV has the full email.</p>",
    notes: "<p><b>Active 15-day deadline</b> is the CRITICAL_ACTIVE tier: the estimated response deadline is still ahead. FDA asks for a written response within 15 business days of the letter.</p><p><b>Has Named Exec</b> means the published letter names a recipient. <b>Has Email (Unlockable)</b> means FDA published a company email, shown here only in masked form.</p><p>This lookup includes all 82 letters posted from Nov 17 to Dec 22, 2026.</p>",
    legend: "82-letter lookup · 25-row masked sample still downloadable"
  }
};

const cache = {};
let current = "fmcsa";
let state = { q: "", st: "", chip: "all", sort: "event_date", dir: -1, sel: 0, fleet: "", size: "", office: "", cat: "", letter: "", dl: "" };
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
  out = out.filter(boardMatch);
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
  document.getElementById("fState").value = state.st;
  renderDrawer(feed, view[state.sel]);
  renderBoard();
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
  state = { q: "", st: "", chip: "all", sort: feed.defaultSort[0], dir: feed.defaultSort[1], sel: 0, fleet: "", size: "", office: "", cat: "", letter: "", dl: "" };
  document.getElementById("q").value = "";
  document.getElementById("board").hidden = true;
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
  state = { q: "", st: "", chip: "all", sort: f.defaultSort[0], dir: f.defaultSort[1], sel: 0, fleet: "", size: "", office: "", cat: "", letter: "", dl: "" };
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


/* ------------------------------------------------------------------
   Intelligence summary boards. Every figure is computed in the browser
   from the masked lookup JSON that feeds the table, so the board and the
   table always agree. Clicking a bar, chip or countdown row filters the
   table; clicking it again clears that filter.
   ------------------------------------------------------------------ */
const BOARD_KEYS = ["st", "fleet", "size", "office", "cat", "letter", "dl"];

const FLEET_BUCKETS = [
  ["pu1", "0\u20131 units", n => n <= 1],
  ["pu2", "2\u20134 units", n => n >= 2 && n <= 4],
  ["pu5", "5\u20139 units", n => n >= 5 && n <= 9],
  ["pu10", "10\u201324 units", n => n >= 10 && n <= 24],
  ["pu25", "25+ units", n => n >= 25]
];
const SIZE_BUCKETS = [
  ["s0", "Under $1M", n => n < 1e6],
  ["s1", "$1M to under $5M", n => n >= 1e6 && n < 5e6],
  ["s5", "$5M to under $25M", n => n >= 5e6 && n < 25e6],
  ["s25", "$25M and up", n => n >= 25e6]
];

function puNum(r) { const n = parseInt(r.power_units, 10); return isNaN(n) ? 0 : n; }
function fleetBucket(r) { const n = puNum(r); const b = FLEET_BUCKETS.find(x => x[2](n)); return b ? b[0] : ""; }
// Same rule as the $1M+ / $5M+ chips: offering amount, or amount sold when the offering is Indefinite.
function raiseAmount(r) {
  const off = String(r.total_offering_amount == null ? "" : r.total_offering_amount);
  const v = /^\d+(\.\d+)?$/.test(off) ? off : String(r.total_amount_sold == null ? "" : r.total_amount_sold);
  const n = Number(v);
  return /^\d+(\.\d+)?$/.test(v) && !isNaN(n) ? n : 0;
}
function sizeBucket(r) { const n = raiseAmount(r); const b = SIZE_BUCKETS.find(x => x[2](n)); return b ? b[0] : ""; }
function median(nums) {
  if (!nums.length) return null;
  const s = nums.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function pct(n, d) { return d ? Math.round(100 * n / d) + "%" : "0%"; }
function fmtUsd(n) {
  if (n == null) return "\u2014";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.0+$/, "") + "M";
  return "$" + Math.round(n).toLocaleString("en-US");
}

/* US federal business days, matching the FDA feed: weekends plus the 11 federal holidays, with observed dates. */
function isoDay(d) { return d.toISOString().slice(0, 10); }
function observed(d) {
  if (d.getUTCDay() === 6) return new Date(d.getTime() - 864e5);
  if (d.getUTCDay() === 0) return new Date(d.getTime() + 864e5);
  return d;
}
function nthWeekday(y, m, wd, n) {
  const first = new Date(Date.UTC(y, m, 1));
  const off = (wd - first.getUTCDay() + 7) % 7;
  return new Date(Date.UTC(y, m, 1 + off + 7 * (n - 1)));
}
function lastWeekday(y, m, wd) {
  const last = new Date(Date.UTC(y, m + 1, 0));
  const off = (last.getUTCDay() - wd + 7) % 7;
  return new Date(Date.UTC(y, m + 1, 0 - off));
}
const holCache = {};
function federalHolidays(y) {
  if (holCache[y]) return holCache[y];
  const set = new Set([
    isoDay(observed(new Date(Date.UTC(y, 0, 1)))),
    isoDay(nthWeekday(y, 0, 1, 3)),
    isoDay(nthWeekday(y, 1, 1, 3)),
    isoDay(lastWeekday(y, 4, 1)),
    isoDay(observed(new Date(Date.UTC(y, 5, 19)))),
    isoDay(observed(new Date(Date.UTC(y, 6, 4)))),
    isoDay(nthWeekday(y, 8, 1, 1)),
    isoDay(nthWeekday(y, 9, 1, 2)),
    isoDay(observed(new Date(Date.UTC(y, 10, 11)))),
    isoDay(nthWeekday(y, 10, 4, 4)),
    isoDay(observed(new Date(Date.UTC(y, 11, 25))))
  ]);
  holCache[y] = set;
  return set;
}
function parseIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
}
function isBusinessDay(d) {
  const y = d.getUTCFullYear();
  return d.getUTCDay() > 0 && d.getUTCDay() < 6 && !federalHolidays(y).has(isoDay(d)) && !federalHolidays(y - 1).has(isoDay(d));
}
// Business days from a to b, excluding a and including b. Negative when b is before a.
function businessDaysBetween(a, b) {
  if (!a || !b) return null;
  if (isoDay(a) === isoDay(b)) return 0;
  const sign = b > a ? 1 : -1;
  const end = sign > 0 ? b : a;
  let cur = new Date((sign > 0 ? a : b).getTime());
  let n = 0;
  while (cur < end) {
    cur = new Date(cur.getTime() + 864e5);
    if (isBusinessDay(cur)) n++;
  }
  return sign * n;
}
function todayET() {
  const s = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return parseIso(s);
}
function fmtShort(iso) {
  const d = parseIso(iso);
  if (!d) return iso || "\u2014";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
function fdaActive(r, today) {
  const d = parseIso(r.response_deadline_est);
  return !!d && d >= today;
}

function boardMatch(r) {
  if (state.st && (r[FEEDS[current].stateCol] || "") !== state.st) return false;
  if (state.fleet && fleetBucket(r) !== state.fleet) return false;
  if (state.size && sizeBucket(r) !== state.size) return false;
  if (state.office && (r.issuing_office || "") !== state.office) return false;
  if (state.cat && (r.subject_category || "") !== state.cat) return false;
  if (state.letter && String(r.marcs_cms_number) !== state.letter) return false;
  if (state.dl === "active" && !fdaActive(r, todayET())) return false;
  return true;
}

function countBy(rows, fn) {
  const m = new Map();
  rows.forEach(r => { const k = fn(r); if (k === "" || k == null) return; m.set(k, (m.get(k) || 0) + 1); });
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
}

function barRow(kind, value, label, count, max, total, pressed) {
  const w = max ? Math.max(2, Math.round(100 * count / max)) : 0;
  return '<button type="button" class="bar" data-bk="' + kind + '" data-bv="' + esc(value) + '" aria-pressed="' + (pressed ? "true" : "false") + '" title="Filter the table to ' + esc(label) + '">' +
    '<span class="bl">' + esc(label) + '</span>' +
    '<span class="bt" aria-hidden="true"><i style="width:' + w + '%"></i></span>' +
    '<span class="bv">' + count + '<small>' + pct(count, total) + '</small></span>' +
    '</button>';
}
function chipBtn(kind, value, label, count, pressed, hot) {
  return '<button type="button" class="bchip' + (hot ? " hot" : "") + '" data-bk="' + kind + '" data-bv="' + esc(value) + '" aria-pressed="' + (pressed ? "true" : "false") + '">' +
    esc(label) + '<span class="c">' + count + '</span></button>';
}
function kpi(v, label, cls) {
  return '<div><b' + (cls ? ' class="' + cls + '"' : "") + '>' + esc(v) + '</b><span>' + esc(label) + '</span></div>';
}
function shortOffice(s) {
  return String(s || "")
    .replace("Center for Drug Evaluation and Research (CDER)", "CDER (drugs)")
    .replace("Center for Devices and Radiological Health", "CDRH (devices)")
    .replace("Center for Biologics Evaluation and Research (CBER)", "CBER (biologics)")
    .replace("Center for Tobacco Products", "Tobacco Products")
    .replace("Office of Inspections and Investigations", "Inspections & Investigations")
    .replace("Division of Southwest Imports Compliance Branch", "SW Imports Compliance");
}

function stateBars(rows, col, kind, top) {
  const counts = countBy(rows, r => r[col]);
  const shown = counts.slice(0, top);
  const max = shown.length ? shown[0][1] : 0;
  return {
    html: shown.map(([s, c]) => barRow(kind, s, s, c, max, rows.length, state.st === s)).join(""),
    states: counts.length
  };
}

function renderFmcsaBoard(rows) {
  const st = stateBars(rows, "state", "st", 10);
  const active = rows.filter(r => r.flag_active_lapse).length;
  const fleet5 = rows.filter(r => r.flag_fleet5).length;
  const units = rows.map(puNum);
  const med = median(units);
  const topState = countBy(rows, r => r.state)[0];
  const buckets = FLEET_BUCKETS.map(([id, label]) => [id, label, rows.filter(r => fleetBucket(r) === id).length]);
  const bmax = Math.max.apply(null, buckets.map(b => b[2]));
  return '<div class="bh"><h3>Top states &amp; fleet-size hotspots</h3><div class="bm">' + rows.length + ' carriers &middot; ' + st.states + ' states &middot; click a bar to filter</div></div>' +
    '<div class="bgrid">' +
    '<div class="bcol"><h4>Top 10 states <span>carriers &middot; share</span></h4>' + st.html + '</div>' +
    '<div class="bcol"><h4>Fleet size <span>power units</span></h4>' +
    '<div class="bkpis">' + kpi(String(active), "Still suspended", "g") + kpi(String(fleet5), "Fleets with 5+ units") + kpi(med == null ? "\u2014" : String(med), "Median power units") + '</div>' +
    buckets.map(([id, label, c]) => barRow("fleet", id, label, c, bmax, rows.length, state.fleet === id)).join("") +
    '<p class="bnote">' + (topState ? esc(topState[0]) + ' leads with ' + topState[1] + ' of ' + rows.length + ' carriers (' + pct(topState[1], rows.length) + '). ' : '') +
    'Fleet size is the power-unit count FMCSA lists for the carrier.</p></div>' +
    '</div>';
}

function renderFormdBoard(rows) {
  const st = stateBars(rows, "state", "st", 10);
  const amounts = rows.map(raiseAmount);
  const med = median(amounts);
  const indef = rows.filter(r => !/^\d+(\.\d+)?$/.test(String(r.total_offering_amount || ""))).length;
  const m5 = rows.filter(r => r.flag_5m).length;
  const buckets = SIZE_BUCKETS.map(([id, label]) => [id, label, rows.filter(r => sizeBucket(r) === id).length]);
  const bmax = Math.max.apply(null, buckets.map(b => b[2]));
  const inds = countBy(rows, r => r.industry_group).slice(0, 3);
  return '<div class="bh"><h3>Top states &amp; offering-size breakdown</h3><div class="bm">' + rows.length + ' issuers &middot; ' + st.states + ' states &middot; click a bar to filter</div></div>' +
    '<div class="bgrid">' +
    '<div class="bcol"><h4>Top 10 states <span>issuers &middot; share</span></h4>' + st.html + '</div>' +
    '<div class="bcol"><h4>Offering size <span>raise amount</span></h4>' +
    '<div class="bkpis">' + kpi(fmtUsd(med), "Median raise", "g") + kpi(String(m5), "$5M+ offerings") + kpi(String(indef), "Indefinite offerings") + '</div>' +
    buckets.map(([id, label, c]) => barRow("size", id, label, c, bmax, rows.length, state.size === id)).join("") +
    '<p class="bnote">Raise size uses the offering amount, or the amount sold when the offering is marked Indefinite, the same rule as the $1M+ and $5M+ chips.' +
    (inds.length ? ' Largest industries: ' + inds.map(([k, c]) => esc(k) + ' (' + c + ')').join(', ') + '.' : '') + '</p></div>' +
    '</div>';
}

function renderFdaBoard(rows) {
  const today = todayET();
  const active = rows.filter(r => fdaActive(r, today)).slice().sort((a, b) =>
    String(a.response_deadline_est).localeCompare(String(b.response_deadline_est)) ||
    String(a.company_name).localeCompare(String(b.company_name)));
  const lefts = active.map(r => businessDaysBetween(today, parseIso(r.response_deadline_est)));
  const soon = lefts.filter(n => n != null && n <= 3).length;
  const offices = countBy(rows, r => r.issuing_office);
  const cats = countBy(rows, r => r.subject_category);
  const body = active.map((r, i) => {
    const left = lefts[i];
    const w = Math.max(0, Math.min(100, Math.round(100 * (left || 0) / 15)));
    const sel = state.letter === String(r.marcs_cms_number);
    return '<tr data-bk="letter" data-bv="' + esc(r.marcs_cms_number) + '" aria-selected="' + (sel ? "true" : "false") + '" tabindex="0" title="Show this letter in the table">' +
      '<td class="co">' + esc(r.company_name) + '</td>' +
      '<td class="of">' + esc(shortOffice(r.issuing_office)) + '</td>' +
      '<td class="dl">' + esc(fmtShort(r.response_deadline_est)) + '</td>' +
      '<td class="left' + (left != null && left <= 3 ? " soon" : "") + '"><span class="meter" aria-hidden="true"><i style="width:' + w + '%"></i></span><b>' + (left == null ? "\u2014" : left) + '</b> bd</td>' +
      '</tr>';
  }).join("");
  return '<div class="bh"><h3>15-business-day response countdown</h3><div class="bm">As of ' + esc(fmtShort(isoDay(today))) + ' &middot; ' + active.length + ' of ' + rows.length + ' letters still open &middot; click to filter</div></div>' +
    '<div class="bgrid fda">' +
    '<div class="bcol"><h4>Open response windows, soonest deadline first <span>business days left</span></h4>' +
    (active.length
      ? '<table class="cd"><thead><tr><th>Company</th><th class="of">Issuing office</th><th>Est. deadline</th><th style="text-align:right">Left</th></tr></thead><tbody>' + body + '</tbody></table>'
      : '<p class="bnote">No letter in this drop is still inside its estimated response window.</p>') +
    '<p class="bnote">The deadline is estimated as the letter issue date plus 15 US federal business days. FDA counts 15 working days from the date the company receives the letter. "bd" = business days left, not counting today.</p></div>' +
    '<div class="bcol">' +
    '<div class="bkpis">' + kpi(String(active.length), "Windows still open", "g") + kpi(String(soon), "3 or fewer business days left", soon ? "a" : "") + kpi(String(rows.length - active.length), "Estimated deadline passed") + '</div>' +
    '<h4>Response window</h4><div class="bchips">' + chipBtn("dl", "active", "Active 15-day deadline", active.length, state.dl === "active", true) + '</div>' +
    '<h4 class="mt">Issuing office <span>' + offices.length + '</span></h4><div class="bchips">' +
    offices.map(([o, c]) => chipBtn("office", o, shortOffice(o), c, state.office === o)).join("") + '</div>' +
    '<h4 class="mt">Violation category <span>' + cats.length + '</span></h4><div class="bchips">' +
    cats.map(([o, c]) => chipBtn("cat", o, o, c, state.cat === o)).join("") + '</div>' +
    '</div></div>';
}

function activeBoardFilters() {
  const out = [];
  if (state.st) out.push(["st", "State: " + state.st]);
  if (state.fleet) { const b = FLEET_BUCKETS.find(x => x[0] === state.fleet); out.push(["fleet", "Fleet: " + (b ? b[1] : state.fleet)]); }
  if (state.size) { const b = SIZE_BUCKETS.find(x => x[0] === state.size); out.push(["size", "Raise: " + (b ? b[1] : state.size)]); }
  if (state.dl) out.push(["dl", "Active 15-day deadline"]);
  if (state.office) out.push(["office", "Office: " + shortOffice(state.office)]);
  if (state.cat) out.push(["cat", "Category: " + state.cat]);
  if (state.letter) {
    const rows = (cache[current] && cache[current].rows) || [];
    const hit = rows.find(r => String(r.marcs_cms_number) === state.letter);
    out.push(["letter", "Letter: " + (hit ? hit.company_name : state.letter)]);
  }
  return out;
}

function renderBoard() {
  const el = document.getElementById("board");
  const pack = cache[current];
  if (!el || !pack) return;
  const rows = pack.rows;
  const body = current === "fmcsa" ? renderFmcsaBoard(rows) : current === "formd" ? renderFormdBoard(rows) : renderFdaBoard(rows);
  const act = activeBoardFilters();
  el.innerHTML = body + '<div class="bactive"><span class="lbl">Board filters</span>' +
    (act.length
      ? act.map(([k, l]) => '<button type="button" data-bclear="' + k + '" title="Clear this filter">' + esc(l) + '<span>&times;</span></button>').join("") +
        '<span>' + view.length + ' of ' + rows.length + ' records shown</span>'
      : '<span class="none">None. Click a bar, chip or row above to filter the table.</span>') +
    '</div>';
  el.hidden = false;
}

function applyBoardClick(kind, value) {
  if (!BOARD_KEYS.includes(kind)) return;
  state[kind] = state[kind] === value ? "" : value;
  state.sel = 0;
  render();
  if (kind === "letter" && state.letter) {
    const stage = document.querySelector(".stage");
    if (stage && window.matchMedia("(max-width:900px)").matches) stage.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

document.getElementById("board").addEventListener("click", e => {
  const clr = e.target.closest("[data-bclear]");
  if (clr) { state[clr.dataset.bclear] = ""; state.sel = 0; render(); return; }
  const b = e.target.closest("[data-bk]");
  if (b) applyBoardClick(b.dataset.bk, b.dataset.bv);
});
document.getElementById("board").addEventListener("keydown", e => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const tr = e.target.closest("tr[data-bk]");
  if (!tr) return;
  e.preventDefault();
  applyBoardClick(tr.dataset.bk, tr.dataset.bv);
});

show(keyFromHash(), false);

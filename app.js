const FEEDS = {
  fmcsa: {
    file: "fmcsa_sample_25_anonymized.csv",
    title: "FMCSA Insurance-Lapse & Authority-Suspension Feed",
    desc: "Motor carriers whose FMCSA operating authority was suspended or inactivated because their insurance was cancelled. Built for commercial trucking insurance agencies, freight factoring companies and DOT compliance consultants.",
    src: "Source: FMCSA public records<br>Cadence: daily CSV",
    stats: [
      ["678", "Carriers suspended for insurance cancellation, last 7 days", false],
      ["3,252", "Same, last 30 days", false],
      ["99.6%", "7-day rows with a phone number on file", true],
      ["97%", "TERM/REPL renewal noise filtered out", true]
    ],
    catLabel: "Reason",
    catCol: "event_reason",
    catShort: v => v.startsWith("Involuntary") ? "Involuntary suspension" : v.startsWith("Inactivated") ? "Inactivated, 35-day period elapsed" : v,
    numeric: ["power_units"],
    dates: ["event_date", "latest_status_date", "last_bipd_cancel_effective"],
    wrap: ["event_reason", "authority_type"],
    defaultSort: ["event_date", -1],
    legendRight: "20 sample columns, 22 subscriber columns",
    schemaCount: "22 columns",
    schema: [
      ["event_date","Date of the insurance-lapse suspension or inactivation","open"],
      ["docket","MC docket number","mask"],
      ["usdot","USDOT number","mask"],
      ["legal_name","Carrier legal name","mask"],
      ["dba_name","Doing-business-as name, if any","mask"],
      ["state","Carrier state","open"],
      ["city","Carrier city","mask"],
      ["zip","ZIP code","mask"],
      ["phone","Phone number on file","mask"],
      ["email","Email on file","mask"],
      ["officer","Company officer on file","mask"],
      ["power_units","Power units (fleet size)","open"],
      ["authority_type","Authority type","open"],
      ["event_reason","Reason recorded for the suspension event","open"],
      ["status_at_event","Authority status at the event","sub"],
      ["latest_status","Current authority status","open"],
      ["latest_reason","Current status reason","sub"],
      ["latest_status_date","Date of the current status","open"],
      ["reinstated_since_event","Whether authority was reinstated after the event","open"],
      ["last_bipd_insurer","Last BIPD liability insurer on file","open"],
      ["last_bipd_cancel_effective","Effective date of that insurer cancellation","open"],
      ["last_bipd_filing_reason","Filing reason on the last BIPD record (CANCEL or TERM/REPL)","open"]
    ],
    notes: `<p><b>The 97% renewal trap.</b> Treating upcoming or recent insurance cancellation dates as "about to lapse" leads mostly finds routine TERM/REPL renewals, where one policy ends and a replacement is filed.</p>
      <table>
        <tr><td>Past BIPD cancellations dated Nov 1 to Dec 10, 2026, filed as TERM/REPL, later followed by an insurance suspension</td><td class="r">about 3%</td></tr>
        <tr><td>CANCEL filings on previously active carriers, later followed by a suspension</td><td class="r">about 87%</td></tr>
      </table>
      <p style="margin-top:12px">This feed starts from carriers whose authority was actually suspended or inactivated for an insurance cancellation, which removes that renewal noise.</p>
      <table>
        <tr><td>Last 7 days (Dec 19 to 26): still inactive</td><td class="r">625 of 678</td></tr>
        <tr><td>Last 7 days: with email</td><td class="r">678 of 678</td></tr>
        <tr><td>Last 7 days: with last liability insurer</td><td class="r">401 of 678</td></tr>
        <tr><td>Last 30 days (Nov 26 to Dec 26): still inactive</td><td class="r">2,446 of 3,252</td></tr>
      </table>
      <p style="margin-top:12px">Top states, last 7 days: TX 85, CA 82, FL 45, PA 43, IL 35, GA 35.</p>`,
    ctaTitle: "Get the full, unmasked daily files",
    ctaText: "Each daily drop includes the 7-day and 30-day insurance-lapse lists with names, phone numbers, emails and officer names unmasked.",
    store: "https://whop.com/desk-zero/trucking-insurance-lapse-feed/",
    weekly: ["https://whop.com/checkout/plan_luEyHWTuFsqm6", "Weekly $29"],
    monthly: ["https://whop.com/checkout/plan_IdKvgs95EdhFE", "Monthly $89"],
    repo: "https://github.com/bsports123/fmcsa-trucking-insurance-lapse-feed"
  },
  formd: {
    file: "form_d_sample_25_anonymized.csv",
    title: "SEC Form D Capital-Raise Lead Feed",
    desc: "Operating companies that filed a new Form D with the SEC, with pooled funds, amendments and repeat filings removed. Built for B2B sales teams, recruiters, commercial banks, law firms and agencies that reach companies soon after they raise private capital.",
    src: "Source: SEC EDGAR Form D<br>Cadence: weekday CSV",
    stats: [
      ["195", "Operating-company raises kept, last 7 days", false],
      ["1,036", "Same, last 30 days", false],
      ["79%", "Pooled-fund and amendment noise stripped, last 7 days", true],
      ["100%", "With issuer phone and a named executive or director", true]
    ],
    catLabel: "Industry",
    catCol: "industry_group",
    catShort: v => v,
    numeric: ["year_incorporated","total_offering_amount","total_amount_sold","total_remaining","investors_count","minimum_investment","related_persons_count","filings_by_issuer_in_window"],
    money: ["total_offering_amount","total_amount_sold","total_remaining","minimum_investment"],
    dates: ["filing_date","date_of_first_sale"],
    wrap: ["securities_offered","related_persons","exec_title","signer_title"],
    defaultSort: ["filing_date", -1],
    legendRight: "33 sample columns, 33 subscriber columns",
    schemaCount: "33 columns",
    schema: [
      ["filing_date","Date the Form D was filed on EDGAR","open"],
      ["issuer_name","Company name","mask"],
      ["cik","SEC CIK number","mask"],
      ["accession_number","EDGAR accession number","mask"],
      ["entity_type","Corporation, LLC, LP, etc.","open"],
      ["year_incorporated","Year of incorporation, if reported","open"],
      ["industry_group","Industry group selected on the filing","open"],
      ["revenue_range","Revenue range, if disclosed","open"],
      ["street","Issuer street address","mask"],
      ["city","Issuer city","mask"],
      ["state","Issuer state or country code","open"],
      ["zip","ZIP code","mask"],
      ["phone","Issuer phone number","mask"],
      ["total_offering_amount","Total offering amount (or Indefinite)","open"],
      ["total_amount_sold","Amount sold so far","open"],
      ["total_remaining","Amount remaining","open"],
      ["investors_count","Number of investors already in","open"],
      ["minimum_investment","Minimum investment accepted","open"],
      ["securities_offered","Equity, debt, SAFE, option, etc.","open"],
      ["equity_offered","Whether equity was offered","open"],
      ["date_of_first_sale","Date of first sale, if a sale has occurred","open"],
      ["first_sale_yet_to_occur","Whether the first sale is yet to occur","open"],
      ["federal_exemptions","Exemptions claimed (for example 06b)","open"],
      ["exec_name","Executive officer, or director if none listed","mask"],
      ["exec_title","That person's title or clarification","open"],
      ["exec_relationships","Relationships checked on the filing","open"],
      ["related_persons_count","Number of named related persons","open"],
      ["related_persons","All named related persons with titles","mask"],
      ["signer_name","Person who signed the filing","mask"],
      ["signer_title","Signer's title","open"],
      ["sales_compensation_recipients","Placement agents or brokers, if listed","mask"],
      ["filings_by_issuer_in_window","New filings by this issuer in the window","open"],
      ["filing_url","Link to the filing on SEC EDGAR","mask"]
    ],
    notes: `<p><b>Why most raw Form D filings are noise for outreach.</b> A raw download is mostly not a list of companies that just raised money. Last 7 days (Dec 19 to 26, 2026):</p>
      <table>
        <tr><td>Form D and D/A filings on EDGAR</td><td class="r">930</td></tr>
        <tr><td>D/A amendments (updates or renewals of offerings already announced)</td><td class="r">-282</td></tr>
        <tr><td>New filings by pooled investment funds</td><td class="r">-380</td></tr>
        <tr><td>Other fund-style vehicles (3(c) exclusions, "Investing", SPV / fund / REIT-style names, manager-only related persons)</td><td class="r">-65</td></tr>
        <tr><td>Repeat new filings by the same issuer in the window</td><td class="r">-8</td></tr>
        <tr class="total"><td>Operating-company raises kept</td><td class="r">195</td></tr>
      </table>
      <p style="margin-top:12px">Removed: 735 of 930 (79%). Over the last 30 days, 4,234 of 5,270 filings (80.3%) were removed the same way.</p>
      <table>
        <tr><td>Last 7 days: already reporting money raised</td><td class="r">165 of 195</td></tr>
        <tr><td>Last 7 days: median amount sold</td><td class="r">$385,000</td></tr>
        <tr><td>Last 30 days: median amount sold</td><td class="r">$525,000</td></tr>
      </table>
      <p style="margin-top:12px">Top industries, last 7 days: Other Technology 66, Other 31, Biotechnology 12, Other Health Care 11, Manufacturing 11. Form D does not include email addresses.</p>`,
    ctaTitle: "Get the full, unmasked weekday files",
    ctaText: "Each weekday drop includes the 7-day and 30-day operating-company lists with company names, addresses, phone numbers, executive names and EDGAR links unmasked.",
    store: "https://whop.com/desk-zero/sec-form-d-capital-raise-feed/",
    weekly: ["https://whop.com/checkout/plan_8At5j5VFkQ8FU", "Weekly $39"],
    monthly: ["https://whop.com/checkout/plan_6MgigUlxMjYmd", "Monthly $99"],
    repo: "https://github.com/bsports123/sec-form-d-capital-raise-feed"
  },
  fda: {
    file: "fda_warning_letters_sample_25_masked.csv",
    title: "FDA Warning Letters Compliance Lead Feed",
    desc: "Companies that received an FDA warning letter, with the estimated 15-business-day response deadline, urgency tier, issuing office, violation category, and the recipient, email and address published on the letter. Built for FDA compliance consultants, regulatory attorneys, cGMP and QMS vendors, pharma, device and supplement quality firms, and food-safety firms.",
    src: "Source: FDA warning letters (fda.gov)<br>Cadence: weekday CSV",
    stats: [
      ["82", "Warning letters posted Nov 17 to Dec 22, 2026", false],
      ["14", "CRITICAL_ACTIVE: estimated response deadline still open", false],
      ["51%", "Rows naming the recipient (42 of 82)", true],
      ["79%", "Rows with the company address (65 of 82)", true]
    ],
    stateCol: "state_or_country",
    stateLabel: "State / country",
    catLabel: "Issuing office",
    catCol: "issuing_office",
    catShort: v => v.replace("Center for Drug Evaluation and Research (CDER)", "CDER").replace("Center for Devices and Radiological Health", "CDRH").replace("Center for Biologics Evaluation and Research (CBER)", "CBER").replace("Center for Veterinary Medicine", "CVM").replace("Office of Inspections and Investigations", "Inspections & Investigations").replace("Division of Southwest Imports Compliance Branch", "Southwest Imports"),
    numeric: [],
    dates: ["posted_date", "letter_issue_date", "response_deadline_est"],
    wrap: ["subject_category", "company_name", "recipient_title"],
    link: ["letter_url"],
    defaultSort: ["posted_date", -1],
    legendRight: "15 sample columns, 15 subscriber columns",
    schemaCount: "15 columns",
    schema: [
      ["posted_date", "Date FDA posted the letter", "open"],
      ["letter_issue_date", "Date on the letter", "open"],
      ["response_deadline_est", "Letter issue date + 15 US business days", "open"],
      ["urgency_tier", "CRITICAL_ACTIVE, RECENT_30D, or DEADLINE_PASSED", "open"],
      ["company_name", "Company named on the letter", "open"],
      ["issuing_office", "FDA office that issued the letter", "open"],
      ["subject_category", "FDA subject and violation tags", "open"],
      ["recipient_name", "Named recipient, such as the CEO, President or Owner, when present", "open"],
      ["recipient_title", "That person's title, when present", "open"],
      ["company_email", "Company email published on the letter, when present", "mask"],
      ["company_address", "Company mailing address from the recipient block", "mask"],
      ["city", "City", "open"],
      ["state_or_country", "US state, or region and country for foreign firms", "open"],
      ["marcs_cms_number", "FDA MARCS-CMS / CMS case number", "open"],
      ["letter_url", "Link to the official letter on fda.gov", "open"]
    ],
    notes: `<p><b>Why timing matters.</b> FDA warning letters usually ask for a written response within 15 working days. The feed estimates that deadline as the letter issue date plus 15 US business days, skipping weekends and federal holidays, and flags letters whose estimated deadline is still open as CRITICAL_ACTIVE.</p>
      <table>
        <tr><td>Drop #1 (Dec 27, 2026): letters posted Nov 17 to Dec 22, 2026</td><td class="r">82</td></tr>
        <tr><td>CRITICAL_ACTIVE: estimated deadline still open</td><td class="r">14</td></tr>
        <tr><td>RECENT_30D: posted in the last 30 days, estimated deadline passed</td><td class="r">54</td></tr>
        <tr><td>DEADLINE_PASSED: posted more than 30 days ago</td><td class="r">14</td></tr>
      </table>
      <table>
        <tr><td>Named recipient</td><td class="r">42 of 82 (51.2%)</td></tr>
        <tr><td>Recipient title given</td><td class="r">39 of 82 (47.6%)</td></tr>
        <tr><td>Company email published on the letter</td><td class="r">17 of 82 (20.7%)</td></tr>
        <tr><td>Company address published on the letter</td><td class="r">65 of 82 (79.3%)</td></tr>
      </table>
      <p style="margin-top:12px">Issuing offices: CDER 46, Center for Tobacco Products 14, Human Foods Program 9, Inspections and Investigations 7, CDRH 3, other 3. FDA redacts some contact details on published letters, and many online-seller and tobacco letters name no individual, so blanks are blanks in the source. In this sample, company_email keeps only its first letter and domain, and company_address is replaced with [MASKED - INCLUDED IN PAID FEED].</p>`,
    ctaTitle: "Get the full, unmasked weekday files",
    ctaText: "Each weekday drop lists the warning letters FDA posted in the rolling window, with company emails and street addresses unmasked wherever FDA published them.",
    store: "https://whop.com/desk-zero/fda-warning-letters-compliance-lead-feed/",
    weekly: ["https://whop.com/checkout/plan_NaQMX3TgpnEff", "Weekly $29"],
    monthly: ["https://whop.com/checkout/plan_U4aWuM517Vnkx", "Monthly $99"],
    repo: "https://github.com/bsports123/fda-warning-letters-lead-feed"
  }
};

function parseCSV(text) {
  const rows = []; let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i+1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i+1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift();
  return rows.map(r => { const o = {}; head.forEach((h, i) => o[h] = r[i] ?? ""); o.__cols = head; return o; }).map((o, idx) => { o.__i = idx; return o; });
}

const cache = {};
let current = null, state = { q: "", st: "", cat: "", sort: null, dir: 1 };

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function maskHTML(v) { return esc(v).replace(/\*+/g, m => '<span class="star">' + m + '</span>'); }
function fmtMoney(v) { const n = Number(v); return v !== "" && Number.isFinite(n) ? "$" + n.toLocaleString("en-US") : v; }

async function loadFeed(key) {
  if (!cache[key]) {
    const res = await fetch(FEEDS[key].file, { cache: "no-cache" });
    if (!res.ok) throw new Error("Could not load " + FEEDS[key].file);
    cache[key] = parseCSV(await res.text());
  }
  return cache[key];
}

function fillSelect(sel, values, allLabel) {
  sel.innerHTML = '<option value="">' + esc(allLabel) + "</option>" + values.map(v => '<option value="' + esc(v[0]) + '">' + esc(v[1]) + " (" + v[2] + ")</option>").join("");
}

async function show(key, push) {
  const f = FEEDS[key];
  current = key;
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", t.dataset.feed === key ? "true" : "false"));
  if (push) history.replaceState(null, "", key === "formd" ? "#form-d" : key === "fda" ? "#fda-warning-letters" : "#fmcsa");
  document.title = (key === "formd" ? "SEC Form D Capital-Raise Sample" : key === "fda" ? "FDA Warning Letters Sample" : "FMCSA Insurance-Lapse Sample") + " | Desk Zero Data";
  document.getElementById("feedTitle").textContent = f.title;
  document.getElementById("feedDesc").textContent = f.desc;
  document.getElementById("feedSrc").innerHTML = f.src;
  document.getElementById("stats").innerHTML = f.stats.map(s => '<div class="stat"><div class="v' + (s[2] ? " g" : "") + '">' + esc(s[0]) + '</div><div class="l">' + esc(s[1]) + "</div></div>").join("");
  document.getElementById("fCatLabel").textContent = f.catLabel;
  document.getElementById("legendRight").textContent = f.legendRight;
  document.getElementById("schemaCount").textContent = f.schemaCount;
  document.getElementById("schema").innerHTML = f.schema.map((c, i) => {
    const label = c[2] === "mask" ? "Masked in sample" : c[2] === "sub" ? "Subscriber files only" : "Shown in sample";
    return '<tr><td class="i">' + (i + 1) + '</td><td class="c">' + esc(c[0]) + '</td><td class="m">' + esc(c[1]) + '</td><td class="s ' + c[2] + '">' + label + "</td></tr>";
  }).join("");
  document.getElementById("notes").innerHTML = f.notes;
  document.getElementById("ctaTitle").textContent = f.ctaTitle;
  document.getElementById("ctaText").textContent = f.ctaText;
  document.getElementById("ctaActs").innerHTML =
    '<a class="primary" href="' + f.store + '">View on Whop</a>' +
    '<a class="secondary" href="' + f.weekly[0] + '">' + f.weekly[1] + "</a>" +
    '<a class="secondary" href="' + f.monthly[0] + '">' + f.monthly[1] + "</a>" +
    '<a class="secondary" href="' + f.repo + '">Sample on GitHub</a>';
  const dl = document.getElementById("dl"); dl.href = f.file; dl.setAttribute("download", f.file);

  let rows;
  try { rows = await loadFeed(key); }
  catch (e) { const em = document.getElementById("empty"); em.hidden = false; em.textContent = "The sample file could not be loaded. It is also available in the GitHub repo linked below."; return; }
  if (current !== key) return;

  const count = col => { const m = new Map(); rows.forEach(r => { const v = r[col]; if (v !== "") m.set(v, (m.get(v) || 0) + 1); }); return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])); };
  const stCol = f.stateCol || "state";
  const stLabel = document.querySelector('label[for="fState"]'); if (stLabel) stLabel.textContent = f.stateLabel || "State";
  fillSelect(document.getElementById("fState"), count(stCol).map(([v, n]) => [v, v, n]), f.stateCol ? "All" : "All states");
  fillSelect(document.getElementById("fCat"), count(f.catCol).map(([v, n]) => [v, f.catShort(v), n]), "All");
  state = { q: "", st: "", cat: "", sort: f.defaultSort[0], dir: f.defaultSort[1] };
  document.getElementById("q").value = "";
  render();
}

function render() {
  const f = FEEDS[current];
  const rows = cache[current] || [];
  const cols = rows.length ? rows[0].__cols : [];
  const maskedCols = new Set(cols.filter(c => rows.some(r => r[c].includes("*") || r[c].includes("[MASKED"))));
  const q = state.q.trim().toLowerCase();
  let view = rows.filter(r =>
    (!state.st || r[f.stateCol || "state"] === state.st) &&
    (!state.cat || r[f.catCol] === state.cat) &&
    (!q || cols.some(c => r[c].toLowerCase().includes(q)))
  );
  const s = state.sort;
  if (s) {
    const isNum = (f.numeric || []).includes(s);
    view = view.slice().sort((a, b) => {
      const x = a[s], y = b[s];
      if (x === "" && y !== "") return 1;
      if (y === "" && x !== "") return -1;
      let c;
      if (isNum) c = (parseFloat(x) || 0) - (parseFloat(y) || 0);
      else c = x.localeCompare(y, "en", { numeric: true, sensitivity: "base" });
      return c !== 0 ? c * state.dir : a.__i - b.__i;
    });
  }
  document.querySelector("#tbl thead").innerHTML = "<tr>" + cols.map(c => {
    const num = (f.numeric || []).includes(c);
    const arrow = s === c ? (state.dir === 1 ? "&#9650;" : "&#9660;") : "";
    return '<th data-col="' + esc(c) + '" class="' + (num ? "num " : "") + (maskedCols.has(c) ? "masked" : "") + '" title="Sort by ' + esc(c) + '">' + esc(c) + '<span class="ar">' + arrow + "</span></th>";
  }).join("") + "</tr>";
  const money = new Set(f.money || []);
  document.querySelector("#tbl tbody").innerHTML = view.map(r => "<tr>" + cols.map(c => {
    const v = r[c];
    const num = (f.numeric || []).includes(c);
    const cls = [num ? "num" : "", maskedCols.has(c) ? "mask" : "", (f.wrap || []).includes(c) ? "wrap" : "", (f.dates || []).includes(c) ? "dim" : ""].filter(Boolean).join(" ");
    const txt = v === "" ? '<span style="color:#4B5563">&mdash;</span>' : money.has(c) ? esc(fmtMoney(v)) : (f.link || []).includes(c) && /^https:\/\/www\.fda\.gov\//.test(v) ? '<a href="' + esc(v) + '" target="_blank" rel="noopener">fda.gov letter</a>' : maskHTML(v);
    return '<td class="' + cls + '">' + txt + "</td>";
  }).join("") + "</tr>").join("");
  document.getElementById("empty").hidden = view.length !== 0;
  document.getElementById("count").textContent = view.length + " of " + rows.length + " sample rows";
}

document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => show(t.dataset.feed, true)));
document.getElementById("q").addEventListener("input", e => { state.q = e.target.value; render(); });
document.getElementById("fState").addEventListener("change", e => { state.st = e.target.value; render(); });
document.getElementById("fCat").addEventListener("change", e => { state.cat = e.target.value; render(); });
document.getElementById("reset").addEventListener("click", () => {
  const f = FEEDS[current];
  state = { q: "", st: "", cat: "", sort: f.defaultSort[0], dir: f.defaultSort[1] };
  document.getElementById("q").value = ""; document.getElementById("fState").value = ""; document.getElementById("fCat").value = "";
  render();
});
document.querySelector("#tbl thead").addEventListener("click", e => {
  const th = e.target.closest("th"); if (!th) return;
  const c = th.dataset.col;
  if (state.sort === c) state.dir = -state.dir; else { state.sort = c; state.dir = 1; }
  render();
});
function keyFromHash() {
  return location.hash === "#form-d" ? "formd" : location.hash === "#fda-warning-letters" ? "fda" : "fmcsa";
}
window.addEventListener("hashchange", () => {
  const k = keyFromHash();
  if (k !== current) show(k, false);
});

show(keyFromHash(), false);

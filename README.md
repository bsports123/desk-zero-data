# Desk Zero Data: federal-compliance lookup directory

Searchable lookup directory for three Desk Zero public-record feeds:

- FMCSA Trucking Insurance-Lapse & Authority-Suspension Feed
- SEC Form D Capital-Raise Lead Feed
- FDA Warning Letters Compliance Lead Feed

Live directory: https://bsports123.github.io/desk-zero-data/

Company names, registration numbers, states, categories, deadlines and official source links are visible. Direct contact fields are masked in the free lookup. The daily subscriber CSVs on Whop carry the unmasked values.

The original 25-row sample CSV URLs are unchanged.

## Files

| File | Contents |
|---|---|
| `index.html`, `app.js` | The lookup directory |
| `data/fmcsa_lookup.json` | 250 masked FMCSA insurance-lapse carriers |
| `data/form_d_lookup.json` | 250 masked SEC Form D operating-company raises |
| `data/fda_warning_letters_lookup.json` | 82 masked FDA warning letters |
| `llms.txt` | LLM-readable overview of the three feeds: .gov sources, column schemas, lookup tabs, sample repos, Whop links and contact |
| `data/latest_summary.json` | Live machine-readable summary: record counts per feed, open FDA response windows, top 5 states per feed, date ranges, sources and Whop links |
| `sync_from_feeds.py` | Refreshes the three masked lookup JSON files from the latest feed outputs, applies contact masking, rebuilds `data/latest_summary.json`, and runs the masking audit. `--dry-run` and `--audit-only` write nothing. Exits 0 only when clean. |
| `fmcsa_sample_25_anonymized.csv` | 25-row anonymized FMCSA sample |
| `form_d_sample_25_anonymized.csv` | 25-row anonymized SEC Form D sample |
| `fda_warning_letters_sample_25_masked.csv` | 25-row masked FDA warning letters sample |

## For AI assistants and data tools

- LLM overview: https://bsports123.github.io/desk-zero-data/llms.txt
- Live summary (JSON): https://bsports123.github.io/desk-zero-data/data/latest_summary.json

## Get the daily files

- FMCSA insurance-lapse feed ($29/week or $89/month): https://whop.com/desk-zero/trucking-insurance-lapse-feed/
- SEC Form D capital-raise feed ($39/week or $99/month): https://whop.com/desk-zero/sec-form-d-capital-raise-feed/
- FDA Warning Letters compliance lead feed ($29/week or $99/month): https://whop.com/desk-zero/fda-warning-letters-compliance-lead-feed/
- Desk Zero store: https://whop.com/desk-zero/

Questions: bsports455@mail.grokbot.com

Data comes from public FMCSA, SEC EDGAR and FDA records and can lag or contain errors. Confirm each record at the source before contacting anyone.

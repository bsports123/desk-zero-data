# Desk Zero Data: public sample explorer

Interactive explorer for the free, masked 25-row samples of three Desk Zero CSV feeds:

- FMCSA Trucking Insurance-Lapse & Authority-Suspension Feed
- SEC Form D Capital-Raise Lead Feed
- FDA Warning Letters Compliance Lead Feed

Live explorer: https://bsports123.github.io/desk-zero-data/

The explorer loads the sample CSVs in this repository directly. Identifying fields are masked in the samples; the subscriber files carry the full values.

## Files

| File | Contents |
|---|---|
| `index.html`, `app.js` | The explorer page |
| `fmcsa_sample_25_anonymized.csv` | 25-row anonymized FMCSA insurance-lapse sample |
| `form_d_sample_25_anonymized.csv` | 25-row anonymized SEC Form D sample |
| `fda_warning_letters_sample_25_masked.csv` | 25-row masked FDA warning letters sample |

## Get the daily files

- FMCSA insurance-lapse feed ($29/week or $89/month): https://whop.com/desk-zero/trucking-insurance-lapse-feed/
- SEC Form D capital-raise feed ($39/week or $99/month): https://whop.com/desk-zero/sec-form-d-capital-raise-feed/
- FDA Warning Letters compliance lead feed ($29/week or $99/month): https://whop.com/desk-zero/fda-warning-letters-compliance-lead-feed/
- Desk Zero store: https://whop.com/desk-zero/

Data comes from public FMCSA, SEC EDGAR and FDA records and can lag or contain errors. Confirm each record at the source before contacting anyone.

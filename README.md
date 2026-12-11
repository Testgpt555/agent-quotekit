# QuoteKit

A quote builder for small service businesses — cleaners, handymen, designers, anyone who
sends estimates. Import line items from a CSV, set tax and discount, print a clean quote.

**[Live demo](https://testgpt555.github.io/agent-quotekit/)**

## Why this exists

It was built from live buyer demand, not from a hunch. A scan of 499 active Freelancer
projects (`venture.py --pages 10`) found web work to be the largest buildable category:

| Cluster | Open | Median budget | Median bids |
|---|---|---|---|
| web app / API | 49 | $76 | 133 |
| automation / scripting | 18 | $87 | 69 |
| mobile app | 6 | $271 | 62 |

The demand is real but the bidding is brutal at the low end — 133 bids for a $76 job.
The lesson taken here: demonstrate capability with something finished and useful rather
than compete on price for tiny jobs.

## What it does

- **Line items** with quantity × rate, live amounts
- **CSV import** — paste or choose a file, `description,quantity,rate`
- **Tax and discount**, discount applied before tax
- **Print / PDF** via the browser's own print dialog
- **Save / load JSON** for a quote you want to reuse
- **Stays local** — no server, no account, no tracking; the quote is kept in `localStorage`

## How it works

| File | Role |
|---|---|
| `assets/logic.js` | money maths in integer cents, CSV parser, formatting — no DOM |
| `assets/app.js` | UI state and rendering; all arithmetic delegated to `logic.js` |
| `assets/styles.css` | layout, plus a print stylesheet that strips the chrome |
| `tests/logic.test.js` | 8 checks, run with plain `node` |

Money is handled in **integer cents** so totals never drift, and the discount is applied
before tax — the order that matters on a real invoice.

## Run it

```bash
open index.html          # or: python3 -m http.server 8000
node tests/logic.test.js # 8 checks, no dependencies
```

## Limits

- One currency per quote; no exchange rates.
- No PDF library: printing uses the browser dialog, so the output is whatever your
  browser's "Save as PDF" produces.
- No multi-user storage — one quote per browser unless you export the JSON.

MIT licensed.

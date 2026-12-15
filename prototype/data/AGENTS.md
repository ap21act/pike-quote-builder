# Demo data

## Overview

These JSON files are the whole "database" of the prototype: what exists, what it costs, the customers and the demo quotes. `lib/data.ts` loads them as the seed state; changes made in the app are saved in the browser, not here.

## Key files

| File | Owns |
|---|---|
| `catalogue.json` | Fabric types, book formats and page layouts, swatch shapes, shipping zones, end uses, non working days |
| `price-lists.json` | Versioned price lists: rates, costs per fabric type, format, shape and zone, lead time bands, rules. Today: `pl-2026` retired, `pl-2027` live, `pl-2027-spring` draft |
| `customers.json` | Customers, each with their own fabrics, colours and delivery addresses |
| `quotes.json` | Demo quotes in every status; sent ones carry `lockedSnapshot` |
| `settings.json` | The demo's fixed today (`2026-12-14`), the current user, quote validity days |
| `users.json` | Jane Smith (designer), Sam Patel and Alex Morgan (admins) |
| `bank-holidays-england-and-wales.json` | A copy of the GOV.UK list for 2026 and 2027 |

## Conventions

- Ids are readable and prefixed: `c-acme`, `pl-2027`, `q-2027-0001-r1` (quote number plus revision). Keep new ids unique; a unit test checks.
- A quote only uses its own customer's colours and delivery addresses; a unit test checks this too.
- Every person, email, phone number and address is made up.
- The figures match `docs/pricing-model.md` and the ERD examples in `docs/diagrams/erd.dbml`. Change them together.

## Gotchas

- After any change to these files, run `npm run data:freeze`. It saves each sent quote's breakdown again, as the app does at send; the tests fail until the saved copies match the engine.
- `q-2027-0001-r1` is the worked example (PQ-2027-0001, a draft, £10,712.69). Changing its inputs, the `pl-2027` rates or the December closed days moves the anchor figure.
- A live price list is read only in the app. Editing a live list here is possible, but it changes history for every quote priced with it.

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._

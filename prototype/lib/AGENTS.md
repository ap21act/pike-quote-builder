# Engine, store and types

## Overview

`engine/` turns a quote plus the data into a full price breakdown, following `docs/pricing-model.md` line by line. `pike-store.tsx` holds the app state in React, saves it in the browser and owns every action (send, accept, approve and so on). `pike-types.ts` is the one shape for all of it.

## Key files

| File | Owns |
|---|---|
| `engine/price-quote.ts` | `priceQuote` (the whole formula) and `priceForQuote` (saved copy once sent, else a fresh price) |
| `engine/rules.ts` | Rule measures and operators; the only part of a rule that lives in code |
| `engine/price-lists.ts` | Which live list applies on a date, list status, missing costs |
| `engine/layout.ts`, `fabric.ts`, `dates.ts` | Page fit, fabric metres, working days and bank holidays |
| `engine/overrides.ts` | Prices typed over the engine's figures, and their log |
| `pike-store.tsx` | State, browser saving, every action and its permission check |
| `data.ts` | Loads `data/*.json` as the seed state |
| `excel-json.ts` | Spreadsheet import and export |

## Conventions

- Engine functions are pure and take everything as arguments (`PriceQuoteInput`): no imports from the store or React, no clock. The pricing date is passed in.
- A missing cost throws `PricingError` with a message an admin can act on; `priceQuote` turns it into a blocker, never a crash.
- Round money only with `roundPenny` and show it only with `formatMoney`.
- A new rule over an existing measure is data. A new measure means adding it to `RuleMeasure` in `pike-types.ts`, `RULE_MEASURES` in `engine/rules.ts`, and the measures `priceQuote` builds.
- Store actions read the latest state from `stateRef`, check the role themselves, and return an `ActionResult` (`ok` plus a message for the user).
- Comments explain the why in plain words, as the existing ones do.

## Gotchas

- Saved state is stored under `STORAGE_KEY` (`pike-quote-builder-state-v2`) and only loosely checked (`isValidState`). If you change the shape of `PikeAppState` or `Quote`, bump the key or migrate old saved data, or browsers with old data will break.
- `priceForQuote` returns the saved `lockedSnapshot` for any quote that is not a draft. Engine changes never reach sent quotes; that is intended.
- The engine prices one item today (`Quote` holds the item fields directly). The pricing model and ERD already describe several items per quote.
- The 61 unit tests pin exact figures. If a change moves one, check it by hand against `docs/pricing-model.md` before updating the expected value.

## Agent skills

- [vitest](../../.claude/skills/vitest/): `antfu/skills`, for the engine's unit tests

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._

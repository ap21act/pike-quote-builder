# Pike Quote Builder (prototype)

A working prototype of the quoting tool: a designer configures a fabric sample book order and
the app prices it from the price list, checks it against the rules and produces the quote.

It is a Next.js app that runs in the browser. There is no database: all the data and rules are
JSON files in [`data/`](data/), and the pricing engine in [`lib/engine/`](lib/engine/) is plain
TypeScript that reads them.

## Run it

Needs Node.js 24 (the live demo on Vercel runs Node 24.x too).

```bash
npm install
npm run dev          # http://localhost:3000
```

The demo's "today" is fixed at 14 Dec 2026 (in `data/settings.json`), so the worked example in
[`docs/pricing-model.md`](../docs/pricing-model.md) always comes to £10,712.69. Open quote
PQ-2027-0001 to see it.

Changes you make are saved in your browser (localStorage). **Reset demo data**, at the bottom of
the menu, throws them away and reloads the JSON files. Switch user there too: Jane Smith is a
designer; Sam Patel and Alex Morgan are admins, and only admins can change prices, rules and the
catalogue.

## Test it

```bash
npm test             # unit tests of the pricing engine (Vitest)
npm run test:e2e     # browser tests of the Configure quote screen (Playwright)
npm run typecheck
npm run lint
```

Before the first browser test run: `npx playwright install --only-shell chromium`.

- **Unit tests** ([`tests/unit/`](tests/unit/)) check the worked example line by line (£10,712.69,
  12 working days, Priority +10%, 18.5 m of fabric per colour), the page-fit table, every rule,
  each edge case in section 4 of the pricing model, which price list applies on which date,
  prices changed by hand and their log, and that the seed data is consistent.
- **Browser tests** ([`tests/e2e/`](tests/e2e/)) drive the Configure quote screen: open the worked
  example, make a small order, pick a date too soon, choose swatches that don't fit, add a fabric
  Pike supplies, change a price by hand and undo it, and send the quote.

## Where things live

| Path | What it holds |
|------|---------------|
| `data/catalogue.json` | What exists: fabric types, book formats and their page layouts, swatch shapes, shipping zones, end uses, non-working days |
| `data/price-lists.json` | What it costs, by version: rates, costs per fabric type, format, shape and zone, lead-time bands, and the rules |
| `data/customers.json` | Customers, each with their own fabrics, colours and delivery addresses |
| `data/quotes.json` | The demo quotes; a sent quote keeps the price breakdown saved when it was sent |
| `data/users.json`, `data/settings.json` | Demo users, today's date, how long a quote is valid |
| `data/bank-holidays-england-and-wales.json` | A copy of the GOV.UK bank holiday list for 2026 and 2027 |
| `lib/engine/` | The pricing engine: pure functions, no prices of its own |
| `lib/pike-store.tsx` | Loads the data, saves changes in the browser, and the actions (send, approve, …) |
| `app/` | The screens |
| `scripts/freeze-seed-quotes.ts` | Re-saves the breakdown of the sent demo quotes after the data changes (`npm run data:freeze`) |

## How the data and rules stay out of the screens

- **No price is written in the code.** Every rate, cost, band and rule is a row in
  `data/price-lists.json`. Change a number there (or in a draft price list in the app) and the
  price changes; no code changes.
- **Rules are data.** Each rule says what to measure, how to compare it, the limit, and what to do:
  warn, block, or adjust the price by a percentage. The engine knows only how to measure a quote
  (books, distinct swatches, swatches that fit, books delivered, and so on) and how to compare.
  For example, `SMALL_ORDER` is "books < 50 → adjust price +10%". A new rule can be added in the
  Rules screen of a draft price list without touching the code.
- **Price lists are versioned.** A quote is priced with the approved list valid on its pricing
  date: today for a draft, the send date once sent. A live list is read-only; a change means a new
  draft, and another admin must approve it before it is used.
- **A sent quote never changes.** When a quote is sent, the engine's full breakdown is saved with
  it. Later changes to prices, rules or the engine don't touch it.
- **The screens only read.** The Configure quote screen sends the quote to the engine and shows
  what comes back: the price lines, the lead-time band, the rule results and the fabric needed.

## Prices changed by hand

A designer can type over any line of a draft's price (and the markup %). The line is marked as
changed, the engine's own figure is shown next to it, and every change is logged with who made it,
when, and the old and new values. **Undo all changes** puts the engine's figures back (and logs that
too). This is a prototype decision: a real system would probably limit who can do it, or need an
admin to approve it.

## Limits of the prototype

- One item per quote. The data model and the pricing model allow several; the screen does not yet.
- Data is saved in the browser only, so two people don't see each other's changes. The at-scale
  design replaces the JSON files and localStorage with a database and an API; the engine stays the
  same.
- No login: switching user is a menu at the bottom of the sidebar.
- The rates and costs are estimates, to be replaced by Pike's real figures.

## Where it came from

The first version of the screens was generated by Google AI Studio from the Stitch designs in
[`design/`](design/) (prompt in `design/prompt.txt`). Claude Code then replaced its data layer:
the hard-coded prices and rule checks in the screens were taken out, and the data files, the
engine, the store and the tests above were written. Two Claude Code helper agents then rewrote
the customer screens and the admin screens (price lists, rules, catalogue, non-working days) to
read and write the same store. See
[`docs/ai-disclosure.md`](../docs/ai-disclosure.md).

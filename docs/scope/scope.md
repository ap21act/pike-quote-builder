# Scope: Pike Quote Builder (prototype)

A Configure Price Quote prototype for Pike Textiles. A designer describes a fabric sample book order (fabrics, colours, number of books, date required) and the app prices it from versioned price lists and rules kept as data, apart from the screens. Built for reviewers of the brief, with a submission deadline soon.

**Build approach:** Tracer Bullet (each feature goes end to end through data, engine, store and screen, working and tested, before the next starts).
**Workflow:** GA (after `/develop`: `/check verify`, `/test`, a fresh model `/check review`, then `/document`; `/sync` closes each change). The project default level of rigor. `/architect` is the recommended first stop for a feature with a real decision, but skippable when you already know the build. Any feature can carry its own tag (for example `· Beta`) to do more or less.

_These are recommendations to keep your build orderly, not requirements. Skip anything that does not fit: if you already know how to build a feature, use `/develop` and skip `/architect`. You decide when a feature is `done`._

## At a glance

| # | Feature | Phase | Status |
|---|---------|-------|--------|
| A | Pricing engine | Before workflow | existing |
| B | Data files and browser store | Before workflow | existing |
| C | Quotes list | Before workflow | existing |
| D | Configure quote (one item) | Before workflow | existing |
| E | Proposed quote preview | Before workflow | existing |
| F | Send, accept, decline, revise | Before workflow | existing |
| G | Customers, fabrics and delivery addresses | Before workflow | existing |
| H | Price lists and rules | Before workflow | existing |
| I | Catalogue and closed days | Before workflow | existing |
| J | Switch user and admin permissions | Before workflow | existing |
| K | Excel import and export | Before workflow | existing |
| 1 | Project context and conventions | Foundation | planned |
| 2 | Publish a live demo | Slice 1 | in-progress |
| 3 | Several items per quote | Slice 2 | planned |
| 4 | Items on the proposed quote and export | Slice 3 | planned |

## Already built

Built before this workflow started. Enrolled for context; `/develop` and `/sync` leave these rows alone. Typecheck, lint and the 61 unit tests pass.

### A. Pricing engine · existing
The pricing model line by line for one quote item: page fit, fabric metres, working days and lead time band, rules, price lists by date, hand changed prices. Pure functions, no prices of its own. code in `prototype/lib/engine/`

### B. Data files and browser store · existing
Catalogue, price lists, customers, quotes, users and settings as JSON, loaded into a store that saves changes in the browser and holds every action. Demo "today" fixed at 14 Dec 2026. code in `prototype/data/`, `prototype/lib/pike-store.tsx`

### C. Quotes list · existing
Every quote and revision with status filters, books, lead time, total and valid until. code in `prototype/app/page.tsx`

### D. Configure quote (one item) · existing
The main screen: format, swatch shape and size, quantity, colours, deliveries, date required, live price panel, rule checks, hand changed prices with a log. One item per quote. code in `prototype/app/quotes/[id]/page.tsx`, `prototype/components/quote/`

### E. Proposed quote preview · existing
The customer facing quote, printed from the saved breakdown once sent. code in `prototype/app/quotes/[id]/preview/page.tsx`

### F. Send, accept, decline, revise · existing
Sending locks the quote and saves its breakdown; accepting checks the lead time band again; a change makes a new revision and the old one becomes superseded. code in `prototype/lib/pike-store.tsx`

### G. Customers, fabrics and delivery addresses · existing
Customer details, each customer's own fabrics and colours (customer or Pike supplied), delivery addresses with a suggested shipping zone. code in `prototype/app/customers/`

### H. Price lists and rules · existing
Versioned price lists: copy to a draft, edit costs and rules, approve by a second admin, scheduled and retired lists. code in `prototype/app/admin/price-lists/`, `prototype/app/admin/rules/`

### I. Catalogue and closed days · existing
Fabric types, book formats and page layouts, swatch shapes, shipping zones, end uses; bank holidays from GOV.UK plus factory shutdowns. code in `prototype/app/admin/catalogue/`, `prototype/app/admin/non-working-days/`

### J. Switch user and admin permissions · existing
A user menu instead of a login; only admins change prices, rules and the catalogue. code in `prototype/components/AppShell.tsx`, `prototype/lib/pike-store.tsx`

### K. Excel import and export · existing
Quotes and the proposed quote to and from a spreadsheet. code in `prototype/components/ImportExportGroup.tsx`, `prototype/lib/excel-json.ts`

## Foundations

### 1. Project context and conventions
Capture how this repo works (stack, commands, data stays out of the screens, sent quotes never change, the worked example as the anchor test) so every later skill reads real context. Lint, typecheck, unit and browser tests already exist.
**Done when:** root `AGENTS.md` and `prototype/AGENTS.md` describe the real stack, commands and rules, record Tracer Bullet and GA, and `CLAUDE.md` points to them.
- [ ] Capture conventions: `/audit`

## Slice 1: Live demo

### 2. Publish a live demo · in-progress
Put the prototype on a public link so reviewers can try it in one click, and prove the deploy path before the bigger change lands.
**Done when:** a public link opens the quotes list with the demo data, PQ-2027-0001 shows £10,712.69, Reset demo data works, and the README's live link and GitHub link are filled in. CI runs the tests on every change, a failing run keeps the change off the live link, the live link is tested after each deploy and daily, and the README shows a CI badge.
- [x] Design it (spec): `/architect publish a live demo`
- [ ] Build it: `/develop publish a live demo`
   - [x] App ready to publish: Next.js patch and clean build, noindex, titles, sidebar notice, live test switch (AC-2, AC-4, AC-5, AC-9, AC-10)
   - [x] Public repo with private commit email (AC-6)
   - [x] Vercel project deploying from main (AC-1, AC-7, AC-9)
   - [x] Live checks, README links, preview check (AC-1, AC-2, AC-3, AC-4, AC-7, AC-8)
   - [ ] Header checks in the test suite, CI workflow green on GitHub (AC-10, AC-11, AC-14)
   - [ ] Live checks workflow, Vercel deploy gate, README badge (AC-7, AC-12, AC-13, AC-15)
- [ ] Verify it: `/check verify publish a live demo` (AC-1 to AC-10 passed on 15 Dec 2026; AC-11 to AC-15 still to verify)
- [ ] Test it: `/test publish a live demo`
- [ ] Review it (fresh model): `/check review publish a live demo`
- [ ] Document it: `/document publish a live demo`
Spec [0001](../specs/0001-publish-live-demo/index.md) · code in `prototype/next.config.ts`, `prototype/app/layout.tsx`, `prototype/components/AppShell.tsx`, `prototype/playwright.config.ts`, `.github/workflows/` · live at https://pike-quote-builder.vercel.app

## Slice 2: Several items

### 3. Several items per quote · needs a decision
A quote holds several items, each with its own format, swatch shape and size, quantity, colours and deliveries, as the ERD and pricing model already allow. The engine prices each item, checks rules per item, and charges deliveries to the same address once across items.
**Done when:** a designer can add, switch between and remove items on a draft; each item shows its own price and rule checks and the quote one combined total; sending saves every item's breakdown; saved browser data and seed quotes still open; PQ-2027-0001 still comes to £10,712.69.
- [ ] Design it (spec): `/architect several items per quote`

## Slice 3: Items on the output

### 4. Items on the proposed quote and export · needs a decision
Show each item on what the customer receives and on what leaves the app, so a several item quote reads clearly.
**Done when:** the preview of a sent two item quote lists each item with its lines and a combined total matching the saved breakdown; the quotes list shows books across all items; Excel export and import carry the items.
- [ ] Design it (spec): `/architect items on the proposed quote and export`

## Deferred
Out of scope for this build pass, kept so the plan stays honest.
- **Quotes expire on their own**: a sent quote past its valid until date shows as Expired (today nothing sets that status; accepting a lapsed quote is already refused)
- **Viewer role is read only**: the role exists as a type but no user has it and nothing enforces it
- **Real login**: replaces the switch user menu (decision #6 in `docs/decisions.md`) · needs a decision
- **Shared database and API**: replaces the JSON files and browser storage so people see each other's changes; the engine stays the same · needs a decision
- **Other product types**: hangers, wallpaper books, blind binders and the rest in `product_type` · needs a decision
- **Answers from Pike**: real rates, and the open questions at the end of `docs/pricing-model.md`

## Legend

**The decision box.** Every feature carries exactly one, the sub task whose label ends with `(spec)`. Its wording varies (`Design it (spec)` normally), so skills locate it by that `(spec)` suffix, never by an exact label. Every other box is an execution box and `/architect` never ticks one.

**Feature lifecycle**: the scope updates as a feature moves; each row is what it shows and who sets it:

| State | Set by | The feature shows |
|---|---|---|
| `planned` · needs a decision | `/scope` | one box: `Design it (spec): /architect <feature>` |
| `in-progress` (designed) | **`/architect` at spec capture** | `Design it` ticked; spec linked; `Build it: /develop <feature>` + **2 to 5 milestones**; the tier's closing boxes (`Verify it` Alpha+, `Test it` Beta+, `Review it` + `Document it` GA); any surfaced follow up enrolled |
| `in-progress` (building) | `/develop` | milestone sub boxes tick one by one; code pointer filled |
| `in-progress` (verified) | `/check verify` | `Build it` + milestones ticked; `Verify it` ticked |
| `done` | **you, when you decide it is** (any skill sets it when you say so); `/sync` reconciles | boxes you ran ticked, skipped ones marked skipped; for GA the suggested point to call it done is after `/test`, with review and document following |

- **Next step** = the first unticked box (always a command or a tracked milestone).
- **needs a decision** = run `/architect` first; otherwise straight to `/develop` (or `/audit` for conventions). The tag drops once the spec is captured.
- **Atomic build tasks live in the spec's `## Build plan`, not here**: the scope carries only the milestone rollup.
- **Status** `planned` → `in-progress` → `done`, plus `existing` (built before this workflow) and `dropped` (taken out of scope, kept for history).
- **Approach tag** beside a heading (for example `· Facade`) overrides the project default for that feature; no tag means it inherits Tracer Bullet.
- **Workflow tier tag** beside a heading (for example `· Beta`) sets that one feature's rigor above or below the project default; no tag inherits GA.
- **Workflow** (header line) is the project default, what runs after `/develop`: **Prototype** = nothing; **Alpha** = `/check verify`; **Beta** = `/check verify` then `/test`; **GA** = adds a fresh model `/check review` then `/document`. A feature built on an unratified decision (an `Assumed` spec) stays flagged, but that never blocks `done`.
- **Pointer line** (`spec <n> · code in <path>`): the spec link added by `/architect`, the code path by `/develop`.

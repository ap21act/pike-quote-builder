# Prototype app

## Overview

The Next.js app reviewers use: quotes, the Configure quote screen, the customer facing preview, customers and their fabrics, and the admin screens for price lists, rules, the catalogue and closed days. Screens read from the store and the engine in `lib/`; the data comes from `data/`.

## Key files

| File | Owns |
|---|---|
| `app/page.tsx` | Quotes list, the home page |
| `app/quotes/[id]/page.tsx` | Configure quote: the main screen, one item per quote today |
| `app/quotes/[id]/preview/page.tsx` | The proposed quote the customer receives |
| `app/customers/` | Customers, their fabrics, colours and delivery addresses |
| `app/admin/` | Price lists, rules, catalogue, non working days (admins only) |
| `components/AppShell.tsx` | Sidebar, page header, switch user menu, Reset demo data |
| `components/quote/` | Price panel, rule checks, number field, chips used by Configure quote |
| `components/admin/ui.tsx` | Shared admin fields that save on blur, button classes, notes |
| `tests/unit/`, `tests/e2e/` | Vitest (node) and Playwright tests |
| `design/` | Stitch HTML exports the first version was generated from. Reference only, not served |

## Conventions

- Every page starts `'use client'` and reads `usePikeStore()`. Wait for `hydrated` before showing saved data, or the page flashes the seed data first.
- Show a store action's `ActionResult` as a toast with `pushToast`; refusals come back as plain messages, not exceptions.
- Permissions come from the store (`isAdmin`), never from a check written in a page.
- Style with the Tailwind tokens in `app/globals.css` (`bg-primary-container`, `text-on-surface-variant`, and so on), not raw hex values. Reuse the button and input classes in `components/admin/ui.tsx`.
- Fonts: Nunito Sans for headings, Plus Jakarta Sans for body, Source Code Pro for codes, loaded in `app/layout.tsx`.
- Browser tests find things by role, label and text, plus `data-testid` on rule rows (`rule-<CODE>` with `data-applies`). Keep those when changing a screen.
- Each Playwright test gets a fresh browser, so it always starts from the seed data.

## Gotchas

- `docs/ui/01_design_system.md` lists older colours and an Inter body font. The tokens in `app/globals.css` are what the app uses.
- Saved browser data overrides `data/`. If a change to the JSON seems ignored, use Reset demo data at the bottom of the menu.
- `next.config.ts` sets `output: 'standalone'`, which matters when choosing where to host the demo.

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._

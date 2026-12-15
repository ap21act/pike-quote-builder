# Pike Quote Builder

A Configure Price Quote prototype for Pike Textiles, written for a university brief. The working app is in `prototype/`; the design work (data model, pricing model, decisions, UI sketch) is in `docs/`.

## Stack

- **Language / Runtime**: TypeScript 5.9 (strict), Node.js 22 or later
- **Framework**: Next.js 15 App Router with React 19; every screen is a client component
- **Key dependencies**: Tailwind CSS 4 (tokens in `prototype/app/globals.css`), lucide-react, motion, xlsx (SheetJS), Vitest 5, Playwright
- **Package manager**: npm (in `prototype/`)
- **Data**: JSON files in `prototype/data/` plus browser localStorage. No database, no API, no login.

## Build approach

Tracer Bullet: each feature goes end to end through data, engine, store and screen, working and tested, before the next starts.

## Commands

```bash
cd prototype && npm install
npm run dev                          # http://localhost:3000
npm run build
npm test                             # Vitest: engine and seed data
npm run test:e2e                     # Playwright, own dev server on port 3123 (first: npx playwright install --only-shell chromium)
npm run typecheck && npm run lint
npm run data:freeze                  # after changing data/: saves the sent quotes' breakdowns again
```

## Specs

Stored in `docs/specs/`. Format: `docs/specs/NNNN-title.md`. Feature scope: `docs/scope/scope.md`.

## Rules

- No price, rate, band or rule lives in code. They are rows in `prototype/data/price-lists.json`; the engine holds only formulas and measures.
- The engine (`prototype/lib/engine/`) is pure: no store, no React, no `new Date()`. "Today" is `settings.todayIso`, fixed at 2026-12-14.
- Screens only read the engine's answer. Every change goes through a store action in `prototype/lib/pike-store.tsx`.
- A sent quote never changes: it shows its saved `lockedSnapshot`. A change makes a new revision.
- The worked example PQ-2027-0001 must come to £10,712.69. It anchors `docs/pricing-model.md` and the tests.
- Keep the design docs in step with the code: `docs/diagrams/erd.dbml`, `docs/pricing-model.md`, and a new numbered row in `docs/decisions.md` per design decision, saying honestly who raised it.
- University rule: every AI tool and prompt used is logged in `docs/ai-disclosure.md`.
- Plain British English in screens and docs, short sentences; money as £ with pence. Demo names, emails and addresses are made up.

## Agent skills

`.claude/skills/` is gitignored; restore with `npx skills install` from `skills-lock.json`.
- [tailwind-4-docs](.claude/skills/tailwind-4-docs/): `lombiq/tailwind-agent-skills`, Tailwind 4 utilities, `@theme` tokens and v3 to v4 gotchas
- [vitest](.claude/skills/vitest/): `antfu/skills`, Vitest test API, config and filtering
- [nextjs-app-router-patterns](.claude/skills/nextjs-app-router-patterns/): `wshobson/agents`, App Router layouts, routing and rendering

Declined: microsoft/playwright-cli, typescript-advanced-types, react-hook-form
MCP servers: Playwright (connected), Context7 (connected), Vercel (connected)

## Git

- integration: on · branch: work on `main` (chosen 15 Dec 2026) · commit: per-milestone · push and PRs: ask first

## Context files

- [prototype/AGENTS.md](prototype/AGENTS.md): the app's screens, components, design tokens and tests
- [prototype/lib/AGENTS.md](prototype/lib/AGENTS.md): the pricing engine, the store and the types
- [prototype/data/AGENTS.md](prototype/data/AGENTS.md): the JSON data files and how to change them safely

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._

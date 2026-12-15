# 0001. Publish the prototype as a public live demo on Vercel

**Date**: 2026-12-15
**Status**: In Progress

## Summary

The prototype goes on a public link so reviewers of the university brief can try it in one click, with its code in a public GitHub repo. Vercel hosts it (the company behind Next.js, free Hobby plan), and every push to `main` redeploys it. The demo stays out of search results and says on screen that it is a prototype, so nobody mistakes it for a real Pike Textiles service. Nothing about prices or the engine changes.

## Context

> ⚠️ Premise note: a public link puts the exact Next.js version in front of anyone. The app pins `next` `^15.4.9`, and Next.js had several security advisories in late 2025 (fixed in later 15.x patches); Vercel has refused to deploy affected versions before. Going public on an unpatched version invites a blocked deploy or a real exposure. The right framing is "patch, then publish": upgrade to the latest 15.x patch as the first build task, not as an afterthought.

The prototype only runs on this computer (`npm run dev`). The README promises reviewers a live link and a GitHub link, and decision #6 in `docs/decisions.md` says reviewers should be able to try it in one click, with no login. The submission deadline is close, so this has to be quick, cheap (free), and low risk.

The app is a client side Next.js 15 App Router app: all data is JSON bundled into the build, and each visitor's changes are saved only in their own browser (localStorage). There is no database, no API, no secret and no environment variable. Dynamic routes such as `/quotes/[id]` must work for quotes that a visitor creates in their browser, which have no page generated in advance.

The app uses the real Pike Textiles name with estimated rates and made up customers. A public, searchable copy could be mistaken for a real Pike service. The repo also has no remote yet, and its one commit carries a personal email that a public repo would publish.

If nothing is decided, the README keeps "to follow", reviewers can only read screenshots, and the most visible part of the submission is missing.

## Requirements

**User stories**:
- As a reviewer, I want to open one link and use the real app, so that I can judge it without installing anything.
- As a reviewer, I want a GitHub link, so that I can read the code behind the demo.
- As the author, I want each push to `main` to update the demo, so that the live app always matches the code reviewers read.
- As the author, I want the demo kept out of search and marked as a prototype, so that nobody mistakes it for a real Pike Textiles service.

**Acceptance criteria**:
- **AC-1**: Opening the production link in a fresh browser, with no login of any kind, shows the quotes list with the seed data from `prototype/data/`.
- **AC-2**: On the production link, quote PQ-2027-0001 shows a total of £10,712.69, and the 7 existing Playwright tests pass when pointed at the production link through `PLAYWRIGHT_BASE_URL`.
- **AC-3**: On the production link, Reset demo data throws away a visitor's saved changes and shows the seed data again.
- **AC-4**: Every page of the production site (the home page, a quote page such as `/quotes/q-2027-0001-r1`, and a 404 page) is served with the header `X-Robots-Tag: noindex, nofollow` and contains `<meta name="robots" content="noindex, nofollow">`, and no `robots.txt` blocks crawling (so crawlers can read the noindex).
- **AC-5**: The sidebar shows the line "Prototype for a university brief. Rates are estimates, and your changes stay in this browser." on every screen, in both the desktop sidebar and the mobile menu. The tab title, the `openGraph` title and the `twitter` title all read "Pike Quote Builder (prototype)".
- **AC-6**: The code is in the public GitHub repo `ap21act/pike-quote-builder` (default branch `main`, no license file), and every commit in it carries the account's GitHub noreply email as both author and committer email, never a personal email. The author name stays "Adarsha Paudel".
- **AC-7**: A push to `main` redeploys production on its own; a push to any other branch makes a preview deployment and leaves production unchanged. Previews keep Vercel's default Standard Protection, so a preview opened without a Vercel login is refused.
- **AC-8**: The README line "Live link and GitHub link to follow." is replaced by the real production link and the GitHub link, plus the line "All rights reserved: you may read and run this code, not reuse it."
- **AC-9**: The production build succeeds on Vercel with `next` on the latest 15.x patch (15.5.31 on 15 Dec 2026, in `package-lock.json`) and no `npm audit` advisory against Next.js's own code. The one advisory `npm audit` reports against `next` comes from the PostCSS it bundles; it is recorded in Consequences and accepted (updated 15 Dec 2026, see below). After the first deploy, a failed build leaves the previous deployment live.
- **AC-10**: Without `PLAYWRIGHT_BASE_URL`, `npm run test:e2e` behaves as today: it starts its own dev server on port 3123. The 61 unit tests still pass.

## Options considered

### Option 1: Vercel, Hobby plan, connected to the GitHub repo

Import the repo into a Vercel project with root directory `prototype`. Vercel detects Next.js, builds it, serves every route including dynamic ones, deploys `main` to production and other branches to previews.

**Pros**:
- Built by the Next.js team: the app deploys with no adapter and no code change to its routes.
- Free for non commercial use; the Vercel connector is already connected here and its CLI is installed.
- Git integration gives automatic production and preview deploys with no CI to write.

**Cons**:
- Hobby is for non commercial use only, so Pike running it for real would need a paid plan or another host.
- The CLI is signed out and Vercel's GitHub app needs access to the repo, both one time steps only the author can do.
- Ties the deploy setup to one vendor's project settings, which live outside the repo.

### Option 2: Cloudflare Workers with the OpenNext adapter

Add the OpenNext Cloudflare adapter and a `wrangler` config, then deploy to Workers.

**Pros**:
- Generous free plan with no commercial use restriction; `wrangler` is already installed.
- Fast edge hosting.

**Cons**:
- Adds an adapter, a config file and a second build step that must keep pace with Next.js releases.
- Runtime differences from Node can surface as bugs that only appear once deployed.

### Option 3: Netlify

Connect the repo to Netlify, which runs Next.js through its own runtime.

**Pros**:
- Good Next.js support and a free plan; Git based deploys like Vercel.

**Cons**:
- No CLI or connector set up here, so more setup for the same result.
- Next.js support goes through Netlify's adapter, one step removed from the framework's own host.

### Option 4: GitHub Pages with a static export

Set `output: 'export'` and publish the static files to Pages next to the repo.

**Pros**:
- Free, simple, and lives next to the code.

**Cons**:
- A static export cannot serve `/quotes/[id]` or `/customers/[id]` for records created in the browser, so those routes would need rewriting to query strings: real code churn days before a deadline.
- No preview deploys without extra CI.

## Decision

**Chosen option**: Option 1: Vercel, Hobby plan, connected to the GitHub repo

Host the prototype on Vercel as the project `pike-quote-builder` (root directory `prototype`), deploying `main` to production at the free `vercel.app` subdomain, with the code in the public repo `ap21act/pike-quote-builder`.

**Implementation skills**: `nextjs-app-router-patterns` (`wshobson/agents`, `.claude/skills/nextjs-app-router-patterns/`) for metadata and headers · `vercel:deployments-cicd` and `vercel:vercel-cli` (Vercel plugin, installed in Claude Code) for project setup and Git deploys

## Rationale

The forces are a close deadline, a zero budget, and an app whose dynamic routes must work for data that only exists in the visitor's browser. Vercel is the one option that serves this Next.js app exactly as it runs locally, with nothing added to the codebase: no adapter to maintain (Cloudflare), no route rewrite (GitHub Pages), no new tooling to set up (Netlify). Boring and proven matters more than edge speed for a demo a handful of reviewers will open.

The Hobby plan's non commercial limit fits a university submission. It becomes a real constraint only if Pike adopts the tool, at which point the at scale design (a database and an API) changes the hosting question anyway.

Connecting the repo, rather than deploying by hand, keeps the promise in the README honest: the live demo is always the code reviewers read on GitHub. Keeping the demo out of search with a header plus a meta tag (and deliberately no `robots.txt` block, which would stop crawlers from seeing the noindex at all) protects Pike's name without hiding the link from reviewers.

## Feature design

**Data model sketch**:
No change. The app's data (`prototype/data/*.json`) is bundled into the build; each visitor's changes stay in their own browser under the existing `STORAGE_KEY`. No database, no server state.

**State transitions**:
Deployment flow: push to `main` → Vercel build → production (on success) or previous production kept (on failure). Push to another branch → preview deployment (protected), production untouched.

**API surface**:
| Surface | Kind | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| Vercel project import | Vercel dashboard, once, by the author | repo `ap21act/pike-quote-builder`, Root Directory `prototype`, framework Next.js (detected), Node from `engines` | project `pike-quote-builder` with Git deploys from `main` | the author's Vercel login plus Vercel's GitHub app access to the repo | never run `vercel` from the repo root (it would set the wrong root); CLI fallback: `vercel login`, then `vercel link` from `prototype/`, `vercel git connect`, and Root Directory set in project settings |
| Production site, stable alias `https://pike-quote-builder.vercel.app` (or the suffixed name Vercel assigns) | Every page, GET | none | the app, plus `X-Robots-Tag: noindex, nofollow` on every page | public | after the first deploy, a failed build keeps the previous deployment |
| Preview deployments | Every page, GET | branch push | the app at a preview URL | Vercel login (default protection) | 401 for visitors without a Vercel login |
| `next.config.ts` `headers()` | Next.js config | source `/:path*` | `X-Robots-Tag: noindex, nofollow` | n/a | none |
| `app/layout.tsx` `metadata` | Next.js metadata (the only `metadata` export in the app) | `robots: { index: false, follow: false }`, the three titles | robots meta tag; `title`, `openGraph.title`, `twitter.title` all "Pike Quote Builder (prototype)" | n/a | none |
| `components/AppShell.tsx` sidebar | UI | none | the prototype notice line inside the sidebar content shared by the desktop `<aside>` and the mobile `motion.aside`, just above Reset demo data | n/a | none |
| `playwright.config.ts` | Test config | `PLAYWRIGHT_BASE_URL` (optional) | `const base = process.env.PLAYWRIGHT_BASE_URL?.replace(/\/$/, '') \|\| undefined`; `baseURL: base ?? 'http://localhost:3123'`; `webServer` only when `base` is unset (today's config unchanged otherwise) | n/a | live site down: tests fail clearly |
| `tests/e2e/configure-quote.spec.ts` | Browser test | none | one assertion that the prototype notice is visible | n/a | none |
| `prototype/package.json` | Manifest | `engines.node` `24.x` (was `>=22`; pinned 15 Dec 2026 by the engineer's choice after Vercel warned that `>=22` jumps to each new major, Node 26 at the time) | Vercel builds on the same Node major as local development | n/a | none |

**Value sourcing**:
| Action | Value produced / displayed | Source |
|---|---|---|
| Vercel project setup | Project name `pike-quote-builder`, root directory `prototype`, framework Next.js, install `npm install`, build `next build` | Decided in this spec; framework and commands detected by Vercel from `prototype/package.json` |
| First deploy | Production link | The project's stable production alias (`pike-quote-builder.vercel.app`, or with a suffix if taken), read back from the project's domains through the Vercel connector or dashboard; never a per deployment URL, which is protected |
| Repo creation | GitHub link `https://github.com/ap21act/pike-quote-builder` | `gh repo create ap21act/pike-quote-builder --public --source . --push` under the signed in account `ap21act`, default branch `main`, no license |
| Commit identity | Noreply email | `gh api user` gives the account id; the address is `<id>+ap21act@users.noreply.github.com`, set as this repo's local `user.email`; the name stays `Adarsha Paudel` |
| README links | Live link, GitHub link, rights line | The two values above, read back, never typed from memory; the rights line is fixed wording in AC-8 |
| Sidebar notice, tab title | Notice text and title | Fixed wording decided in AC-5 |
| Noindex | Header and meta values | `noindex, nofollow`, decided in AC-4 |
| Live test run | Base URL | `PLAYWRIGHT_BASE_URL` environment variable at test time |
| Worked example total | £10,712.69 | Unchanged engine and data; settings `todayIso` stays 2026-12-14 |
| Next.js version | Latest 15.x patch | `npm view next@15 version` at build time, within the existing `^15` range |

**Key invariants**:
- Production always serves the last successful build of `main`.
- No page of the production site can be indexed: header and meta tag on every response.
- No personal email appears in the public history.
- The engine, the data and the 61 unit tests are untouched by this feature; the worked example stays £10,712.69.
- Nothing secret is committed: there are no environment variables, and `.env*` stays gitignored. The only personal detail in tracked files is the Mac user name inside a verbatim prompt in `docs/ai-disclosure.md`, kept on purpose because the university asked for prompts as used.
- The history is rewritten only before the first push; nothing is pushed until step 6.
- Running the browser tests against production is safe: each Playwright context has its own browser storage, so tests never see each other's or a reviewer's changes, and "today" comes from `settings.todayIso`, not the clock. Seven tests in parallel is a trivial load.

**Security model**:
Production is public and read only from the server's view: the server holds no data and accepts no writes; each visitor's edits live in their own browser. Previews stay behind Vercel's default login. No secrets, no credentials, no personal data beyond made up demo records. The public repo includes `docs/` (decisions, AI disclosure) by design; the author confirms the brief allows public code (Follow-up).

**Configuration required**:
- `PLAYWRIGHT_BASE_URL`: optional, test time only; aims the browser tests at a deployed URL (production only; previews are protected). Never set on Vercel.
- Prerequisite the author does once in the Vercel dashboard: import `ap21act/pike-quote-builder` with Root Directory `prototype`, giving Vercel's GitHub app access to the repo when asked. The CLI path (`vercel login` first) is the fallback.

**Critical test scenarios**:
- Happy path: fresh browser opens the production link, quotes list shows, PQ-2027-0001 is £10,712.69, all 7 browser tests pass against the live link, verifies **AC-1**, **AC-2**
- Failure case: a push whose build fails leaves the previous production deployment serving, verifies **AC-9**
- Indexing: `curl -I` on the home page, `/quotes/q-2027-0001-r1` and a made up 404 path shows `X-Robots-Tag: noindex, nofollow`; the page source has the robots meta tag; `/robots.txt` does not disallow, verifies **AC-4**
- Auth/permission: push a throwaway branch with a trivial commit; its preview URL opened without a Vercel login is refused, production still opens with no login and is unchanged; then delete the branch, verifies **AC-7**, **AC-1**
- Privacy: `git log --format='%an <%ae> | %cn <%ce>' | sort -u` on the public repo shows only the noreply address in both fields, verifies **AC-6**
- Regression: `npm run test:e2e` with no `PLAYWRIGHT_BASE_URL` starts the local server; `npm test` shows 61 passing, verifies **AC-10**

## Build plan

Tracer Bullet: make the app ready, then get the thinnest real thread live (repo to Vercel to a working link) before thickening it with the live checks and the README.

1. [x] Run `npm i next@15` (latest 15.x patch, lockfile updated), add `engines.node` (now `24.x`, see the API surface table), and confirm `npm audit` shows nothing against `next` beyond its bundled PostCSS. Then, in a fresh clone of the repo, run `npm ci && npm run build`: if the build fails on the ESLint 16 config, set `eslint: { ignoreDuringBuilds: true }` in `next.config.ts` and keep `npm run lint` as the lint gate. Typecheck, lint and the 61 unit tests must pass, satisfies **AC-9**, **AC-10**
2. [x] Add the `X-Robots-Tag: noindex, nofollow` header for `/:path*` in `next.config.ts`, and in `app/layout.tsx` add `robots: { index: false, follow: false }` and set `title`, `openGraph.title` and `twitter.title` to "Pike Quote Builder (prototype)"; add no `robots.txt`, satisfies **AC-4**, **AC-5**
3. [x] Add the prototype notice line to the sidebar content shared by the desktop sidebar and the mobile menu in `components/AppShell.tsx`, just above Reset demo data, styled with the existing muted text tokens; add one browser test assertion that it is visible, satisfies **AC-5**
4. [x] Change `playwright.config.ts` exactly as in the API surface table: `PLAYWRIGHT_BASE_URL` (trailing slash stripped, empty treated as unset) becomes `baseURL` and turns off `webServer`; unset keeps today's local server on port 3123, satisfies **AC-2**, **AC-10**
5. [x] Set this repo's local git `user.email` to the account's noreply address (name unchanged), run `git commit --amend --reset-author --no-edit` on the baseline so author and committer both change, commit the work above, and check `git log --format='%ae %ce'` shows only the noreply address. Strictly before any push, satisfies **AC-6**
6. [x] Ask the author, then `gh repo create ap21act/pike-quote-builder --public --source . --push` (default branch `main`, no license), satisfies **AC-6**
7. [x] The author imports the repo in the Vercel dashboard as project `pike-quote-builder`, Root Directory `prototype`, default Standard Protection; the first production deploy runs. Read the stable production alias back through the Vercel connector and confirm the root directory setting, satisfies **AC-1**, **AC-7**, **AC-9**
8. [x] Check the live site on the stable alias: run the browser tests with `PLAYWRIGHT_BASE_URL` set to it, `curl -I` the home page, a quote page and a 404 path for the header, check the meta tag, and try Reset demo data, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-4**
9. Replace the README's "to follow" line with the real production and GitHub links and the rights line, add decision #52 (host and public demo) to `docs/decisions.md`, push to `main`, and confirm production redeploys on its own. Then push a throwaway branch, confirm its preview refuses a visitor with no Vercel login, and delete the branch, satisfies **AC-7**, **AC-8**

## Consequences

**Positive**:
- Reviewers get a one click demo and the code behind it.
- The live demo can never drift from `main`: every push redeploys it.
- The same browser tests prove both the local app and the deployed one.

**Negative / tradeoffs**:
- The Hobby plan forbids commercial use; a real Pike rollout needs a paid plan or another host.
- The project settings (root directory, protection) live in Vercel's dashboard, not in the repo, so they are not reviewable in Git.
- The whole repo becomes public, including `docs/ai-disclosure.md` and `docs/decisions.md`.
- Reviewers cannot open preview deployments without a Vercel login, so only production is shareable.
- Rewriting the baseline commit changes its hash; safe only because nothing has been pushed yet.
- No license means "all rights reserved": reviewers may read and run the code, nobody may reuse it.
- `npm audit` reports a high advisory against `next` through the PostCSS copy it bundles (GHSA-qx2v-qp2m-jg93 and three source map file read advisories). Every Next.js 15.x is in range; npm's only fix is Next.js 16, a major upgrade. Accepted, because each needs an attacker to control the CSS being processed, and this app only ever builds its own CSS, at build time. Upgrading to Next.js 16 after the deadline clears it. (Spec updated during `/develop` on 15 Dec 2026, by the engineer's choice; it first required no advisory against `next` at all.)
- `xlsx@0.18.5` carries known `npm audit` advisories with no fix published on npm. Left as is: it only parses spreadsheets a visitor chooses to import into their own browser, and moving to SheetJS's own CDN build is more change than a deadline week warrants. A reviewer running `npm audit` will see it.

**Neutral**:
- `output: 'standalone'` in `next.config.ts` stays; Vercel ignores it, and it still serves anyone hosting the app in a container later.
- The demo's fixed "today" (14 Dec 2026) is unchanged, so the live worked example matches the docs.

## Follow-up

- [ ] Confirm the university brief allows the code and docs to be public before step 6.
- [ ] Hosting (Vercel) is not yet in root `AGENTS.md` `## Stack`; it applies project wide and belongs there (`/sync` reconciles).
- [ ] Log this session's prompts and answers in `docs/ai-disclosure.md`, as the project's university rule requires.

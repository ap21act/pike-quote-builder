# 0001. Publish the prototype as a public live demo on Vercel

**Date**: 2026-12-15
**Status**: In Progress

## Summary

The prototype goes on a public link so reviewers of the university brief can try it in one click, with its code in a public GitHub repo. Vercel hosts it (the company behind Next.js, free Hobby plan), and every push to `main` redeploys it. The demo stays out of search results and says on screen that it is a prototype, so nobody mistakes it for a real Pike Textiles service. Nothing about prices or the engine changes.

Added 15 Dec 2026: GitHub Actions (GitHub's built in automation, free for public repos) runs the typecheck, lint, unit tests, build and browser tests on every push and pull request. Vercel only moves the live link to a new build once those checks pass, and the same browser tests run against the live link after each deploy and once a day. A badge in the README shows reviewers the result.

## Requirements

**User stories**:
- As a reviewer, I want to open one link and use the real app, so that I can judge it without installing anything.
- As a reviewer, I want a GitHub link, so that I can read the code behind the demo.
- As the author, I want each push to `main` to update the demo, so that the live app always matches the code reviewers read.
- As the author, I want the demo kept out of search and marked as a prototype, so that nobody mistakes it for a real Pike Textiles service.
- As a reviewer, I want to see that the tests pass on the code I am reading, so that I can trust the demo is the tested code (added 15 Dec 2026).
- As the author, I want a change that breaks the tests kept off the live link, and to hear when the live link stops working, so that reviewers never meet a broken demo (added 15 Dec 2026).

**Acceptance criteria**:
- **AC-1**: Opening the production link in a fresh browser, with no login of any kind, shows the quotes list with the seed data from `prototype/data/`.
- **AC-2**: On the production link, quote PQ-2027-0001 shows a total of £10,712.69, and the whole Playwright suite passes when pointed at the production link through `PLAYWRIGHT_BASE_URL` (updated 15 Dec 2026: was "the 7 existing Playwright tests"; the suite grows with AC-14).
- **AC-3**: On the production link, Reset demo data throws away a visitor's saved changes and shows the seed data again.
- **AC-4**: Every page of the production site (the home page, a quote page such as `/quotes/q-2027-0001-r1`, and a 404 page) is served with the header `X-Robots-Tag: noindex, nofollow` and contains `<meta name="robots" content="noindex, nofollow">`, and no `robots.txt` blocks crawling (so crawlers can read the noindex).
- **AC-5**: The sidebar shows the line "Prototype for a university brief. Rates are estimates, and your changes stay in this browser." on every screen, in both the desktop sidebar and the mobile menu. The tab title, the `openGraph` title and the `twitter` title all read "Pike Quote Builder (prototype)".
- **AC-6**: The code is in the public GitHub repo `ap21act/pike-quote-builder` (default branch `main`, no license file), and every commit in it carries the account's GitHub noreply email as both author and committer email, never a personal email. The author name stays "Adarsha Paudel".
- **AC-7**: A push to `main` redeploys production on its own, once its CI passes (AC-12; updated 15 Dec 2026); a push to any other branch makes a preview deployment and leaves production unchanged. Previews keep Vercel's default Standard Protection, so a preview opened without a Vercel login is refused.
- **AC-8**: The README line "Live link and GitHub link to follow." is replaced by the real production link and the GitHub link, plus the line "All rights reserved: you may read and run this code, not reuse it."
- **AC-9**: The production build succeeds on Vercel with `next` on the latest 15.x patch (15.5.31 on 15 Dec 2026, in `package-lock.json`) and no `npm audit` advisory against Next.js's own code. The one advisory `npm audit` reports against `next` comes from the PostCSS it bundles; it is recorded in Consequences and accepted (updated 15 Dec 2026, see below). After the first deploy, a failed build leaves the previous deployment live.
- **AC-10**: Without `PLAYWRIGHT_BASE_URL`, `npm run test:e2e` behaves as today: it starts its own dev server on port 3123. The 61 unit tests still pass.

Added 15 Dec 2026 (continuous integration, by the engineer's choice):
- **AC-11**: Every push to any branch, every pull request and a manual start run the GitHub Actions workflow `CI` (`.github/workflows/ci.yml`) on Node `24.x`, the version in `prototype/package.json` `engines`. Its job `Checks` runs `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`; its job `Browser tests` runs the whole Playwright suite against its own dev server on port 3123. Both jobs pass on the tip of `main`, and a failed browser test leaves its trace files as a downloadable artifact of the run.
- **AC-12**: Vercel's Deployment Checks require the GitHub checks `Checks` and `Browser tests`. A push to `main` whose CI fails is built by Vercel but never reaches `pike-quote-builder.vercel.app`, and the previous deployment keeps serving; a push whose CI passes goes live on its own. Fallback, chosen by the engineer in advance: if the Hobby plan does not offer Deployment Checks, production deploys as before, the failure shows as a red cross on the commit and on the badge, and this is recorded in Consequences.
- **AC-13**: The workflow `Live checks` (`.github/workflows/live.yml`) runs the whole Playwright suite with `PLAYWRIGHT_BASE_URL=https://pike-quote-builder.vercel.app` (a) when Vercel reports a production deployment (`repository_dispatch` types `vercel.deployment.promoted` and `vercel.deployment.success`, production events only, once per deploy), testing the commit Vercel deployed, (b) every day at 07:00 UTC, and (c) when started by hand from the Actions tab. It passes against the current production site.
- **AC-14**: The Playwright suite checks that `/`, `/quotes/q-2027-0001-r1` and a made up 404 path all carry the header `x-robots-tag: noindex, nofollow` (header names ignore case; Playwright reports them in lowercase); that `/` has `<meta name="robots" content="noindex, nofollow">` and the tab, `og:title` and `twitter:title` titles "Pike Quote Builder (prototype)"; and that `/robots.txt` returns 404. These pass locally, in CI and against the live link.
- **AC-15**: The root README shows a status badge for the `CI` workflow on `main`, beside the live demo link, linking to that workflow's runs on GitHub.

## Decision

**Chosen option**: Option 1: Vercel, Hobby plan, connected to the GitHub repo

Host the prototype on Vercel as the project `pike-quote-builder` (root directory `prototype`), deploying `main` to production at the free `vercel.app` subdomain, with the code in the public repo `ap21act/pike-quote-builder`.

**Continuous integration** (added 15 Dec 2026): GitHub Actions runs two workflows from the repo, `CI` on every change and `Live checks` against the production link. Vercel keeps deploying from Git, and its Deployment Checks hold each production build back until `CI` passes. Vercel's own deploy is kept, rather than deploying from Actions with a Vercel token, so there is no secret to store and no change to how pushes reach Vercel.

**Implementation skills**: `nextjs-app-router-patterns` (`wshobson/agents`, `.claude/skills/nextjs-app-router-patterns/`) for metadata and headers · `vercel:deployments-cicd` and `vercel:vercel-cli` (Vercel plugin, installed in Claude Code) for project setup, Git deploys and Deployment Checks

## Rationale

Why Vercel over Cloudflare Workers, Netlify and GitHub Pages, and the full context: see [rationale.md](rationale.md).

## Feature design

**Data model sketch**:
No change. The app's data (`prototype/data/*.json`) is bundled into the build; each visitor's changes stay in their own browser under the existing `STORAGE_KEY`. No database, no server state.

**State transitions**:
Deployment flow: push to `main` → Vercel build → production (on success) or previous production kept (on failure). Push to another branch → preview deployment (protected), production untouched.

With CI (added 15 Dec 2026): push to `main` → `CI` and the Vercel build run side by side → production moves to the new build only when the build succeeded and both CI jobs passed; otherwise the previous deployment keeps serving → once production serves the new build, Vercel sends `vercel.deployment.promoted` → `Live checks` tests the live link. The daily schedule and a manual start also run `Live checks`.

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
| `.github/workflows/ci.yml`, workflow `CI` (added 15 Dec 2026) | GitHub Actions | `push` to any branch, `pull_request`, `workflow_dispatch`; Node through `actions/setup-node@v7` with `node-version-file: prototype/package.json` and the npm cache keyed on `prototype/package-lock.json`; every step runs in `prototype/`; `permissions: contents: read`; `concurrency` group per workflow and ref, where a newer run cancels an older one only off `main` (`cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}`), so every `main` commit Vercel waits on gets a finished result (updated after the cross check) | job `Checks` (set with an explicit `name: Checks`): `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. Job `Browser tests` (explicit `name: Browser tests`): `npm ci`, `npx playwright install --with-deps --only-shell chromium`, `npm run test:e2e` (own dev server on 3123; GitHub sets `CI=true`; Playwright's default of half the runner's cores gives 2 workers). Only when that job fails (`if: failure()`), `actions/upload-artifact@v7` uploads `prototype/test-results/` (path from the repo root) as `playwright-traces-browser-tests`, kept 7 days. Each job has `timeout-minutes: 15` | GitHub's built in read only token; no secrets | a failed step fails its job. Vercel waits on the job names, so renaming a job breaks the gate until it is selected again in Vercel |
| `.github/workflows/live.yml`, workflow `Live checks` (added 15 Dec 2026) | GitHub Actions | `repository_dispatch` types `vercel.deployment.promoted` and `vercel.deployment.success`; `schedule` cron `0 7 * * *`; `workflow_dispatch`. The job runs only when `github.event_name != 'repository_dispatch' \|\| github.event.client_payload.environment == 'production'`, so preview events are ignored. Checks out `${{ github.event.client_payload.git.sha \|\| github.sha }}`. `permissions: contents: read`. `concurrency` group `live-${{ github.event.client_payload.git.sha \|\| github.run_id }}` with `cancel-in-progress: true`, so when both events arrive for one deploy the later one replaces the earlier run and the suite runs once per deploy (updated after the cross check) | job `Live site` (explicit `name: Live site`): `npm ci`, the same Playwright install, `npm run test:e2e` with `PLAYWRIGHT_BASE_URL` set; on failure uploads `prototype/test-results/` as `playwright-traces-live-site`, kept 7 days | read only token; no secrets | live link down or wrong: the run fails and GitHub emails the author. GitHub only runs a dispatch or scheduled workflow from the file on `main`; those runs show in the Actions tab, not as checks on a commit, so they never touch the badge or the deploy gate |
| Vercel Deployment Checks (added 15 Dec 2026) | Vercel project setting, once, by the author | the two CI checks, picked from the list Vercel shows once a `CI` run has finished on the repo (expected `Checks` and `Browser tests`, possibly listed as `CI / Checks` and `CI / Browser tests`); build step 13 records the exact strings here. Recorded during `/develop`, 15 Dec 2026: the author added `Checks` and `Browser tests`, the names GitHub gives the two check runs | production builds are created but not given `pike-quote-builder.vercel.app` until both checks pass; Force Promote in Vercel overrides it by hand | the author's Vercel login | not offered on Hobby: the AC-12 fallback applies |
| `playwright.config.ts` (updated 15 Dec 2026) | Test config | `CI` environment variable | `retries: process.env.CI ? 1 : 0`; nothing else changes | n/a | a test that passes only on its retry is reported as flaky |
| `tests/e2e/public-demo.spec.ts` (added 15 Dec 2026) | Browser tests | none | the prototype notice test moves here from `configure-quote.spec.ts`; adds the AC-14 checks, using Playwright's `request` fixture for headers and status codes | n/a | none |
| Root `README.md` badge (added 15 Dec 2026) | Docs | none | `[![CI](https://github.com/ap21act/pike-quote-builder/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ap21act/pike-quote-builder/actions/workflows/ci.yml)` on the live demo line | public | none |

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
| CI setup | Node version | `engines.node` `24.x` in `prototype/package.json`, read by `setup-node`; no second copy of the version in the workflows |
| CI setup | Action versions | The latest major tags on 15 Dec 2026, read from each action's GitHub releases: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7` |
| Deployment Checks | Check names | The explicit CI job names `Checks` and `Browser tests`, picked from Vercel's own list after one CI run; the exact strings Vercel shows are recorded in the API surface row at build step 13 |
| Live checks | Base URL | `https://pike-quote-builder.vercel.app`, the production domain Vercel lists (the same value as the README), set once as `env` in `live.yml` |
| Live checks | Commit under test | `github.event.client_payload.git.sha` from Vercel's dispatch, else `github.sha` (the tip of `main` for dispatch, scheduled and manual runs) |
| Live checks | Which events count | `client_payload.environment` equal to `production`; preview events are skipped. Build step 12 records which event types actually arrive, and the spec keeps only those |
| Live checks | Daily time | 07:00 UTC, decided here (08:00 in the UK in winter) |
| README badge | Badge image and link | GitHub's badge path for workflow file `ci.yml` on branch `main` of `ap21act/pike-quote-builder` |

**Key invariants**:
- Production always serves the last successful build of `main`.
- No page of the production site can be indexed: header and meta tag on every response.
- No personal email appears in the public history.
- The engine, the data and the 61 unit tests are untouched by this feature; the worked example stays £10,712.69.
- Nothing secret is committed: there are no environment variables, and `.env*` stays gitignored. The only personal detail in tracked files is the Mac user name inside a verbatim prompt in `docs/ai-disclosure.md`, kept on purpose because the university asked for prompts as used.
- The history is rewritten only before the first push; nothing is pushed until step 6.
- Running the browser tests against production is safe: each Playwright context has its own browser storage, so tests never see each other's or a reviewer's changes, and "today" comes from `settings.todayIso`, not the clock. Seven tests in parallel is a trivial load; a few more, once a day and after each deploy, still is.
- CI needs no secrets and writes nothing: both workflows run with a read only token (added 15 Dec 2026).
- With Deployment Checks on, production only ever serves a commit whose `CI` passed (added 15 Dec 2026).

**Security model**:
Production is public and read only from the server's view: the server holds no data and accepts no writes; each visitor's edits live in their own browser. Previews stay behind Vercel's default login. No secrets, no credentials, no personal data beyond made up demo records. The public repo includes `docs/` (decisions, AI disclosure) by design; the author confirms the brief allows public code (Follow-up).

CI (added 15 Dec 2026): the workflows hold no secrets and get a read only `GITHUB_TOKEN`, so a pull request from a fork cannot reach anything sensitive; GitHub also asks the author to approve a first time contributor's run. Only Vercel's GitHub app can send the `repository_dispatch` event, and at worst it starts a read only test run.

**Configuration required**:
- `PLAYWRIGHT_BASE_URL`: optional, test time only; aims the browser tests at a deployed URL (production only; previews are protected). Never set on Vercel.
- Prerequisite the author does once in the Vercel dashboard: import `ap21act/pike-quote-builder` with Root Directory `prototype`, giving Vercel's GitHub app access to the repo when asked. The CLI path (`vercel login` first) is the fallback.
- Prerequisite the author does once in the Vercel dashboard (added 15 Dec 2026): Project Settings, Deployment Checks, add the GitHub checks `Checks` and `Browser tests`, with automatic production aliasing left on. Not stored in the repo.

**Critical test scenarios**:
- Happy path: fresh browser opens the production link, quotes list shows, PQ-2027-0001 is £10,712.69, all 7 browser tests pass against the live link, verifies **AC-1**, **AC-2**
- Failure case: a push whose build fails leaves the previous production deployment serving, verifies **AC-9**
- Indexing: `curl -I` on the home page, `/quotes/q-2027-0001-r1` and a made up 404 path shows `X-Robots-Tag: noindex, nofollow`; the page source has the robots meta tag; `/robots.txt` does not disallow, verifies **AC-4**
- Auth/permission: push a throwaway branch with a trivial commit; its preview URL opened without a Vercel login is refused, production still opens with no login and is unchanged; then delete the branch, verifies **AC-7**, **AC-1**
- Privacy: `git log --format='%an <%ae> | %cn <%ce>' | sort -u` on the public repo shows only the noreply address in both fields, verifies **AC-6**
- Regression: `npm run test:e2e` with no `PLAYWRIGHT_BASE_URL` starts the local server; `npm test` shows 61 passing, verifies **AC-10**
- CI happy path: a push to `main` turns both `CI` jobs green, and production moves to the new build only after that, verifies **AC-11**, **AC-12**, **AC-7**
- CI gate failure (exact steps updated after the cross check):
  1. Note which deployment `pike-quote-builder.vercel.app` points to (`get_deployment` on the domain, record its id).
  2. On a throwaway branch, break one unit test (a test file only, so the app itself is unchanged) and push; `CI` goes red on that commit.
  3. Through the Vercel connector, `create_deployment` with `target: production` and `gitSource` naming `ap21act/pike-quote-builder`, the branch and that commit.
  4. Once it has built, `get_deployment` on the domain again: it must still point to the id noted in step 1.
  5. Delete the branch. If the gate failed open, put production back on the noted deployment (promote it, or push `main` again) and take the AC-12 fallback. Because only a test changed, even a gate that failed open serves a working app.
  Verifies **AC-12**
- Live checks: `gh workflow run "Live checks"` goes green; the next production deploy starts a run by itself, testing the deployed commit, verifies **AC-13**
- Indexing in the suite: the new tests pass locally, in CI and against the live link, verifies **AC-14**
- Badge: the README badge shows the `CI` result on `main` and links to its runs, verifies **AC-15**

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
9. [x] Replace the README's "to follow" line with the real production and GitHub links and the rights line, add decision #52 (host and public demo) to `docs/decisions.md`, push to `main`, and confirm production redeploys on its own. Then push a throwaway branch, confirm its preview refuses a visitor with no Vercel login, and delete the branch, satisfies **AC-7**, **AC-8**

Continuous integration (added 15 Dec 2026), still Tracer Bullet: first prove the checks in the suite, then get one real CI run green on GitHub, then thicken it with the live checks, the deploy gate and the badge.

10. [x] Add `tests/e2e/public-demo.spec.ts` with the notice test moved from `configure-quote.spec.ts` and the AC-14 checks, and set `retries: process.env.CI ? 1 : 0` in `playwright.config.ts`. Run the suite locally and against the live link, satisfies **AC-14**, **AC-2**, **AC-10**
11. [x] Add `.github/workflows/ci.yml` exactly as in the API surface table. Ask the author, push to `main`, and watch both jobs go green on GitHub, satisfies **AC-11**
12. [x] Add `.github/workflows/live.yml` as in the API surface table and push it. Start it once with `gh workflow run "Live checks"` and see it pass, then confirm the next production deploy starts a run by itself, and record which event types arrived and the `client_payload.environment` value seen; drop any event type that never arrives. If no dispatch run appears at all, record that in Follow-up (the daily and manual runs still cover the live link), satisfies **AC-13**
13. [x] The author turns on Deployment Checks in the Vercel project, picking the two CI checks from Vercel's list; record the exact strings in the API surface row. Prove the gate with the exact steps in Critical test scenarios. If Hobby does not offer the setting, record the AC-12 fallback in Consequences instead, satisfies **AC-12**, **AC-7**
14. [x] Add the CI badge to the live demo line of the root README, add decision #53 (CI and the deploy gate) to `docs/decisions.md`, push, and check the badge shows passing, satisfies **AC-15**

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

- CI (added 15 Dec 2026): a push now takes a few minutes longer to go live, because Vercel waits for both CI jobs.
- The deploy gate lives in Vercel's dashboard, not the repo, and Vercel's docs do not say whether Hobby includes Deployment Checks. Turning the gate off is a dashboard change, not a commit.
- Renaming a CI job silently drops it from the gate until it is picked again in Vercel.
- The gate's proof failed open (recorded during `/develop`, 15 Dec 2026, build step 13). Hobby does offer Deployment Checks, and the author turned them on with `Checks` and `Browser tests`. Yet a production deployment of commit `31d9ec9`, made through the Vercel connector after its `Checks` job had failed, was given `pike-quote-builder.vercel.app` about a minute later, and Vercel added no check of its own to the commit. Production was promoted back to `dpl_EVfuXkJCra4V6xXBTC96bd6ReEmP` and the branch deleted. A push to `main` with a failing check was not tried, so whether the gate holds a Git push is unknown. By the author's choice, made before the proof, the AC-12 fallback applies: treat production as deploying every push, with a failure shown as a red cross on the commit and on the badge.
- `Live checks` depends on the network and on GitHub's schedule (scheduled runs can start late, and GitHub pauses them after 60 days with no activity in the repo). A failure emails the author, including on days nothing changed.
- CI's browser tests run against the dev server, as locally, not the production build; the production build is covered by the `Checks` job's `npm run build` and by `Live checks`.
- One retry in CI keeps a single network hiccup from blocking a deploy, but it can hide a test that is starting to fail; Playwright marks such tests as flaky in the output.
- Actions are pinned by major tag (`@v7`), trusting GitHub's own `actions` organisation, rather than by commit hash.
- When two pushes land on `main` close together, the earlier one's Vercel build may never be promoted (the later one replaces it). Expected, not a fault.
- `Live checks` tests the commit Vercel reported; if `main` moves on quickly it can trail production by one push. Accepted for a demo.
- Scheduled runs only notify the author if their GitHub notifications for Actions are on.

**Neutral**:
- `output: 'standalone'` in `next.config.ts` stays; Vercel ignores it, and it still serves anyone hosting the app in a container later.
- The demo's fixed "today" (14 Dec 2026) is unchanged, so the live worked example matches the docs.

## Follow-up

- [ ] Confirm the university brief allows the code and docs to be public before step 6.
- [ ] Hosting (Vercel) is not yet in root `AGENTS.md` `## Stack`; it applies project wide and belongs there (`/sync` reconciles).
- [ ] Log this session's prompts and answers in `docs/ai-disclosure.md`, as the project's university rule requires.
- [ ] CI is not yet in root `AGENTS.md` (`## Commands` and `## Stack`); it applies project wide (`/sync` reconciles).
- [ ] Confirm Vercel's GitHub app sends `repository_dispatch` events to this repo; the deployments list showed no GitHub Deployments, only commit statuses, so watch the first production deploy after build step 12. Recorded during `/develop`, 15 Dec 2026: no event arrived, so no run started by itself, after two production deploys (the CI push `89b2ce1`, watched for 20 minutes, and the gate proof `31d9ec9`). The manual run passed and the daily run still covers the live link; the trigger stays in `live.yml` in case the events start. Worth checking: whether Vercel's app on GitHub has a permission request waiting.
- [x] Confirm whether Hobby offers Deployment Checks (build step 13); if not, AC-12 uses its fallback. It does; the gate still failed open in its proof, so the fallback applies (see Consequences).
- [ ] The Vercel project setting still says Node 26.x while `engines` pins 24.x; setting the project to 24.x removes the build warning (found by `/check verify`, 15 Dec 2026).

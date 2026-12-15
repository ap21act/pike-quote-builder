# Verify: publish a live demo · spec 0001 · updated 2026-12-15
_Steps derived from spec 0001 acceptance criteria and its Value sourcing table. `/check verify` runs these; `/test` locks the durable ones._

Live link: https://pike-quote-builder.vercel.app · Repo: https://github.com/ap21act/pike-quote-builder

## UI / manual
- [x] Open https://pike-quote-builder.vercel.app in a private window, no login → the quotes list shows the 7 seed quotes → AC-1
- [x] Open PQ-2027-0001 on the live link → total £10,712.69, Priority +10%, 12 working days from 14 Dec 2026 → AC-2
- [x] On the live link, change the quantity of PQ-2027-0001 to 40, reload → it stays 40; click Reset demo data and accept → after reload it is 1,000 books and £10,712.69 again → AC-3
- [x] On the live link, look at the bottom of the sidebar (desktop) and open the menu at a phone width → both show "Prototype for a university brief. Rates are estimates, and your changes stay in this browser." → AC-5
- [x] The browser tab reads "Pike Quote Builder (prototype)" → AC-5
- [x] Open a preview URL of any branch other than `main` in a private window → Vercel asks you to log in; production still opens with no login → AC-7
- [x] The root README shows the live link, the GitHub link and the line "All rights reserved: you may read and run this code, not reuse it." → AC-8

## Commands
- [x] `cd prototype && PLAYWRIGHT_BASE_URL=https://pike-quote-builder.vercel.app npx playwright test` → 8 passed → AC-2, AC-5
- [x] `for p in / /quotes/q-2027-0001-r1 /no-such-page; do curl -sI https://pike-quote-builder.vercel.app$p | grep -i x-robots-tag; done` → `noindex, nofollow` three times → AC-4
- [x] `curl -s https://pike-quote-builder.vercel.app/ | grep -o '<meta name="robots"[^>]*>'` → `content="noindex, nofollow"`; `curl -s -o /dev/null -w '%{http_code}' https://pike-quote-builder.vercel.app/robots.txt` → 404 (nothing blocks crawling) → AC-4
- [x] `curl -s https://pike-quote-builder.vercel.app/ | grep -oE '<meta property="og:title"[^>]*>|<meta name="twitter:title"[^>]*>'` → both "Pike Quote Builder (prototype)" → AC-5
- [x] `gh repo view ap21act/pike-quote-builder --json visibility,defaultBranchRef` → PUBLIC, main; `gh api repos/ap21act/pike-quote-builder/license` → 404 (no license) → AC-6
- [x] `git log origin/main --format='%ae %ce' | sort -u` → only `132650292+ap21act@users.noreply.github.com` → AC-6
- [x] Push a commit to `main` → a new production deployment appears in Vercel for that commit and becomes Ready; the live link serves it → AC-7
- [x] `cd prototype && node -e "console.log(require('next/package.json').version)"` → 15.5.31; `npm audit --omit=dev` → only the bundled PostCSS (via `next`) and `xlsx` advisories, both recorded in the spec → AC-9
- [x] Latest production build log in Vercel → "Node.js Version 24.x will be used" and the build is Ready → AC-9
- [x] `cd prototype && npm run test:e2e` with no `PLAYWRIGHT_BASE_URL` → starts its own dev server on port 3123, 8 passed; `npm test` → 61 passed → AC-10

## Value sourcing checks
- [x] Production link is the domain Vercel lists for production (`pike-quote-builder.vercel.app`), not a per deployment URL (those redirect to Vercel login) → AC-1
- [x] The README links match what Vercel and GitHub report, character for character → AC-8
- [x] The worked example total comes from the unchanged engine and `settings.todayIso` 2026-12-14: the live figure equals the local figure → AC-2

## Acceptance-criteria coverage
- AC-1 … live link with no login, production domain check · AC-2 … PQ-2027-0001 total, live browser tests, same figure locally · AC-3 … Reset demo data · AC-4 … header on three pages, meta tag, no robots.txt block · AC-5 … sidebar notice desktop and mobile, three titles · AC-6 … public repo, no license, noreply emails · AC-7 … push to main redeploys, preview needs login · AC-8 … README links and rights line · AC-9 … Next.js 15.5.31, audit as recorded, Node 24.x build · AC-10 … local e2e default and 61 unit tests

---

# Verify: continuous integration (AC-11 to AC-15) · spec 0001 · added 2026-12-15
_Appended by `/develop` after build steps 10 to 14. The browser suite now has 13 tests (was 8), so the AC-2 and AC-10 counts above read 13 from here on._

## UI / manual
- [ ] Open the repo's README on GitHub → the CI badge sits on the live demo line, reads "passing", and links to the `CI` workflow's runs → AC-15
- [ ] GitHub, Actions, `CI` → a run exists for each push to `main`, with jobs `Checks` and `Browser tests`, both green on the tip of `main` → AC-11
- [ ] Vercel, project `pike-quote-builder`, Settings, Build and Deployment, Deployment Checks → `Checks` and `Browser tests` are listed as required → AC-12

## Commands
- [ ] `gh run list --repo ap21act/pike-quote-builder --workflow ci.yml --branch main --limit 1` → `success` on the latest `main` commit → AC-11
- [ ] `gh run view <that run> --log | grep -E "passed"` → `Browser tests` reports 13 passed, run against its own dev server on port 3123 → AC-11, AC-14
- [ ] Open a pull request from a branch, then close it → `CI` runs for both the push and the `pull_request` event; `gh workflow run CI --repo ap21act/pike-quote-builder` also starts a run → AC-11
- [ ] On a throwaway branch, break one browser test and push → `Browser tests` fails and the run has the artifact `playwright-traces-browser-tests`, kept 7 days; delete the branch → AC-11
- [ ] On a throwaway branch, push a commit that breaks only a test → that commit shows a red cross, and only main's badge stays "passing" (badges follow `main`); delete the branch → AC-12 (fallback)
- [ ] Gate on a Git push (not yet tried, see the spec's Consequences): push to `main` a commit whose `Checks` fail (a test file only), confirm whether `pike-quote-builder.vercel.app` keeps serving the previous deployment, then revert → AC-12
- [ ] `gh workflow run "Live checks" --repo ap21act/pike-quote-builder` → job `Live site` green, 13 passed, and no `[WebServer]` lines in the log (it hit the live link) → AC-13 (c), AC-14
- [ ] After 07:00 UTC the next day: `gh run list --repo ap21act/pike-quote-builder --workflow live.yml --event schedule` → one run, green → AC-13 (b)
- [ ] After a production deploy: `gh run list --repo ap21act/pike-quote-builder --workflow live.yml --event repository_dispatch` → one run for that deploy, checking out the deployed commit (none had arrived on 15 Dec 2026, see the spec's Follow-up) → AC-13 (a)
- [ ] `cd prototype && npm run test:e2e` → 13 passed locally, including the 6 tests in `public-demo.spec.ts` → AC-14, AC-10
- [ ] `cd prototype && PLAYWRIGHT_BASE_URL=https://pike-quote-builder.vercel.app npm run test:e2e` → 13 passed against the live link → AC-14, AC-2

## Value sourcing checks
- [ ] CI Node version: the `setup-node` step log resolves Node 24.x from `prototype/package.json`, and neither workflow names a version of its own → AC-11
- [ ] Action versions: both workflows use `actions/checkout@v7`, `actions/setup-node@v7` and `actions/upload-artifact@v7` → AC-11
- [ ] Check names: `gh api repos/ap21act/pike-quote-builder/commits/<sha>/check-runs --jq '.check_runs[].name'` lists exactly `Checks` and `Browser tests`, the strings recorded in the spec's API surface → AC-12
- [ ] Live base URL: `PLAYWRIGHT_BASE_URL` in `live.yml` equals the README's live link and the production domain Vercel lists → AC-13
- [ ] Commit under test: a manual or scheduled `Live checks` run checks out the tip of `main`; a dispatch run checks out `client_payload.git.sha` → AC-13
- [ ] Which events count: a dispatch for a preview deployment skips the `Live site` job; only `environment: production` runs it (testable once Vercel's events arrive) → AC-13
- [ ] Daily time: `live.yml` has the cron `0 7 * * *` (07:00 UTC) → AC-13
- [ ] Badge: the README badge URL is `actions/workflows/ci.yml/badge.svg?branch=main` on `ap21act/pike-quote-builder` → AC-15

## Acceptance-criteria coverage
- AC-11 … CI on push, pull request and by hand, two jobs green on `main`, traces on failure, Node and action tags · AC-12 … gate setting, check names, fallback red cross, Git push gate still to try · AC-13 … manual, daily and dispatch runs, live URL, commit under test, preview events skipped · AC-14 … header, head and robots.txt tests locally, in CI and live · AC-15 … badge on the live demo line, passing, linked to the runs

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

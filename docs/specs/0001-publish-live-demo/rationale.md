# 0001. Publish the prototype as a public live demo on Vercel: rationale

_The decision record behind [index.md](index.md). `/develop` builds from index.md and skips this file._

## Context

> ⚠️ Premise note: a public link puts the exact Next.js version in front of anyone. The app pins `next` `^15.4.9`, and Next.js had several security advisories in late 2025 (fixed in later 15.x patches); Vercel has refused to deploy affected versions before. Going public on an unpatched version invites a blocked deploy or a real exposure. The right framing is "patch, then publish": upgrade to the latest 15.x patch as the first build task, not as an afterthought.

The prototype only runs on this computer (`npm run dev`). The README promises reviewers a live link and a GitHub link, and decision #6 in `docs/decisions.md` says reviewers should be able to try it in one click, with no login. The submission deadline is close, so this has to be quick, cheap (free), and low risk.

The app is a client side Next.js 15 App Router app: all data is JSON bundled into the build, and each visitor's changes are saved only in their own browser (localStorage). There is no database, no API, no secret and no environment variable. Dynamic routes such as `/quotes/[id]` must work for quotes that a visitor creates in their browser, which have no page generated in advance.

The app uses the real Pike Textiles name with estimated rates and made up customers. A public, searchable copy could be mistaken for a real Pike service. The repo also has no remote yet, and its one commit carries a personal email that a public repo would publish.

If nothing is decided, the README keeps "to follow", reviewers can only read screenshots, and the most visible part of the submission is missing.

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

## Rationale

The forces are a close deadline, a zero budget, and an app whose dynamic routes must work for data that only exists in the visitor's browser. Vercel is the one option that serves this Next.js app exactly as it runs locally, with nothing added to the codebase: no adapter to maintain (Cloudflare), no route rewrite (GitHub Pages), no new tooling to set up (Netlify). Boring and proven matters more than edge speed for a demo a handful of reviewers will open.

The Hobby plan's non commercial limit fits a university submission. It becomes a real constraint only if Pike adopts the tool, at which point the at scale design (a database and an API) changes the hosting question anyway.

Connecting the repo, rather than deploying by hand, keeps the promise in the README honest: the live demo is always the code reviewers read on GitHub. Keeping the demo out of search with a header plus a meta tag (and deliberately no `robots.txt` block, which would stop crawlers from seeing the noindex at all) protects Pike's name without hiding the link from reviewers.


## Continuous integration (added 15 Dec 2026)

### Context

The demo is live, but nothing runs the tests except the author's own computer. Vercel deploys every push to `main` whether or not the tests pass, so a change that breaks the worked example (£10,712.69) could reach reviewers. Nobody would hear about it until a reviewer did. The repo is public, so GitHub Actions minutes are free, and the app has no secrets. The author asked for CI as part of the demo: reviewers should see the tests pass, and a broken change should stay off the live link.

Vercel offers two hooks into GitHub Actions. Deployment Checks hold a production build back until chosen GitHub checks pass. `repository_dispatch` events (such as `vercel.deployment.promoted`) start a workflow when a deployment changes state. Vercel's docs do not say which plans include Deployment Checks.

### Options considered: how CI relates to deploys

**Option A: Vercel waits for CI (Deployment Checks).** Vercel keeps deploying from Git; production only moves once the chosen CI jobs pass.
- Pros: a red CI run never reaches reviewers; no secret to store; pushes still reach Vercel exactly as before.
- Cons: the setting lives in Vercel's dashboard, not the repo; Hobby availability is unconfirmed; deploys wait a few minutes longer.

**Option B: no gate, CI only reports.** Vercel deploys every push; CI shows a red cross when something breaks.
- Pros: the simplest; nothing to set up outside the repo.
- Cons: a broken change still goes live, and the badge turns red in front of reviewers while it does.

**Option C: deploy from GitHub Actions.** Turn off Vercel's Git deploys (`git.deploymentEnabled: false`) and let a workflow run `vercel deploy --prod` after the tests.
- Pros: full control in one file in the repo.
- Cons: needs a Vercel token stored as a GitHub secret, three more settings to keep in step, and it replaces the Git deploy that AC-7 already proves.

### Options considered: when to test the live link

After each production deploy plus daily plus on demand (chosen); after each deploy only; on demand only. A daily run is the only one that notices the site going down on a day nothing changed, which matters while reviewers are looking.

### Options considered: where the header checks live

As Playwright tests (chosen), so one command proves them locally, in CI and live; or as a curl script inside the live workflow only, which would leave them untested locally.

### Rationale

The engineer chose Option A, the live checks after each deploy plus daily, a README badge, and the header checks as Playwright tests: each was the recommendation. Option A is the only one that meets the author's goal (a broken change stays off the live link) without adding a secret or replacing the Git deploy the rest of this spec relies on. Option B is the fallback if Hobby lacks Deployment Checks, so the spec states it in AC-12 up front rather than leaving the build to improvise. Option C is the most control, but a deadline week is the wrong time to swap a working deploy path for one with a stored token.

Listening for `vercel.deployment.promoted`, rather than the end of the CI run, tests the live link only once production really serves the new build, so the live checks never race the deploy.

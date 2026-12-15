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


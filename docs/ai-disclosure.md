# Use of AI

The University asked: "If you use AI to assist, please disclose this, and provide us with the name
of the AI tool(s) used and all prompts used." This file answers that for all the work in this
repository, from 11 to 16 December 2026.

## Summary

I used AI throughout this project. It researched, drafted, built and checked. The design choices
were mine. The main assistant was Claude Code (Anthropic, model Claude Opus 5.5). Google Stitch
made the screen designs. Google AI Studio made the first version of the app's screens.

| | |
|---|---|
| Design decisions logged | 56, each saying who raised it ([`decisions.md`](decisions.md)) |
| Raised by me | 38. In 11 of these the AI then found facts or refined the idea |
| Raised by the AI | 18. I made the call on each; #54 to #56 still need my review |
| Prompts | Every prompt I typed into Claude Code for this work, word for word, in the [appendix](#appendix-every-prompt-as-typed) |

When I disagreed with the AI's recommendation, I overruled it. For example:

- Rules can change the price, not only warn or block. The AI suggested warn or block only
  (decision #26).
- How many swatches fit in a book is calculated from the page layout and the swatch size, a method
  I set out, instead of a fixed number per book (#14, #28).
- The UI sketch has six screens, not the four the AI recommended (14 Dec).
- The designer's price overrides stay in the prototype, each change logged. The AI recommended
  removing them (14 Dec).

When planning the live demo and CI (15 Dec), I added the live demo to the plan myself. On the
technical questions that followed (hosting, repository, CI design) I accepted the AI's recommended
option each time.

## How I worked with AI

1. **The problem before the design.** I used the AI to research Pike Textiles (its website,
   terms and product range) and to test my reading of the brief before designing anything.
2. **I set the design; the AI wrote it up.** I decided the structure and the business rules. The
   AI drafted them as the data model (`docs/diagrams/erd.dbml`), the pricing model and the decision
   log. I reviewed each draft in my editor and asked for changes.
3. **The AI questions me, it doesn't decide.** I asked it to list open gaps and edge cases and put
   each to me with a recommendation. Where its options didn't fit, I wrote my own answer.
4. **Review against the brief.** I had the AI review the finished model for errors and against
   each line of the brief. It found real mistakes, for example fabric waste counted twice for
   round swatches (#39).
5. **The screens come from the design.** The Stitch prompts were written from the data model.
   AI Studio turned the screens into a first app. Claude Code then took every hard coded price and
   rule out of that app and moved them into data files, so the screens only show what the pricing
   engine works out.
6. **A defined process for shipping.** For the live demo I had the AI follow a fixed sequence of
   skills: scope, project notes, a written spec, the build, then verification against the spec. A
   second model, one that had not written the spec, cross checked it before the build.
7. **A final check against the brief.** This found three gaps: the architecture diagram, the
   requirements list and the write up of how the design works at scale. They are now drafted
   (#54 to #56) and waiting for my review.

## Tools

| Tool | Maker | What it did | When |
|------|-------|-------------|------|
| Claude Code, model Claude Opus 5.5 | Anthropic | The main assistant, in the terminal and in VS Code. It researched Pike, questioned me on gaps, and drafted the data model, pricing model, decision log and other docs from my decisions, then reviewed them. It wrote the Stitch prompts and built the prototype and its tests from the AI Studio app. It set up the public repository, Vercel hosting and CI. At the end it checked the work against the brief and drafted the requirements list, the architecture diagrams and the architecture write up | 11 to 16 Dec |
| Claude Sonnet 5.5 and Claude Haiku 5.5, as helper agents inside Claude Code | Anthropic | Sonnet cross checked the live demo's spec twice, as a model that had not written it. Haiku searched for agent skills to suit the stack | 15 Dec |
| Google Stitch, on its website | Google | 11 Dec, 23:04 to 23:14: a first set of 4 screen designs and a design system, "Pike Quote Builder App", made before the data model. 14 Dec, 01:04 to 02:14: the 13 screens the app was built from, made in a copy of the AI's 14 Dec project: newer designs of its 6 screens plus 7 more | 11 and 14 Dec |
| Google Stitch, model Gemini 3.8 Flash, used by Claude Code | Google | 6 screens made from prompts the AI wrote from the data model, in the style of the 11 Dec design system. Every prompt and every later fix is in `docs/ui/stitch-prompts.md`. They were replaced in `docs/ui/` on 15 Dec by the 13 screens above, and are still in git history | 14 Dec |
| Google AI Studio (Build), Gemini | Google | The first version of the app (Next.js), made from the 13 Stitch HTML exports. These are kept with the prompt in `prototype/design/`. Its screens were the starting point for `prototype/`. Its prices, sample data and rule checks were all replaced | 14 Dec, before 02:45 |

**Skills** are written instructions that Claude Code loads for a task.

| Skill | Source | Used for | When |
|-------|--------|----------|------|
| scope, audit, architect, develop, check | JavaScript Mastery | The live demo: the scope, the project notes (`AGENTS.md`), spec 0001, the build, and `/check verify` against the spec | 15 Dec |
| brainstorming | Superpowers plugin | Planning a piece of work through questions to me before starting it (twice) | 14 Dec |
| deployments-cicd | Vercel plugin | Notes on Vercel deployments, read while building CI | 15 Dec |
| ego-browser | Third party | Opening Pike's website to read its product pages and terms | 12 Dec |
| mermaid-api | Mermaid | One test render of a rectangle. Not used for the project's diagrams | 12 Dec |
| mermaid-diagrams | Third party | Notes on Mermaid flowcharts, read before drawing the architecture diagrams | 16 Dec |
| tailwind-4-docs, vitest, nextjs-app-router-patterns | lombiq, antfu, wshobson | Installed by audit as reference notes for the AI | 15 Dec |

**Connectors** let Claude Code use another service.

| Connector | Maker | Used for | When |
|-----------|-------|----------|------|
| Context7 | Upstash | Documentation lookups: DBML (12 and 15 Dec), Vitest (14 Dec), and Next.js headers, the Vercel CLI, GitHub's setup-node and Playwright on CI (15 Dec) | 12 to 15 Dec |
| Vercel | Vercel | Creating the Vercel project; reading deployments and their events; starting and promoting deployments to test the deploy gate; reading deployments again during verification | 15 to 16 Dec |
| Google Stitch | Google | Making the 6 screens (14 Dec). On 16 Dec, reading the project list to look for the prompts typed on the website (Stitch does not keep them) | 14 and 16 Dec |
| Playwright | Microsoft | One attempt to open a page (16 Dec). The browser was busy, so the AI used the project's own Playwright instead | 16 Dec |

Claude Code also ran one web search and sent a helper agent to read Pike's web pages (12 Dec). It
read the skills' GitHub pages before installing them. It downloaded the GOV.UK bank holiday list
(https://www.gov.uk/bank-holidays.json) to check the dates in the data (14 Dec). It sent two
helper agents to rewrite the customer and admin pages while it wrote the quote pages (14 Dec), and
one to read Vercel's documentation on Deployment Checks (15 Dec).

Not AI: Vitest and Playwright (they run the tests), GitHub Actions (CI), Vercel (hosting), the
Mermaid CLI (`scripts/render-diagrams.sh` draws the diagram PNGs from text on this computer),
dbdiagram.io and DBML (the data model's format), and Chromium (it draws the UI PNGs in `docs/ui/`
from Stitch's HTML).

## What I decided

- **The decisions.** `decisions.md` logs 56 design decisions and who raised each one. I raised
  38; in 11 of those the AI then found facts or refined the idea. The AI raised 18. I made the
  final call on each, often by writing my own answer instead of picking one of the AI's options
  (marked "Typed" in the appendix). Decisions #54 to #56 are AI drafts still waiting for my review.
- **The questions that shaped the model:** who supplies the fabric; whether the system is only
  for furniture; whether the swatch shape changes the cost; how the date required should change
  the price; how one order splits across several delivery sites; whether colour affects cost.
- **The swatch fit method:** margins on all four sides, gaps between rows and columns, and any
  swatch shape fitted by its size, so the system works out how many swatches a book holds (#28).
- **Changes to the AI's drafts.** I asked for a users table with roles and fuller customer
  details, moved the data model from Mermaid to dbdiagram.io, split books, end uses, materials
  and deliveries into their own tables, linked the date required to the price, and set that each
  customer's fabrics belong to that customer only.
- **Working assumptions where the brief is silent:** percentages multiply for now, UK deliveries
  only, a changed quote becomes a new revision, no discounts, and factory capacity is out of
  scope. Most are listed as open questions for Pike in `pricing-model.md`.
- **The build (14 Dec).** I had the first app made in Google AI Studio from the Stitch designs,
  then asked Claude Code to make it work with all data and rules kept as data, not in a database.
  I chose where it lives, to keep the price boxes a designer can type over (each change logged),
  to use the values in `pricing-model.md` instead of AI Studio's, and how to test it.
- **The live demo (15 Dec).** I decided to put a working demo online for the reviewers, with a
  public repository, to run the prototype through the full skill process, and to make CI part of
  the demo (#52, #53).

## How the AI's work was checked

- **My reviews.** I reviewed the data model in my editor at each stage and asked for changes
  where it didn't match how I think the business works.
- **AI reviews, decided by me.** The AI reviewed the finished model for errors and against each
  line of the brief. That found errors I had missed, such as fabric waste for round swatches being
  counted twice (#39). The same AI wrote the model, so I don't count these as independent checks;
  I decided each finding myself.
- **A second model.** On 15 Dec a different model (Claude Sonnet 5.5) cross checked the live demo
  spec before any build: it found 11 gaps, then 5 more plus 2 wording fixes in the CI part. I chose
  to apply the fixes each time.
- **A traceable decision log.** Every decision records who raised it. A decision that later
  changed keeps its row, marked "replaced by", "revised by" or "corrected by", so the earlier
  thinking can still be followed. Drafts from before 15 Dec were not kept; the git history starts
  with the baseline commit at 22:45 on 15 Dec.
- **Checks by script.** For the UI screens, the AI checked that every price, code and date in each
  prompt appears on its screen, and listed each change it made to Stitch's screens in
  `docs/ui/stitch-prompts.md`. For the requirements list, it checked each "Built" or "Partly"
  against the code, and that the numbering has no gaps. For the architecture write up, it copied
  the two example rows from the live price list and checked its claims about the prototype against
  the code.
- **Tests.** The AI wrote 61 unit tests of the pricing engine and the seed data, 7 browser tests
  of the Configure quote screen, and browser tests that the demo is labelled as a prototype and
  kept out of search engines (`prototype/tests/`). The engine tests check the worked example in `pricing-model.md`
  (£10,712.69) and its edge cases. All of them run on every push in GitHub Actions, and the
  browser tests also run against the live link. The same AI wrote the code and the tests, so they
  show the code does what the pricing model says, not that the pricing model is right.
- **Verification of the live demo (15 Dec).** `/check verify` ran the tests locally, in GitHub
  Actions and against the live link, and opened a throwaway pull request to prove CI runs on pull
  requests. Most checks passed. Two did not, and both are listed below as open.

## Open items, 16 December

1. The prompts I typed into Stitch's website (11 and 14 Dec) are not yet copied into the appendix.
   Stitch does not save them where Claude Code can read them.
2. The Gemini model AI Studio used on 14 Dec is not recorded.
3. My review of the AI's drafts for #54 to #56: the at scale architecture, the requirements list
   and the architecture write up.
4. My own checks: the worked quote in `pricing-model.md` by hand (the tests assume it is right),
   the edge cases in `pricing-model.md` tried in the app, and the 13 UI screens.
5. The two checks that failed verification. A push to `main` went live before CI had finished, so
   the deploy gate does not hold yet. Vercel's deploy events have not reached GitHub, so the live
   checks do not yet run after each deploy.

## Appendix: every prompt, as typed

How this record was made:

- Copied from Claude Code's saved session transcripts, in order. Times are UK time.
- What I typed is copied exactly, typos included. Nothing is reworded.
- Pasted text and editor selections are described in square brackets instead of copied. The brief
  is the University's own text, and the files are in this repository.
- When I stopped the AI mid reply and sent a new message, only the new message is listed.
- My answers to the AI's multiple choice questions are included, with the AI's question. "Picked"
  means I chose one of the AI's options; "Typed" means I wrote my own answer.
- Lines in italics starting with → were added while writing this file. They point to the
  decisions in `decisions.md` that a prompt led to. They are not part of the prompt.
- Left out, because I didn't write them: the instructions skills load, background task notices,
  the AI's briefs to its helper agents and their reports, and the summaries Claude Code writes
  when a session runs out of room.
- The prompts sent to Google Stitch on 14 December were written by the AI. They are copied exactly
  in `docs/ui/stitch-prompts.md`.

### Google Stitch, on its website (11 and 14 December)

Not yet copied in (open item 1). The 11 December project is "Pike Quote Builder App" (23:04 to
23:14). The 14 December one is "MIGRATED COPY of Pike Quote Builder — UI sketch from ERD
(14 Dec)" (01:04 to 02:14).

### Google AI Studio (14 December)

The prompt saved with the app (`prototype/design/prompt.txt`), sent with the 13 Stitch HTML files
in `prototype/design/` attached:

> Build me an app with screens that look like this. You can hotlink images from the html

### Session 1: research and planning (11 to 12 December)

Started in the folder where I keep my job applications, so the AI could find what I had
submitted. The project folder was set up during this session.

**1. 22:54, 11 Dec**

> okay just look into history to find out what i submitted and got text

_[Pasted: the email from the University of Suffolk inviting me to the next stage of the Pike
Textiles KTP application, with the task]_

**2. 22:56, 11 Dec**

_[The same message and email, sent again as one paste]_

**3. 00:13, 12 Dec**

> any question i should ask her related to assignment to make it clear

**4. 00:16**

> no related to project i.e.  three-piece suite of furniture is the product is just furniture because they do, specify the materials, the number and variety of colours for the set of swatches, also i am not sure about what company actually do

_→ decision #2_

**5. 00:25**

> i will give the link of live so thats fine and also the zip will contain code which they can check if needed and also github url anyway but the major question is to you is the product i..e in which the sample book will be based is this just furniture or should i add other leave the space to do so and also specify material meaning, the number and variety meaning will this be added manually in system by admin or somebody or how it will work

_→ decision #2_

**6. 00:29**

> explain like i am 5

**7. 00:32**

> one question who will provide velvet and chenille, does the Pike already has it or customer i.e. sofa company provides these and say another sofa company came in but different fabric who has it

_→ decision #1_

**8. 00:38**

> so in terms of design i will list the type of fabric, the cost per m2 or something to cut and do all than multiply by number of colour but it may depend on type of thing i..e is it rectangle or traingle or circle,

_→ decisions #3, #4_

**9. 00:41**

> i have been asked these following

_[Pasted: the five numbered tasks from the brief]_

**10. 01:10**

> i am thinking using mermaid.js for ui sketch up and ERD

_→ decision #5_

**11. 01:15**

> also for live demo do i add auth and all or just leave it

_→ decision #6_

**12. 01:19**

_[With the draft screen flow diagram (flow.mmd, lines 1–9) selected in my editor]_

> okay i am thinking of setting up the thing in folder but the issue is how much to build and all, i will provide erd and flow chart,

_[Pasted: the five numbered tasks from the brief, again]_

> from the list what else needed

_→ decision #7_

**13. 01:21**

> i am thinking of using Paper.design for ui or google stitch, for ui, Architecture diagram can't i show via flowchart with how it does via mermaid

_→ decision #5_

**14. 01:25**

> okay do me a favour /Users/eijefe/Projects/Active/pike-cpq install some skills npx skills@latest add JavaScript-Mastery-Pro/skills -a claude-code which is for the project just to develop and than we setup some and than the major thing is i don't want to let them have afeeling i can't do without ai, and of course i will tell them the build is guided by ai but how much my contribution on planning and making decision

**15. 01:38** (session 2 below ran just before this, from 01:35 to 01:37)

> marketplace add Mermaid-Chart/skills\
>  install mermaid-api@mermaid  these two plugin install it

**16. 01:39**

> but the the syntax and all i want to give you skill for that

**17. 01:41**

> just personal question what do you think they will say since i am using stich for ui and mermaid for all diagram, am i relying too much on ai

**18. 01:47**

> using /plugin marketplace add pbakaus/impeccable or /plugin marketplace add Turki-Sh/Foreman\
> /plugin install foreman@alshuaibi what do you think

**19. 01:48**

> yes

**20. 01:51**

> also let setup folder as well but first what should we start we should first finalise the erd and diagram and should be done step by step becasue ai will do it but need to make simpler as possible is the question so that we can do it architecture and all than we will start building few images using impeccable as ui design than we can build by code with logic and everything

_→ decision #8_

**21. 02:02**

> we need user table as well so we allow permissions and other to be put there, customer data should be more than name and email, other info becuase we need in the quote and i am thinking its not good enough from mermaid lets do dbdiagram.io

_→ decisions #9, #10, #11_

**22. 02:06**

_[With lines 1–182 of docs/diagrams/erd.dbml selected in my editor]_

> can you also add as example i.e. customer name as 'john duo'

**23. 02:13**

_[With lines 1–183 of docs/diagrams/erd.dbml selected in my editor]_

> one question for interview and from their website do they only sell books or the web app is for only books

_→ decision #16_

**24. 02:21**

> further simply the system i presume since i am thinking from quotes[ book quanity should come from book section i.e. we are thinking in future if we need to expand the books to say hording we can, books quanity should be there, end_use similar seperate entity, date required should also need to relate to cost since more early relates to cost increase, fabric_supplied_by do we need it as it is said to be customer right, delivery address should also come from customers [ with billing adress and delivery address list can be multiple, also associate the qunanity distribution and shipping as well since we charge differently, total_price fomes from ebigine

_→ decisions #12, #13, #15, #17 to #20_

**25. 02:24**

> okay since i am using most of ai and for demo i need to provide just the few pages i am not much worried but around my ability to think around edge cases, system design that is my priority

**26. 02:24**

_[The same message sent again, with lines 1–250 of docs/diagrams/erd.dbml selected in my
editor]_

**27. 02:36**

> connect date_required(quote) to something as incresed by some days or some standard set increse the rule will be applied and it will change the price increase, also we need some system for example, in terms of mathemiacial equation or something for the rate to go. materials its seperate entity( which are fabric different types and coulour option) other is books this is seperate in it self the books will be there types of book dimension pre exiting like a4, a3, a5 and custom if needed, than charges associated with it as well, the delivery or shipping address i.e. it will sperate since the say 1000 books will be gone to 5 different delivery sites and each will incur own cost of shipping and handaling,

_→ decisions #21 to #24, #27_

**28. 02:44**

> question me 14,25,26, and open gaps

**My answers to the AI's questions, 02:49**

- AI asked: "#14 — Where should the swatch limit live? (An A4 book holds at most 24 distinct
  swatches.)"\
  Typed: "also swatches quanity depends on the type of peice i.e if we write a4=24 but also depend
  if selected cirle or rectangle and size of it is small or big than it will factor that isn't it"
- AI asked: "#25 — Should 'what exists' (fabric types, book sizes, shipping zones) be kept separate
  from 'what it costs' (the versioned price list)?"\
  Typed: "explain like i am 5"
- AI asked: "#26 — Should rules be allowed to change the price, or only warn and block?"\
  Typed: "explain like i am five"
- AI asked: "Gap 1 — A customer's address changes after a quote was sent (the Leeds showroom
  moves). What should the old quote show?"\
  Typed: "explain like i am 5"

**My answers to the AI's questions, 02:53**

- AI asked: "#14 (follow-up) — How many swatches fit in a book depends on the swatch's shape
  (rectangle or circle) and size, not only the book (A4). How should the system know the limit?"\
  Typed: "we will allocate the gap between each swatches and margins from all sides and each row
  and column gap. plus each swatch could be any shape its dimension which will do math and gives
  the lines max allowed"
- AI asked: "#25 — Think of a café. The menu board lists what exists (tea, coffee, cake) and rarely
  changes. The price stickers change every year. Should the system keep 'what exists' (fabric
  types, book sizes, shipping zones) apart from 'what it costs' (each year's price list)?"\
  Picked: "Separate menu and stickers"
- AI asked: "#26 — Rules are like a referee. Should the referee only blow the whistle (warn) or
  stop the game (block), or also be allowed to change the score (change the price)?"\
  Picked: "Can change the score"
- AI asked: "Gap 1 — Photo or live webcam? A quote was sent for delivery to the Leeds showroom.
  Later the showroom moves. When someone opens that old quote, what should it show?"\
  Typed: "ignore this this is super rare not natural phenomenon, but make sure in billing adress
  mostly customer will have 1 but for shipping can be multiple(maybe a list)"

_→ decisions #14, #25, #26, #28, #30, #31_

**My answers to the AI's questions, 02:56**

- AI asked: "#26 follow-up — Rules can change the price. Say a small-order rule adds +10% and the
  rush band adds +20%. How should they combine?"\
  Typed: "it depends make sure note in the info is not clear since we don't know but for now
  multiply"
- AI asked: "Gap 3 — Like a postman who should only deliver to addresses on this customer's own
  list: how should the system make sure a quote's deliveries only use that customer's delivery
  addresses?"\
  Picked: "Screen + engine check"
- AI asked: "Gap 6 — Pike's terms say goods going outside the UK are 'ex works': the customer
  collects from Pike's door and arranges the transport. How should overseas orders be priced?"\
  Picked: "UK only for now"
- AI asked: "Gap 8 — Like versions of a school essay: a quote was sent, then the customer asks for
  1,200 books instead of 1,000. What should happen?"\
  Picked: "New version (rev 2)"

_→ decisions #29, #32, #33, #34_

**My answers to the AI's questions, 02:57**

- AI asked: "Gap 9 — Pike can make about 5,000 books a week. Someone asks for 20,000 books in 2
  weeks. The rush price applies, but the factory physically can't do it. What should the system
  do?"\
  Typed: "note it as not provided during project but put out of scope"
- AI asked: "Gap 11 — A customer asks 'Can you do 10% off?' How should discounts work? (Rules can
  now change the price, so an automatic volume discount, e.g. -5% over 5,000 books, is already
  possible as a rule.)"\
  Picked: "None for now"
- AI asked: "Gap 10 — With your layout maths, an A4 book with 150 mm squares holds 24 swatches.
  The designer picks 26. What should happen?"\
  Typed: "not given"

_→ decisions #35, #36, #37_

**29. 03:06**

> okay just answer how these are connected material, material colours fabric type swatches
>
> answer me with some example

**30. 03:10** (sent twice)

> also make note that does the colour also affect the cost of item or not is the same thing applied because we might need to take extra care for fabric

_→ decision #38_

### Session 2: Mermaid API test (12 December, 01:35 to 01:37)

A short separate session in the project folder, during session 1.

**1. 01:35**

_[With one line of .gitignore selected in my editor]_

> make a rectange using mermaid

**2. 01:36**

> no check i added api keys mkdir -p ~/.config/mermaid-api && (umask 077; printf 'Mermaid API key: '; read -rs k && printf 'Authorization: Bearer %s\n' "$k" > ~/.config/mermaid-api/credentials; echo) so it should

### Session 3: reviewing the data model, the UI sketch and the prototype (12 to 15 December)

**1. 03:12, 12 Dec**

_[With lines 1–413 of docs/diagrams/erd.dbml selected in my editor]_

> @docs/diagrams/erd.dbml do you see any missing or error that i haven't recorded

**2. 03:17**

> fix 1 to 3 now and also ask me with your receommended from 4-9

_→ decision #39_

**My answers to the AI's questions, 03:21**

- AI asked: "Gap 4 (shipping): quote_deliveries hangs off quote_items, so a quote with 2 items both
  going to Leeds pays the £25 delivery charge and £8 handling twice. How should deliveries be
  charged when a quote has several items?"\
  Typed: "group by address but also note not enough info provided on how it will work"
- AI asked: "Gap 4 (rule scope): the pricing formula is written for one quote item. Should
  SMALL_ORDER, MIN_QUANTITY and the one-off format (custom size) and tooling (die) charges apply
  per item or per quote?"\
  Picked the AI's recommended option: "Per item (Recommended)"
- AI asked: "Gap 5: nothing checks that the fabric colours on a quote belong to the quote's
  customer, so a quote for Acme could include another customer's fabric. How should this be
  handled?"\
  Typed: "no based on company and make sure its consistent trhoughout that each material fabric
  and colour option are per customer eventhough if it has same name or anything it will be
  different from each customer so all fabric type materials all are just for one customer only"
- AI asked: "Gap 6: working days and valid_until count from 'the quote date', but quotes only
  store created_at. A draft started on 14 Dec and sent on 21 Dec would get a band from the wrong
  day. What should quotes store?"\
  Picked the AI's recommended option: "Add sent_at and accepted_at (Recommended)"

_→ decisions #40 to #43_

**My answers to the AI's questions, 03:23**

- AI asked: "Gap 7: only total_price is saved when a quote is sent. The breakdown lines, each
  item's price and the fabric metres are worked out again every time, so after an engine change a
  reprinted sent quote may not add up to its stored total. What should be frozen at send?"\
  Picked the AI's recommended option: "JSON snapshot on quotes (Recommended)"
- AI asked: "Gap 8: if the 2027 price list is approved in December with valid_from 1 Jan, two
  price lists are 'live' at once. Which list does a quote use, and can a live list be edited?"\
  Picked the AI's recommended option: "Send-date list, read-only (Recommended)"
- AI asked: "Gap 9: working days skip bank holidays and maybe a Christmas shutdown, but the ERD
  has nowhere to store them. Where should non-working days live?"\
  Picked the AI's recommended option: "non_working_days table (Recommended)"

_→ decisions #44, #45, #46_

**3. 03:26**

> did you update erd.dbml

**4. 00:27, 14 Dec**

_[With lines 1–444 of docs/diagrams/erd.dbml selected in my editor]_

> okay based on requirement

_[Pasted: the task brief, from "A customer has asked Pike Textiles…" to task 5]_

**5. 00:30**

> yes

_→ decisions #47 to #51_

**6. 00:33**

> fill @docs/ai-disclosure.md

**7. 00:55**

> next is user interface design for app which we will just print out the designs i.e. from stitch ---

_[Pasted: tasks 3 and 5 of the brief, from "Sketch a user interface design for the app" to "how
this might be achieved at scale."]_

> first check if you can access and use the erd to do

**My answers to the AI's questions, 00:57**

- AI asked: "Which screens should the Pike quote app's UI sketch (generated in Google Stitch from
  the current ERD) include?"\
  Picked: "6 screens" (the AI had recommended 4)
- AI asked: "Which visual style should the 6 Stitch screens for the Pike quote app use? (They
  will be printed.)"\
  Picked the AI's recommended option: "Reuse 11 Dec style (Recommended)"

**8. 00:59**

> yes go ahead

**9. 02:13**

> what do you mean by Code and test at least one user interface screen of this prototype app

**10. 02:45**

> developement is in @docs/diagrams/zip/ so make it workable all data and rule nothing lives in DB right now

**My answers to the AI's questions, 02:48**

- AI asked: "The Pike quote app is currently in docs/diagrams/zip/. Where should it live?"\
  Picked the AI's recommended option: "Move to prototype/ (Recommended)"
- AI asked: "The AI Studio app lets designers type over each price line, and sets markup, labour
  rate and shipping terms per customer or per quote. None of this is in the ERD. What should
  happen to it?"\
  Picked: "Keep overrides, logged" (the AI had recommended "Remove them")
- AI asked: "The app's seed data differs from docs/pricing-model.md: machine £25/h instead of
  £20, handling £12 instead of £8, different fabric factors, extra London and Birmingham shipping
  zones, and a 29–31 Dec shutdown that changes the lead-time band. Which values should the app
  use?"\
  Picked the AI's recommended option: "Match the docs (Recommended)"
- AI asked: "How should the Configure quote screen be tested (task 4: code and test at least one
  screen)?"\
  Picked the AI's recommended option: "Vitest + Playwright (Recommended)"

**11. 22:17, 15 Dec**

_[With lines 1–463 of docs/diagrams/erd.dbml selected in my editor]_

> update the erd if needed

### Session 4: planning the live demo and CI (15 December, 22:24 to 23:08)

I asked for the prototype to go through the full skill process. The AI then ran scope, audit,
architect, develop and check in turn, and put each choice to me as a question.

**1. 22:24, 15 Dec**

_[With lines 1–572 of docs/diagrams/erd.dbml selected in my editor]_

> @prototype/ this needs to be build with skills  idea → /scope → /audit → /architect → /develop → /check verify → /test → /check review → /document → /sync all should work on prototype

**My answers to the AI's questions, 22:26**

- AI asked: "Which features should the next slice of the Pike prototype include? (Everything else
  already built gets enrolled as existing.)"\
  Picked: "Several items per quote (recommended)" and "Publish a live demo" (the AI had not
  recommended the live demo)
- AI asked: "What hard constraint should shape how much goes into this slice?"\
  Picked the AI's recommended option: "A submission deadline soon (recommended)"
- AI asked: "Which build approach should every feature follow?"\
  Picked the AI's recommended option: "Tracer Bullet (recommended)"
- AI asked: "Add a References section to the scope (where the recommendations come from, and
  optionally links)? The intent and reasoning stay either way."\
  Picked the AI's recommended option: "No references (recommended)"

**My answers to the AI's questions, 22:28**

- AI asked: "The repo has zero commits, so /audit can't tell new from existing on its own. The
  prototype has about 5,000 lines of real feature code, 61 passing tests and 51 logged decisions.
  Which is it?"\
  Picked the AI's recommended option: "Existing codebase (recommended)"
- AI asked: "Later steps (/check review, /document, /sync) read git commits and diffs, and main
  has no commits yet. Should I make one local baseline commit of the current work (no push) before
  /develop changes anything?"\
  Picked the AI's recommended option: "Yes, commit after /audit (recommended)"
- AI asked: "Want me to find Agent Skills and MCP servers for this project's stack (Next.js 15,
  React 19, Tailwind 4, Vitest, Playwright, SheetJS xlsx)? Some are already covered: the Vercel
  plugin's Next.js and React skills, and the Playwright and Context7 MCP servers."\
  Picked the AI's recommended option: "Yes, find them for me (recommended)"

**My answer to the AI's question, 22:30**

- AI asked: "Which Agent Skills should I install into the project for its stack? None are
  official to their tool. Already covered and left out: xlsx (installed plugin), Playwright
  (connected MCP), TypeScript and react-hook-form (little value here)." (more than one answer
  allowed)\
  Picked: "Tailwind 4 docs (recommended)", "Vitest", "Next.js App Router patterns" and "None,
  record a decline"

_The AI installed the three skills and recorded the ones left out as declined in `AGENTS.md`._

**My answers to the AI's questions, 22:33**

- AI asked: "Who should be able to open the live demo?"\
  Picked the AI's recommended option: "Anyone with the link (recommended)"
- AI asked: "What should the README's GitHub link point to?"\
  Picked the AI's recommended option: "A new public repo (recommended)"
- AI asked: "The app uses the real Pike Textiles name with estimated rates and made up customers.
  Should search engines list the demo?"\
  Picked the AI's recommended option: "Keep it out of search (recommended)"
- AI asked: "Should the app itself say it's a prototype?"\
  Picked the AI's recommended option: "A small line in the sidebar (recommended)"

**My answers to the AI's questions, 22:34**

- AI asked: "Where should the demo run? (As of my knowledge; this space moves fast.)"\
  Picked the AI's recommended option: "Vercel, free Hobby plan (recommended)"
- AI asked: "How should new versions get deployed?"\
  Picked the AI's recommended option: "Every push to main (recommended)"
- AI asked: "What address should the demo have?"\
  Picked the AI's recommended option: "Free subdomain, pike-quote-builder (recommended)"
- AI asked: "Add a References section to the spec (where the recommendations come from, and
  optionally links)? The full reasoning stays either way. Web fetches cost some extra tokens."\
  Picked the AI's recommended option: "No references, keep it clean (recommended)"

**My answers to the AI's questions, 22:35**

- AI asked: "A public repo shows each commit's author email to anyone. The baseline commit uses
  your personal git email. Which email should public commits carry?"\
  Picked the AI's recommended option: "GitHub's private noreply address (recommended)"
- AI asked: "What should the GitHub repo be called?"\
  Picked the AI's recommended option: "pike-quote-builder (recommended)"
- AI asked: "How should we check the live demo after each deploy?"\
  Picked the AI's recommended option: "Point the browser tests at it (recommended)"
- AI asked: "Should the demo count visitors?"\
  Picked the AI's recommended option: "No analytics (recommended)"

_→ decision #52_

**My answer to the AI's question, 22:38**

- AI asked: "Cross check spec 0001 (publish a live demo) before you review it? Recommended:
  another model, because at GA a load bearing gap does real damage and a second model catches what
  the author misses."\
  Picked the AI's recommended option: "Another model (recommended)"

**My answers to the AI's questions, 22:40**

- AI asked: "How should I handle the 11 cross check gaps in spec 0001 (commit rewrite of author
  and committer, Vercel dashboard import with root prototype, fresh clone build check, live test
  safety and config, noindex wording, stable alias, all three titles, notice in shared sidebar,
  preview check, first deploy wording, xlsx noted)?"\
  Picked the AI's recommended option: "Apply the recommended fixes (recommended)"
- AI asked: "A public repo with no license means 'all rights reserved': people can read the code
  but not reuse it. Which do you want?"\
  Picked the AI's recommended option: "No license, all rights reserved (recommended)"
- AI asked: "Public commits will show the author name 'Adarsha Paudel' (the email becomes the
  noreply address either way). Keep the name?"\
  Picked the AI's recommended option: "Keep my real name (recommended)"
- AI asked: "docs/ai-disclosure.md quotes one of your prompts word for word, including your local
  folder path /Users/eijefe/Projects/... What should go public?"\
  Picked the AI's recommended option: "Keep it verbatim (recommended)"

**My answer to the AI's question, 22:41**

- AI asked: "Accept spec 0001 (publish a live demo on Vercel), or change it?"\
  Picked the AI's recommended option: "Accept, looks solid (recommended)"

**My answer to the AI's question, 22:42**

- AI asked: "Spec 0001's AC-9 says 'no high or critical npm audit advisory against next', but
  every Next.js 15.x carries one through its bundled PostCSS (it only matters if an attacker
  controls the CSS being built, which can't happen here). How should the spec change?"\
  Picked the AI's recommended option: "Reword AC-9, stay on 15.x (recommended)"

**My answers to the AI's questions, 22:45**

- AI asked: "Locally: set this repo's git email to 132650292+ap21act@users.noreply.github.com
  (name stays Adarsha Paudel), rewrite the baseline commit so its author and committer use it,
  then commit milestone 1 as 'chore(demo): prepare the app for a public demo'. Go ahead?"\
  Picked the AI's recommended option: "Yes, and commit each milestone (recommended)"
- AI asked: "Publish: create the public GitHub repo ap21act/pike-quote-builder (no license) and
  push main to it. Everything in the repo becomes public, including docs/ai-disclosure.md and
  docs/decisions.md. Does the university brief allow that, and should I push now?"\
  Picked the AI's recommended option: "Yes, the brief allows it; push (recommended)"

**My answer to the AI's question, 22:46**

- AI asked: "Create the Vercel project 'pike-quote-builder' in 'Adarsha Paudel's projects', linked
  to ap21act/pike-quote-builder with Root Directory prototype and the team's default protection?
  It makes a first preview build; the first production build follows when I push the next commit
  to main."\
  Picked the AI's recommended option: "Yes, create it through the connector (recommended)"

**My answers to the AI's questions, 22:49**

- AI asked: "Vercel warned that engines 'node >=22' (from the spec) makes it jump to each new
  major Node version on its own; it picked Node 26 today, while you develop on Node 24. Pin it?"\
  Picked the AI's recommended option: "Pin to 24.x (recommended)"
- AI asked: "Push to GitHub: commit milestone 3 and 4 work (README links, decision #52, ticks),
  push to main (the live demo redeploys), then push a throwaway branch to prove its preview needs
  a Vercel login, and delete that branch. Go ahead?"\
  Picked the AI's recommended option: "Yes, push both (recommended)"

**My answer to the AI's question, 22:52**

- AI asked: "Save the verify steps for 'publish a live demo' (about 14 steps: live link opens
  with no login, £10,712.69 on production, the 8 browser tests via PLAYWRIGHT_BASE_URL, Reset demo
  data, noindex header and meta on home, quote and 404, the notice and titles, public repo and
  noreply emails, main redeploys and previews need a login, the README links, Next.js 15.5.31,
  Node 24.x, local tests still default to port 3123) to a verify.md, or just show them here?"\
  Picked the AI's recommended option: "Save to verify.md (recommended)"

**2. 22:58**

> yes and also we need to work on github actions as well for test and all this is also part of demo

_→ decision #53_

**My answers to the AI's questions, 23:02**

- AI asked: "Should a failing GitHub Actions run stop a push to main from going live on Vercel?"\
  Picked the AI's recommended option: "Vercel waits for CI (Recommended)"
- AI asked: "When should GitHub Actions test the live link (the browser tests plus the noindex
  and title checks against pike-quote-builder.vercel.app)?"\
  Picked the AI's recommended option: "After each deploy + daily (Recommended)"
- AI asked: "Should the README show a CI status badge, so reviewers can see the tests pass?"\
  Picked the AI's recommended option: "Yes, near the live link (Recommended)"
- AI asked: "Should the live checks also confirm the noindex header, the robots meta tag and the
  titles, as browser tests that run locally and against the live link?"\
  Picked the AI's recommended option: "Yes, as Playwright tests (Recommended)"

**My answer to the AI's question, 23:05**

- AI asked: "Cross check the CI update to spec 0001 before you review it? (Recommended: Another
  model, because this feature runs at the GA tier, where a missing decision does real damage, such
  as a check name Vercel can't find or an event that never fires.)"\
  Picked the AI's recommended option: "Another model (Recommended)"

**3. 23:06**

> ok

**My answer to the AI's question, 23:07**

- AI asked: "The cross check found 5 real gaps in the CI part of spec 0001 (cancelled runs on
  main blocking the gate, check names in Vercel, the live check trigger, exact gate proof steps,
  artifacts) plus 2 wording fixes. How should I handle them?"\
  Picked the AI's recommended option: "Apply the recommended fixes (Recommended)"

**My answer to the AI's question, 23:08**

- AI asked: "Accept the CI update to spec 0001 (AC-11 to AC-15, build steps 10 to 14), or change
  it?"\
  Picked the AI's recommended option: "Accept, looks solid (Recommended)"

### Session 5: building CI (15 December, 23:08 to 23:42)

**1. 23:08, 15 Dec**

> /develop publish a live demo

**My answer to the AI's question, 23:11**

- AI asked: "Push the 3 new commits on main (the header tests, the CI workflow and the Live
  checks workflow) to the public GitHub repo ap21act/pike-quote-builder? This starts the first CI
  run, and Vercel redeploys production. Only test files and workflows changed, so the live app
  stays the same."\
  Picked the AI's recommended option: "Push now (Recommended)"

**My answers to the AI's questions, 23:34**

- AI asked: "Build step 13 needs you in Vercel. Open project pike-quote-builder, then Settings,
  Build and Deployment, Deployment Checks. Add the GitHub checks 'Checks' and 'Browser tests'
  (Vercel may list them as 'CI / Checks' and 'CI / Browser tests'), keep automatic production
  aliasing on, and save. Once it's on, may I prove the gate? I'd push a throwaway branch
  'chore/gate-check' whose only change breaks one unit test, start a production deployment of
  that commit through the Vercel connector, confirm pike-quote-builder.vercel.app stays on today's
  deployment, then delete the branch."\
  Picked the AI's recommended option: "On, prove the gate (Recommended)"
- AI asked: "The spec's build plan asks the build to record what it finds in the spec: the exact
  check names Vercel shows (API surface row), which Vercel events reached GitHub (so far none),
  and the AC-12 fallback in Consequences if Hobby lacks the gate. /develop normally leaves spec
  text to /architect. May I write these factual records into
  docs/specs/0001-publish-live-demo/index.md now, each marked as recorded during /develop?"\
  Picked the AI's recommended option: "Write them (Recommended)"

**My answer to the AI's question, 23:39**

- AI asked: "Push 2 docs commits to main on the public repo ap21act/pike-quote-builder? They add
  the CI badge to the README, decision #53, and the spec records of the CI, Live checks and gate
  results. This finishes build step 14. It also gives Vercel a third chance to start Live checks
  by itself, and shows whether promoting dpl_EVfu back turned off Vercel's automatic production
  updates. If the new build doesn't go live once CI passes, I'd promote it, so the live link
  serves the latest main again."\
  Picked the AI's recommended option: "Push now (Recommended)"

**My answer to the AI's question, 23:42**

- AI asked: "I've drafted verify steps for the CI part of spec 0001 (AC-11 to AC-15), plus one
  step per new Value sourcing row (Node version, action tags, check names, live URL, commit under
  test, preview events, daily time, badge). Append them to
  docs/specs/0001-publish-live-demo/verify.md, which already holds the AC-1 to AC-10 steps, or
  just show them in my summary?"\
  Picked the AI's recommended option: "Save to verify.md (Recommended)"

### Session 6: verifying the live demo, then the brief, the architecture and the requirements (15 to 16 December)

**1. 23:43, 15 Dec**

> /check verify publish a live demo

**My answer to the AI's question, 23:48**

- AI asked: "AC-11 still needs two proofs: that CI runs for a pull request, and that a failed
  browser test leaves its trace files as an artifact. I can prove both at once: a throwaway branch
  from origin/main with one browser test broken on purpose (a test file only), pushed to
  ap21act/pike-quote-builder, plus a draft PR to main. Then I watch both runs, check the artifact,
  close the PR and delete the branch. Production is not touched; Vercel makes one protected
  preview. (I'm not proposing the 'push a failing commit to main' step: today's evidence already
  answers it, see the report.) Shall I run it?"\
  Picked the AI's recommended option: "Run it (Recommended)"

**2. 23:54**

> what do you think have i done all [

_[Pasted: the task brief, from "A customer has asked Pike Textiles…" to task 5]_

> ]

**3. 23:56**

> yes start with the architecture diagram

_→ decision #54_

**4. 00:04, 16 Dec**

> yes do the requirements list

_→ decision #55_

**5. 00:09**

_[Pasted: the task brief, from "A customer has asked Pike Textiles…" to task 5]_

> how much is covered

**6. 00:09**

> yes

_→ decision #56_

**7. 00:12**

> yes

**8. 00:12**

> all fine

**9. 00:14**

_[With all of docs/ai-disclosure.md, lines 1–532, selected in my editor]_

> @docs/ai-disclosure.md i can't send this, it looks lame and premature make sure even the chats are of senior engineer

_The AI declined to reword the prompts, because this file must show them as typed. It proposed
this layout instead: a summary first, and the prompts kept word for word in an appendix._

**10. 00:15**

> yes

**11. 00:27**

> no let me prepare email i need to send

**12. 00:28**

> yes

### Session 7: the UI screens (15 December, 23:50 to 23:55)

A separate session, run alongside session 6.

**1. 23:50, 15 Dec**

> use /Users/eijefe/Downloads/stitch_migrated_copy_of_pike_quote_builder_ui_sketch_from_erd_14_dec and each html print it and put it in @docs/ui/

**My answer to the AI's question, 23:55**

- AI asked: "What should happen to screens 01–06 in docs/ui? They're the six 14 Dec screens made
  from the data model, and they were already drawn as PNGs the same way (1,280 px wide at 2×).
  I've added the 13 screens from your Downloads folder as 07–19, and six of those are newer
  designs of the same pages: quotes, configure quote, preview, Acme customer, price lists and
  rules."\
  Picked: "Replace with new versions" (the AI had made no recommendation)

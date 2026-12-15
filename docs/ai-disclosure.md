# Use of AI

The University asked: "If you use AI to assist, please disclose this, and provide us with the name
of the AI tool(s) used and all prompts used." This file does that.

It covers the work so far, 11 to 14 December 2026: research, planning, the data model, the
diagrams, the pricing model, the UI sketch and the working prototype in `prototype/`.

## Tools used

| Tool | Maker | What I used it for |
|------|-------|--------------------|
| Claude Code, model Claude Opus 5.5 (every session) | Anthropic | Researching Pike Textiles (its website, terms and product range); explaining ideas and questioning me about gaps; writing the data model, diagrams, pricing model, decision log and README from my decisions; reviewing the data model for errors and against the brief; writing the Google Stitch prompts for the UI sketch from the data model, then checking and fixing the screens Stitch made (14 Dec); installing the skills below. Building the prototype from the app Google AI Studio made (14 Dec): moving it to `prototype/`, taking out its hard-coded prices and rule checks, writing the data files, the pricing engine, the store, the quote screens and the tests, and sending two helper agents to rewrite the customer and admin pages. Updating the data model to match what the prototype stores (15 Dec): rules as a measure compared with a limit, tables for prices changed by hand and their log, a settings table, postcode areas on shipping zones |
| ego-browser skill (lets the AI use a web browser) | Third-party | Opening Pike's website to read its product pages and terms (12 Dec) |
| mermaid-api skill | Mermaid | One test only: validating and rendering a simple rectangle through the hosted Mermaid API (12 Dec). Not used for the project's diagrams |
| Google Stitch (website) | Google | 11 Dec, 23:04 to 23:14: a first set of 4 screen designs and a design system ("Pike Quote Builder App"), made before the data model was finished. Early drafts, not used for the final screens |
| Google Stitch, model Gemini 3.8 Flash, used by Claude Code | Google | 14 Dec: the 6 UI screens in `docs/ui/`, made from prompts the AI wrote from the data model, in the style of the 11 Dec design system. Every prompt sent, and every change made to the screens afterwards, is in `docs/ui/stitch-prompts.md` |
| Google AI Studio (Build), Gemini | Google | TODO: date and model. Generated the first version of the app (Next.js) from 13 Stitch HTML exports, which are kept in `prototype/design/` with the prompt. Its screens were the starting point for `prototype/`; its prices, sample data and rule checks were replaced on 14 Dec (see Claude Code above) |

Installed in the project for the build, but not used yet: the JavaScript Mastery skills
(architect, audit, check, debug, develop, document, scope, sync, test), the mermaid-diagrams skill
and the impeccable plugin. I will add them to the table if I use them.

Inside Claude Code, the AI also ran one web search and sent a helper agent to read Pike's web
pages (12 Dec), read the GitHub pages of the skills before installing them, and looked up the
DBML documentation through Context7, a documentation service (12 Dec). On 14 Dec it looked up the
Vitest documentation through Context7, downloaded the GOV.UK bank holiday list
(https://www.gov.uk/bank-holidays.json) to check the dates in the data, and sent two helper
agents to rewrite the customer and admin pages while it wrote the quote pages. On 15 Dec it looked
up the DBML documentation through Context7 again, to check how to write a list column.

Vitest and Playwright, which run the prototype's tests, are not AI. Mermaid and dbdiagram.io are not AI. Mermaid draws diagrams from text; the PNGs are made on this
computer by `scripts/render-diagrams.sh`. The data model, `docs/diagrams/erd.dbml`, is written in
DBML for dbdiagram.io. The UI images in `docs/ui/` are drawn on this computer from Stitch's HTML
by Chromium, a web browser, which is not AI either.

## What I did myself

- **The decisions.** `decisions.md` lists 51 design decisions and who raised each one. I raised
  36 of them; in 9 of those the AI then found facts or refined the idea. The AI raised 15. I made
  the final choice on all 51, and on several I wrote my own answer instead of picking one of the
  AI's options (marked "typed" in the prompts below).
- **The questions that shaped the model:** who supplies the fabric; whether the system is only
  for furniture; whether the swatch shape changes the cost; how the date required should change
  the price; how one order splits across several delivery sites; whether colour affects cost.
- **The swatch-fit method:** margins on all four sides, gaps between rows and columns, and any
  swatch shape fitted by its size, so the system calculates how many swatches a book holds
  (decision #28).
- **Changes to the AI's drafts.** I asked for a users table with roles and fuller customer
  details, moved the data model from Mermaid to dbdiagram.io, split books, end uses, materials
  and deliveries into their own tables, linked the date required to the price, and set that each
  customer's fabrics belong to that customer only.
- **Working assumptions where the brief is silent:** percentages multiply for now, UK deliveries
  only, a changed quote becomes a new revision, no discounts, and factory capacity is out of
  scope. Most are listed as open questions for Pike in `pricing-model.md`.
- **For the build (14 Dec):** I had the app made in Google AI Studio from the Stitch designs, then
  asked Claude Code to make it work with all data and rules kept as data, not in a database. I
  chose where it lives, to keep the price boxes a designer can type over (with each change
  logged), to use the values in `pricing-model.md` instead of AI Studio's, and how to test it
  (see the answers at 02:48 below).

Still to come: the write-up of how the design keeps rules and costs apart from the screens at
scale, and my hand check of the worked quote in `pricing-model.md`.

## How I checked the AI's work

So far:

- I reviewed the data model in my editor at each stage, and asked for changes where it didn't
  match how I think the business works (see the prompts below).
- I asked the AI to question me on open gaps and edge cases rather than decide them itself, and
  to review the finished model for errors I hadn't recorded and against each line of the brief.
  That review found errors I had missed, such as circle fabric waste being counted twice
  (decision #39). The reviews were done by the same AI, so I don't count them as independent
  checks; I decided each finding myself.
- Earlier versions are kept in `docs/drafts/`, and every decision is logged with who raised it.
- For the UI screens, the AI checked by script that every price, code and date in each prompt
  appears on its screen, and listed each change it made to Stitch's screens in
  `docs/ui/stitch-prompts.md`.
- For the prototype, the AI wrote 61 unit tests of the pricing engine and 7 browser tests of the
  Configure quote screen (`prototype/tests/`). They check the code against the worked example in
  `pricing-model.md` (£10,712.69) and its edge cases. The same AI wrote the code and the tests,
  so they show the code does what the pricing model says, not that the pricing model is right.

Still to do: check the six UI screens myself, check the worked quote in `pricing-model.md` by
hand (the tests assume it is right), and run the app myself to try the edge cases listed in
`pricing-model.md`.

## All prompts

Copied from Claude Code's saved session transcripts, in order. Times are UK time.

- What I typed is copied exactly, typos included.
- Pasted text and editor selections are described in square brackets instead of copied: the
  brief is the University's own text, and the data model is in this repository.
- When I stopped the AI mid-reply and sent a new message, only the new message is listed.
- My answers to the AI's multiple-choice questions are included. "Picked" means I chose one of
  the AI's options; "typed" means I wrote my own answer.
- The AI wrote the briefs for its own helper agents (12 Dec: to read Pike's web pages; 14 Dec: to
  rewrite the customer pages and the admin pages). Those briefs were the AI's, not mine, so they
  are not listed.
- The prompts sent to Google Stitch on 14 December were written by the AI, not me. They are
  copied exactly in `docs/ui/stitch-prompts.md`.

### Google Stitch, on its website (11 December, 23:04 to 23:14)

TODO: add the prompts I typed into Stitch. They were typed on Stitch's website, so they are not
in Claude Code's transcripts.

### Google AI Studio

TODO: add the date. This is the prompt saved with the app (`prototype/design/prompt.txt`), sent
with the 13 Stitch HTML files in `prototype/design/` attached:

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

**5. 00:25**

> i will give the link of live so thats fine and also the zip will contain code which they can check if needed and also github url anyway but the major question is to you is the product i..e in which the sample book will be based is this just furniture or should i add other leave the space to do so and also specify material meaning, the number and variety meaning will this be added manually in system by admin or somebody or how it will work

**6. 00:29**

> explain like i am 5

**7. 00:32**

> one question who will provide velvet and chenille, does the Pike already has it or customer i.e. sofa company provides these and say another sofa company came in but different fabric who has it

**8. 00:38**

> so in terms of design i will list the type of fabric, the cost per m2 or something to cut and do all than multiply by number of colour but it may depend on type of thing i..e is it rectangle or traingle or circle,

**9. 00:41**

> i have been asked these following

_[Pasted: the five numbered tasks from the brief]_

**10. 01:10**

> i am thinking using mermaid.js for ui sketch up and ERD

**11. 01:15**

> also for live demo do i add auth and all or just leave it

**12. 01:19**

_[With the draft screen-flow diagram (flow.mmd, lines 1–9) selected in my editor]_

> okay i am thinking of setting up the thing in folder but the issue is how much to build and all, i will provide erd and flow chart,

_[Pasted: the five numbered tasks from the brief, again]_

> from the list what else needed

**13. 01:21**

> i am thinking of using Paper.design for ui or google stitch, for ui, Architecture diagram can't i show via flowchart with how it does via mermaid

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

**21. 02:02**

> we need user table as well so we allow permissions and other to be put there, customer data should be more than name and email, other info becuase we need in the quote and i am thinking its not good enough from mermaid lets do dbdiagram.io

**22. 02:06**

_[With lines 1–182 of docs/diagrams/erd.dbml selected in my editor]_

> can you also add as example i.e. customer name as 'john duo'

**23. 02:13**

_[With lines 1–183 of docs/diagrams/erd.dbml selected in my editor]_

> one question for interview and from their website do they only sell books or the web app is for only books

**24. 02:21**

> further simply the system i presume since i am thinking from quotes[ book quanity should come from book section i.e. we are thinking in future if we need to expand the books to say hording we can, books quanity should be there, end_use similar seperate entity, date required should also need to relate to cost since more early relates to cost increase, fabric_supplied_by do we need it as it is said to be customer right, delivery address should also come from customers [ with billing adress and delivery address list can be multiple, also associate the qunanity distribution and shipping as well since we charge differently, total_price fomes from ebigine

**25. 02:24**

> okay since i am using most of ai and for demo i need to provide just the few pages i am not much worried but around my ability to think around edge cases, system design that is my priority

**26. 02:24**

_[The same message sent again, with lines 1–250 of docs/diagrams/erd.dbml selected in my
editor]_

**27. 02:36**

> connect date_required(quote) to something as incresed by some days or some standard set increse the rule will be applied and it will change the price increase, also we need some system for example, in terms of mathemiacial equation or something for the rate to go. materials its seperate entity( which are fabric different types and coulour option) other is books this is seperate in it self the books will be there types of book dimension pre exiting like a4, a3, a5 and custom if needed, than charges associated with it as well, the delivery or shipping address i.e. it will sperate since the say 1000 books will be gone to 5 different delivery sites and each will incur own cost of shipping and handaling,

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

**29. 03:06**

> okay just answer how these are connected material, material colours fabric type swatches
>
> answer me with some example

**30. 03:10** (sent twice)

> also make note that does the colour also affect the cost of item or not is the same thing applied because we might need to take extra care for fabric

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

**3. 03:26**

> did you update erd.dbml

**4. 00:27, 14 Dec**

_[With lines 1–444 of docs/diagrams/erd.dbml selected in my editor]_

> okay based on requirement

_[Pasted: the task brief, from "A customer has asked Pike Textiles…" to task 5]_

**5. 00:30**

> yes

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

**11. 22:18, 15 Dec**

_[With lines 1–463 of docs/diagrams/erd.dbml selected in my editor]_

> update the erd if needed

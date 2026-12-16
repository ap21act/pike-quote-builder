# Requirements

Task 1 of the brief: a list of potential requirements for the Pike Quote Builder. It covers what
the brief asks for, what the design work added, and what a real rollout at Pike would need.

Each requirement has:

- **Priority**, using MoSCoW: **Must** (the quote is wrong or the brief is not met without it),
  **Should** (needed for real use), **Could** (useful, not essential), **Won't** (out of scope for
  now, by a recorded decision).
- **Source**: a phrase from the brief, or a numbered decision in [`decisions.md`](decisions.md).
- **Prototype**: whether the app in `prototype/` does it today (16 Dec 2026). **Built**,
  **Partly** (with what is missing), or **Not yet**.

How each price is worked out is in [`pricing-model.md`](pricing-model.md). The data model is
[`diagrams/erd.dbml`](diagrams/erd.dbml), and the architecture, now and at scale, is in
[`architecture.md`](architecture.md).

## 1. Who uses it

| Role | What they do |
|------|--------------|
| Designer | Describes the customer's order, checks the price and the rule results, and sends the quote |
| Admin | Everything a designer does, plus keeping price lists, rules and the catalogue. A second admin approves a price list before it is used |
| Viewer | Reads quotes and price lists, changes nothing (for example, sales or management) |
| Customer | Receives the proposed quote, then accepts or declines it through Pike. Does not use the app |

## 2. Functional requirements

### 2.1 Describing the order

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-01 | A designer can start a quote for a customer and record its end use, such as upholstery for a three-piece suite | Must | Brief: "upholstery of a three-piece suite"; #2, #17 | Built |
| FR-02 | The designer chooses the materials: the customer's own fabrics, each with its fabric type and roll width | Must | Brief: "specify the materials"; #21 | Built |
| FR-03 | The designer chooses which colours of each fabric go in the book. Each colour is one distinct swatch | Must | Brief: "the number and variety of colours" | Built |
| FR-04 | The designer enters the number of sample books | Must | Brief: "the number of sample books" | Built |
| FR-05 | The designer enters the date required | Must | Brief: "date required" | Built |
| FR-06 | The designer chooses the book format (A4, A3, A5 or a custom size) and the swatch shape and size | Must | #16, #23, #28 | Built |
| FR-07 | The designer can record any other requirements as notes. The notes are printed on the quote and do not change the price | Must | Brief: "any other requirements"; #47 | Built |
| FR-08 | The designer can split the books across several of the customer's delivery addresses | Should | #20, #30 | Built |
| FR-09 | The designer can say whether the customer or Pike supplies each fabric. The customer supplies it by default | Should | #19, #48 | Built |
| FR-10 | A quote can hold several items, each with its own format, swatch shape, quantity, colours and deliveries | Should | #15, #40, #41 | Not yet: one item per quote. The data model and the pricing model already allow several |
| FR-11 | The price, the rule results and the lead time band update as the designer changes the order | Must | Brief: "calculate a cost for the order" | Built |

### 2.2 Rules: what a valid order is

Each rule measures something about the quote, compares it with a limit, and then warns, blocks
the quote, or adjusts the price. The limits below are today's values in the price list, not code.

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-12 | Block a book that holds more distinct swatches than fit. The limit is worked out from the page layout and the swatch size, and the message suggests smaller swatches or a bigger book (`MAX_SWATCHES`) | Must | Brief: "a constraint on how many distinct swatches can be contained in a single sample book"; #14, #28, #37 | Built |
| FR-13 | Block a swatch too big to fit on one page (`SWATCH_TOO_BIG`) | Must | #28 | Built |
| FR-14 | Block a date required less than 3 working days away. Working days skip weekends, bank holidays and factory shutdowns | Must | Brief: "date required"; #22, #46 | Built |
| FR-15 | Block very small orders (under 10 books, `MIN_QUANTITY`) and add a small order charge (+10% under 50 books, `SMALL_ORDER`) | Should | #26 | Built |
| FR-16 | Block a quote whose delivery quantities do not add up to the books ordered (`DELIVERY_SPLIT`) | Must | #20 | Built |
| FR-17 | A quote can only use its own customer's fabrics and delivery addresses. The screen only offers those, and the engine checks again | Must | #32, #42 | Built |
| FR-18 | Each rule shows its result and its reason beside the quote, so the designer knows what to fix | Must | #26 | Built |

### 2.3 Costing

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-19 | Cost the work from worker and machine time: setup per colour, labour and machine time per swatch, book materials and assembly time per book | Must | Brief: "including worker and machine time"; #3, #27 | Built |
| FR-20 | Reflect the complexity of the job: a handling factor per fabric type, a time factor per swatch shape, and one-off charges for custom formats and non-rectangular shapes | Must | Brief: "complexity of the job"; #23, #28 | Built |
| FR-21 | Reflect volume: per swatch and per book costs grow with the quantity, and the setup cost is spread over the whole order | Must | Brief: "volume" | Built |
| FR-22 | Work out the metres of fabric needed per colour, and charge them by the metre when Pike supplies the fabric | Must | Brief: "based on materials"; #48 | Built |
| FR-23 | Add a surcharge for a short lead time by band: Standard 0%, Priority +10%, Rush +20%, Express +35% | Must | Brief: "date required"; #22 | Built |
| FR-24 | Add a margin, as a markup on cost (30% for now, set in the price list) | Must | Brief: "adding a suitable margin to the base price"; #49 | Built |
| FR-25 | Add shipping and handling for each delivery address, by its shipping zone. These are charged at cost, after the margin | Must | Brief: "and shipping cost"; #12, #24, #40, #50 | Built |
| FR-26 | Show every price line, each rounded to the penny, so the lines add up exactly to the total. Totals are in pounds, excluding VAT | Must | Pricing model, "Total" | Built |
| FR-27 | Price each quote with the live price list valid on its pricing date: today for a draft, the send date once sent | Should | #45 | Built |
| FR-28 | A designer can type over a price line or the markup. The change is marked, logged with who made it, when, and the old and new values, and can be undone | Could | Kept from the AI Studio app by my choice on 14 Dec (answers at 02:48 in [`ai-disclosure.md`](ai-disclosure.md)) | Built. At scale it may need an admin's approval |

### 2.4 The proposed quote

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-29 | Issue a proposed quote for the customer: customer details, the order, every price line, shipping, the total excluding VAT, the date required, the fabric each colour needs, the notes and a valid until date | Must | Brief: "issue a proposed quote" | Built |
| FR-30 | The proposed quote can be printed or saved as a PDF | Should | Brief: "issue" | Built, through the browser's print |
| FR-31 | A quote is valid for a set number of days (30 for now, in the settings) | Should | #43 | Built |
| FR-32 | Email the proposed quote to the customer as a PDF, from the app | Could | Architecture at scale | Not yet |

### 2.5 The life of a quote

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-33 | Sending a quote locks it and saves its full breakdown. Later changes to prices, rules or code never change a sent quote | Must | #13, #34, #44 | Built |
| FR-34 | Record the customer's answer: accepted or declined. Accepting checks the lead time band again, because the date may now be closer | Must | #43 | Built |
| FR-35 | Changing a sent quote makes a new revision. The old one is marked superseded | Should | #34 | Built |
| FR-36 | A quote past its valid until date cannot be accepted, and shows as expired | Should | #43 | Partly: acceptance is refused after the date, but the status does not change to expired on its own |
| FR-37 | A quotes list shows every quote and revision, with filters by status, a search, and each quote's books, lead time band, total and valid until date | Should | Prototype design | Built |
| FR-38 | Each quote has a number and a revision, such as PQ-2027-0001 rev 1 | Should | #34 | Built |

### 2.6 Customers and their fabrics

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-39 | Keep the customer details a quote needs: company, contact, email, phone, billing address, VAT number and payment terms | Must | #10 | Built |
| FR-40 | Keep each customer's fabrics and their colours, with the customer's colour codes. A fabric belongs to one customer only | Must | #21, #42 | Built |
| FR-41 | Keep many delivery addresses per customer, each with a shipping zone suggested from the postcode | Should | #30 | Built |

### 2.7 Price lists, rules and the catalogue

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-42 | Admins keep every rate, cost, lead time band and rule as data in versioned price lists, changed without touching the code | Must | Brief task 5: "separate configuration and costing logic rules … and costing data … from the interface"; #25 | Built |
| FR-43 | A live price list is read only. A change means copying it to a new draft | Must | #45 | Built |
| FR-44 | A draft price list is used only after a second admin approves it, and only when every cost in it is filled in | Should | #9; ERD `price_lists.approved_by` | Built |
| FR-45 | Admins can add a rule over an existing measure (what to measure, how to compare, the limit, what to do) without a code change | Should | #26 | Built |
| FR-46 | A new price list can start on a future date, and an old one can be retired but kept, so old quotes can still be explained | Should | #45 | Built |
| FR-47 | Admins keep the catalogue: fabric types, book formats and their page layouts, swatch shapes, shipping zones and end uses | Should | #25 | Built |
| FR-48 | Admins keep the non-working days: bank holidays from the GOV.UK list, plus factory shutdowns | Should | #46 | Built, from a copy of the GOV.UK list |
| FR-49 | Admins can load a price list's costs from a spreadsheet | Could | Common practice for price lists | Not yet |

### 2.8 Users and permissions

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-50 | Every user has a role (designer, admin or viewer), and what they may do comes from the role | Must | #9 | Partly: the roles exist and are checked on every action; there is no demo viewer |
| FR-51 | Users sign in with their company account | Must at scale | #6 | Not yet: the demo has a switch user menu instead, so reviewers can try it in one click |

### 2.9 Export and other systems

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| FR-52 | Export the quotes list and a proposed quote to Excel or JSON | Could | Prototype design | Built |
| FR-53 | Pass an accepted quote to Pike's accounts or ERP system as an order | Should at scale | Architecture at scale | Not yet |
| FR-54 | Keep customer records in step with a CRM, if Pike uses one | Could | Architecture at scale | Not yet |

## 3. Non-functional requirements

| ID | Requirement | Priority | Source | Prototype |
|----|-------------|----------|--------|-----------|
| NFR-01 | **Rules and data apart from the screens.** No price, rate, band or rule is written in the code. The screens only show the engine's answer, and the engine holds formulas and measures only | Must | Brief task 5 | Built: every figure is in `prototype/data/`, and the engine is pure functions |
| NFR-02 | **Accuracy.** The worked example (PQ-2027-0001) always comes to £10,712.69, line by line as in the pricing model | Must | Pricing model, section 3 | Built: unit tests check every line |
| NFR-03 | **A sent quote never changes**, even when prices, rules or the code change later | Must | #44 | Built |
| NFR-04 | **Traceability.** Record who created, sent, approved or changed what, and when | Must | #9, #44 | Partly: price lists record who made and approved them, and typed over prices are logged. A full audit log is part of the design at scale |
| NFR-05 | **Shared data.** Every user sees the same quotes, customers and price lists | Must at scale | Architecture at scale | Not yet: each browser keeps its own copy, by design for the demo |
| NFR-06 | **Usability.** Plain English on every screen. A blocked quote says what is wrong and how to fix it. A designer can price a standard order in a few minutes | Should | Brief: "the Pike designer should be able to specify…" | Partly: the messages are built; timings are not measured |
| NFR-07 | **Accessibility.** Meets WCAG 2.2 at level AA: labelled fields, keyboard use, enough contrast | Should | Good practice: WCAG 2.2 | Partly: fields are labelled and the browser tests find them by role and label; no full audit yet |
| NFR-08 | **Devices.** Works in current desktop browsers, and the menu works at phone widths | Should | Reviewers open the live link on any device | Partly: built for both widths; tested in Chromium only |
| NFR-09 | **Speed.** The price updates within half a second of a change, and the quotes list stays quick with years of quotes | Should | Usability | Partly: instant on the demo data; not tested with large volumes |
| NFR-10 | **Security and privacy.** Customer contact details are personal data under UK GDPR: access by role, encrypted connections, and no secrets in the code | Must at scale | UK GDPR | Partly: only made up demo data, served over HTTPS, no secrets stored; no login yet |
| NFR-11 | **Availability and backups.** Daily backups with a tested restore, and alerts when the app is down | Should at scale | Architecture at scale | Not yet. The demo's live link is tested every day |
| NFR-12 | **Tested on every change.** Typecheck, lint, unit tests, build and browser tests run on every push, and the browser tests run against the live link | Should | #53 | Built |
| NFR-13 | **Easy to extend.** A new rule, rate or fabric type is a data change; a new product type (for example wallpaper books) adds a catalogue entry and its costs, not a new screen | Should | #16, #25 | Partly: rules, rates and fabric types are data; only fabric books are built |

## 4. Constraints and working assumptions

The brief does not settle these. Each has a working assumption, listed with its open question for
Pike in section 5 of [`pricing-model.md`](pricing-model.md).

- Prices are in pounds, excluding VAT. Deliveries are to UK addresses only (#33).
- The customer supplies the fabric by default, as Pike's terms say (#48).
- A colour does not change the cost; the fabric type does (#38).
- Percentages (lead time surcharge, rule adjustments, markup) multiply (#29).
- Shipping and handling are charged at cost, without the margin (#50).
- Books going to the same address travel together, so each address pays one delivery charge (#40).
- All rates, times and costs are estimates, to be replaced by Pike's real figures.
- In the demo, "today" is fixed at 14 Dec 2026, so the worked example never changes.

## 5. Out of scope for now

| Requirement | Priority | Source |
|-------------|----------|--------|
| Discounts, by customer or with approval | Won't | #36 |
| Checking factory capacity, to flag dates Pike cannot meet | Won't | #35 |
| Overseas deliveries | Won't | #33 |
| Changing a delivery address after a quote is sent | Won't | #31 |
| Pricing extras from "any other requirements", such as printed covers | Won't | #47 |
| Products other than fabric books (wallpaper books, blind binders, hangers) | Won't for now; the data model allows them | #16 |

## 6. Where each part of the brief is covered

| The brief says | Requirements |
|----------------|--------------|
| "specify the materials" | FR-02, FR-09 |
| "the number and variety of colours for the set of swatches" | FR-03, FR-12 |
| "the number of sample books" | FR-04, FR-08 |
| "date required" | FR-05, FR-14, FR-23, FR-34 |
| "any other requirements" | FR-07 |
| "calculate a cost for the order based on materials, volume and complexity of the job, including worker and machine time" | FR-19 to FR-22, FR-11 |
| "issue a proposed quote adding a suitable margin to the base price and shipping cost" | FR-24, FR-25, FR-29, FR-30 |
| "a constraint on how many distinct swatches can be contained in a single sample book" | FR-12, FR-13 |
| "separate configuration and costing logic rules … and costing data … from the interface" | NFR-01, FR-42 to FR-45 |
| "describe how this might be achieved at scale" | NFR-05, NFR-10, NFR-11, FR-51, FR-53, and section 3 of [`architecture.md`](architecture.md#3-at-scale) |

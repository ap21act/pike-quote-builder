# Architecture

Tasks 2 and 5 of the brief: the architecture, how the design keeps the costing rules and the
costing data apart from the interface, and how that would work at scale.

There are two views, drawn as the same three layers so they can be compared:

- [The prototype as built](#1-the-prototype-as-built): what runs today.
- [A proposed design at scale](#3-at-scale): how the same layers would run for Pike's whole team.

The data model behind both is [`diagrams/erd.dbml`](diagrams/erd.dbml). The requirements named
below (FR-…, NFR-…) are in [`requirements.md`](requirements.md).

## 1. The prototype as built

![The prototype as built: screens, then the store and pricing engine, then the JSON data, all in the browser](diagrams/architecture-prototype.png)

The prototype is one Next.js app that runs in the browser. It has three layers:

1. **Interface.** The screens. They collect what the designer chooses and show the answer. No
   screen holds a price, a rate or a rule.
2. **Logic.** The store (`prototype/lib/pike-store.tsx`) runs every action, such as send or
   approve, and checks the user's role. The pricing engine (`prototype/lib/engine/`) works out the
   price. It is pure: it is given the quote, the customer, the catalogue, the price lists and the
   pricing date, and it returns the price lines, the rule results and the lead time band. It reads
   no clock and keeps nothing.
3. **Data.** Every price, rate, band and rule is a row in `prototype/data/*.json`. The files are
   bundled into the app and loaded as the starting state. Each visitor's changes are saved in
   their own browser.

GitHub Actions tests every change, and Vercel builds every push to `main` and serves the live
link (decisions #52 and #53).

## 2. Keeping rules and costing data apart from the interface

The brief gives two examples: a rule ("a constraint on how many distinct swatches can be
contained in a single sample book") and costing data ("specific costs of materials"). Both are
data in this design. Neither is in the code.

### Rules are rows

The swatch limit is this row in the live price list (`prototype/data/price-lists.json`):

```json
{
  "code": "MAX_SWATCHES",
  "measure": "distinct_swatches",
  "operator": "gt",
  "limitMeasure": "book_capacity",
  "action": "block",
  "message": "Too many swatches for this book. Choose smaller swatches or a bigger book.",
  "active": true
}
```

Every rule has the same shape: **what to measure**, **how to compare**, **a limit** (a number,
or another measure as here), and **what to do**: warn, block the quote, or adjust the price by a
percentage. The small order charge is another row: `books` `lt` `50`, `adjust_price` `+10%`.

The code holds only the measures and the comparisons. There are eight measures today, such as
books, distinct swatches, swatches that fit in the book (worked out from the page layout and the
swatch size, decision #28) and working days to the date required. So:

- **A new rule over an existing measure is data.** An admin adds it in the Rules screen of a
  draft price list. For example, "warn when more than 500 books" needs no code (FR-45).
- **A new measure is a small code change**, made once, with a test. For example, if Pike says
  pale colours cost more to handle (an open question, decision #38), the engine would learn to
  count pale colours; the extra charge would then be data.

### Costs are rows

The cost of a material is a row too, one per fabric type in each price list:

```json
{ "fabricTypeId": "velvet", "handlingFactor": 1.3, "wastePct": 10, "pricePerMetre": 18.0 }
```

The same goes for the labour and machine rates, the book costs per format, the shape costs, the
lead time bands, the markup and the shipping rates. The engine holds only the formulas in
[`pricing-model.md`](pricing-model.md). Change a number in a draft price list and the price
changes; the code does not.

### Price lists are versioned

A price list is a dated version of all those rows. Only a **live** list prices quotes. A live
list is read only: a change means copying it to a new **draft**, which a second admin must
approve before it starts on its `valid_from` date. A **retired** list is kept, so old quotes can
still be explained (decisions #45 and FR-43 to FR-46).

A quote is priced with the live list valid on its pricing date: today for a draft, the send
date once sent. When a quote is sent, its whole breakdown is saved with it. A sent quote shows
that saved copy, so no later change to prices, rules or code can change what the customer was
sent (#44, NFR-03).

### The screens only show the answer

The screens never work out a price. They send the quote to the engine and show what comes back:
the price lines, each rule's result and reason, the lead time band and the fabric needed. The
same engine runs in the unit tests, which check the worked example (PQ-2027-0001, £10,712.69)
line by line (NFR-01, NFR-02).

## 3. At scale

![A proposed design at scale: the same screens, logic on a server, one shared PostgreSQL database, and links to other systems](diagrams/architecture-at-scale.png)

This is a proposal, not something built. It keeps the three layers and moves the logic and the
data off the user's browser, so everyone shares one copy.

### What stays the same

- **The screens.** They keep showing the engine's answer. They call a server instead of the
  store in the browser.
- **The pricing engine.** It is already pure: everything it needs is passed in, and it reads no
  clock. So the same code runs on the server unchanged, with the same tests.
- **The data model.** The prototype's JSON already follows the ERD. The ERD is written in DBML,
  which also produces a PostgreSQL schema (#11), so each JSON file becomes tables: one row per
  rule, one row per fabric type cost, each with its `price_list_id`.

### What changes

**One shared database.** The JSON files and each browser's saved copy become one PostgreSQL
database. Everyone sees the same quotes, customers and price lists (NFR-05). The tables are
grouped as in the ERD: people and customers, the catalogue, price lists, and quotes.

**The logic moves to a server.** A Quote API takes each request, checks the user's role, loads
the live price list, and passes the quote to the engine. The price the server works out is the
one saved when a quote is sent; the browser is never trusted with it. Because the engine keeps
no state between calls, the API can run as many copies as the load needs. The browser could
also run the same engine for an instant estimate while the designer types, with the server
checking again on save and send.

**Price lists are cached safely.** A live price list never changes, so a copy of it can be kept
in memory by its id and never goes stale. A new list going live simply adds a new copy. The catalogue
is different: it is not versioned (the page layouts, #51), so any cached copy of it must be
cleared whenever an admin edits it.

**Changing prices and rules stays controlled.** Admins edit only drafts. Before a draft can be
approved, the server checks that every cost is filled in and that it does not start in the
past, as the prototype does today. A second admin must approve it (FR-44). At scale, one more
check would help: re-price last month's quotes with the draft and show the approver how much
the totals would move, before it goes live.

**Everyone signs in.** Users sign in with their company account (single sign on), and their
role comes from the users table: designer, admin or viewer (FR-50, FR-51). The server checks
the role on every call, not the screen.

**Every change is recorded.** An audit log records who changed what and when, and its rows are
only ever added, never edited, as the log of typed over prices already works (NFR-04).

**Quotes leave the app.** The server turns a sent quote into a PDF, stores it, and emails it to
the customer (FR-32). An accepted quote is passed to Pike's accounts or ERP system as an order
(FR-53). Customer records can be kept in step with a CRM (FR-54), and the bank holidays are
loaded from GOV.UK each year instead of from a copy.

**It is run with care.** The tests run on every change as they do now, a staging copy is tried
before production, database changes go through migrations, and there are daily backups and
alerts (NFR-11). Customer contact details are personal data under UK GDPR, so access follows
the roles and every connection is encrypted (NFR-10).

### Growing the product range

The ERD already allows several items per quote (FR-10) and other products, such as wallpaper
books and blind binders (#16). A new product type is a catalogue entry with its costs in each
price list. It needs new code only if it is costed in a new way, for example by area instead of
by swatch, and then only a new measure or formula line, not a new screen.

### Getting from the prototype to this design

1. Create the tables from `erd.dbml` and load the JSON files into them.
2. Put the engine behind the Quote API, unchanged.
3. Move the store's actions and role checks to the server, and have the store call the API
   instead of saving in the browser.
4. Add sign in, the audit log, the PDF and email, and the links to other systems.

The screens and the engine change least, because the design kept them apart from the data from
the start.

## 4. Known limits

- The page layouts are in the catalogue, not in the versioned price list, so editing a layout
  changes the swatch limit for every draft at once (#51). Sent quotes are safe.
- Percentages multiply rather than add (#29), and shipping is charged at cost (#50); both are
  open questions for Pike.
- The prototype prices one item per quote (FR-10).

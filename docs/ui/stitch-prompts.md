# Prompts sent to Google Stitch

Claude (Claude Code) wrote these prompts from `docs/diagrams/erd.dbml` and `docs/pricing-model.md`
and sent them to Google Stitch on 14 December 2026, with the Gemini 3.8 Flash model. Each prompt is
copied here exactly as sent.

On 15 December 2026 the six screens these prompts made were taken out of this folder and replaced
by the 13 screens the app was built from (see "The screens in this folder now" at the end). The
prompts stay here as the record of what was sent. The six old screens are in git history, in
commit ac06eab.

Stitch refused to generate into the 11 December project "Pike Quote Builder App" (made on the
Stitch website), so the screens are in a new Stitch project, "Pike Quote Builder — UI sketch from
ERD (14 Dec)". Its design system is a copy of the 11 December "Pike Textiles — Design System":
the same colours, corner sizes and tone, with Nunito Sans and Inter standing in for Mulish and
Instrument Sans, which Stitch does not offer for a design system made this way.

Values marked "estimate" below are not in `pricing-model.md`; they were chosen for the sketch:

- Book formats: A3 £5.20 and 5 minutes, A5 £2.40 and 3 minutes, Custom £4.50 and 6 minutes
- Fabric types: chenille waste 10% and £14.00/m; faux leather 1.15, 8%, £16.00/m; linen 1.10,
  12%, £12.00/m; velvet waste 10% and £18.00/m come from the ERD notes
- Swatch shapes: oval 1.25 and £80 tooling; triangle 1.20 and £60 tooling
- Brook Chenille roll width 140 cm, so 18.5 m per colour, the same as Harlow Velvet
- Rule messages other than SMALL_ORDER's; the other quotes in the quotes list; the colour codes
  other than HV-012

## Shared opening (start of every prompt)

```text
Desktop web app screen, 1280 px wide, for "Pike Quote Builder", an internal quoting tool used at Pike Textiles, a UK maker of fabric sample books for the furniture and interiors trade. Use the project's existing Pike Textiles design system: warm off-white surfaces, charcoal text, a muted deep teal accent; amber and green only for rule messages. No stock photos, no logos, no illustrations. Left sidebar navigation: "Quotes", "Customers", then an "Admin" group with "Price lists" and "Rules". Show every value below exactly as written and do not invent other prices or numbers. British English, £ for money. Use only simple, common outline icons, and never show an icon's name as text. The left sidebar runs the full height of the page.
```

Screen 2 was sent first, without the last two sentences. Its Oval icon showed as the text
"FITBIT_PUSH_UPS" and its sidebar stopped halfway down, so the sentences were added for the
other screens and Stitch was asked to fix screen 2 with this edit (what happened is under
"Changes made after Stitch" at the end):

```text
Fix two things only and change nothing else. 1) In the Swatches card, the Oval option shows the text "FITBIT_PUSH_UPS" instead of an icon. Replace it with a simple outline ellipse icon, so the four shape options read Rectangle, Circle, Oval, Triangle, all on one row with matching outline icons. 2) Make the left sidebar's background run the full height of the page. Keep every text and number exactly as it is.
```

## 1. Quotes list

```text
SCREEN: Quotes list. Signed in as Jane Smith (Designer). Sidebar item "Quotes" is selected.

Page title "Quotes". Primary button "New quote". Under the title, a small line: "Prices: 2027 prices (live since 1 Dec 2026)".

Filter chips with counts: All 7, Draft 1, Sent 2, Accepted 1, Declined 1, Expired 1, Superseded 1.

A table with columns: Quote, Rev, Customer, Books, Date required, Lead time, Total (excl. VAT), Status, Valid until. Status is shown as a coloured chip. Rows:
1. PQ-2027-0003 | 1 | Kestrel Home Retail | 40 | 18 Dec 2026 | Express +35% | £1,186.40 (estimate) | Draft | —
2. PQ-2027-0002 | 2 | Oakline Furniture Ltd | 500 | 22 Jan 2027 | Standard | £5,486.20 | Sent | 13 Jan 2027
3. PQ-2027-0002 | 1 | Oakline Furniture Ltd | 450 | 22 Jan 2027 | Standard | £4,960.75 | Superseded (replaced by rev 2) | —
4. PQ-2027-0001 | 1 | Acme Sofas Ltd | 1,000 | 4 Jan 2027 | Priority +10% | £10,712.69 | Sent | 13 Jan 2027
5. PQ-2026-0148 | 1 | Marlow Interiors | 2,000 | 11 Dec 2026 | Standard | £19,840.10 | Accepted | —
6. PQ-2026-0141 | 1 | Brightwater Upholstery | 300 | 27 Nov 2026 | Rush +20% | £3,412.55 | Declined | —
7. PQ-2026-0139 | 1 | Fernhill Fabrics | 800 | 20 Nov 2026 | Standard | £7,905.30 | Expired | —

Under the table, a note in small text: "Sent quotes are locked. A change creates a new revision and the old one becomes Superseded."
```

## 2. Configure quote

```text
SCREEN: Configure quote, the designer's main screen. Signed in as Jane Smith (Designer). Sidebar item "Quotes" is selected. Today is 14 Dec 2026.

Header: "PQ-2027-0001 · Rev 1" with a "Draft" chip. Buttons on the right: "Save draft", "Preview quote", and primary "Send quote".

Two columns. LEFT column (about two thirds) is a form in five cards:

Card "Customer and job":
- Customer: Acme Sofas Ltd (furniture maker), contact John Doe
- End use: Upholstery: three-piece suite
- Customer reference: PO-4471
- Date required: 4 Jan 2027. Helper text under it: "12 working days from today, skipping weekends and the bank holidays on 25 Dec, 28 Dec and 1 Jan → Priority band, +10%"
- Notes: "Put swatches in colour-card order; deliver to Inverness first."

Card "Book":
- Book format as a segmented control: A4 (selected), A3, A5, Custom. Caption: "A4 fabric book · 210 × 297 mm · 24 pages"
- Quantity: 1,000 books

Card "Swatches":
- Shape as a segmented control with small outline icons: Rectangle (selected), Circle, Oval, Triangle
- Width 150 mm, Height 150 mm
- A fit bar about 58% full labelled "14 of 24 fit", caption "A4 layout: 1 column × 1 row per page × 24 pages"

Card "Fabrics", subtitle "Acme Sofas Ltd's own fabrics only". Three fabric groups, each with small square colour chips:
- Harlow Velvet · velvet · supplied by customer · 8 of 8 selected: Teal HV-012, Ochre HV-015, Rose HV-018, Sage HV-021, Navy HV-024, Charcoal HV-027, Mustard HV-030, Ivory HV-033
- Brook Chenille · chenille · supplied by customer · 6 of 6 selected: Oat BC-101, Slate BC-104, Moss BC-107, Clay BC-110, Ink BC-113, Pebble BC-116
- Marlow Linen · linen · supplied by Pike (charged per metre) · 0 of 4 selected
Footer of the card: "14 distinct swatches in each book"

Card "Deliveries": a table with columns Address, Zone, Books:
- Leeds showroom | UK mainland | 300
- Glasgow showroom | UK mainland | 250
- Manchester showroom | UK mainland | 200
- Bristol showroom | UK mainland | 150
- Inverness showroom | UK remote | 100
Footer: "1,000 of 1,000 books allocated" with a green tick.

RIGHT column (about one third), a sticky panel titled "Price (live)":
1. Setup £52.50
2. Swatch labour £2,050.00
3. Machine time £388.89
4. Book materials £3,500.00
5. Assembly £1,000.00
6. Format charge £0.00
7. Shape tooling £0.00
8. Fabric £0.00 (customer supplies)
Production cost £6,991.39
Lead time: Priority +10% £699.14
Rule adjustments £0.00
Markup 30% £2,307.16
Price before shipping £9,997.69
Shipping and handling (5 addresses) £715.00
Total £10,712.69 excl. VAT, shown large
£10.71 per book

Below it, a card "Rule checks", each line with a green tick:
- Fits: 14 of 24 swatches (MAX_SWATCHES)
- Swatch fits the page (SWATCH_TOO_BIG)
- At least 10 books (MIN_QUANTITY)
- Not a small order: 1,000 books (SMALL_ORDER)
- Deliveries add up: 1,000 of 1,000 (DELIVERY_SPLIT)

Footer strip across the bottom of the page, small text: "Priced with 2027 prices (live since 1 Dec 2026). Costs and rules come from the price list; this screen only reads them."
```

## 3. Proposed quote

```text
SCREEN: Proposed quote, a print preview. Signed in as Jane Smith (Designer). Sidebar item "Quotes" is selected. A toolbar at the top: "Back to quote", "Download PDF", "Print". Below it, a white A4-portrait document centred on a light grey background.

Document content:
Top: "Pike Textiles" in text (no logo) and the title "Quotation". On the right: Quote PQ-2027-0001 rev 1 · Date 14 Dec 2026 · Valid until 13 Jan 2027 · Prepared by Jane Smith.

"To": Acme Sofas Ltd, attn. John Doe, 12 Mill Lane, Unit 4, Peterborough PE1 1AB, United Kingdom. VAT GB123456789. Your reference: PO-4471. End use: Upholstery: three-piece suite.

"The job": 1,000 A4 fabric books, 24 pages each, with 14 swatches per book, 150 × 150 mm rectangles. Harlow Velvet in 8 colours (Teal, Ochre, Rose, Sage, Navy, Charcoal, Mustard, Ivory) and Brook Chenille in 6 colours (Oat, Slate, Moss, Clay, Ink, Pebble). Required by 4 Jan 2027 (Priority, 12 working days).

"Price" table with two columns, description and amount:
1. Setup £52.50
2. Swatch labour £2,050.00
3. Machine time £388.89
4. Book materials £3,500.00
5. Assembly £1,000.00
6. Format charge £0.00
7. Shape tooling £0.00
8. Fabric £0.00 (customer supplies)
Production cost £6,991.39
Lead time: Priority +10% £699.14
Markup 30% £2,307.16
Price before shipping £9,997.69

"Delivery schedule" table with columns Address, Zone, Books, Shipping, Handling, Total:
- Leeds showroom | UK mainland | 300 | £145.00 | £38.00 | £183.00
- Glasgow showroom | UK mainland | 250 | £125.00 | £33.00 | £158.00
- Manchester showroom | UK mainland | 200 | £105.00 | £28.00 | £133.00
- Bristol showroom | UK mainland | 150 | £85.00 | £23.00 | £108.00
- Inverness showroom | UK remote | 100 | £115.00 | £18.00 | £133.00
- Total | | 1,000 | £575.00 | £140.00 | £715.00

A highlighted total box: "Total £10,712.69 excluding VAT · £10.71 per book".

"Fabric to send" table with columns Fabric, Colours, Metres per colour, Total:
- Harlow Velvet | 8 | 18.5 m | 148.0 m
- Brook Chenille | 6 | 18.5 m | 111.0 m
Caption: "Please send each colour as an uncut length. Metres include 10% for spoilage."

"Notes": Put swatches in colour-card order; deliver to Inverness first.

Footer in small text: "Prices exclude VAT. Payment within 30 days. Priced with 2027 prices. This quote is valid until 13 Jan 2027."
```

## 4. Customer fabrics

```text
SCREEN: Customer page, Fabrics tab. Signed in as Jane Smith (Designer). Sidebar item "Customers" is selected.

Header card: "Acme Sofas Ltd" with a "Furniture maker" chip. Contact John Doe · john.doe@example.com · 07700 900123. Billing: 12 Mill Lane, Unit 4, Peterborough PE1 1AB. Payment terms: 30 days.

Tabs: "Details", "Delivery addresses (5)", "Fabrics (3)". The "Fabrics" tab is selected.

A teal info banner: "These fabrics belong to Acme Sofas Ltd only. Another customer's fabric with the same name is a separate record. Fabrics are archived, never deleted, so old quotes still make sense."

Button "Add fabric" on the right.

Three fabric cards in a list:

Card 1: "Harlow Velvet". Fabric type: velvet. Roll width: 140 cm. Supplied by: customer. 8 colours, each a square colour chip with name and code: Teal HV-012, Ochre HV-015, Rose HV-018, Sage HV-021, Navy HV-024, Charcoal HV-027, Mustard HV-030, Ivory HV-033. Small link "Add colour". Status: Active.

Card 2: "Brook Chenille". Fabric type: chenille. Roll width: 140 cm. Supplied by: customer. 6 colours: Oat BC-101, Slate BC-104, Moss BC-107, Clay BC-110, Ink BC-113, Pebble BC-116. Small link "Add colour". Status: Active.

Card 3: "Marlow Linen". Fabric type: linen. Roll width: 150 cm. Supplied by: Pike, with a small note "charged per metre at the linen price in the price list". 4 colours: Natural ML-01, Flax ML-02, Stone ML-03, Smoke ML-04. Small link "Add colour". Status: Active.
```

## 5. Admin: price list

```text
SCREEN: Admin, price lists. Signed in as Sam Patel (Admin). Sidebar item "Price lists" is selected.

LEFT narrow column, "Versions":
- "Spring 2027 prices" with a "Draft" chip, "valid from 1 Mar 2027"
- "2027 prices" with a "Live" chip, "valid from 1 Dec 2026" (selected)
- "2026 prices" with a "Retired" chip, "1 Jan 2026 to 30 Nov 2026"

MAIN area. Header: "2027 prices" with a "Live" chip. Below: "Valid from 1 Dec 2026 · Created by Sam Patel · Approved by Alex Morgan on 1 Dec 2026, 16:00". Button on the right: "Copy to new draft".

A teal info banner: "Live price lists are read-only. Quotes priced with this list never change. To change a price, copy it to a new draft. A draft goes live only when every cost is filled in and another admin approves it."

Six read-only cards in a two-column grid, each with a small table:

"Rates":
Labour £15.00 per hour; Machine £20.00 per hour; Setup 15 minutes per colour; Labour 30 seconds per swatch; Machine 5 seconds per swatch; Markup 30% on cost (a 23% margin); Handling £8.00 per delivery; Handling £0.10 per book.

"Fabric types" (columns Type, Handling factor, Waste, Price per metre if Pike supplies):
Velvet 1.30, 10%, £18.00; Chenille 1.00, 10%, £14.00; Faux leather 1.15, 8%, £16.00; Linen 1.10, 12%, £12.00.

"Book formats" (columns Format, Book cost, Assembly, One-off setup):
A4 fabric book £3.50, 4 min, £0.00; A3 fabric book £5.20, 5 min, £0.00; A5 fabric book £2.40, 3 min, £0.00; Custom fabric book £4.50, 6 min, £150.00.

"Swatch shapes" (columns Shape, Time factor, Extra waste, One-off tooling):
Rectangle 1.00, 0%, £0.00; Circle 1.30, 0%, £80.00; Oval 1.25, 0%, £80.00; Triangle 1.20, 0%, £60.00.

"Shipping zones" (columns Zone, Per delivery, Per book):
UK mainland £25.00, £0.40; UK remote £45.00, £0.70.

"Lead-time bands" (columns Band, Working days, Surcharge):
Standard 15 or more, 0%; Priority 10 or more, +10%; Rush 5 or more, +20%; Express 3 or more, +35%. Caption: "Under 3 working days cannot be quoted."
```

## 6. Admin: rules

```text
SCREEN: Admin, rules. Signed in as Sam Patel (Admin). Sidebar item "Rules" is selected.

Header: "Rules" with a selector showing "2027 prices (Live, read-only)". Under it, small text: "Rules belong to a price list version. Every rule is checked per quote item. When several price adjustments apply they multiply together (open question for Pike)."

A table with columns: Code, What it checks, Limit, Action, Adjustment, Message shown to the designer, Active. The Action is a chip: "Block" in red, "Adjust price" in amber, "Warn" in amber outline. Rows:
- MAX_SWATCHES | Distinct swatches fit in the book | Calculated from the page layout and swatch size | Block | — | "Too many swatches for this book. Choose smaller swatches or a bigger book." | On
- SWATCH_TOO_BIG | The swatch fits on one page | — | Block | — | "This swatch is bigger than the page." | On
- MIN_QUANTITY | Books in the item | 10 books | Block | — | "The minimum order is 10 books." | On
- SMALL_ORDER | Books in the item | 50 books | Adjust price | +10% | "Fewer than 50 books: 10% small-order charge added." | On
- DELIVERY_SPLIT | Delivery quantities | Must equal the books ordered | Block | — | "Delivery quantities must add up to the number of books." | On
- CUSTOM_SIZE_REQUIRED | Custom book format | Page size entered | Block | — | "Enter the page size for a custom book." | On

Below the table, three small cards explaining the actions:
- "Warn": shows a message; the quote can still be sent.
- "Block": stops the quote until it is fixed.
- "Adjust price": changes the price by the adjustment percentage.

Next to them, a card "How the designer sees it" showing an example amber message on a 40-book quote: "Fewer than 50 books: 10% small-order charge added."
```

## Changes made after Stitch

_This section is about the six 14 December screens, which are no longer in this folder._

Stitch's own screens are still in the Stitch project. The PNGs in this folder are not Stitch's
screenshots, for two reasons:

1. **The sidebar.** Stitch takes its screenshots in a window 1,024 px high, and every screen's
   sidebar is as tall as the window, so on the longer screens the sidebar stopped part-way down.
   The sentence added to the shared opening did not change this. Each PNG is therefore drawn from
   Stitch's HTML by Chromium (a web browser, run on this computer) in a window as tall as the
   page: 1,280 px wide at 2× scale, the same size as Stitch's screenshots.
2. **The screen 2 edit was not saved.** Stitch replied that it had made the edit, but the
   screen's HTML and screenshot were unchanged afterwards. Its four reported changes were made to
   the HTML instead.

The HTML each PNG is drawn from is in `html/`. Claude made these changes; none changes a price or
any other value:

- **Screen 1, Quotes list:** removed "(estimate)" after £1,186.40. It was a note for this record
  and should not have been in the prompt. The table was wider than the page, which hid the Valid
  until column, so the page margin went from 32 to 24 px (as on screens 2 and 4), the table's cell
  padding from 16 to 12 px a side, and the "Superseded (replaced by rev 2)" chip now wraps.
- **Screen 2, Configure quote:** Stitch's reported edit: an outline ellipse icon for Oval, the
  shape options on one row and a full-height sidebar. One row did not fit beside Width and
  Height, so Shape now has its own row with Width and Height below it.
- **Screen 4, Customer fabrics:** removed the preview, "Save draft" and "Send quote" buttons from
  the top bar. They act on quotes and do not belong on a customer page.
- **Screens 3, 5 and 6:** no changes.

Left as Stitch made them: the footer on screens 2, 4, 5 and 6 ("Pike Textiles Ltd", "Price lists",
"Rules", "Support"), which no prompt asked for.

The first added sentence worked: no screen shows an icon's name as text.

Every £ amount, colour code, rule code, quote number, date, percentage and fabric length in each
prompt was checked by script against the text of its screen's HTML. All are present.

## The screens in this folder now

Since 15 December 2026 the PNGs here are the 13 Stitch screens that Google AI Studio built the app
from (the same screens as `prototype/design/`), exported from Stitch again that day. The prompts
that made them are not in this file.

| File | Screen |
|------|--------|
| `01-quotes` | Quotes list |
| `02-configure-quote` | Configure quote |
| `03-preview-quote` | Preview quote |
| `04-customer-acme-sofas` | Customer page: Acme Sofas Ltd |
| `05-price-lists` | Admin: price lists |
| `06-rules` | Admin: rules |
| `07-customers` | Customers list |
| `08-products` | Products |
| `09-shipping-rates` | Admin: shipping rates |
| `10-book-formats` | Admin: book formats |
| `11-swatch-shapes` | Admin: swatch shapes |
| `12-non-working-days` | Admin: non-working days |
| `13-non-working-days-import` | Non-working days: import preview |

Each PNG is drawn by Chromium from its HTML in `html/`, as before: 1,280 px wide at 2× scale, in a
window as tall as the page.

One change, which Claude made: Stitch's export swaps "full window height" for a fixed 1,024 px, so
on the longer screens the sidebar stopped part-way down again. Each swap is recorded in the HTML,
so the original heights were put back (`min-h-screen`, `h-screen`, `max-h-[75vh]`). This makes
each file match its copy in `prototype/design/`. No text, price or other value changed.

Left as Stitch made them:

- Screen 2, Configure quote: the Oval icon shows as the text "FITBIT_PUSH_UPS".
- Screen 2 has 3 deliveries and a total of £10,655.69; screen 3 has 5 deliveries and the worked
  example's £10,712.69.
- The Acme Sofas contact is David Clarke, not John Doe as in the prompts above.

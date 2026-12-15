# Pricing model

How the engine turns a quote into a price. Every number comes from the price list the quote is
priced with (`docs/diagrams/erd.dbml`, group "price list"). Nothing on the screen holds a price.

That price list is the live one valid on the day the quote is priced: today for a draft, and the
send date once sent, after which it never changes. A live price list is read-only, so a change
means a new list. Each list applies until the next one's `valid_from`.

## 1. Will the swatches fit?

Before pricing, the engine checks that the chosen swatches fit in the book. Any swatch shape is
fitted by its bounding box (a 100 mm circle takes a 100 × 100 mm space).

- Columns per page = ⌊(page width − left margin − right margin + column gap) ÷ (swatch width + column gap)⌋
- Rows per page = ⌊(page height − top margin − bottom margin + row gap) ÷ (swatch height + row gap)⌋
- **Swatches that fit = columns × rows × pages**

The gap is added once on top because n swatches need only n − 1 gaps between them.

An A4 page is 210 × 297 mm, with margins of 15 top and bottom, 25 left (the binding side) and
10 right, gaps of 10 mm, and 24 pages:

| Swatch | Columns × rows | Fit in the book |
|--------|----------------|-----------------|
| 150 mm square | 1 × 1 | 24 |
| 80 mm square | 2 × 3 | 144 |
| 100 mm circle | 1 × 2 | 48 |
| 300 mm square | 0 × 0 | 0: too big, blocked (`SWATCH_TOO_BIG`) |

If the distinct swatches N exceed what fits, the `MAX_SWATCHES` rule blocks the quote and suggests
smaller swatches or a bigger book. The brief doesn't say what Pike does in this case (see open
questions).

Known limit: the page layout lives in the catalogue (`product_formats`), not in the versioned
price list, so editing it changes the limit for every draft at once. Sent quotes keep their saved
breakdown. This is accepted because layouts rarely change.

## 2. The formula, for one quote item

A quote can have several items. Each is priced on its own with the formula below: rules are
checked per item, and one-off charges (format, tooling) are paid once per item. A 20-book item is
a small order even if another item on the quote has 1,000 books.

### Inputs

| Symbol | Meaning | Comes from |
|--------|---------|------------|
| Q | Books ordered | `quote_items.quantity` |
| N | Distinct swatches in each book | Count of `quote_item_swatches` rows for the item |
| nₘ | Colours of material m in the book | `quote_item_swatches` grouped by material |
| hₘ | Handling factor of material m's fabric type | `fabric_type_costs.handling_factor` |
| g | Time factor of the swatch shape | `swatch_shape_costs.time_factor` |
| L, M | Labour and machine rate, £ per hour | `rates`: `labour_per_hour`, `machine_per_hour` |
| tₛ | Setup minutes per distinct swatch | `rates`: `setup_minutes_per_colour` |
| tₗ, tₘ | Labour and machine seconds per swatch | `rates`: `labour_seconds_per_swatch`, `machine_seconds_per_swatch` |
| u, a, F | Book cost, assembly minutes per book, one-off format charge | `product_format_costs`: `unit_cost`, `assembly_minutes`, `setup_charge` |
| T | One-off tooling charge for the shape | `swatch_shape_costs.tooling_charge` |
| f | Metres of fabric for one colour | Worked out (see "Fabric needed, per colour" below) |
| p | Price per metre of that colour's fabric type | `fabric_type_costs.price_per_metre` |
| s | Lead-time surcharge | `lead_time_bands.surcharge_pct` of the chosen band |
| r₁, r₂… | Price adjustments from rules that apply | `rules.adjustment_pct` where `action` = `adjust_price` |
| k | Markup on cost (the margin the brief asks for) | `rates`: `markup_pct` |

### Production cost

| Line | Formula | Happens once per |
|------|---------|------------------|
| 1. Setup | N × tₛ ÷ 60 × L | distinct swatch |
| 2. Swatch labour | Σₘ (Q × nₘ × tₗ × hₘ × g) ÷ 3600 × L | swatch made |
| 3. Machine time | Q × N × tₘ × g ÷ 3600 × M | swatch made |
| 4. Book materials | Q × u | book |
| 5. Assembly | Q × a ÷ 60 × L | book |
| 6. Format charge | F | item (custom sizes only) |
| 7. Shape tooling | T | item (non-rectangular shapes only) |
| 8. Fabric | Σ (f × p) over the colours Pike supplies | metre of fabric (Pike-supplied only) |

**Production cost C = lines 1 to 8 added together**

Line 8 is £0 when the customer supplies all the fabric, which is the default (Pike's terms say
customers send their own fabric). It is there because the brief asks for a cost based on
materials: when Pike supplies a fabric, the metres it needs are charged at its fabric type's price.

### Lead time

1. D = working days from the send date (`sent_at`; today for a draft) to `date_required`,
   skipping weekends and every day in `non_working_days` (bank holidays and factory shutdowns).
2. The band is the one with the **highest** `min_working_days` that D still meets.
3. If D is below every band's minimum, there is no band and the quote is blocked.

Because each band only has a minimum, two bands can never both apply.

### Price before shipping

**P = C × (1 + s) × (1 + r₁) × (1 + r₂) × … × (1 + k)**

All the percentages multiply, so their order doesn't change P. Whether Pike would rather add them
(1 + s + r₁ + …) is an open question; multiplying is the choice for now.

The brief asks for "a suitable margin". It is added as a markup on cost: k = 30% adds 30% of the
cost, which is 23% of the selling price (margin = k ÷ (1 + k)).

The brief says to add "a suitable margin to the base price and shipping cost", which can be read
two ways: margin on the base price, then shipping added; or margin on both. This model takes the
first reading: shipping and handling are added after, at cost, so no markup, rush or rule
adjustment is put on them. Which reading Pike means is an open question.

### Shipping and handling, per address

Deliveries are grouped by address across all the quote's items. For the q books going to one
address in zone z (UK only for now):

**SHᵈ = charge_per_delivery(z) + q × charge_per_unit(z) + handling_per_delivery + q × handling_per_unit**

Books for the same address are assumed to travel together, so the per-delivery charges are paid
once per address. The brief doesn't say how Pike ships several items; this is an open question.

### Total

**Total = Σ P (one for each item) + Σ SHᵈ (one for each address)**, excluding VAT. For a quote
with one item, price per book = Total ÷ Q.

Each line is rounded to the penny, and the total is the sum of the rounded lines, so the
breakdown on the quote always adds up exactly.

When the quote is sent, the engine saves `total_price` and `price_breakdown`: every line, each
item's price, the band and the fabric metres. A sent quote shows that saved copy, so it stays
exactly as the customer received it even if the engine changes later.

### Fabric needed, per colour

The metres f the customer must send, or that Pike must buy if it supplies the fabric (line 8):

- Swatches across the roll = ⌊roll width ÷ swatch width⌋
- Rows = ⌈Q ÷ swatches across⌉
- Metres = rows × swatch height × (1 + fabric waste %) × (1 + shape extra waste %), rounded up
  to 0.1 m

Every shape is laid out on the roll by its bounding box, so the corners around a circle are
already in the metres. The shape's extra waste is only for fabric lost outside the box, such as
space a cutting die needs between pieces. It is 0 for every shape until Pike says otherwise.

## 3. Worked example

Quote PQ-2027-0001 rev 1 for Acme Sofas Ltd (contact John Doe). These are estimated values, to be
replaced by Pike's real figures.

**The job:**
- 1,000 A4 fabric books with 150 mm square swatches (rectangle: time factor 1.00, no tooling).
- Each book holds Harlow Velvet in 8 colours (velvet, ×1.30) and Brook Chenille in 6 colours
  (chenille, ×1.00), so N = 14 and 14,000 swatches are made.
- Acme supplies both fabrics, so there is no fabric charge.
- **Fit check:** 24 fit and 14 are chosen, so it passes.
- **Rules:** 1,000 books is not a small order (the limit is 50), so no rule adjustment.
- Sent on Monday 14 December 2026; required Monday 4 January 2027.

**Rates:**
- Labour £15/h, machine £20/h.
- 15 setup minutes per colour, 30 labour seconds and 5 machine seconds per swatch.
- A4 book £3.50 and 4 assembly minutes; no format charge.
- Markup 30% on cost (a 23% margin).
- Handling £8 per delivery plus £0.10 per book.
- Shipping: UK mainland £25 per delivery plus £0.40 per book; UK remote £45 plus £0.70 per book.

| Line | Working | £ |
|------|---------|---|
| 1. Setup | 14 × 15 ÷ 60 × 15 | 52.50 |
| 2. Swatch labour | (1,000 × 8 × 30 × 1.30 + 1,000 × 6 × 30 × 1.00) × 1.00 ÷ 3600 × 15 | 2,050.00 |
| 3. Machine time | 1,000 × 14 × 5 × 1.00 ÷ 3600 × 20 | 388.89 |
| 4. Book materials | 1,000 × 3.50 | 3,500.00 |
| 5. Assembly | 1,000 × 4 ÷ 60 × 15 | 1,000.00 |
| 6. Format charge | A4 is a standard size | 0.00 |
| 7. Shape tooling | Rectangle | 0.00 |
| 8. Fabric | Acme supplies both fabrics | 0.00 |
| **Production cost C** | | **6,991.39** |
| Lead time | 12 working days (25 Dec, 28 Dec and 1 Jan are bank holidays), so Priority, +10% | 699.14 |
| Rule adjustments | None apply | 0.00 |
| Markup | 30% of 7,690.53 | 2,307.16 |
| **Price before shipping P** | | **9,997.69** |

| Delivery | Books | Zone | Shipping | Handling | £ |
|----------|-------|------|----------|----------|---|
| Leeds | 300 | Mainland | 25 + 120.00 | 8 + 30.00 | 183.00 |
| Glasgow | 250 | Mainland | 25 + 100.00 | 8 + 25.00 | 158.00 |
| Manchester | 200 | Mainland | 25 + 80.00 | 8 + 20.00 | 133.00 |
| Bristol | 150 | Mainland | 25 + 60.00 | 8 + 15.00 | 108.00 |
| Inverness | 100 | Remote | 45 + 70.00 | 8 + 10.00 | 133.00 |
| **Shipping and handling** | **1,000** | | | | **715.00** |

**Total £10,712.69 excluding VAT, or £10.71 a book.**

**Fabric to send, for each Harlow Velvet colour:**
- The roll is 140 cm wide and swatches are 150 mm, so 9 fit across.
- ⌈1,000 ÷ 9⌉ = 112 rows, and 112 × 0.15 m = 16.8 m.
- With 10% fabric waste and no extra shape waste, that is **18.5 m per colour**, or 148 m for
  all 8 colours.

## 4. Edge cases this model has to answer

- **Swatch bigger than the page:** nothing fits, so the quote is blocked (`SWATCH_TOO_BIG`).
- **Date in the past, or under 3 working days:** no band matches, so the quote is blocked.
- **Christmas shutdown:** if Pike closes for longer than the bank holidays, those days must be
  added to `non_working_days` as a shutdown, or rush jobs will be under-priced.
- **Lead time shrinks while the customer decides:** a quote valid for 30 days can be accepted
  when the date is much closer. Check the band again on acceptance (`accepted_at`).
- **Deliveries don't add up:** delivery quantities must equal Q (`DELIVERY_SPLIT` rule).
- **Two items to one address:** charged as one delivery (an assumption; see open questions).
- **Someone else's address or fabric:** a delivery address and every fabric colour must belong
  to the quote's customer. Each customer's fabrics are their own, even when two customers have
  one with the same name. The screen only offers that customer's addresses and fabrics, and the
  engine checks again.
- **A new price list starts while a quote is a draft:** the draft is priced with the new list
  from its first day. A sent quote keeps the list it was sent with.
- **The engine changes after a quote is sent:** the quote shows its saved breakdown, not a new
  calculation.
- **Missing cost:** a missing rate, shape cost or shipping rate stops the engine with a clear
  message. A price list cannot go live until it is complete. The fabric price per metre is the
  exception: it can be empty when Pike never supplies that fabric type, and a quote that needs it
  then stops with a clear message.
- **Pike supplies the fabric:** the metres needed for each colour are charged at the fabric
  type's price per metre (line 8), and carry the rush surcharge and markup like every other cost.
- **Other requirements:** the designer records them in the quote's notes. They are printed on the
  quote but don't change the price; an extra that costs money can't be priced yet.
- **Tiny orders:** setup cost spread over few books makes each book expensive, which is why
  `SMALL_ORDER` adds a charge and `MIN_QUANTITY` blocks very small orders.
- **A sent quote changes:** sent quotes are locked; the change becomes a new revision and the
  old one is marked superseded.

## 5. Open questions for Pike

These are not given in the brief. Each has a working assumption so the prototype can run.

| Question | Assumption for now |
|----------|--------------------|
| When several percentages apply (rush, small order), do they add or multiply? | Multiply |
| Does the margin also go on shipping? The brief's "a suitable margin to the base price and shipping cost" can be read both ways | No: shipping and handling are added at cost, after the margin |
| Do "other requirements" ever cost extra (e.g. printed covers)? | Not priced: recorded in the quote notes only |
| How does Pike ship several items going to the same address? | Together: the per-delivery charges are paid once per address |
| What happens when the swatches don't fit in the chosen book? | Block and suggest smaller swatches or a bigger book |
| What is the factory's real capacity, so impossible dates can be flagged? | Not provided; out of scope |
| Are overseas orders always ex works, as the terms say? | UK deliveries only |
| What discount policy applies? | No discounts |
| Does the customer always supply the fabric? | By default, as Pike's terms say. If Pike supplies it, the metres are charged at the fabric type's price per metre |
| Does a colour change the cost? Some colours may need extra care (white or pale fabric marks easily; dark velvet shows crush marks) | No: cost depends on the fabric type only. If yes, add a care level to each colour and an extra-care factor to the price list, applied only to swatches of those colours in the swatch labour line |
| What are the real rates, times and costs? | Estimated values above |

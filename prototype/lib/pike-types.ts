// Types for the Pike Quote Builder.
//
// The data is split the same way as docs/diagrams/erd.dbml:
//   - Catalogue: what exists (fabric types, book formats, swatch shapes, shipping zones,
//     end uses, non-working days). No prices here.
//   - Price lists: what it costs, by version (rates, costs per catalogue item, shipping rates,
//     lead-time bands and rules). A quote is priced with the list valid on its pricing date.
//   - Customers (with their own fabrics, colours and addresses) and quotes.
// All of it is loaded from the JSON files in /data. Nothing is stored in a database.

export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'declined' | 'expired' | 'superseded';

export type UserRole = 'designer' | 'admin' | 'viewer';

export interface AppUser {
  id: string;
  name: string;
  role: UserRole;
}

export type CustomerType = 'furniture_maker' | 'fabric_brand' | 'retailer';

/** Lead-time bands are data (see PriceList.leadTimeBands), so a band is just its name. */
export type LeadTimeBand = string;

// ---------------------------------------------------------------- Catalogue

export interface FabricType {
  id: string; // e.g. 'velvet'
  name: string; // e.g. 'Velvet'
  active: boolean;
}

export interface BookFormatConfig {
  id: string;
  code: string;
  name: string;
  pageWidthMm: number;
  pageHeightMm: number;
  isCustom: boolean;
  marginTopMm: number;
  marginBottomMm: number;
  marginLeftMm: number;
  marginRightMm: number;
  gapRowMm: number;
  gapColMm: number;
  pages: number;
  active: boolean;
}

export interface SwatchShapeConfig {
  id: string;
  name: string;
  iconKey: 'Rectangle' | 'Circle' | 'Oval' | 'Triangle';
  active: boolean;
}

export interface ShippingZoneConfig {
  id: string;
  code: string; // e.g. 'UK_MAINLAND'
  name: string; // e.g. 'UK mainland'
  /** Postcode areas (the letters at the start of a postcode) that belong to this zone. */
  postcodeAreas: string[];
  /** The zone used when no other zone lists the postcode's area. */
  isDefault: boolean;
  active: boolean;
}

/** What the customer's books are for, e.g. 'Upholstery: three-piece suite'. */
export interface EndUse {
  id: string;
  name: string;
  active: boolean;
}

export interface NonWorkingDay {
  id: string;
  day: string; // YYYY-MM-DD
  reason: 'bank_holiday' | 'shutdown';
  description: string;
}

export interface Catalogue {
  fabricTypes: FabricType[];
  bookFormats: BookFormatConfig[];
  swatchShapes: SwatchShapeConfig[];
  shippingZones: ShippingZoneConfig[];
  endUses: EndUse[];
  nonWorkingDays: NonWorkingDay[];
}

// ---------------------------------------------------------------- Price lists

export interface Rates {
  labourPerHour: number;
  machinePerHour: number;
  setupMinutesPerColour: number;
  labourSecondsPerSwatch: number;
  machineSecondsPerSwatch: number;
  /** Markup on cost: 30 adds 30% of the cost, which is a 23% margin. */
  markupPct: number;
  handlingPerDelivery: number;
  handlingPerUnit: number;
}

export interface FabricTypeCost {
  fabricTypeId: string;
  handlingFactor: number;
  wastePct: number;
  /** Charged per metre when Pike supplies the fabric. Empty when Pike never supplies it. */
  pricePerMetre: number | null;
}

export interface FormatCost {
  formatId: string;
  unitCost: number;
  assemblyMinutes: number;
  /** One-off charge per quote item (custom sizes). */
  setupCharge: number;
}

export interface ShapeCost {
  shapeId: string;
  timeFactor: number;
  extraWastePct: number;
  /** One-off cutting-die charge per quote item. */
  toolingCharge: number;
}

export interface ShippingRate {
  zoneId: string;
  chargePerDelivery: number;
  chargePerUnit: number;
}

export interface LeadTimeBandConfig {
  id: string;
  band: LeadTimeBand;
  minWorkingDays: number;
  surchargePct: number;
}

/**
 * The values a rule can measure. This list is the only part of a rule that lives in code:
 * the comparison, limit, action, adjustment and message all come from the price list.
 */
export type RuleMeasure =
  | 'books'
  | 'distinct_swatches'
  | 'book_capacity'
  | 'swatch_fits_page'
  | 'delivered_books'
  | 'custom_size_missing'
  | 'working_days'
  | 'pike_supplied_colours';

export type RuleOperator = 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'neq';

export type RuleAction = 'warn' | 'block' | 'adjust_price';

export interface QuoteRule {
  id: string;
  code: string; // e.g. 'SMALL_ORDER'
  label: string; // what it checks, e.g. 'Books in the item'
  /** The rule applies when: measure <operator> (limit, or limitMeasure). */
  measure: RuleMeasure;
  operator: RuleOperator;
  limit: number | null;
  limitMeasure: RuleMeasure | null;
  action: RuleAction;
  /** For adjust_price: +10 adds 10%, a negative number is a discount. */
  adjustmentPct: number | null;
  message: string;
  active: boolean;
}

/**
 * draft: being edited, never used for pricing. live: approved and read-only; it applies from
 * validFrom until the next live list starts. retired: no longer used for new quotes.
 */
export type PriceListStatus = 'draft' | 'live' | 'retired';

export interface PriceListVersion {
  id: string;
  name: string;
  validFrom: string; // YYYY-MM-DD
  status: PriceListStatus;
  createdBy: string;
  approvedBy: string | null;
  approvedAt: string | null; // ISO date-time
  notes: string;
  rates: Rates;
  fabricTypeCosts: FabricTypeCost[];
  formatCosts: FormatCost[];
  shapeCosts: ShapeCost[];
  shippingRates: ShippingRate[];
  leadTimeBands: LeadTimeBandConfig[];
  rules: QuoteRule[];
}

// ---------------------------------------------------------------- Customers

export interface SwatchColour {
  id: string;
  name: string;
  code: string;
  hex: string;
}

/** A fabric belongs to one customer only, even if another customer has one with the same name. */
export interface CustomerFabric {
  id: string;
  name: string;
  fabricTypeId: string;
  rollWidthCm: number;
  suppliedBy: 'customer' | 'pike';
  active: boolean;
  colours: SwatchColour[];
}

export interface CustomerAddress {
  id: string;
  label: string;
  line1: string;
  line2: string;
  city: string;
  postcode: string;
  zoneId: string;
  isDefault?: boolean;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  vatNumber: string;
  type: CustomerType;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  billingLine1: string;
  billingLine2: string;
  billingCity: string;
  billingPostcode: string;
  billingCountry: string;
  paymentTermsDays: number;
  notes: string;
  fabrics: CustomerFabric[];
  addresses: CustomerAddress[];
  active: boolean;
}

// ---------------------------------------------------------------- Quotes

export interface QuoteDeliveryAllocation {
  addressId: string;
  books: number;
}

/** Values a person has typed over the engine's figures. Every change is logged. */
export interface QuotePriceOverrides {
  setup?: number;
  labour?: number;
  machine?: number;
  materials?: number;
  assembly?: number;
  format?: number;
  tooling?: number;
  fabric?: number;
  lead?: number;
  rules?: number;
  markupPct?: number;
  shipping?: number;
}

export type OverrideKey = keyof QuotePriceOverrides;

export interface OverrideLogEntry {
  key: OverrideKey;
  label: string;
  /** Value before the change (the engine's figure if it was not overridden). */
  from: number;
  /** New value, or null when the override was removed. */
  to: number | null;
  by: string;
  at: string; // ISO date-time
}

export interface PriceLine {
  key: OverrideKey;
  label: string;
  computed: number;
  value: number;
  overridden: boolean;
}

export interface DeliveryCharge {
  addressId: string;
  label: string;
  zoneId: string;
  zoneName: string;
  books: number;
  shipping: number;
  handling: number;
  total: number;
}

export interface FabricToSend {
  fabricId: string;
  fabricName: string;
  fabricTypeName: string;
  suppliedBy: 'customer' | 'pike';
  colours: number;
  metresPerColour: number;
  totalMetres: number;
  /** Line 8 charge: only when Pike supplies the fabric. */
  charge: number;
}

export interface RuleResult {
  ruleId: string;
  code: string;
  label: string;
  action: RuleAction;
  applies: boolean;
  adjustmentPct: number | null;
  message: string;
  /** Plain-English measurement, e.g. '14 distinct swatches · 24 fit in the book'. */
  detail: string;
}

/**
 * Everything the engine works out for one quote. Saved on the quote when it is sent
 * (the price_breakdown in the ERD), so a sent quote never changes.
 */
export interface QuotePriceSnapshot {
  pricedOn: string; // YYYY-MM-DD
  priceListId: string;
  priceListName: string;

  setup: number;
  labour: number;
  machine: number;
  materials: number;
  assembly: number;
  formatCharge: number;
  tooling: number;
  fabricCost: number;
  productionCost: number;
  leadTimeCost: number;
  leadTimeBand: LeadTimeBand | null;
  leadTimeSurchargePct: number;
  leadTimeExplanation: string;
  ruleAdjustments: number;
  ruleAdjustmentPcts: number[];
  markupPct: number;
  markupAmount: number;
  priceBeforeShipping: number;
  shippingCost: number;
  totalExclVat: number;
  perBook: number;

  lines: PriceLine[];
  overriddenKeys: OverrideKey[];

  selectedSwatchCount: number;
  pikeSwatchCount: number;
  bookCapacity: number;
  layoutText: string;
  activeAddressCount: number;
  deliveredBooks: number;
  workingDaysCount: number;
  deliveries: DeliveryCharge[];
  fabricToSend: FabricToSend[];

  ruleResults: RuleResult[];
  /** Reasons the quote cannot be sent (blocking rules, no lead-time band, missing data). */
  blockers: string[];
  warnings: string[];
  canSend: boolean;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  revision: number;
  customerId: string;
  endUseId: string;
  customerReference: string;
  dateCreated: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
  dateRequired: string; // YYYY-MM-DD
  notes: string;
  bookFormatId: string;
  customPageWidthMm?: number;
  customPageHeightMm?: number;
  quantity: number;
  swatchShapeId: string;
  swatchWidthMm: number;
  swatchHeightMm: number;
  selectedColourIds: string[];
  deliveries: QuoteDeliveryAllocation[];
  priceOverrides: QuotePriceOverrides;
  overrideLog: OverrideLogEntry[];
  status: QuoteStatus;
  createdBy: string;
  /** For revision 2 and later: the id of the revision this one replaces. */
  replacesQuoteId?: string;
  sentAt?: string; // YYYY-MM-DD
  acceptedAt?: string; // YYYY-MM-DD
  lockedSnapshot?: QuotePriceSnapshot;
  lockedCustomerName?: string;
}

// ---------------------------------------------------------------- App state

export interface AppSettings {
  /** The demo's "today". Fixed so the worked example in docs/pricing-model.md stays true. */
  todayIso: string;
  currentUserId: string;
  quoteValidityDays: number;
}

export interface PikeAppState {
  settings: AppSettings;
  users: AppUser[];
  catalogue: Catalogue;
  priceLists: PriceListVersion[];
  customers: Customer[];
  quotes: Quote[];
}

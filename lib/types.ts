export type ThemePresetName =
  | 'maison'
  | 'velvet'
  | 'porcelain'
  | 'saffron'
  | 'verbena'
  | 'monsoon'
  | 'roastery'
  | 'orchard'
  | 'terracotta'
  | 'matcha'
  | 'butter'
  | 'rosewater';

export type DisplayFontName = 'Fraunces' | 'Gluten';

export type OrderStyle = 'box' | 'options' | 'simple' | 'enquiry';

export type ProductShape = 'round' | 'square' | 'tall' | 'wide';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'handed'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'deposit_paid' | 'paid';

/** Which payment a customer's "I've paid" report is for (see lib/payment-report.ts). */
export type PaymentReportStage = 'deposit' | 'balance' | 'full';

/**
 * The customer's latest "I've paid" report: waiting for the baker to check it, or not found by
 * the baker. A found report is cleared, and the order's payment status shows it instead. The
 * reference is the customer's word, never proof of payment.
 */
export interface PaymentReport {
  id: string;
  stage: PaymentReportStage;
  amountPaise: number;
  /** The 12-digit UPI reference (UTR) the customer typed. */
  reference: string;
  /** Name on the account they paid from, if they gave one. */
  payerName?: string;
  state: 'waiting' | 'not_found';
  reportedAt: string;
}

export type FulfilmentMethod = 'pickup' | 'delivery';

export type OrderSource = 'site' | 'enquiry';

export type EnquiryStatus = 'new' | 'quoted' | 'won' | 'lost';

export interface ThemeTokens {
  primary: string;
  ink: string;
  cream: string;
  butter: string;
  accent: string;
  success: string;
}

export interface DeliveryZone {
  id: string;
  label: string;
  feePaise: number;
}

/** A spot on the map. */
export interface LatLng {
  lat: number;
  lng: number;
}

/** Delivery up to `upToKm` (road distance estimate, see lib/delivery.ts) costs `feePaise`. */
export interface DeliveryBand {
  id: string;
  upToKm: number;
  feePaise: number;
}

/** Where a delivery goes, as the customer marked it at checkout. */
export interface DeliveryPlace {
  /** The customer's map pin for the delivery address. */
  pin?: LatLng;
  /** The 6-digit pincode they typed. */
  pincode?: string;
}

export interface FulfilmentSlot {
  id: string;
  label: string;
  capacity?: number;
}

export interface OccasionDef {
  id: string;
  label: string;
  description?: string;
}

export interface CategoryDef {
  id: string;
  label: string;
}

export interface BoxSizeOption {
  size: number;
  label: string;
  pricePaise: number;
}

export interface BoxDefinition {
  id: string;
  name: string;
  group: string;
  slotShape: 'circle' | 'square';
  sizes: BoxSizeOption[];
}

export interface DealRow {
  title: string;
  text: string;
  href?: string;
}

export interface ShopConfig {
  id: string;
  slug: string;
  name: string;
  monogram?: string;
  since?: number;
  cityCode?: string;
  tagline: string;
  heroImage?: string;
  orderPrefix: string;
  themePreset: ThemePresetName;
  themeOverrides?: Partial<ThemeTokens>;
  displayFont: DisplayFontName;
  preloader?: { enabled: boolean; bites: boolean };
  transition?: 'box' | 'fade';
  sections?: string[];
  deals?: DealRow[];
  googleRating?: { value: number; count: number };
  googlePlaceId?: string;
  googleReviewUrl?: string;
  whatsapp: string;
  upiId: string;
  upiName: string;
  fssai: string;
  address: string;
  area: string;
  mapsUrl: string;
  hours: string;
  openTime?: string;
  closeTime?: string;
  instagram?: string;
  instagramUrl?: string;
  swiggyUrl?: string;
  zomatoUrl?: string;
  defaultOffers?: DefaultOfferSeed[];
  sameDayCutoff: string;
  closedDays: number[];
  bookingWindowDays: number;
  customLeadDays: number;
  minDeliveryOrderPaise: number;
  /** Older named delivery areas. Shops without a spot and bands: the baker confirms each fee. */
  deliveryZones: DeliveryZone[];
  /** The shop's spot on the map, measured from for delivery fees. */
  location?: LatLng;
  /** Distance bands, nearest first; the last one is the furthest the shop delivers. */
  deliveryBands?: DeliveryBand[];
  /** Items total at or above which delivery is free. */
  freeDeliveryAbovePaise?: number;
  /** "I'll confirm the fee": every delivery order waits for the baker to set its fee. */
  deliveryFeeByBaker?: boolean;
  slots: FulfilmentSlot[];
  occasions: OccasionDef[];
  categories: CategoryDef[];
  boxes: BoxDefinition[];
  policies?: { cancellation: string };
  /** Share of the order paid by UPI as an advance once the baker confirms (0–100). */
  advancePercent?: number;
  /** Whether this shop is shown on the public Kochi `/explore` directory (defaults to true). */
  listedInDirectory?: boolean;
  /**
   * A sample storefront made for outreach (scripts/seed-baker-demos.ts). Shows a preview banner,
   * stays out of search and the directory, and never takes real orders or enquiries.
   */
  demo?: boolean;
  /** Curated baker specialties shown on `/explore` cards. */
  specialties?: string[];
  /** Normalized Kochi locality hub id for `/explore` filtering. */
  locality?: string;
  plan?: 'free' | 'baker' | 'pro';
  /** How much the shop page moves: 'lively' (default) or 'calm'. Chosen in kitchen Settings. */
  motion?: ShopMotion;
}

export type ShopMotion = 'calm' | 'lively';

export type OptionGroup =
  | {
      id: string;
      label: string;
      type: 'single';
      required: boolean;
      choices: { id: string; label: string; priceDeltaPaise: number }[];
    }
  | {
      id: string;
      label: string;
      type: 'toggle';
      priceDeltaPaise: number;
    }
  | {
      id: string;
      label: string;
      type: 'text';
      maxLength: number;
    }
  | {
      id: string;
      label: string;
      type: 'photo';
      required: boolean;
    };

export interface SeasonalWindow {
  start: string;
  end: string;
}

export interface Product {
  id: string;
  name: string;
  tagline: string;
  description?: string;
  category: string;
  occasions: string[];
  orderStyle: OrderStyle;
  pricePaise: number;
  unit: string;
  options?: OptionGroup[];
  boxGroup?: string;
  allowInBox?: boolean;
  tags: string[];
  allergens?: string[];
  eggless: boolean;
  veg: boolean;
  leadHours: number;
  dailyLimit?: number;
  availableDays?: number[];
  seasonal?: SeasonalWindow;
  shape: ProductShape;
  bg: string;
  image?: string;
  featured: boolean;
  active: boolean;
  sort: number;
}

export type TrayLine =
  | {
      type: 'simple';
      productId: string;
      /** Item name when ordered (set by the server), so receipts survive a hidden or renamed item. */
      name?: string;
      qty: number;
      pricePaise: number;
    }
  | {
      type: 'options';
      productId: string;
      name?: string;
      choices: Record<string, string | boolean>;
      qty: number;
      pricePaise: number;
    }
  | {
      type: 'box';
      boxId: string;
      name?: string;
      size: number;
      items: { productId: string; qty: number; name?: string }[];
      pricePaise: number;
    };

/** "Remind me next year": a birthday or anniversary the customer asked the baker to remember. */
export interface OccasionReminder {
  kind: 'birthday' | 'anniversary';
  /** Whose birthday or anniversary it is. */
  personName: string;
  /** The day it falls on (YYYY-MM-DD); only the month and day repeat each year. */
  date: string;
  /** The customer agreed to one WhatsApp message about it next year. */
  consent: true;
}

/** A cost the baker typed in by hand (flour, gas, boxes…), for the monthly money report. */
export interface Expense {
  id: string;
  /** IST date the money was spent (YYYY-MM-DD). */
  day: string;
  item: string;
  amountPaise: number;
  createdAt: string;
}

export interface Order {
  id: string;
  shopSlug: string;
  code: string;
  /** Secret token required in customer order links (`?k=`). Empty for legacy stored orders. */
  accessToken: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paidPaise: number;
  depositPaise: number;
  customerName: string;
  whatsapp: string;
  instagram?: string;
  note?: string;
  method: FulfilmentMethod;
  zone?: string;
  address?: string;
  landmark?: string;
  /** Delivery pin and pincode from checkout. */
  deliveryPin?: LatLng;
  pincode?: string;
  /** Road distance estimate from the shop, in km, when the shop has a spot. */
  distanceKm?: number;
  /** True while the baker still has to set the delivery fee. */
  deliveryFeePending?: boolean;
  /** Set when the pin is far from the typed pincode (km between them). */
  pincodeOffKm?: number;
  fulfilDate: string;
  slotId: string | null;
  lines: TrayLine[];
  subtotalPaise: number;
  deliveryPaise: number;
  totalPaise: number;
  source: OrderSource;
  /** The cancellation policy wording the customer agreed to when ordering. */
  policyText?: string;
  /** Optional "remind me next year" birthday or anniversary, with the customer's consent. */
  reminder?: OccasionReminder;
  createdAt: string;
  confirmedAt?: string;
  statusChangedAt: string;
  /** The open "I've paid" report, if any (database column, never from details). */
  paymentReport?: PaymentReport;
  /** "I've paid" reports sent for this order, fixes included. */
  paymentReportCount?: number;
  /** Times the baker answered "Can't find it" on this order. */
  paymentReportMisses?: number;
}

export interface Enquiry {
  id: string;
  shopSlug: string;
  status: EnquiryStatus;
  occasion: string;
  neededDate: string;
  servings?: number;
  weightKg: number;
  budget?: string;
  flavour: string;
  eggless: boolean;
  notes: string;
  photoUrls: string[];
  method: FulfilmentMethod;
  zone?: string;
  address?: string;
  landmark?: string;
  /** Delivery pin and pincode from checkout. */
  deliveryPin?: LatLng;
  pincode?: string;
  /** Road distance estimate from the shop, in km, when the shop has a spot. */
  distanceKm?: number;
  /** True while the baker still has to set the delivery fee. */
  deliveryFeePending?: boolean;
  /** Set when the pin is far from the typed pincode (km between them). */
  pincodeOffKm?: number;
  customerName: string;
  whatsapp: string;
  company?: string;
  quantity?: number;
  quotePaise?: number;
  depositPaise?: number;
  quoteNote?: string;
  orderId?: string;
  createdAt: string;
  quotedAt?: string;
}

export type OfferBadgeType = 'fresh-batch' | 'limited' | 'combo' | 'festive' | 'promo';

export interface DefaultOfferSeed {
  id: string;
  title: string;
  badge: OfferBadgeType;
  ctaLabel: string;
  targetPath: string;
  promoCode?: string;
  active: boolean;
  showInHero: boolean;
  expiresAt?: string;
}

export interface ShopOffer extends DefaultOfferSeed {
  shopSlug: string;
  createdAt: string;
}

export interface OrderFeedback {
  id: string;
  shopSlug: string;
  orderId: string;
  orderCode: string;
  customerName: string;
  rating: number;
  tags: string[];
  comment: string;
  googleClicked?: boolean;
  createdAt: string;
}

export interface ShopSettings {
  shopSlug: string;
  takingOrders: boolean;
  chime?: boolean;
}

export interface ShopCopy {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  occasionsHeading: string;
  signatureHeading: string;
  signatureSubtitle: string;
  dealsTitle: string;
  dealsSubtitle: string;
  customPageTitle: string;
  customPageSubtitle: string;
  footerNote: string;
  pausedBanner: string;
}

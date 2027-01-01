import type { MarketplaceShopSummary } from '@/lib/marketplace';
import type {
  Enquiry,
  FulfilmentMethod,
  LatLng,
  OccasionReminder,
  OfferBadgeType,
  Order,
  OrderFeedback,
  OrderStatus,
  PaymentStatus,
  Product,
  ShopConfig,
  ShopCopy,
  ShopOffer,
  ShopSettings,
  TrayLine,
} from '@/lib/types';

export interface CreateOfferInput {
  id?: string;
  title: string;
  badge: OfferBadgeType;
  ctaLabel: string;
  targetPath: string;
  promoCode?: string;
  active: boolean;
  showInHero: boolean;
  expiresAt?: string;
}

export interface SubmitFeedbackInput {
  orderId: string;
  orderCode: string;
  customerName: string;
  rating: number;
  tags: string[];
  comment: string;
}

export interface ReportPaymentInput {
  /** The UPI reference (UTR); spaces are dropped before it is checked. */
  reference: string;
  /** Name on the account the customer paid from (optional). */
  payerName?: string;
}

export interface CreateOrderInput {
  customerName: string;
  whatsapp: string;
  instagram?: string;
  note?: string;
  method: FulfilmentMethod;
  zone?: string;
  address?: string;
  landmark?: string;
  /** The customer's map pin and pincode for a delivery. */
  pin?: LatLng;
  pincode?: string;
  fulfilDate: string;
  slotId: string | null;
  lines: TrayLine[];
  /** The customer ticked the shop's cancellation policy. */
  policyAccepted?: boolean;
  /** Optional "remind me next year" birthday or anniversary (needs the customer's tick). */
  reminder?: OccasionReminder;
}

export interface CreateEnquiryInput {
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
  pin?: LatLng;
  pincode?: string;
  customerName: string;
  whatsapp: string;
  company?: string;
  quantity?: number;
}

export interface SaveQuoteInput {
  quotePaise: number;
  depositPaise?: number;
  quoteNote?: string;
}

export interface ConvertEnquiryOverrides {
  fulfilDate?: string;
  slotId?: string | null;
  method?: FulfilmentMethod;
  zone?: string;
  address?: string;
  landmark?: string;
  note?: string;
}

export interface ShopRepository {
  getShopBySlug(slug: string): Promise<ShopConfig | null>;
  listProducts(slug: string): Promise<Product[]>;
  getCopy(slug: string): Promise<ShopCopy | null>;
  /** The active shop serving `host` as its custom domain (always null in demo mode). */
  getShopByDomain(host: string): Promise<ShopConfig | null>;
  /** Sold-out product ids by IST date, for days from..to inclusive (always {} in demo mode). */
  listSoldOut(slug: string, fromDay: string, toDay: string): Promise<Record<string, string[]>>;
  /** Public directory of active, listed Kochi bakers for `/explore`. */
  listMarketplaceShops(): Promise<MarketplaceShopSummary[]>;
}

export type { MarketplaceShopSummary };

/** How full a day is, as customers may see it: counts per slot and that day's sold-out products. */
export interface DayAvailability {
  bookedBySlot: Record<string, number>;
  soldOutProductIds: string[];
}

export interface OrderRepository {
  listOrders(slug: string): Promise<Order[]>;
  /** Public: booked counts per slot and sold-out products for one IST date. */
  getAvailability(slug: string, date: string): Promise<DayAvailability>;
  /**
   * With `accessToken` (customer lookup) it must match the order's token, else null.
   * Without it, this is a staff lookup.
   */
  getOrderByCode(slug: string, code: string, accessToken?: string): Promise<Order | null>;
  createOrder(slug: string, input: CreateOrderInput): Promise<Order>;
  updateOrderStatus(slug: string, orderId: string, status: OrderStatus): Promise<Order>;
  /**
   * Staff: sets the delivery fee on an order that is still new (or still waiting for its fee),
   * and works out the total and the advance again. Rejects other orders.
   */
  setOrderDeliveryFee(slug: string, orderId: string, deliveryPaise: number): Promise<Order>;
  updateOrderPayment(
    slug: string,
    orderId: string,
    paymentStatus: PaymentStatus,
    paidPaise: number,
  ): Promise<Order>;
  /**
   * Customer "I've paid": the 12-digit UPI reference from their payment app, with the order's
   * `accessToken`. Live mode sends it through the API route (rate limits, baker alerts). Resolves
   * to the order with its waiting report. The order is NOT marked paid: the baker checks first.
   */
  reportPayment(slug: string, code: string, accessToken: string, input: ReportPaymentInput): Promise<Order>;
  /** Staff: the baker found the reported payment in their bank app; records it as paid. */
  confirmPaymentReport(slug: string, orderId: string, reportId: string): Promise<Order>;
  /** Staff: the baker can't find the reported payment; nothing is marked paid. */
  dismissPaymentReport(slug: string, orderId: string, reportId: string): Promise<Order>;
  listEnquiries(slug: string): Promise<Enquiry[]>;
  createEnquiry(slug: string, input: CreateEnquiryInput): Promise<Enquiry>;
  saveQuote(slug: string, enquiryId: string, quote: SaveQuoteInput): Promise<Enquiry>;
  convertEnquiryToOrder(
    slug: string,
    enquiryId: string,
    overrides?: ConvertEnquiryOverrides,
  ): Promise<Order>;
  getSettings(slug: string): Promise<ShopSettings>;
  setTakingOrders(slug: string, takingOrders: boolean): Promise<ShopSettings>;
  listOffers(slug: string): Promise<ShopOffer[]>;
  upsertOffer(slug: string, input: CreateOfferInput): Promise<ShopOffer>;
  toggleOffer(slug: string, offerId: string, active: boolean): Promise<ShopOffer>;
  deleteOffer(slug: string, offerId: string): Promise<void>;
  listFeedback(slug: string): Promise<OrderFeedback[]>;
  /**
   * Feedback for one order. Customers pass the order's `accessToken` (from `?k=`): in live mode
   * the token must match the order, so an order code alone reads nothing. Without a token this
   * is a staff lookup. The three feedback methods ignore the token in demo mode.
   */
  getFeedbackForOrder(slug: string, orderCode: string, accessToken?: string): Promise<OrderFeedback | null>;
  /** Customer feedback; live mode requires the order's `accessToken`. */
  submitFeedback(slug: string, input: SubmitFeedbackInput, accessToken?: string): Promise<OrderFeedback>;
  /** With `accessToken` (customer) it must match the feedback's order; without it, staff only. */
  markFeedbackGoogleClicked(slug: string, feedbackId: string, accessToken?: string): Promise<void>;
  /**
   * Public: the shop's best-selling product ids, most popular first (see lib/bestsellers.ts for
   * the rule). Only ids, never counts, and never the slow sellers.
   */
  listBestsellers(slug: string): Promise<string[]>;
  subscribe(slug: string, cb: () => void): () => void;
}

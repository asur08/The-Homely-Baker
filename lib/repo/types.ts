import type {
  Enquiry,
  FulfilmentMethod,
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

export interface CreateOrderInput {
  customerName: string;
  whatsapp: string;
  instagram?: string;
  note?: string;
  method: FulfilmentMethod;
  zone?: string;
  address?: string;
  landmark?: string;
  fulfilDate: string;
  slotId: string | null;
  lines: TrayLine[];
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
}

export interface OrderRepository {
  listOrders(slug: string): Promise<Order[]>;
  /**
   * With `accessToken` (customer lookup) it must match the order's token, else null.
   * Without it, this is a staff lookup.
   */
  getOrderByCode(slug: string, code: string, accessToken?: string): Promise<Order | null>;
  createOrder(slug: string, input: CreateOrderInput): Promise<Order>;
  updateOrderStatus(slug: string, orderId: string, status: OrderStatus): Promise<Order>;
  updateOrderPayment(
    slug: string,
    orderId: string,
    paymentStatus: PaymentStatus,
    paidPaise: number,
  ): Promise<Order>;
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
  getFeedbackForOrder(slug: string, orderCode: string): Promise<OrderFeedback | null>;
  submitFeedback(slug: string, input: SubmitFeedbackInput): Promise<OrderFeedback>;
  markFeedbackGoogleClicked(slug: string, feedbackId: string): Promise<void>;
  subscribe(slug: string, cb: () => void): () => void;
}

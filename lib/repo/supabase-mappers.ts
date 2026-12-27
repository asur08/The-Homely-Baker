import { ProductSchema, ShopConfigSchema } from '@/lib/schemas';
import type { DefaultOfferSeed, Enquiry, Order, OrderFeedback, PaymentReport, Product, ShopConfig, ShopOffer } from '@/lib/types';

/**
 * Row shapes of the Supabase `orders` and `enquiries` tables (see supabase/migrations).
 * Indexed columns are snake_case; everything else lives in the `details` jsonb.
 * `orderToRow` output is both the `place_order` p_order jsonb and a direct-insert row
 * (shop_id always comes from the caller, never from the row).
 * Type aliases (not interfaces) so a `Record<string, unknown>` can be asserted to them.
 */
export type OrderRow = {
  id: string;
  code: string;
  access_token: string;
  status: Order['status'];
  payment_status: Order['paymentStatus'];
  paid_paise: number;
  deposit_paise: number;
  fulfil_date: string;
  slot_id: string | null;
  subtotal_paise: number;
  delivery_paise: number;
  total_paise: number;
  source: Order['source'];
  details: unknown;
  /** Migration 0021; absent on rows read before it ran. */
  payment_report?: PaymentReport | null;
  payment_report_count?: number;
  payment_report_misses?: number;
};

export type EnquiryRow = {
  id: string;
  status: Enquiry['status'];
  needed_date: string;
  quote_paise: number | null;
  deposit_paise: number | null;
  order_id: string | null;
  details: unknown;
};

const asObject = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/** Parses a shops row. Identity always comes from the row's columns: staff can edit `config`. */
export function shopFromRow(row: { id?: string; slug?: string; plan?: string; config: unknown }): ShopConfig {
  const config = { ...asObject(row.config) };
  if (row.id !== undefined) config.id = row.id;
  if (row.slug !== undefined) config.slug = row.slug;
  // The plan is billing, so only the column counts; a value saved inside config is ignored.
  delete config.plan;
  if (row.plan !== undefined) config.plan = row.plan;
  return ShopConfigSchema.parse(config);
}

/** Parses a products row; `product_id` (the unique key) wins over `details.id`. */
export function productFromRow(row: { product_id?: string; details: unknown }): Product {
  const details = { ...asObject(row.details) };
  if (row.product_id !== undefined) details.id = row.product_id;
  return ProductSchema.parse(details);
}

export function orderToRow(order: Order): Record<string, unknown> {
  const {
    id,
    shopSlug: _shopSlug,
    code,
    accessToken,
    status,
    paymentStatus,
    paidPaise,
    depositPaise,
    fulfilDate,
    slotId,
    subtotalPaise,
    deliveryPaise,
    totalPaise,
    source,
    // Database columns that only the payment-report functions write (0021): never into details.
    paymentReport: _report,
    paymentReportCount: _count,
    paymentReportMisses: _misses,
    ...details
  } = order;
  void [_shopSlug, _report, _count, _misses];
  return {
    id,
    code,
    access_token: accessToken,
    status,
    payment_status: paymentStatus,
    paid_paise: paidPaise,
    deposit_paise: depositPaise,
    fulfil_date: fulfilDate,
    slot_id: slotId,
    subtotal_paise: subtotalPaise,
    delivery_paise: deliveryPaise,
    total_paise: totalPaise,
    source,
    details,
  };
}

/** Columns win over any same-named keys in `details`. */
export function orderFromRow(row: OrderRow, shopSlug: string): Order {
  const {
    paymentReport: _report,
    paymentReportCount: _count,
    paymentReportMisses: _misses,
    ...details
  } = asObject(row.details) as Partial<Order>;
  void [_report, _count, _misses];
  const order = {
    ...details,
    id: row.id,
    shopSlug,
    code: row.code,
    accessToken: row.access_token,
    status: row.status,
    paymentStatus: row.payment_status,
    paidPaise: row.paid_paise,
    depositPaise: row.deposit_paise,
    fulfilDate: row.fulfil_date,
    slotId: row.slot_id,
    subtotalPaise: row.subtotal_paise,
    deliveryPaise: row.delivery_paise,
    totalPaise: row.total_paise,
    source: row.source,
  } as Order;
  if (row.payment_report) order.paymentReport = row.payment_report;
  if (row.payment_report_count) order.paymentReportCount = row.payment_report_count;
  if (row.payment_report_misses) order.paymentReportMisses = row.payment_report_misses;
  return order;
}

export function enquiryToRow(enquiry: Enquiry): Record<string, unknown> {
  const { id, shopSlug: _shopSlug, status, neededDate, quotePaise, depositPaise, orderId, ...details } = enquiry;
  void _shopSlug;
  return {
    id,
    status,
    needed_date: neededDate,
    quote_paise: quotePaise ?? null,
    deposit_paise: depositPaise ?? null,
    order_id: orderId ?? null,
    details,
  };
}

/** Columns win over any same-named keys in `details`; null columns become absent keys. */
export function enquiryFromRow(row: EnquiryRow, shopSlug: string): Enquiry {
  const {
    quotePaise: _q,
    depositPaise: _d,
    orderId: _o,
    ...details
  } = asObject(row.details) as Partial<Enquiry>;
  void [_q, _d, _o];
  const enquiry = { ...details, id: row.id, shopSlug, status: row.status, neededDate: row.needed_date } as Enquiry;
  if (row.quote_paise !== null && row.quote_paise !== undefined) enquiry.quotePaise = row.quote_paise;
  if (row.deposit_paise !== null && row.deposit_paise !== undefined) enquiry.depositPaise = row.deposit_paise;
  if (row.order_id !== null && row.order_id !== undefined) enquiry.orderId = row.order_id;
  return enquiry;
}

export type OfferRow = { offer_id: string; active: boolean; details: unknown; created_at: string };

/** `offer_id` and `active` are columns; the rest of the offer lives in `details`. */
export function offerToRow(offer: DefaultOfferSeed): { offer_id: string; active: boolean; details: Record<string, unknown> } {
  const { id, active, ...details } = offer;
  const rest = { ...details } as Record<string, unknown>;
  delete rest.shopSlug;
  delete rest.createdAt;
  return { offer_id: id, active, details: rest };
}

export function offerFromRow(row: OfferRow, shopSlug: string): ShopOffer {
  return {
    ...(asObject(row.details) as Partial<ShopOffer>),
    id: row.offer_id,
    active: row.active,
    shopSlug,
    createdAt: row.created_at,
  } as ShopOffer;
}

export type FeedbackRow = {
  id: string;
  order_id: string | null;
  order_code: string;
  details: unknown;
  created_at?: string;
};

export function feedbackFromRow(row: FeedbackRow, shopSlug: string): OrderFeedback {
  const details = asObject(row.details) as Partial<OrderFeedback>;
  return {
    ...details,
    id: row.id,
    shopSlug,
    orderId: row.order_id ?? '',
    orderCode: row.order_code,
    createdAt: details.createdAt ?? row.created_at ?? '',
  } as OrderFeedback;
}

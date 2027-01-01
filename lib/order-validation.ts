import { calculateEarliestDates } from "@/lib/lead-time";
import {
  calculateEnquiryTotalPaise,
  DeliveryPriceError,
  recalculateOrderTotals,
} from "@/lib/pricing";
import { formatKm } from "@/lib/delivery";
import { buildEnquiryOrder } from "@/lib/build-order";
import type {
  ConvertEnquiryOverrides,
  CreateOrderInput,
  SaveQuoteInput,
} from "@/lib/repo/types";
import { getSlotAvailability } from "@/lib/slots";
import { flattenTrayLineItems } from "@/lib/tray-format";
import type {
  Enquiry,
  Order,
  OrderStatus,
  Product,
  ShopConfig,
  ShopSettings,
  TrayLine,
} from "@/lib/types";
import { formatInr } from "@/lib/format";

export type OrderRejectionCode =
  | "empty_tray"
  | "paused"
  | "invalid_items"
  | "below_delivery_minimum"
  | "date_unavailable"
  | "slot_unavailable"
  | "daily_limit"
  | "policy_not_accepted"
  | "delivery_unavailable"
  | "delivery_pin_needed"
  | "outside_delivery_area";

export class OrderRejection extends Error {
  constructor(
    public readonly code: OrderRejectionCode,
    message: string,
  ) {
    super(message);
    this.name = "OrderRejection";
  }
}

export interface OrderValidationContext {
  config: ShopConfig;
  products: Product[];
  settings: ShopSettings;
  /** Non-cancelled and cancelled orders of this shop for input.fulfilDate (others are ignored). */
  existingOrders: Order[];
  now: Date;
  /** Products the baker marked sold out, by IST date (YYYY-MM-DD). */
  soldOutProductIdsByDay?: Record<string, string[]>;
}

export interface ValidatedOrder {
  lines: TrayLine[];
  subtotalPaise: number;
  deliveryPaise: number;
  totalPaise: number;
  /** The baker still has to set the delivery fee. */
  deliveryFeePending: boolean;
  /** Road distance estimate from the shop (km), when known. */
  distanceKm?: number;
}

/** Units of each product in the given lines, including items inside box lines. */
function unitsByProduct(lines: TrayLine[]): Map<string, number> {
  const units = new Map<string, number>();
  for (const item of flattenTrayLineItems(lines)) {
    units.set(item.productId, (units.get(item.productId) ?? 0) + item.qty);
  }
  return units;
}

function checkDailyLimits(
  ctx: OrderValidationContext,
  input: CreateOrderInput,
  lines: TrayLine[],
) {
  const booked = unitsByProduct(
    ctx.existingOrders
      .filter(
        (o) => o.fulfilDate === input.fulfilDate && o.status !== "cancelled",
      )
      .flatMap((o) => o.lines),
  );
  for (const [productId, qty] of unitsByProduct(lines)) {
    const product = ctx.products.find((p) => p.id === productId);
    if (!product || product.dailyLimit === undefined) continue;
    const remaining = Math.max(
      0,
      product.dailyLimit - (booked.get(productId) ?? 0),
    );
    if (qty > remaining) {
      throw new OrderRejection(
        "daily_limit",
        remaining === 0
          ? `Sorry, ${product.name} is fully booked for that day.`
          : `Sorry, only ${remaining} more ${product.name} can be ordered for that day.`,
      );
    }
  }
}

/** Daily unit limits for limited products present in the order lines. */
export function dailyLimitsForOrder(
  products: Product[],
  lines: TrayLine[],
): Record<string, number> {
  const limits: Record<string, number> = {};
  for (const productId of unitsByProduct(lines).keys()) {
    const product = products.find((p) => p.id === productId);
    if (product?.dailyLimit !== undefined) {
      limits[productId] = product.dailyLimit;
    }
  }
  return limits;
}

/** Validates quote and optional deposit amounts before persisting on an enquiry. */
export function assertValidQuote(quote: SaveQuoteInput): void {
  if (!Number.isInteger(quote.quotePaise) || quote.quotePaise < 0) {
    throw new Error("Quote amount must be a non-negative integer in paise");
  }
  if (
    quote.depositPaise !== undefined &&
    (!Number.isInteger(quote.depositPaise) || quote.depositPaise < 0)
  ) {
    throw new Error("Deposit amount must be a non-negative integer in paise");
  }
  if (quote.depositPaise !== undefined && quote.depositPaise > quote.quotePaise) {
    throw new Error("Deposit cannot exceed quote amount");
  }
}

/** Rejects transitions out of terminal order states (`cancelled` or `handed`). */
export function assertOrderStatusTransition(
  current: OrderStatus,
  next: OrderStatus,
): void {
  if (current === "cancelled" && next !== "cancelled") {
    throw new Error("Cancelled orders cannot be reopened");
  }
  if (current === "handed" && next !== "handed") {
    throw new Error("Completed orders cannot change status");
  }
}

/** Validates and applies a staff quote to an unconverted enquiry. */
export function prepareEnquiryQuote(
  enquiry: Enquiry,
  quote: SaveQuoteInput,
  now = new Date().toISOString(),
): Enquiry {
  assertValidQuote(quote);
  if (enquiry.status === "won") {
    throw new Error(
      `Enquiry ${enquiry.id} has already been converted to an order`,
    );
  }
  return {
    ...enquiry,
    status: "quoted",
    quotePaise: quote.quotePaise,
    depositPaise: quote.depositPaise,
    quoteNote: quote.quoteNote,
    quotedAt: now,
  };
}

/** Validates a quoted enquiry and prepares the converted Order record. */
export function prepareConvertedEnquiryOrder(params: {
  config: ShopConfig;
  enquiry: Enquiry;
  overrides?: ConvertEnquiryOverrides;
  orderId: string;
  code: string;
  accessToken: string;
  now?: string;
}): Order {
  const { config, enquiry, overrides, orderId, code, accessToken } = params;
  if (enquiry.status === "won" || enquiry.orderId) {
    throw new Error(
      `Enquiry ${enquiry.id} has already been converted to an order`,
    );
  }
  if (enquiry.quotePaise === undefined) {
    throw new Error(
      `Enquiry ${enquiry.id} must be quoted before converting to an order`,
    );
  }
  const totals = calculateEnquiryTotalPaise(
    config,
    enquiry.quotePaise,
    overrides?.method ?? enquiry.method,
    { pin: enquiry.deliveryPin },
  );
  return buildEnquiryOrder({
    id: orderId,
    code,
    accessToken,
    enquiry,
    overrides,
    totals,
    now: params.now ?? new Date().toISOString(),
  });
}

export interface OrderValidationOptions {
  enforceDateWindow?: boolean;
  requireSlot?: boolean;
}

/** The customer message for a delivery that can't be priced. */
function deliveryRejection(config: ShopConfig, e: DeliveryPriceError): OrderRejection {
  if (e.reason === "outside") {
    return new OrderRejection(
      "outside_delivery_area",
      `Sorry, ${config.name} delivers within ${formatKm(e.maxKm ?? 0)} of ${config.area}, and this address is about ${formatKm(e.distanceKm ?? 0)} away. You can pick up instead, or message the baker.`,
    );
  }
  if (e.reason === "needs_pin") {
    return new OrderRejection(
      "delivery_pin_needed",
      "Please mark your delivery address on the map.",
    );
  }
  return new OrderRejection(
    "delivery_unavailable",
    "Sorry, this shop offers pickup only.",
  );
}

/** Pure server-side order checks; throws `OrderRejection` on the first failure. */
export function validateOrderRequest(
  ctx: OrderValidationContext,
  input: CreateOrderInput,
  options: OrderValidationOptions = {},
): ValidatedOrder {
  const { enforceDateWindow = true, requireSlot = true } = options;
  const { config, products, settings, now } = ctx;

  if (input.lines.length === 0) {
    throw new OrderRejection(
      "empty_tray",
      "Your basket is empty. Please add something to order.",
    );
  }
  if (!settings.takingOrders) {
    throw new OrderRejection(
      "paused",
      "Sorry, we are not taking orders right now.",
    );
  }
  if (config.policies?.cancellation && input.policyAccepted !== true) {
    throw new OrderRejection(
      "policy_not_accepted",
      "Please agree to the cancellation policy.",
    );
  }

  let totals: ValidatedOrder;
  try {
    totals = recalculateOrderTotals(
      config,
      products,
      input.lines,
      input.method,
      { pin: input.pin, pincode: input.pincode },
    );
  } catch (e) {
    if (e instanceof DeliveryPriceError) throw deliveryRejection(config, e);
    throw new OrderRejection(
      "invalid_items",
      "Some items in your basket are no longer available. Please check your basket.",
    );
  }

  if (
    input.method === "delivery" &&
    totals.subtotalPaise < config.minDeliveryOrderPaise
  ) {
    throw new OrderRejection(
      "below_delivery_minimum",
      `Delivery needs a minimum order of ${formatInr(config.minDeliveryOrderPaise)}.`,
    );
  }

  if (enforceDateWindow) {
    const { days } = calculateEarliestDates({
      config,
      products,
      lines: totals.lines,
      soldOutProductIdsByDay: ctx.soldOutProductIdsByDay,
      now,
    });
    if (!days.some((d) => d.date === input.fulfilDate && d.enabled)) {
      throw new OrderRejection(
        "date_unavailable",
        "Sorry, that date is not available for your basket.",
      );
    }
  }

  if (requireSlot || input.slotId !== null) {
    const slot = getSlotAvailability(
      config,
      ctx.existingOrders,
      input.fulfilDate,
    ).find((s) => s.id === input.slotId);
    if (!slot || slot.full) {
      throw new OrderRejection(
        "slot_unavailable",
        "Sorry, that time slot is not available.",
      );
    }
  }

  checkDailyLimits(ctx, input, totals.lines);
  return totals;
}

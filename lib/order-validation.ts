import { calculateEarliestDates } from "@/lib/lead-time";
import { recalculateOrderTotals } from "@/lib/pricing";
import type { CreateOrderInput } from "@/lib/repo/types";
import { getSlotAvailability } from "@/lib/slots";
import type {
  Order,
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
  | "policy_not_accepted";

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
}

/** Units of each product in the given lines, including items inside box lines. */
function unitsByProduct(lines: TrayLine[]): Map<string, number> {
  const units = new Map<string, number>();
  const add = (productId: string, qty: number) =>
    units.set(productId, (units.get(productId) ?? 0) + qty);
  for (const line of lines) {
    if (line.type === "box")
      line.items.forEach((item) => add(item.productId, item.qty));
    else add(line.productId, line.qty);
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

/** Pure server-side order checks; throws `OrderRejection` on the first failure. */
export function validateOrderRequest(
  ctx: OrderValidationContext,
  input: CreateOrderInput,
): ValidatedOrder {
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
      input.zone,
    );
  } catch {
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

  checkDailyLimits(ctx, input, totals.lines);
  return totals;
}

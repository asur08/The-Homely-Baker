import { describe, expect, it } from "vitest";
import { OrderRejection, validateOrderRequest } from "@/lib/order-validation";
import type { OrderValidationContext } from "@/lib/order-validation";
import type { CreateOrderInput } from "@/lib/repo/types";
import type { Order, OrderStatus, TrayLine } from "@/lib/types";
import { config } from "@/tenants/eroor-demo/config";
import { products } from "@/tenants/eroor-demo/products";
import { MID_PIN, NEAR_PIN, NEAR_PINCODE } from './fixtures/delivery-pins';

const NOW = new Date("2026-12-15T04:30:00Z"); // Tuesday 10:00 IST
const ROLLS = "wheat-cinnamon-rolls-4";

const rolls = (qty: number, pricePaise = 38000 * qty): TrayLine => ({
  type: "simple",
  productId: ROLLS,
  qty,
  pricePaise,
});

function orderOn(
  date: string,
  slotId: string | null,
  lines: TrayLine[],
  status: OrderStatus = "new",
): Order {
  return {
    id: `o-${Math.random()}`,
    shopSlug: "eroor-demo",
    code: "ED-0001",
    status,
    paymentStatus: "unpaid",
    paidPaise: 0,
    depositPaise: 0,
    customerName: "Existing",
    whatsapp: "919000000009",
    method: "pickup",
    fulfilDate: date,
    slotId,
    lines,
    subtotalPaise: 0,
    deliveryPaise: 0,
    totalPaise: 0,
    source: "site",
    createdAt: NOW.toISOString(),
    statusChangedAt: NOW.toISOString(),
  } as Order;
}

const input = (over: Partial<CreateOrderInput> = {}): CreateOrderInput => ({
  customerName: "Asha",
  whatsapp: "919000000002",
  method: "pickup",
  fulfilDate: "2026-12-16",
  slotId: "afternoon",
  lines: [rolls(2)],
  ...over,
});

const ctx = (
  over: Partial<OrderValidationContext> = {},
): OrderValidationContext => ({
  config,
  products,
  settings: { shopSlug: "eroor-demo", takingOrders: true },
  existingOrders: [],
  now: NOW,
  ...over,
});

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(OrderRejection);
    return (e as OrderRejection).code;
  }
  return undefined;
}

describe("validateOrderRequest", () => {
  it("accepts a valid pickup order and returns canonical totals", () => {
    const r = validateOrderRequest(ctx(), input());
    expect(r.subtotalPaise).toBe(76000);
    expect(r.deliveryPaise).toBe(0);
    expect(r.totalPaise).toBe(76000);
  });

  it("ignores client line prices", () => {
    const r = validateOrderRequest(ctx(), input({ lines: [rolls(2, 1)] }));
    expect(r.subtotalPaise).toBe(76000);
  });

  it("rejects an empty tray", () => {
    expect(
      codeOf(() => validateOrderRequest(ctx(), input({ lines: [] }))),
    ).toBe("empty_tray");
  });

  it("rejects when the shop is paused", () => {
    const settings = { shopSlug: "eroor-demo", takingOrders: false };
    expect(codeOf(() => validateOrderRequest(ctx({ settings }), input()))).toBe(
      "paused",
    );
  });

  it("rejects delivery below the minimum", () => {
    const i = input({
      lines: [rolls(1)],
      method: "delivery",
      pin: NEAR_PIN,
      pincode: NEAR_PINCODE,
    });
    expect(codeOf(() => validateOrderRequest(ctx(), i))).toBe(
      "below_delivery_minimum",
    );
  });

  it("rejects a closed day", () => {
    const i = input({ fulfilDate: "2026-12-21" });
    expect(codeOf(() => validateOrderRequest(ctx(), i))).toBe(
      "date_unavailable",
    );
  });

  it("rejects today after the IST cutoff", () => {
    const now = new Date("2026-12-15T05:31:00Z");
    const i = input({ fulfilDate: "2026-12-15" });
    expect(codeOf(() => validateOrderRequest(ctx({ now }), i))).toBe(
      "date_unavailable",
    );
  });

  it("rejects a full slot", () => {
    const full = Array.from({ length: 8 }, () =>
      orderOn("2026-12-16", "morning", []),
    );
    const i = input({ slotId: "morning" });
    expect(
      codeOf(() => validateOrderRequest(ctx({ existingOrders: full }), i)),
    ).toBe("slot_unavailable");
    full[0] = orderOn("2026-12-16", "morning", [], "cancelled");
    expect(
      validateOrderRequest(ctx({ existingOrders: full }), i).totalPaise,
    ).toBe(76000);
  });

  it("rejects a null or unknown slot", () => {
    expect(
      codeOf(() => validateOrderRequest(ctx(), input({ slotId: null }))),
    ).toBe("slot_unavailable");
    expect(
      codeOf(() => validateOrderRequest(ctx(), input({ slotId: "midnight" }))),
    ).toBe("slot_unavailable");
  });

  it("enforces dailyLimit", () => {
    const existing = [
      orderOn("2026-12-16", "evening", [rolls(10)]),
      orderOn("2026-12-16", "evening", [rolls(7)]),
      orderOn("2026-12-16", "evening", [rolls(5)], "cancelled"),
      orderOn("2026-12-17", "evening", [rolls(9)]),
    ];
    const c = ctx({ existingOrders: existing });
    expect(
      codeOf(() => validateOrderRequest(c, input({ lines: [rolls(2)] }))),
    ).toBe("daily_limit");
    expect(
      validateOrderRequest(c, input({ lines: [rolls(1)] })).lines,
    ).toHaveLength(1);
  });

  it("counts product units inside box lines toward dailyLimit", () => {
    const box: TrayLine = {
      type: "box",
      boxId: "tasting-box",
      size: 4,
      items: [{ productId: ROLLS, qty: 4 }],
      pricePaise: 0,
    };
    const existing = [
      orderOn("2026-12-16", "evening", [box]),
      orderOn("2026-12-16", "evening", [rolls(14)]),
    ];
    // 4 (in box) + 14 = 18 = limit, so any more is rejected
    expect(
      codeOf(() =>
        validateOrderRequest(
          ctx({ existingOrders: existing }),
          input({ lines: [rolls(1)] }),
        ),
      ),
    ).toBe("daily_limit");
  });

  it("rejects unknown products", () => {
    const bad: TrayLine = {
      type: "simple",
      productId: "nope",
      qty: 1,
      pricePaise: 100,
    };
    expect(
      codeOf(() => validateOrderRequest(ctx(), input({ lines: [bad] }))),
    ).toBe("invalid_items");
  });
});

describe("sold-out days", () => {
  it("rejects a product sold out that day", () => {
    const sold = ctx({ soldOutProductIdsByDay: { "2026-12-16": [ROLLS] } });
    expect(codeOf(() => validateOrderRequest(sold, input()))).toBe("date_unavailable");
    expect(codeOf(() => validateOrderRequest(sold, input({ fulfilDate: "2026-12-17" })))).toBeUndefined();
  });
});

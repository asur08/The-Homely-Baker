import { buildSiteOrder } from '@/lib/build-order';
import { generateAccessToken, generateOrderCode } from '@/lib/order-code';
import { dailyLimitsForOrder, OrderRejection, validateOrderRequest } from '@/lib/order-validation';
import type { CreateOrderInput } from '@/lib/repo/types';
import { CheckoutInputSchema } from '@/lib/schemas';
import { OrderCodeConflict, UnknownShopError } from '@/lib/server/errors';
import { blockedNumber, notLive, parseInput, rejected, unknownShop, type HandlerResult, type ShopBundle } from '@/lib/server/handler-utils';
import { badPhoto, orderPhotosOk } from '@/lib/server/photo-check';
import { pincodeOffKm } from '@/lib/server/pincodes';
import { DEFAULT_SLOT_CAPACITY } from '@/lib/slots';
import type { Order, ShopSettings } from '@/lib/types';

export type { HandlerResult, ShopBundle } from '@/lib/server/handler-utils';

export interface OrderDeps {
  getShop(slug: string): Promise<ShopBundle | null>;
  /** True when the shop's FSSAI number is checked and current, so it may sell (see lib/go-live.ts). */
  isShopLive(shopId: string): Promise<boolean>;
  getSettings(shopId: string, slug: string): Promise<ShopSettings>;
  listOrdersForDate(shopId: string, slug: string, date: string): Promise<Order[]>;
  /** Product ids the baker marked sold out on this IST date. */
  listSoldOut(shopId: string, day: string): Promise<string[]>;
  /**
   * Calls place_order; throws OrderRejection('slot_unavailable', …) on 'slot_full',
   * OrderCodeConflict on a duplicate code and UnknownShopError on 'shop_not_found'.
   */
  placeOrder(shopId: string, order: Order, slotCapacity: number, dailyLimits?: Record<string, number>): Promise<void>;
  /** The Supabase project address; photo links must point into its storage. */
  supabaseUrl: string;
  now(): Date;
  /** True when the shop blocked this 10-digit number in its kitchen. Left out: nobody is blocked. */
  isBlockedPhone?(shopId: string, phone: string): Promise<boolean>;
  /**
   * Sends a copy of the saved order to the baker's phone after the reply goes out (see order-copy.ts).
   * Optional: left out when no message service is set up. Must not throw or delay the order.
   */
  sendOrderCopy?(shop: ShopBundle, order: Order): void;
  /** Emails the order to the shop's owners after the reply goes out (see baker-email.ts). Optional; must not throw. */
  emailBakerOrder?(shop: ShopBundle, order: Order): void;
  /** Phone alerts to the shop's staff after the reply goes out (see push.ts). Optional; must not throw. */
  pushBakerOrder?(shop: ShopBundle, order: Order): void;
}

/** Retries after the first attempt when the generated code is already taken. */
const MAX_CODE_RETRIES = 3;

/**
 * Creates a storefront order. Only customer fields and line choices come from the client:
 * prices, totals, status, payment, code, token and id are all set here.
 */
export async function handleCreateOrder(deps: OrderDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(CheckoutInputSchema, body);
  if (!parsed.ok) return parsed.result;
  const input: CreateOrderInput = parsed.data;

  const shop = await deps.getShop(slug);
  if (!shop) return unknownShop();
  // Sample storefronts made for outreach never take real orders, whatever else is true of them.
  if (shop.config.demo || !(await deps.isShopLive(shop.id))) return notLive();
  if (await deps.isBlockedPhone?.(shop.id, input.whatsapp)) return blockedNumber();
  if (!orderPhotosOk(input.lines, shop.products, deps.supabaseUrl, shop.id)) return badPhoto();
  const [settings, existingOrders, soldOut] = await Promise.all([
    deps.getSettings(shop.id, slug),
    deps.listOrdersForDate(shop.id, slug, input.fulfilDate),
    deps.listSoldOut(shop.id, input.fulfilDate),
  ]);
  const now = deps.now();

  try {
    const totals = validateOrderRequest(
      {
        config: shop.config,
        products: shop.products,
        settings,
        existingOrders,
        now,
        soldOutProductIdsByDay: { [input.fulfilDate]: soldOut },
      },
      input,
    );
    const slot = shop.config.slots.find((s) => s.id === input.slotId);
    const slotCapacity = slot?.capacity ?? DEFAULT_SLOT_CAPACITY;
    const dailyLimits = dailyLimitsForOrder(shop.products, totals.lines);
    const usedCodes = new Set(existingOrders.map((o) => o.code));
    const base = {
      id: globalThis.crypto.randomUUID(),
      shopSlug: slug,
      accessToken: generateAccessToken(),
      input,
      totals,
      now: now.toISOString(),
      policyText: shop.config.policies?.cancellation,
      advancePercent: shop.config.advancePercent,
      pincodeOffKm: input.method === 'delivery' ? pincodeOffKm(input.pincode, input.pin) : undefined,
    };

    for (let attempt = 0; ; attempt++) {
      const order = buildSiteOrder({ ...base, code: generateOrderCode(shop.config.orderPrefix, usedCodes) });
      try {
        await deps.placeOrder(shop.id, order, slotCapacity, dailyLimits);
        try {
          deps.sendOrderCopy?.(shop, order);
        } catch (copyError) {
          console.error('[order-copy] could not schedule the copy', copyError);
        }
        try {
          deps.emailBakerOrder?.(shop, order);
        } catch (emailError) {
          console.error('[baker-email] could not schedule the order email', emailError);
        }
        try {
          deps.pushBakerOrder?.(shop, order);
        } catch (pushError) {
          console.error('[push] could not schedule the order alert', pushError);
        }
        return { status: 201, body: { order } };
      } catch (e) {
        if (!(e instanceof OrderCodeConflict) || attempt >= MAX_CODE_RETRIES) throw e;
        usedCodes.add(order.code);
      }
    }
  } catch (e) {
    if (e instanceof OrderRejection) return rejected(e);
    if (e instanceof UnknownShopError) return unknownShop();
    throw e;
  }
}

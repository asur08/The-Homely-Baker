// A sample storefront (lib/baker-demos.ts) walks a visitor through checkout without sending
// anything: the order is priced and checked here, in the browser, exactly as the server would,
// and shown as a sample receipt. Nothing is saved and no one is told.
import { buildSiteOrder } from '@/lib/build-order';
import { generateOrderCode } from '@/lib/order-code';
import { validateOrderRequest } from '@/lib/order-validation';
import type { CreateOrderInput } from '@/lib/repo/types';
import type { Order, Product, ShopConfig } from '@/lib/types';

/** Builds the sample order a demo shop shows after "Place order". Throws OrderRejection like the server. */
export function buildDemoOrder(shop: ShopConfig, products: Product[], input: CreateOrderInput, now = new Date()): Order {
  const totals = validateOrderRequest(
    { config: shop, products, settings: { shopSlug: shop.slug, takingOrders: true }, existingOrders: [], now },
    input,
    { requireSlot: input.slotId !== null },
  );
  return buildSiteOrder({
    id: 'sample-order',
    shopSlug: shop.slug,
    code: generateOrderCode(shop.orderPrefix),
    accessToken: 'sample',
    input,
    totals,
    now: now.toISOString(),
    policyText: shop.policies?.cancellation,
    advancePercent: shop.advancePercent,
  });
}

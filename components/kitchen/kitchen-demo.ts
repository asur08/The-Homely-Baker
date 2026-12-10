import { calculateOptionLineUnitPaise } from '@/lib/pricing';
import type { CreateEnquiryInput, CreateOrderInput } from '@/lib/repo/types';
import type { Product, ShopConfig, TrayLine } from '@/lib/types';

function buildSampleLine(shop: ShopConfig, products: Product[]): TrayLine {
  const simple = products.find((p) => p.active && p.orderStyle === 'simple');
  if (simple) {
    return {
      type: 'simple',
      productId: simple.id,
      qty: 1,
      pricePaise: simple.pricePaise,
    };
  }

  const optionsProduct = products.find((p) => p.active && p.orderStyle === 'options');
  if (optionsProduct) {
    const choices: Record<string, string | boolean> = {};
    for (const group of optionsProduct.options ?? []) {
      if (group.type === 'single' && group.choices[0]) {
        choices[group.id] = group.choices[0].id;
      }
    }
    return {
      type: 'options',
      productId: optionsProduct.id,
      choices,
      qty: 1,
      pricePaise: calculateOptionLineUnitPaise(optionsProduct, choices),
    };
  }

  const boxDef = shop.boxes[0];
  const boxSize = boxDef?.sizes[0];
  const boxProduct = products.find((p) => p.active && p.orderStyle === 'box' && p.boxGroup === boxDef?.group);
  if (boxDef && boxSize && boxProduct) {
    return {
      type: 'box',
      boxId: boxDef.id,
      size: boxSize.size,
      items: [{ productId: boxProduct.id, qty: boxSize.size }],
      pricePaise: boxSize.pricePaise,
    };
  }

  throw new Error('No active orderable products configured to simulate an order.');
}

/** Builds a config-driven demo order payload for the kitchen "+ Simulate order" button. */
export function buildDemoOrderInput(
  shop: ShopConfig,
  products: Product[],
  todayIst: string,
): CreateOrderInput {
  return {
    customerName: 'Ananya Nair (Demo)',
    whatsapp: '9847000001',
    method: 'pickup',
    fulfilDate: todayIst,
    slotId: shop.slots[0]?.id ?? null,
    lines: [buildSampleLine(shop, products)],
    note: `Demo order at ${shop.area}`,
    // A sample order stands in for a customer who ticked the shop's cancellation policy.
    ...(shop.policies?.cancellation ? { policyAccepted: true } : {}),
  };
}

/** Builds a config-driven demo enquiry payload for the kitchen "+ Simulate enquiry" button. */
export function buildDemoEnquiryInput(
  shop: ShopConfig,
  products: Product[],
  neededDate: string,
): CreateEnquiryInput {
  const sampleCake = products.find((p) => p.active && p.orderStyle === 'options') ?? products[0];
  return {
    occasion: 'Birthday',
    neededDate,
    weightKg: 1.5,
    servings: 16,
    flavour: sampleCake?.name ?? 'House signature sponge',
    eggless: true,
    notes: `Demo custom enquiry for ${shop.area}`,
    photoUrls: [],
    method: 'pickup',
    customerName: 'Rohan Menon (Demo)',
    whatsapp: '9847000002',
  };
}

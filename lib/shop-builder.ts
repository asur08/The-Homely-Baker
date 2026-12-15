import { toWhatsAppNumber } from '@/lib/phone';
import { normalizeSlug } from '@/lib/slug';
import type { SignupInput, SimpleProductInput } from '@/lib/schemas';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';

// Turns the sign-up answers into a full shop. Fields the baker wasn't asked about get neutral defaults.

/** First letters of the first two words, uppercased, padded with X: 'Amma Cakes' → 'AC', 'Bake' → 'BX'. */
export function orderPrefixFor(shopName: string): string {
  const letters = shopName
    .split(/\s+/)
    .map((word) => word.replace(/[^a-zA-Z]/g, ''))
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
  return letters.padEnd(2, 'X');
}

/** A product id from its name, with -2, -3 … when it is already taken. */
export function productIdFor(name: string, taken: Set<string>): string {
  const base = normalizeSlug(name) || 'item';
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/** A full Product from what the baker typed. Notice days become the item's lead time. */
export function productFromSimpleInput(input: SimpleProductInput, id: string, sort: number, leadDays: number): Product {
  return {
    id,
    name: input.name,
    tagline: input.description?.split(/(?<=[.!?])\s/)[0]?.slice(0, 80) || 'Made to order',
    ...(input.description ? { description: input.description } : {}),
    category: input.category,
    occasions: [],
    orderStyle: input.orderStyle,
    pricePaise: input.pricePaise,
    unit: 'each',
    tags: [],
    eggless: input.eggless,
    veg: input.veg,
    leadHours: leadDays * 24,
    shape: input.shape,
    bg: input.bg,
    featured: sort < 3,
    active: true,
    sort,
  };
}

function copyFor(name: string, area: string): ShopCopy {
  return {
    heroEyebrow: `${area} · Home-baked to order`,
    heroTitle: name,
    heroSubtitle: 'Pick your bakes, choose a day, and confirm on WhatsApp.',
    heroPrimaryCta: 'See the menu',
    heroSecondaryCta: 'Ask for a custom cake',
    occasionsHeading: 'Baked for your occasion',
    signatureHeading: `${name} favourites`,
    signatureSubtitle: 'Made fresh for every order.',
    dealsTitle: 'Order ahead',
    dealsSubtitle: 'Book your day and slot. We confirm on WhatsApp.',
    customPageTitle: 'Custom cakes',
    customPageSubtitle: 'Tell us what you need and we will reply on WhatsApp with a price.',
    footerNote: `${name}, ${area}. Baked to order.`,
    pausedBanner: 'We are not taking new orders right now. Message us on WhatsApp.',
  };
}

export function buildShopFromSignup(input: SignupInput): { config: ShopConfig; copy: ShopCopy; products: Product[] } {
  const taken = new Set<string>();
  const products = input.products.map((p, sort) => {
    const id = productIdFor(p.name, taken);
    taken.add(id);
    return productFromSimpleInput(p, id, sort, input.customLeadDays);
  });

  const config: ShopConfig = {
    id: input.slug, // replaced by the database row id when read back
    slug: input.slug,
    name: input.shopName,
    tagline: `Home-baked to order in ${input.area}`,
    orderPrefix: orderPrefixFor(input.shopName),
    themePreset: input.themePreset,
    displayFont: 'Fraunces',
    deals: [],
    whatsapp: toWhatsAppNumber(input.whatsapp),
    upiId: input.upiId,
    upiName: input.shopName,
    fssai: input.fssai,
    address: `${input.area}, Kochi`,
    area: input.area,
    mapsUrl: `https://maps.google.com/?q=${encodeURIComponent(`${input.area} Kochi`)}`,
    hours: 'Orders by pre-booking',
    sameDayCutoff: input.sameDayCutoff,
    closedDays: input.closedDays,
    bookingWindowDays: 30,
    customLeadDays: input.customLeadDays,
    minDeliveryOrderPaise: 0,
    deliveryZones: input.deliveryZones.map((z, i) => ({ id: `zone-${i + 1}`, label: z.label, feePaise: z.feePaise })),
    slots: input.slots.map((s, i) => ({ id: `slot-${i + 1}`, label: s.label, capacity: s.capacity })),
    occasions: [
      { id: 'birthday', label: 'Birthday' },
      { id: 'anniversary', label: 'Anniversary' },
      { id: 'any', label: 'Any day' },
    ],
    categories: [
      { id: 'cakes', label: 'Cakes' },
      { id: 'bakes', label: 'Bakes & treats' },
    ],
    boxes: [],
    ...(input.policy ? { policies: { cancellation: input.policy } } : {}),
  };

  return { config, copy: copyFor(input.shopName, input.area), products };
}

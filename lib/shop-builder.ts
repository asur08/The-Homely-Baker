import { formatOperatingHours } from '@/lib/format';
import { normalizeLocality } from '@/lib/marketplace';
import { feeToPaise } from '@/lib/money-input';
import { toWhatsAppNumber } from '@/lib/phone';
import { POLICY_PRESETS, type SignupInput, type SimpleProductInput } from '@/lib/schemas';
import { normalizeSlug } from '@/lib/slug';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';

export type PolicyChoiceOption = number | 'custom' | 'none';

/** Resolves the selected cancellation policy preset or custom copy, or undefined when none. */
export function resolveCancellationPolicy(choice: PolicyChoiceOption, customPolicy: string): string | undefined {
  if (choice === 'none') return undefined;
  if (choice === 'custom') return customPolicy.trim() || undefined;
  return POLICY_PRESETS[choice];
}

/** Validates and converts delivery area rows (label + rupee string) into integer-paise zones. */
export function parseDeliveryZones<T extends { id?: string; label: string; feeText: string }>(
  zones: readonly T[],
): { zones: { id?: string; label: string; feePaise: number }[] } | { error: string } {
  const parsed: { id?: string; label: string; feePaise: number }[] = [];
  for (const z of zones) {
    if (!z.label.trim()) return { error: 'Name each delivery area' };
    const fee = feeToPaise(z.feeText);
    if ('error' in fee) return { error: `${z.label}: ${fee.error}` };
    parsed.push({ ...(z.id !== undefined ? { id: z.id } : {}), label: z.label.trim(), feePaise: fee.paise });
  }
  return { zones: parsed };
}

/** First letters of the first two words, uppercased, padded with X: "Amma Cakes" → "AC". */
export function orderPrefixFor(shopName: string): string {
  const all = shopName.toUpperCase().replace(/['’]/g, '').replace(/[^A-Z]+/g, ' ').trim().split(' ').filter(Boolean);
  const long = all.filter((w) => w.length > 1);
  const words = long.length > 0 ? long : all;
  const letters = words.slice(0, 2).map((w) => w[0]).join('');
  return letters.padEnd(2, 'X');
}

/** A product id from its name, with -2, -3 … added when already taken. */
export function productIdFor(name: string, taken: Set<string>): string {
  const base = normalizeSlug(name) || 'item';
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/** A full Product from what the baker typed; options and boxes are not offered at sign-up. */
export function productFromInput(input: SimpleProductInput, id: string, sort: number, leadHours: number): Product {
  return {
    id,
    name: input.name,
    tagline: input.description || (input.orderStyle === 'enquiry' ? 'Made to order. Ask for a quote.' : 'Baked to order'),
    ...(input.description ? { description: input.description } : {}),
    category: input.category,
    occasions: [],
    orderStyle: input.orderStyle,
    ...(input.orderStyle === 'simple' && input.allowInBox !== undefined ? { allowInBox: input.allowInBox } : {}),
    pricePaise: input.pricePaise,
    unit: 'each',
    tags: [],
    eggless: input.eggless,
    veg: input.veg,
    leadHours,
    shape: input.shape,
    bg: input.bg,
    featured: sort < 3,
    active: true,
    sort,
  };
}

/** The page words a new shop starts with (sign-up and its live preview use the same ones). */
export function shopCopyFor(name: string, area: string): ShopCopy {
  return {
    heroEyebrow: `${area}, Kochi • Home bakery`,
    heroTitle: `Pre-order from ${name}.`,
    heroSubtitle: 'Pick your bakes, choose a day and time, and confirm on WhatsApp.',
    heroPrimaryCta: 'See the menu',
    heroSecondaryCta: 'Ask for a custom cake',
    occasionsHeading: 'Baked for every occasion',
    signatureHeading: 'Our bakes',
    signatureSubtitle: 'Made fresh to order.',
    dealsTitle: 'Order ahead',
    dealsSubtitle: 'Book your bakes ahead so they are ready when you are.',
    customPageTitle: 'Custom cake enquiry',
    customPageSubtitle: 'Tell us what you need. We will reply on WhatsApp with a price.',
    footerNote: `${name} • ${area}, Kochi`,
    pausedBanner: 'We are not taking new orders right now. Message us on WhatsApp.',
  };
}

/** Turns the five sign-up screens into a shop config, page copy and products. */
export function buildShopFromSignup(input: SignupInput): { config: ShopConfig; copy: ShopCopy; products: Product[] } {
  const area = input.area.trim();
  const leadHours = input.customLeadDays * 24;
  const taken = new Set<string>();
  const products = input.products.map((p, sort) => {
    const id = productIdFor(p.name, taken);
    taken.add(id);
    return productFromInput(p, id, sort, leadHours);
  });

  const openTime = input.openTime ?? '10:00';
  const closeTime = input.closeTime ?? '21:00';
  const closedDays = [...input.closedDays].sort();

  const config: ShopConfig = {
    id: input.slug,
    slug: input.slug,
    name: input.shopName.trim(),
    tagline: `Home-baked to order in ${area}`,
    orderPrefix: orderPrefixFor(input.shopName),
    themePreset: input.themePreset,
    displayFont: 'Fraunces',
    whatsapp: toWhatsAppNumber(input.whatsapp),
    upiId: input.upiId.trim(),
    upiName: input.shopName.trim(),
    fssai: input.fssai.trim(),
    address: `${area}, Kochi`,
    area,
    locality: normalizeLocality(area).id,
    listedInDirectory: true,
    mapsUrl: `https://maps.google.com/?q=${encodeURIComponent(`${area} Kochi`)}`,
    hours: formatOperatingHours(openTime, closeTime, closedDays),
    openTime,
    closeTime,
    sameDayCutoff: input.sameDayCutoff,
    closedDays,
    bookingWindowDays: 30,
    customLeadDays: input.customLeadDays,
    ...(input.advancePercent !== undefined ? { advancePercent: input.advancePercent } : {}),
    minDeliveryOrderPaise: 0,
    deliveryZones: input.deliveryZones.map((z, i) => ({ id: `zone-${i + 1}`, label: z.label.trim(), feePaise: z.feePaise })),
    slots: input.slots.map((s, i) => ({ id: `slot-${i + 1}`, label: s.label.trim(), capacity: s.capacity })),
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
    deals: [],
    ...(input.policy ? { policies: { cancellation: input.policy } } : {}),
  };

  return { config, copy: shopCopyFor(config.name, area), products };
}

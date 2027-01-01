// Sample storefronts for outreach to home bakers ("proof of work before the pitch").
//
// Each baker is one JSON file in demo_profiles/bakers/. buildBakerDemo() turns it into a normal
// shop (config, products, copy) with `demo: true`, so the storefront shows a preview banner, stays
// out of search and the /explore directory, and never takes real orders or enquiries.
// scripts/seed-baker-demos.ts writes them to Supabase; demo mode reads them from
// demo_profiles/bakers/index.ts.
import { withBandIds } from '@/lib/delivery';
import { z } from 'zod';
import { ProductSchema, ShopConfigSchema, ThemePresetSchema } from '@/lib/schemas';
import type { Product, ShopConfig, ShopCopy } from '@/lib/types';
import {
  DEMO_ART_FLAVOURS,
  DEMO_ART_KINDS,
  type DemoArtSpec,
  demoArtPath,
  demoArtTint,
  demoHeroPath,
  inferDemoArt,
} from '@/lib/demo-art';

/** Every demo shop's link starts with this, so a real baker's link is never taken by a demo. */
export const DEMO_SLUG_PREFIX = 'demo-';

/** Free for every baker until this date (lib/platform-plans.ts launch offer). */
export const DEMO_FREE_UNTIL = 'March 31, 2027';
/** The same date, short enough for the one-line preview bar. */
export const DEMO_FREE_UNTIL_SHORT = '31 Mar 2027';

/** Not a real WhatsApp number (no Indian mobile starts with 0), so chat links lead nowhere. */
export const DEMO_WHATSAPP = '910000000000';

/** Not a real UPI handle, so a payment to it can never go through. */
export const DEMO_UPI_ID = 'sample.only@preview';

const TIME = z.string().regex(/^\d{2}:\d{2}$/);
const PAISE = z.number().int().nonnegative();

/** A drawing from lib/demo-art.ts, e.g. { "kind": "bento", "flavour": "strawberry" }. */
const DemoArtSpecSchema = z.object({
  kind: z.enum(DEMO_ART_KINDS),
  flavour: z.enum(DEMO_ART_FLAVOURS as [string, ...string[]]),
}) as z.ZodType<DemoArtSpec>;

/**
 * A menu item as written in a profile: a Product with the boring fields filled in for you.
 * An item with no photo gets a drawing: `art` picks it, or one is guessed from the item's name.
 */
const DemoProductSchema = ProductSchema.partial({
  occasions: true,
  tags: true,
  veg: true,
  leadHours: true,
  featured: true,
  active: true,
  sort: true,
  shape: true,
  bg: true,
}).extend({ art: DemoArtSpecSchema.optional() });

export const BakerDemoProfileSchema = z.object({
  /** Short link name; the shop's link becomes demo-<key>. */
  key: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{0,22}[a-z0-9])?$/),
  name: z.string().trim().min(1).max(60),
  /** What kind of baker this is, for your own notes and the summary table. */
  niche: z.string().trim().min(1).max(80),
  /** A real baker you plan to message. menuIsSample: their menu and prices were not read from their page. */
  prospect: z
    .object({
      instagram: z.string().regex(/^@[A-Za-z0-9._]{1,30}$/),
      menuIsSample: z.boolean(),
    })
    .optional(),
  monogram: z.string().min(1).max(6),
  tagline: z.string().trim().min(1).max(120),
  area: z.string().trim().min(1).max(60),
  locality: z.string().trim().min(1).max(60),
  themePreset: ThemePresetSchema,
  /** The plan the shop is shown on. 'free' (default) is the light order page every baker gets free. */
  plan: z.enum(['free', 'baker', 'pro']).default('free'),
  displayFont: z.enum(['Fraunces', 'Gluten']).default('Fraunces'),
  heroImage: z.string().startsWith('/').optional(),
  /** Up to three drawings for the wide picture at the top, when there is no heroImage. */
  heroArt: z.array(DemoArtSpecSchema).min(1).max(3).optional(),
  hours: z.string().trim().min(1),
  openTime: TIME,
  closeTime: TIME,
  closedDays: z.array(z.number().int().min(0).max(6)),
  /** Hours of notice for every item unless an item says otherwise (e.g. 48). */
  noticeHours: z.number().int().min(0).max(24 * 14),
  /** Share paid by UPI as an advance once the baker confirms (e.g. 50). */
  advancePercent: z.number().int().min(0).max(100),
  bookingWindowDays: z.number().int().min(1).max(60).default(21),
  sameDayCutoff: TIME.default('11:00'),
  minDeliveryOrderPaise: PAISE,
  deliveryZones: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), feePaise: PAISE })),
  /** A spot in the shop's area (never a real address) and distance bands, for delivery by distance. */
  location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
  deliveryBands: z.array(z.object({ upToKm: z.number().positive().max(50), feePaise: PAISE })).max(4).optional(),
  slots: z
    .array(z.object({ id: z.string().min(1), label: z.string().min(1), capacity: z.number().int().positive().optional() }))
    .min(1),
  occasions: z.array(z.object({ id: z.string().min(1), label: z.string().min(1), description: z.string().optional() })),
  categories: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(1).max(12),
  specialties: z.array(z.string().trim().min(1).max(40)).max(6).optional(),
  deals: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).max(3).optional(),
  cancellationPolicy: z.string().trim().min(1).max(600),
  copy: z.object({
    heroEyebrow: z.string().min(1),
    heroTitle: z.string().min(1),
    heroSubtitle: z.string().min(1),
    signatureSubtitle: z.string().min(1).optional(),
  }),
  products: z.array(DemoProductSchema).min(1).max(12),
  /** Two sentences you can paste into an Instagram DM. {link} is replaced with the shop's link. */
  dmHook: z.string().trim().min(1).max(400),
});

export type BakerDemoProfile = z.infer<typeof BakerDemoProfileSchema>;

export interface BakerDemo {
  profile: BakerDemoProfile;
  slug: string;
  config: ShopConfig;
  products: Product[];
  copy: ShopCopy;
}

const PASTELS = ['#F2E5D0', '#F2C4DC', '#DDE6D5', '#E8D2A6', '#F1E6D6', '#E4DDF0'] as const;

function orderPrefix(monogram: string): string {
  const letters = monogram.toUpperCase().replace(/[^A-Z]/g, '');
  return (letters.length >= 2 ? letters : `${letters}DM`).slice(0, 4);
}

/** A drawn picture and its card colour for an item with no photo (and records it for the top picture). */
function drawingFor(
  item: { name: string; image?: string; bg?: string },
  art: DemoArtSpec | undefined,
  arts: DemoArtSpec[],
): { image?: string; bg?: string } {
  if (item.image) return {};
  const spec = art ?? inferDemoArt(item.name);
  arts.push(spec);
  return { image: demoArtPath(spec), bg: demoArtTint(spec.flavour) };
}

/** The banner and footer line shown on every demo shop. */
export function demoBannerText(shopName: string): string {
  return `Preview Mode — This is a sample storefront built for ${shopName}. Claim & customize it free through ${DEMO_FREE_UNTIL} (0% commission).`;
}

/** Turns one profile into a complete, validated shop. Throws with the field name when something is off. */
export function buildBakerDemo(raw: unknown): BakerDemo {
  const profile = BakerDemoProfileSchema.parse(raw);
  const slug = `${DEMO_SLUG_PREFIX}${profile.key}`;
  const categoryIds = new Set(profile.categories.map((c) => c.id));

  const arts: DemoArtSpec[] = [];
  const products = profile.products.map(({ art, ...item }, index) => {
    if (!categoryIds.has(item.category)) {
      throw new Error(`${profile.key}: item "${item.id}" uses category "${item.category}", which is not in categories`);
    }
    return ProductSchema.parse({
      occasions: [],
      tags: [],
      veg: true,
      leadHours: profile.noticeHours,
      featured: index < 3,
      active: true,
      sort: index + 1,
      shape: 'round',
      bg: PASTELS[index % PASTELS.length],
      ...drawingFor(item, art, arts),
      ...item,
    });
  });
  const heroArt = profile.heroArt ?? arts.slice(0, 3);

  const config = ShopConfigSchema.parse({
    id: `shop-${slug}`,
    slug,
    name: profile.name,
    monogram: profile.monogram,
    cityCode: `${profile.locality.toUpperCase()} · KOCHI`,
    tagline: profile.tagline,
    ...(profile.heroImage
      ? { heroImage: profile.heroImage }
      : heroArt.length > 0
        ? { heroImage: demoHeroPath(heroArt) }
        : {}),
    orderPrefix: orderPrefix(profile.monogram),
    themePreset: profile.themePreset,
    displayFont: profile.displayFont,
    preloader: { enabled: false, bites: true },
    transition: 'box',
    sections: ['hero', 'occasions', 'signatures', 'deals', 'howItWorks', 'contact', 'finalCta'],
    ...(profile.deals ? { deals: profile.deals } : {}),
    advancePercent: profile.advancePercent,
    whatsapp: DEMO_WHATSAPP,
    upiId: DEMO_UPI_ID,
    upiName: `${profile.name} (sample)`,
    fssai: '',
    address: `Home kitchen, ${profile.area} (sample address)`,
    area: profile.area,
    mapsUrl: `https://maps.google.com/?q=${encodeURIComponent(/kochi/i.test(profile.area) ? profile.area : `${profile.area}, Kochi`)}`,
    hours: profile.hours,
    openTime: profile.openTime,
    closeTime: profile.closeTime,
    ...(profile.prospect
      ? {
          instagram: profile.prospect.instagram,
          instagramUrl: `https://www.instagram.com/${profile.prospect.instagram.slice(1)}/`,
        }
      : {}),
    sameDayCutoff: profile.sameDayCutoff,
    closedDays: profile.closedDays,
    bookingWindowDays: profile.bookingWindowDays,
    customLeadDays: Math.max(1, Math.ceil(profile.noticeHours / 24)),
    minDeliveryOrderPaise: profile.minDeliveryOrderPaise,
    ...(profile.location && profile.deliveryBands?.length
      ? { deliveryZones: [], location: profile.location, deliveryBands: withBandIds(profile.deliveryBands) }
      : { deliveryZones: profile.deliveryZones }),
    slots: profile.slots,
    occasions: profile.occasions,
    categories: profile.categories,
    boxes: [],
    policies: { cancellation: profile.cancellationPolicy },
    listedInDirectory: false,
    ...(profile.specialties ? { specialties: profile.specialties } : {}),
    locality: profile.locality,
    demo: true,
    plan: profile.plan,
  });

  const copy: ShopCopy = {
    heroEyebrow: profile.copy.heroEyebrow,
    heroTitle: profile.copy.heroTitle,
    heroSubtitle: profile.copy.heroSubtitle,
    heroPrimaryCta: 'See the menu & order',
    heroSecondaryCta: 'Custom cake? Ask for a quote',
    occasionsHeading: `Baked in ${profile.locality} for every occasion`,
    signatureHeading: 'House signatures',
    signatureSubtitle:
      profile.copy.signatureSubtitle ??
      `Pick a size, add your message, and book your date. ${profile.noticeHours} hours' notice, ${profile.advancePercent}% UPI advance.`,
    dealsTitle: 'How ordering works here',
    dealsSubtitle: 'Clear prices, clear notice, one link. No more "DM for price".',
    customPageTitle: 'Custom cake enquiry',
    customPageSubtitle: 'Tell us the occasion, servings and flavours. You get a clear quote back.',
    footerNote: 'Sample storefront for preview only. It does not take real orders.',
    pausedBanner: 'Pre-orders are paused for now. Please check back soon.',
  };

  return { profile, slug, config, products, copy };
}

/** The ready-to-paste DM line, with the shop's link filled in. */
export function dmHookFor(demo: Pick<BakerDemo, 'profile'>, link: string): string {
  return demo.profile.dmHook.replaceAll('{link}', link);
}

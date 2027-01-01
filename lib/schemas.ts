import { z } from 'zod';
import { normalizeIndianPhone } from '@/lib/phone';

const HexColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color');
const IntPaiseSchema = z.number().int().nonnegative();
/** A spot on the map (shop spot or the customer's delivery pin). */
export const LatLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
const DeliveryBandInputSchema = z.object({
  upToKm: z.number().positive('Each band needs a distance above 0 km').max(50, 'Bands can reach up to 50 km'),
  feePaise: IntPaiseSchema,
});
const TimeHHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected HH:mm time');
/** True when a YYYY-MM-DD string names a real calendar day (rejects 2026-02-30, 2026-13-45). */
function isCalendarDate(value: string): boolean {
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

const DateYYYYMMDD = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD date')
  .refine(isCalendarDate, 'Enter a real calendar date');
/** An https or http link. `z.string().url()` alone also takes javascript: and data: links. */
export const WebUrlSchema = z
  .string()
  .url()
  .refine((value) => /^https?:\/\//i.test(value.trim()), 'Use a link that starts with https://');
const IndianPhoneSchema = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

/** Most of one item a customer can put on one order line. */
export { MAX_LINE_QTY } from '@/lib/order-limits';
import { MAX_BOOKING_WINDOW_DAYS, MAX_LINE_QTY } from '@/lib/order-limits';
/**
 * A photo value: an https link to our storage (live mode) or a shrunk data URL kept in browser
 * storage (demo mode). The server's 64 KB body cap and own-storage check stop data URLs there.
 */
const PhotoValueSchema = z.string().max(3_000_000, 'That photo is too large');
const IdSchema = z.string().min(1).max(80);
const LineQtySchema = z.number().int().positive().max(MAX_LINE_QTY, `At most ${MAX_LINE_QTY} of one item per order`);
/** Line breaks and tabs in a one-line field become spaces, so they can't fake extra lines (finding 31). */
const oneLine = (value: string) => value.replace(/[\r\n\t\u2028\u2029]+/g, ' ');
const CustomerNameSchema = z.string().overwrite(oneLine).trim().min(2, 'Please enter your name').max(60, 'Keep your name under 60 characters');
const FulfilmentFields = {
  method: z.enum(['pickup', 'delivery']),
  zone: z.string().overwrite(oneLine).max(60).optional(),
  address: z.string().overwrite(oneLine).trim().max(300, 'Keep the address under 300 characters').optional(),
  landmark: z.string().overwrite(oneLine).trim().max(120).optional(),
  /** The customer's map pin for the delivery address. */
  pin: LatLngSchema.optional(),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Enter a 6-digit pincode')
    .optional(),
};

export const ThemePresetSchema = z.enum([
  'maison',
  'velvet',
  'porcelain',
  'saffron',
  'verbena',
  'monsoon',
  'roastery',
  'orchard',
  'terracotta',
  'matcha',
  'butter',
  'rosewater',
]);

/** Designs a baker can choose now: Noir Velvet (dark) is retired and only kept so old saved shops still read. */
export const PickableThemeSchema = ThemePresetSchema.exclude(['velvet']);

export const ThemeTokensSchema = z.object({
  primary: HexColorSchema,
  ink: HexColorSchema,
  cream: HexColorSchema,
  butter: HexColorSchema,
  accent: HexColorSchema,
  success: HexColorSchema,
});

export const BoxDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  group: z.string().min(1),
  slotShape: z.enum(['circle', 'square']),
  sizes: z
    .array(
      z.object({
        size: z.number().int().positive(),
        label: z.string().min(1),
        pricePaise: IntPaiseSchema,
      }),
    )
    .min(1),
});

export const OfferBadgeSchema = z.enum(['fresh-batch', 'limited', 'combo', 'festive', 'promo']);

export const DefaultOfferSeedSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(4, 'Headline must be at least 4 characters').max(64, 'Keep marquee headline under 64 characters'),
  badge: OfferBadgeSchema,
  ctaLabel: z.string().trim().min(2).max(24),
  targetPath: z
    .string()
    .trim()
    .min(1)
    .refine((val) => !val.startsWith('http') && !val.startsWith('//'), 'Use a relative storefront path'),
  promoCode: z.string().trim().max(18).optional(),
  active: z.boolean(),
  showInHero: z.boolean(),
  expiresAt: DateYYYYMMDD.optional(),
});

export const ShopOfferInputSchema = DefaultOfferSeedSchema.omit({ id: true }).extend({
  id: z.string().min(1).optional(),
});

export const OrderFeedbackInputSchema = z.object({
  orderId: z.string().min(1),
  orderCode: z.string().min(1),
  customerName: z.string().trim().min(1),
  rating: z.number().int().min(1).max(5),
  tags: z.array(z.string().trim().min(1).max(32)).max(5),
  comment: z.string().trim().max(400).default(''),
});

export const ShopConfigSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  monogram: z.string().min(1).max(6).optional(),
  since: z.number().int().min(1900).max(2100).optional(),
  cityCode: z.string().min(1).optional(),
  tagline: z.string().min(1),
  heroImage: z.string().min(1).optional(),
  orderPrefix: z.string().regex(/^[A-Z]{2,4}$/),
  themePreset: ThemePresetSchema,
  themeOverrides: ThemeTokensSchema.partial().optional(),
  displayFont: z.enum(['Fraunces', 'Gluten']),
  preloader: z.object({ enabled: z.boolean(), bites: z.boolean() }).optional(),
  transition: z.enum(['box', 'fade']).optional(),
  sections: z.array(z.string().min(1)).optional(),
  deals: z
    .array(
      z.object({
        title: z.string().min(1),
        text: z.string().min(1),
        href: z.string().optional(),
      }),
    )
    .optional(),
  advancePercent: z.number().int().min(0).max(100).optional(),
  googleRating: z
    .object({
      value: z.number().min(1).max(5),
      count: z.number().int().nonnegative(),
    })
    .optional(),
  googlePlaceId: z.string().min(1).optional(),
  googleReviewUrl: WebUrlSchema.optional(),
  whatsapp: z.string().regex(/^\d{10,15}$/),
  upiId: z.string().includes('@'),
  upiName: z.string().min(1),
  /** Empty until the baker adds their FSSAI number (they may skip it at sign-up; see lib/go-live.ts). */
  fssai: z.string(),
  address: z.string().min(1),
  area: z.string().min(1),
  mapsUrl: WebUrlSchema,
  hours: z.string().min(1),
  openTime: TimeHHMM.optional(),
  closeTime: TimeHHMM.optional(),
  instagram: z.string().optional(),
  instagramUrl: WebUrlSchema.optional(),
  swiggyUrl: WebUrlSchema.optional(),
  zomatoUrl: WebUrlSchema.optional(),
  defaultOffers: z.array(DefaultOfferSeedSchema).optional(),
  sameDayCutoff: TimeHHMM,
  closedDays: z.array(z.number().int().min(0).max(6)),
  bookingWindowDays: z
    .number()
    .int()
    .positive()
    .transform((days) => Math.min(days, MAX_BOOKING_WINDOW_DAYS)),
  customLeadDays: z.number().int().nonnegative(),
  minDeliveryOrderPaise: IntPaiseSchema,
  deliveryZones: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string().min(1),
      feePaise: IntPaiseSchema,
    }),
  ),
  location: LatLngSchema.optional(),
  deliveryBands: z.array(DeliveryBandInputSchema.extend({ id: z.string().min(1) })).max(4).optional(),
  freeDeliveryAbovePaise: IntPaiseSchema.optional(),
  deliveryFeeByBaker: z.boolean().optional(),
  slots: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        capacity: z.number().int().positive().optional(),
      }),
    )
    .min(1),
  occasions: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string().min(1),
      description: z.string().optional(),
    }),
  ),
  categories: z.array(
    z.object({
      id: z.string().min(1),
      label: z.string().min(1),
    }),
  ),
  boxes: z.array(BoxDefinitionSchema),
  policies: z.object({ cancellation: z.string().trim().min(1).max(600) }).optional(),
  listedInDirectory: z.boolean().optional(),
  /** Sample storefront for outreach: preview banner, unlisted, never takes orders (lib/baker-demos.ts). */
  demo: z.boolean().optional(),
  specialties: z.array(z.string().trim().min(1).max(40)).max(6).optional(),
  locality: z.string().trim().min(1).max(60).optional(),
  /** Always taken from the shops.plan column in live mode, never from what staff save. */
  plan: z.enum(['free', 'baker', 'pro']).optional(),
  /** How much the shop page moves: 'lively' (default) or 'calm' (no sliding, rising or counting). */
  motion: z.enum(['calm', 'lively']).optional(),
});

export const OptionGroupSchema = z.discriminatedUnion('type', [
  z.object({
    id: z.string().min(1),
    label: z.string().min(1),
    type: z.literal('single'),
    required: z.boolean(),
    choices: z
      .array(
        z.object({
          id: z.string().min(1),
          label: z.string().min(1),
          priceDeltaPaise: z.number().int(),
        }),
      )
      .min(1),
  }),
  z.object({
    id: z.string().min(1),
    label: z.string().min(1),
    type: z.literal('toggle'),
    priceDeltaPaise: z.number().int(),
  }),
  z.object({
    id: z.string().min(1),
    label: z.string().min(1),
    type: z.literal('text'),
    maxLength: z.number().int().positive(),
  }),
  z.object({
    id: z.string().min(1),
    label: z.string().min(1),
    type: z.literal('photo'),
    required: z.boolean(),
  }),
]);

export const ProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().optional(),
  category: z.string().min(1),
  occasions: z.array(z.string()),
  orderStyle: z.enum(['box', 'options', 'simple', 'enquiry']),
  pricePaise: IntPaiseSchema,
  unit: z.string().min(1),
  options: z.array(OptionGroupSchema).optional(),
  boxGroup: z.string().min(1).optional(),
  allowInBox: z.boolean().optional(),
  tags: z.array(z.string()),
  allergens: z.array(z.string()).optional(),
  eggless: z.boolean(),
  veg: z.boolean(),
  leadHours: z.number().int().nonnegative(),
  dailyLimit: z.number().int().positive().optional(),
  availableDays: z.array(z.number().int().min(0).max(6)).optional(),
  seasonal: z
    .object({
      start: DateYYYYMMDD,
      end: DateYYYYMMDD,
    })
    .optional(),
  shape: z.enum(['round', 'square', 'tall', 'wide']),
  bg: HexColorSchema,
  image: z.string().optional(),
  featured: z.boolean(),
  active: z.boolean(),
  sort: z.number().int(),
});

export const TrayLineSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('simple'),
    productId: IdSchema,
    name: z.string().max(120).optional(),
    qty: LineQtySchema,
    pricePaise: IntPaiseSchema,
  }),
  z.object({
    type: z.literal('options'),
    productId: IdSchema,
    name: z.string().max(120).optional(),
    choices: z
      .record(z.string().max(60), z.union([PhotoValueSchema, z.boolean()]))
      .refine((c) => Object.keys(c).length <= 20, 'Too many choices on one item'),
    qty: LineQtySchema,
    pricePaise: IntPaiseSchema,
  }),
  z.object({
    type: z.literal('box'),
    boxId: IdSchema,
    name: z.string().max(120).optional(),
    size: z.number().int().positive().max(100),
    items: z
      .array(z.object({ productId: IdSchema, qty: LineQtySchema, name: z.string().max(120).optional() }))
      .max(50),
    pricePaise: IntPaiseSchema,
  }),
]);

/** "Remind me next year": only saved with the customer's tick. */
export const OccasionReminderSchema = z.object({
  kind: z.enum(['birthday', 'anniversary']),
  personName: z.string().trim().min(1, 'Whose birthday or anniversary is it?').max(60, 'Keep the name under 60 characters'),
  date: DateYYYYMMDD,
  consent: z.literal(true, 'Tick the box so the shop may remind you'),
});

/** An expense the baker types in on the Money tab. */
export const ExpenseInputSchema = z.object({
  day: DateYYYYMMDD,
  item: z.string().trim().min(1, 'What was it for?').max(80, 'Keep it under 80 characters'),
  amountPaise: z
    .number()
    .int()
    .positive('Enter an amount above zero')
    .max(100_000_000, 'That amount looks too large'),
});

/** What one item costs the baker to make, for the profit view. Never shown to customers. */
export const ProductCostSchema = z.number().int().nonnegative().max(100_000_000, 'That cost looks too large');

export const CheckoutInputSchema = z
  .object({
    customerName: CustomerNameSchema,
    whatsapp: IndianPhoneSchema,
    instagram: z.string().trim().max(60).optional(),
    note: z.string().trim().max(300).optional(),
    ...FulfilmentFields,
    fulfilDate: DateYYYYMMDD,
    slotId: z.string().max(60).nullable(),
    lines: z.array(TrayLineSchema).min(1, 'Your basket is empty').max(30, 'At most 30 lines per order'),
    /** The customer ticked the shop's cancellation policy (required when the shop has one). */
    policyAccepted: z.boolean().optional(),
    /** Optional birthday or anniversary to be reminded about next year. */
    reminder: OccasionReminderSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.method === 'delivery') {
      if (!data.address || data.address.length < 5) {
        ctx.addIssue({ code: 'custom', path: ['address'], message: 'Enter your delivery address' });
      }
      if (!data.pincode) {
        ctx.addIssue({ code: 'custom', path: ['pincode'], message: 'Enter your 6-digit pincode' });
      }
    }
  });

export const EnquiryInputSchema = z
  .object({
    occasion: z.string().min(1).max(60),
    neededDate: DateYYYYMMDD,
    servings: z.number().int().positive().max(1000).optional(),
    weightKg: z.number().positive().max(50, 'For cakes over 50 kg, message the baker'),
    budget: z.string().max(60).optional(),
    flavour: z.string().min(1, 'Pick or type a flavour').max(80),
    eggless: z.boolean(),
    notes: z.string().trim().max(600),
    photoUrls: z.array(PhotoValueSchema).max(3, 'At most 3 reference photos'),
    ...FulfilmentFields,
    customerName: CustomerNameSchema,
    whatsapp: IndianPhoneSchema,
    company: z.string().trim().max(100).optional(),
    quantity: z.number().int().positive().max(5000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.method === 'delivery' && !data.pincode) {
      ctx.addIssue({ code: 'custom', path: ['pincode'], message: 'Enter your 6-digit pincode' });
    }
  });

/** Cancellation and refund wording a baker can pick at sign-up or in Settings. */
export const POLICY_PRESETS: readonly string[] = [
  'Advance is non-refundable once your order is confirmed.',
  'Cancel at least 2 days before for a full refund of the advance. After that the advance is non-refundable.',
  'Custom cakes: advance is non-refundable. Other items: cancel by the day before for a full refund.',
];

/** One menu item as a baker types it at sign-up or in the kitchen Menu tab. */
export const SimpleProductInputSchema = z.object({
  name: z.string().trim().min(1, 'Give the item a name').max(60, 'Keep the name under 60 characters'),
  description: z.string().trim().max(300).optional(),
  pricePaise: z.number().int().min(100, 'Enter a price of at least ₹1').max(10_000_000, 'Enter a price up to ₹1,00,000'),
  category: z.string().min(1),
  shape: z.enum(['round', 'square', 'tall', 'wide']),
  bg: HexColorSchema,
  eggless: z.boolean(),
  veg: z.boolean(),
  orderStyle: z.enum(['simple', 'enquiry']),
  allowInBox: z.boolean().optional(),
});

/** Everything the five sign-up screens collect, checked once on the server. */
export const SignupInputSchema = z.object({
  shopName: z.string().trim().min(2, 'Enter your shop name').max(60),
  slug: z.string().trim().min(1, 'Choose a link name'),
  whatsapp: z
    .string()
    .refine((v) => /^[6-9]\d{9}$/.test(normalizeIndianPhone(v)), 'Enter a valid 10-digit WhatsApp number'),
  upiId: z.string().trim().regex(/^[\w.\-]{2,}@[a-zA-Z]{2,}$/, 'Enter a UPI ID like name@bank'),
  /** Optional: a baker may skip it and set up their shop first; it only goes live once checked. */
  fssai: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[12]\d{13}$/.test(v), 'An FSSAI number has 14 digits and starts with 1 or 2'),
  area: z.string().trim().min(2, 'Enter your area').max(60),
  themePreset: PickableThemeSchema,
  customLeadDays: z.number().int().min(0).max(30),
  advancePercent: z.number().int().min(0, 'Advance is 0 to 100%').max(100, 'Advance is 0 to 100%').optional(),
  closedDays: z.array(z.number().int().min(0).max(6)),
  sameDayCutoff: TimeHHMM,
  openTime: TimeHHMM.optional(),
  closeTime: TimeHHMM.optional(),
  slots: z
    .array(z.object({ label: z.string().trim().min(1, 'Name each time slot'), capacity: z.number().int().min(1).max(100) }))
    .min(1, 'Add at least one time slot')
    .max(6),
  /** The kitchen's spot on the map; delivery needs it. */
  location: LatLngSchema.optional(),
  deliveryBands: z.array(DeliveryBandInputSchema).max(4, 'Add up to 4 distance bands').default([]),
  freeDeliveryAbovePaise: IntPaiseSchema.optional(),
  deliveryFeeByBaker: z.boolean().optional(),
  products: z.array(SimpleProductInputSchema).min(1, 'Add at least one item').max(10, 'Add up to 10 items for now'),
  policy: z.string().trim().min(1).max(600).optional(),
});

export type SimpleProductInput = z.infer<typeof SimpleProductInputSchema>;
export type SignupInput = z.infer<typeof SignupInputSchema>;

/**
 * A customer's "I've paid" report (lib/payment-report.ts): the order's code and private link
 * token, the 12-digit UPI reference (spaces and dashes dropped) and, if given, the payer's name.
 */
export const PaymentReportInputSchema = z.object({
  code: z.string().trim().min(1).max(40),
  token: z.string().trim().min(1).max(200),
  reference: z
    .string()
    .max(40)
    .transform((value) => value.replace(/[\s-]/g, ''))
    .refine((value) => /^\d{12}$/.test(value) && !/^(\d)\1{11}$/.test(value), {
      message: 'Please type the 12-digit UPI reference from your payment app.',
    }),
  payerName: z
    .string()
    .trim()
    .max(60, 'Please keep the name under 60 letters.')
    .optional()
    .transform((value) => value || undefined),
});

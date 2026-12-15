import { describe, expect, it } from 'vitest';
import { normalizeSlug, slugProblem } from '@/lib/slug';
import { rupeesToPaise } from '@/lib/money-input';
import { buildShopFromSignup, orderPrefixFor, productIdFor } from '@/lib/shop-builder';
import { POLICY_PRESETS, ProductSchema, ShopConfigSchema, SignupInputSchema, type SignupInput } from '@/lib/schemas';

const product = (name: string) => ({
  name,
  pricePaise: 65000,
  category: 'cakes',
  shape: 'round' as const,
  bg: '#F4D9C6',
  eggless: true,
  veg: true,
  orderStyle: 'simple' as const,
});

const validInput: SignupInput = {
  shopName: 'Amma Cakes',
  slug: 'ammas-cakes',
  whatsapp: '098470 12345',
  upiId: 'demo.baker@upi',
  fssai: '00000000000000',
  area: 'Demo Nagar',
  themePreset: 'candy',
  customLeadDays: 2,
  closedDays: [1],
  sameDayCutoff: '12:00',
  slots: [{ label: 'Morning', capacity: 5 }, { label: 'Evening', capacity: 5 }],
  deliveryZones: [{ label: 'Nearby', feePaise: 5000 }],
  products: [product('Plum Cake'), { ...product('Brownie Box'), orderStyle: 'enquiry' }, product('Plum Cake')],
  policy: POLICY_PRESETS[1],
};

describe('slug helpers', () => {
  it('normalizes a typed shop name', () => expect(normalizeSlug("Amma's Cakes ")).toBe('ammas-cakes'));
  it('collapses dashes and strips symbols', () => expect(normalizeSlug('  Sweet__&  Co!! ')).toBe('sweet-co'));
  it('flags short, reserved and fine slugs', () => {
    expect(slugProblem('ab')).toBe('too_short');
    expect(slugProblem('admin')).toBe('reserved');
    expect(slugProblem('a'.repeat(31))).toBe('too_long');
    expect(slugProblem('-bad')).toBe('invalid');
    expect(slugProblem('ok-shop')).toBeNull();
  });
});

describe('rupeesToPaise', () => {
  it('reads whole rupees', () => expect(rupeesToPaise('650')).toEqual({ paise: 65000 }));
  it('reads ₹ and commas', () => expect(rupeesToPaise('₹ 1,200')).toEqual({ paise: 120000 }));
  it('refuses decimals', () => expect(rupeesToPaise('650.50')).toEqual({ error: 'Use whole rupees, like 650' }));
  it('refuses negatives', () => expect(rupeesToPaise('-5')).toEqual({ error: 'Enter a price above ₹0' }));
  it('refuses zero', () => expect(rupeesToPaise('0')).toEqual({ error: 'Enter a price above ₹0' }));
  it('asks for a price when empty', () => expect(rupeesToPaise('')).toEqual({ error: 'Enter a price' }));
  it('refuses words', () => expect(rupeesToPaise('abc')).toEqual({ error: 'Use whole rupees, like 650' }));
});

describe('buildShopFromSignup', () => {
  const built = buildShopFromSignup(SignupInputSchema.parse(validInput));

  it('builds a config and products the schemas accept', () => {
    expect(() => ShopConfigSchema.parse(built.config)).not.toThrow();
    for (const p of built.products) expect(() => ProductSchema.parse(p)).not.toThrow();
  });
  it('keeps slug, prefix and WhatsApp number', () => {
    expect(built.config.slug).toBe(validInput.slug);
    expect(built.config.orderPrefix).toBe('AC');
    expect(built.config.whatsapp).toBe('919847012345');
  });
  it('keeps product order, active and photo-free, with unique ids', () => {
    expect(built.products.map((p) => p.sort)).toEqual([0, 1, 2]);
    expect(built.products.map((p) => p.id)).toEqual(['plum-cake', 'brownie-box', 'plum-cake-2']);
    expect(built.products.every((p) => p.active && p.image === undefined)).toBe(true);
  });
  it('stores the cancellation policy', () => {
    expect(built.config.policies?.cancellation).toBe(POLICY_PRESETS[1]);
  });
  it('names slots and zones in order', () => {
    expect(built.config.slots.map((s) => s.id)).toEqual(['slot-1', 'slot-2']);
    expect(built.config.deliveryZones.map((z) => z.id)).toEqual(['zone-1']);
    expect(built.copy.pausedBanner).toBe('We are not taking new orders right now. Message us on WhatsApp.');
  });
});

describe('orderPrefixFor and productIdFor', () => {
  it('takes initials, padded with X', () => {
    expect(orderPrefixFor('Amma Cakes')).toBe('AC');
    expect(orderPrefixFor('Bake')).toBe('BX');
    expect(orderPrefixFor('  the  1 bakery')).toBe('TB');
  });
  it('adds a number on a clash', () => {
    expect(productIdFor('Plum Cake', new Set(['plum-cake', 'plum-cake-2']))).toBe('plum-cake-3');
  });
});

describe('SignupInputSchema', () => {
  it('rejects 11 products', () => {
    const products = Array.from({ length: 11 }, (_, i) => product(`Item ${i}`));
    expect(SignupInputSchema.safeParse({ ...validInput, products }).success).toBe(false);
  });
  it('rejects a short FSSAI number', () => {
    expect(SignupInputSchema.safeParse({ ...validInput, fssai: '123' }).success).toBe(false);
  });
  it('rejects a UPI ID without a handle', () => {
    expect(SignupInputSchema.safeParse({ ...validInput, upiId: 'nobody' }).success).toBe(false);
  });
  it('rejects a reserved slug and a bad WhatsApp number', () => {
    expect(SignupInputSchema.safeParse({ ...validInput, slug: 'admin' }).success).toBe(false);
    expect(SignupInputSchema.safeParse({ ...validInput, whatsapp: '12345' }).success).toBe(false);
  });
  it('accepts the valid input', () => {
    expect(SignupInputSchema.safeParse(validInput).success).toBe(true);
  });
});

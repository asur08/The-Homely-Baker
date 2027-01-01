import { describe, expect, it } from 'vitest';
import { normalizeSlug, slugProblem, RESERVED_SLUGS } from '@/lib/slug';
import { rupeesToPaise } from '@/lib/money-input';
import { buildShopFromSignup, orderPrefixFor, productIdFor } from '@/lib/shop-builder';
import { POLICY_PRESETS, ProductSchema, ShopConfigSchema, SignupInputSchema } from '@/lib/schemas';
import { validSignup } from './fixtures/signup-input';


describe('slug helpers', () => {
  it('normalises a typed link name', () => {
    expect(normalizeSlug("Amma's Cakes ")).toBe('ammas-cakes');
    expect(normalizeSlug('  Big__Bake  Shop!! ')).toBe('big-bake-shop');
  });
  it('explains problems', () => {
    expect(slugProblem('ab')).toBe('too_short');
    expect(slugProblem('a'.repeat(31))).toBe('too_long');
    expect(slugProblem('admin')).toBe('reserved');
    expect(slugProblem('-bad')).toBe('invalid');
    expect(slugProblem('ok-shop')).toBeNull();
  });
  it('reserves platform words and demo shops', () => {
    for (const word of ['www', 'api', 'login', 'signup', 'candy-demo', 'eroor-demo']) expect(RESERVED_SLUGS).toContain(word);
  });
});

describe('rupeesToPaise', () => {
  it('accepts whole rupees', () => {
    expect(rupeesToPaise('650')).toEqual({ paise: 65000 });
    expect(rupeesToPaise('₹ 1,200')).toEqual({ paise: 120000 });
  });
  it('explains bad prices', () => {
    expect(rupeesToPaise('650.50')).toEqual({ error: 'Use whole rupees, like 650' });
    expect(rupeesToPaise('-5')).toEqual({ error: 'Enter a price above ₹0' });
    expect(rupeesToPaise('0')).toEqual({ error: 'Enter a price above ₹0' });
    expect(rupeesToPaise('')).toEqual({ error: 'Enter a price' });
    expect(rupeesToPaise('abc')).toEqual({ error: 'Use whole rupees, like 650' });
  });
});

describe('buildShopFromSignup', () => {
  const built = buildShopFromSignup(SignupInputSchema.parse(validSignup));
  it('produces a valid shop and products', () => {
    expect(() => ShopConfigSchema.parse(built.config)).not.toThrow();
    built.products.forEach((p) => expect(() => ProductSchema.parse(p)).not.toThrow());
  });
  it('fills identity and contact fields', () => {
    expect(built.config.slug).toBe('ammas-cakes');
    expect(built.config.orderPrefix).toBe('AC');
    expect(built.config.whatsapp).toBe('919847012345');
    expect(built.config.policies?.cancellation).toBe(POLICY_PRESETS[1]);
    expect(built.config.slots.map((s) => s.id)).toEqual(['slot-1', 'slot-2']);
    expect(built.config.deliveryZones).toEqual([]);
    expect(built.config.deliveryBands).toEqual([{ id: 'band-1', upToKm: 5, feePaise: 5000 }]);
    expect(built.config.location).toEqual({ lat: 10.0159, lng: 76.3419 });
  });
  it('keeps product order and gives unique ids', () => {
    expect(built.products.map((p) => p.sort)).toEqual([0, 1, 2]);
    expect(built.products.map((p) => p.id)).toEqual(['plum-cake', 'brownies', 'plum-cake-2']);
    built.products.forEach((p) => {
      expect(p.active).toBe(true);
      expect(p.image).toBeUndefined();
    });
  });
  it('omits policies when none given', () => {
    const plain = buildShopFromSignup(SignupInputSchema.parse({ ...validSignup, policy: undefined }));
    expect(plain.config.policies).toBeUndefined();
  });
});

describe('orderPrefixFor and productIdFor', () => {
  it('takes first letters', () => {
    expect(orderPrefixFor('Amma Cakes')).toBe('AC');
    expect(orderPrefixFor('Bake')).toBe('BX');
    expect(orderPrefixFor("  9 sweet treats")).toBe('ST');
    expect(orderPrefixFor("Amma's Kitchen")).toBe('AK');
  });
  it('adds a number on clash', () => {
    expect(productIdFor('Plum Cake', new Set(['plum-cake', 'plum-cake-2']))).toBe('plum-cake-3');
  });
});

describe('SignupInputSchema', () => {
  it('rejects 11 products', () => {
    const products = Array.from({ length: 11 }, () => validSignup.products[0]);
    expect(SignupInputSchema.safeParse({ ...validSignup, products }).success).toBe(false);
  });
  it('rejects a short FSSAI number', () => {
    expect(SignupInputSchema.safeParse({ ...validSignup, fssai: '123' }).success).toBe(false);
  });
  it('rejects a UPI id without a handle', () => {
    expect(SignupInputSchema.safeParse({ ...validSignup, upiId: 'nobody' }).success).toBe(false);
  });
  it('rejects a bad WhatsApp number', () => {
    expect(SignupInputSchema.safeParse({ ...validSignup, whatsapp: '12345' }).success).toBe(false);
  });
});

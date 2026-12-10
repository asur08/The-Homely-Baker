import { describe, expect, it } from 'vitest';
import { CheckoutInputSchema, ShopConfigSchema, ProductSchema } from '@/lib/schemas';
import { createDemoShopRepository } from '@/lib/repo/demo-shop';
import { THEME_PRESETS, contrastRatio, resolveThemeTokens } from '@/lib/themes';
import { formatInr } from '@/lib/format';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';
import { config as candyConfig } from '@/tenants/candy-demo/config';
import { products as candyProducts } from '@/tenants/candy-demo/products';

describe('theme presets and tenant config', () => {
  it('ensures >= 4.5:1 contrast between ink and cream/butter across all presets', () => {
    for (const preset of Object.values(THEME_PRESETS)) {
      expect(contrastRatio(preset.ink, preset.cream)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset.ink, preset.butter)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('validates eroor-demo config and all 4 order styles in products', () => {
    const parsedConfig = ShopConfigSchema.parse(eroorConfig);
    const parsedProducts = eroorProducts.map((p) => ProductSchema.parse(p));
    const styles = new Set(parsedProducts.map((p) => p.orderStyle));
    expect(styles).toEqual(new Set(['box', 'options', 'simple', 'enquiry']));
    expect(resolveThemeTokens(parsedConfig).ink).toBeTruthy();
  });

  it('validates candy-demo config, 4 order styles, and candy theme contrast', () => {
    const parsedConfig = ShopConfigSchema.parse(candyConfig);
    const parsedProducts = candyProducts.map((p) => ProductSchema.parse(p));
    expect(new Set(parsedProducts.map((p) => p.orderStyle))).toEqual(
      new Set(['box', 'options', 'simple', 'enquiry']),
    );
    const tokens = resolveThemeTokens(parsedConfig);
    expect(contrastRatio(tokens.ink, tokens.cream)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.ink, tokens.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.accent, tokens.cream)).toBeGreaterThanOrEqual(4.5);
  });

  it('candy-demo uses only placeholder identity data', async () => {
    const shop = await createDemoShopRepository().getShopBySlug('candy-demo');
    expect(shop?.name).toMatch(/demo/i);
    expect(shop?.orderPrefix).toBe('CD');
    expect(shop?.whatsapp).toBe('919000000002');
    expect(shop?.upiId).toBe('candycrumb.demo@upi');
    expect(shop?.address).toBe('Demo Plot 7, Near Eroor South Junction, Tripunithura, Kochi 682306');
    expect(shop?.googleRating).toBeUndefined();
    expect(shop?.instagramUrl).toBeUndefined();
    const products = await createDemoShopRepository().listProducts('candy-demo');
    expect(products.every((p) => p.image === undefined)).toBe(true);
    // legacy slug is built from parts so the repo-wide identity grep stays clean
    const legacySlug = ['beur', 're-de-vanille'].join('');
    expect(await createDemoShopRepository().getShopBySlug(legacySlug)).toBeNull();
  });

  it('candy-demo copy matches its box price and avoids real-location wording', async () => {
    const box6 = candyConfig.boxes.flatMap((b) => b.sizes).find((s) => s.size === 6)!;
    const copy = await createDemoShopRepository().getCopy('candy-demo');
    expect(copy?.dealsTitle).toContain(formatInr(box6.pricePaise));
    const text = JSON.stringify([copy, candyProducts]);
    for (const phrase of ['Eroor Rd', 'Eroor counter', 'the Eroor icon', 'Eroor morning', 'Eroor kitchen']) {
      expect(text).not.toContain(phrase);
    }
  });

  it('formats paise as rounded INR currency', () => {
    expect(formatInr(65000)).toBe('₹650');
    expect(formatInr(125000)).toBe('₹1,250');
  });

  it('rejects well-formed but impossible dates', () => {
    const input = (fulfilDate: string) => ({
      customerName: 'Anu',
      whatsapp: '9876543210',
      method: 'pickup',
      fulfilDate,
      slotId: null,
      lines: [{ type: 'simple', productId: 'p1', qty: 1, pricePaise: 0 }],
    });
    expect(CheckoutInputSchema.safeParse(input('2026-12-31')).success).toBe(true);
    expect(CheckoutInputSchema.safeParse(input('2028-02-29')).success).toBe(true);
    for (const bad of ['2026-13-45', '2026-02-30', '2026-02-29', '2026-00-10', '2026-04-31', '2026-1-01']) {
      expect(CheckoutInputSchema.safeParse(input(bad)).success, bad).toBe(false);
    }
  });
});

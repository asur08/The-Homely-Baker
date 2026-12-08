import { describe, expect, it } from 'vitest';
import { ShopConfigSchema, ProductSchema } from '@/lib/schemas';
import { THEME_PRESETS, contrastRatio, resolveThemeTokens } from '@/lib/themes';
import { formatInr } from '@/lib/format';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';
import { config as templateConfig } from '@/tenants/your-bakery/config';
import { products as templateProducts } from '@/tenants/your-bakery/products';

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

  it('validates your-bakery template config, 4 order styles, and Vanilla Butter contrast', () => {
    const parsedConfig = ShopConfigSchema.parse(templateConfig);
    const parsedProducts = templateProducts.map((p) => ProductSchema.parse(p));
    expect(new Set(parsedProducts.map((p) => p.orderStyle))).toEqual(
      new Set(['box', 'options', 'simple', 'enquiry']),
    );
    const tokens = resolveThemeTokens(parsedConfig);
    expect(contrastRatio(tokens.ink, tokens.cream)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.ink, tokens.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.accent, tokens.cream)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the your-bakery template on placeholder contact and payment details', () => {
    expect(templateConfig.slug).toBe('your-bakery');
    expect(templateConfig.whatsapp).toBe('919000000002');
    expect(templateConfig.upiId).toMatch(/\.demo@upi$/);
    expect(templateConfig.fssai).toMatch(/Placeholder/);
    expect(templateConfig.googleRating).toBeUndefined();
    expect(JSON.stringify(templateConfig)).not.toMatch(/Beurre|Vanille|beurredevanille|Apollo|9995098302/i);
  });

  it('formats paise as rounded INR currency', () => {
    expect(formatInr(65000)).toBe('₹650');
    expect(formatInr(125000)).toBe('₹1,250');
  });
});

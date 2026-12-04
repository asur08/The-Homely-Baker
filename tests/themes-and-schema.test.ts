import { describe, expect, it } from 'vitest';
import { ShopConfigSchema, ProductSchema } from '@/lib/schemas';
import { THEME_PRESETS, contrastRatio, resolveThemeTokens } from '@/lib/themes';
import { formatInr } from '@/lib/format';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';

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

  it('formats paise as rounded INR currency', () => {
    expect(formatInr(65000)).toBe('₹650');
    expect(formatInr(125000)).toBe('₹1,250');
  });
});

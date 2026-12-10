import { describe, expect, it } from 'vitest';
import { THEME_DESIGNS, THEME_IDS, contrastRatio, designFor, themeStyle } from '@/lib/themes';
import { ShopConfigSchema } from '@/lib/schemas';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';

describe('ten shop designs', () => {
  it('has ten designs across formal, semi-formal and playful', () => {
    expect(THEME_IDS).toHaveLength(10);
    const moods = THEME_IDS.map((id) => THEME_DESIGNS[id].mood);
    expect(moods.filter((m) => m === 'formal').length).toBeGreaterThanOrEqual(3);
    expect(moods.filter((m) => m === 'semi-formal').length).toBeGreaterThanOrEqual(3);
    expect(moods.filter((m) => m === 'playful').length).toBeGreaterThanOrEqual(2);
  });

  it('every design is readable', () => {
    for (const id of THEME_IDS) {
      const t = THEME_DESIGNS[id].tokens;
      for (const bg of [t.cream, t.butter, t.primary]) expect(contrastRatio(t.ink, bg), id).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.accent, t.cream), id).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.success, t.cream), id).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('every design has its own typeface pairing and name', () => {
    const pairs = THEME_IDS.map((id) => THEME_DESIGNS[id].displayFont);
    expect(new Set(pairs).size).toBe(10);
    expect(new Set(THEME_IDS.map((id) => THEME_DESIGNS[id].name)).size).toBe(10);
  });

  it('themeStyle sets colours, fonts, shapes and the display weight', () => {
    const style = themeStyle(designFor({ themePreset: 'atelier' })) as Record<string, string>;
    expect(style['--c-ink']).toBe(THEME_DESIGNS.atelier.tokens.ink);
    expect(style['--font-display']).toBe('var(--font-bodoni)');
    expect(style['--font-body']).toBe('var(--font-jost)');
    expect(style['--font-heading']).toBe('var(--font-bodoni)');
    expect(style['--radius-button']).toBe('2px');
    expect(style['--display-weight']).toBe('500');
  });

  it('overrides from the shop win over the design colours', () => {
    const design = designFor({ themePreset: 'candy', themeOverrides: { accent: '#123456' } });
    expect(design.tokens.accent).toBe('#123456');
  });

  it('a shop config accepts every design id', () => {
    for (const id of THEME_IDS) expect(ShopConfigSchema.safeParse({ ...eroorConfig, themePreset: id }).success).toBe(true);
    expect(ShopConfigSchema.safeParse({ ...eroorConfig, themePreset: 'nope' }).success).toBe(false);
  });
});

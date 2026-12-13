import { describe, expect, it } from 'vitest';
import { THEME_DESIGNS, THEME_IDS, contrastRatio, designFor, normalizeThemePreset, themeStyle } from '@/lib/themes';
import { ShopConfigSchema } from '@/lib/schemas';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';

describe('seven distinct theme archetypes', () => {
  it('has seven archetypes across formal, semi-formal and playful', () => {
    expect(THEME_IDS).toHaveLength(7);
    const moods = THEME_IDS.map((id) => THEME_DESIGNS[id].mood);
    expect(moods.filter((m) => m === 'formal')).toHaveLength(3);
    expect(moods.filter((m) => m === 'semi-formal')).toHaveLength(2);
    expect(moods.filter((m) => m === 'playful')).toHaveLength(2);
  });

  it('every design is readable', () => {
    for (const id of THEME_IDS) {
      const t = THEME_DESIGNS[id].tokens;
      for (const bg of [t.cream, t.butter, t.primary]) expect(contrastRatio(t.ink, bg), id).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.accent, t.cream), id).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.accent, t.primary), `${id} accent/primary`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.success, t.cream), id).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('every archetype has its own typeface pairing, name, and structural chrome', () => {
    const pairs = THEME_IDS.map((id) => THEME_DESIGNS[id].displayFont);
    const chromes = THEME_IDS.map((id) => THEME_DESIGNS[id].chrome);
    expect(new Set(pairs).size).toBe(7);
    expect(new Set(chromes).size).toBe(7);
    expect(new Set(THEME_IDS.map((id) => THEME_DESIGNS[id].name)).size).toBe(7);
  });

  it('themeStyle sets colours, fonts, shapes, border grammar, and shadows', () => {
    const style = themeStyle(designFor({ themePreset: 'sunday' })) as Record<string, string>;
    expect(style['--c-ink']).toBe(THEME_DESIGNS.sunday.tokens.ink);
    expect(style['--font-display']).toBe('var(--font-bricolage)');
    expect(style['--font-body']).toBe('var(--font-outfit)');
    expect(style['--font-heading']).toBe('var(--font-bricolage)');
    expect(style['--radius-button']).toBe('8px');
    expect(style['--border-card']).toBe('2px');
    expect(style['--shadow-card']).toContain('0 rgb(');
    expect(style['--shadow-btn']).toContain('0 rgb(');
  });

  it('normalizes legacy preset ids cleanly and rejects unknown ones', () => {
    expect(normalizeThemePreset('porcelain')).toBe('maison');
    expect(normalizeThemePreset('saffron')).toBe('malabar');
    expect(normalizeThemePreset('rosewater')).toBe('candy');
    expect(normalizeThemePreset('butter')).toBe('sunday');
    expect(normalizeThemePreset('terracotta')).toBe('roastery');
    expect(normalizeThemePreset('monsoon')).toBe('verbena');
    expect(normalizeThemePreset('nope')).toBeNull();

    for (const id of THEME_IDS) expect(ShopConfigSchema.safeParse({ ...eroorConfig, themePreset: id }).success).toBe(true);
    const legacyParsed = ShopConfigSchema.safeParse({ ...eroorConfig, themePreset: 'rosewater' });
    expect(legacyParsed.success).toBe(true);
    if (legacyParsed.success) expect(legacyParsed.data.themePreset).toBe('candy');
    expect(ShopConfigSchema.safeParse({ ...eroorConfig, themePreset: 'nope' }).success).toBe(false);
  });

  it('overrides from the shop win over the design colours', () => {
    const design = designFor({ themePreset: 'candy', themeOverrides: { accent: '#123456' } });
    expect(design.tokens.accent).toBe('#123456');
  });
});

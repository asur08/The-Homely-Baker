import type { ShopConfig, ThemePresetName, ThemeTokens } from '@/lib/types';

export const THEME_PRESETS: Record<ThemePresetName, ThemeTokens> = {
  candy: {
    primary: '#F2C4DC',
    ink: '#4A2C22',
    cream: '#FBF6F1',
    butter: '#F3E3B5',
    accent: '#B4507F',
    success: '#3E8E5E',
  },
  heritage: {
    primary: '#E8D2A6',
    ink: '#3B1A1E',
    cream: '#FCF8F2',
    butter: '#F2E5D0',
    accent: '#8A2D3B',
    success: '#2E7D52',
  },
  fresh: {
    primary: '#DDE6D5',
    ink: '#24332C',
    cream: '#FAFBF9',
    butter: '#F1E6D6',
    accent: '#C2593F',
    success: '#2F7A54',
  },
};

export function resolveThemeTokens(config: Pick<ShopConfig, 'themePreset' | 'themeOverrides'>): ThemeTokens {
  const base = THEME_PRESETS[config.themePreset];
  return {
    ...base,
    ...(config.themeOverrides ?? {}),
  };
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const channels = [0, 2, 4].map((offset) => {
    const srgb = parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

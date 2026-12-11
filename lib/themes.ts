import type { CSSProperties } from 'react';
import type { ShopConfig, ThemePresetName, ThemeTokens } from '@/lib/types';
import { motionStyle } from '@/lib/motion';

export type ThemeMood = 'formal' | 'semi-formal' | 'playful';

/** Typefaces loaded in app/layout.tsx; each maps to the CSS variable next/font sets. */
export const THEME_FONTS = {
  cormorant: 'var(--font-cormorant)',
  gloock: 'var(--font-gloock)',
  bodoni: 'var(--font-bodoni)',
  rozha: 'var(--font-rozha)',
  fraunces: 'var(--font-fraunces)',
  dmSerif: 'var(--font-dmserif)',
  youngSerif: 'var(--font-youngserif)',
  gluten: 'var(--font-gluten)',
  fredoka: 'var(--font-fredoka)',
  bricolage: 'var(--font-bricolage)',
  outfit: 'var(--font-outfit)',
  jost: 'var(--font-jost)',
  manrope: 'var(--font-manrope)',
} as const;
export type ThemeFont = keyof typeof THEME_FONTS;

export interface ThemeDesign {
  id: ThemePresetName;
  name: string;
  mood: ThemeMood;
  /** One line for the gallery and pickers. */
  description: string;
  tokens: ThemeTokens;
  displayFont: ThemeFont;
  bodyFont: ThemeFont;
  /** Item names and small headings. */
  headingFont: ThemeFont;
  /** Set for single-weight display faces so headings never use a faked bold. */
  displayWeight?: number;
  radius: { card: number; tile: number; modal: number; button: number };
  shadow: string;
}

const PILL = 9999;
const soft = (rgb: string) => `0 24px 48px -28px rgb(${rgb} / 0.35)`;

export const THEME_DESIGNS: Record<ThemePresetName, ThemeDesign> = {
  heritage: {
    id: 'heritage',
    name: 'Heritage',
    mood: 'formal',
    description: 'Oxblood and gold on ivory, like an old Fort Kochi patisserie.',
    tokens: { primary: '#E7D3A8', ink: '#3A1520', cream: '#FBF7EF', butter: '#F1E6D2', accent: '#7E2436', success: '#2E6B4A' },
    displayFont: 'cormorant',
    bodyFont: 'jost',
    headingFont: 'cormorant',
    displayWeight: 600,
    radius: { card: 6, tile: 4, modal: 10, button: 4 },
    shadow: soft('58 21 32'),
  },
  ganache: {
    id: 'ganache',
    name: 'Ganache',
    mood: 'formal',
    description: 'A dark chocolate page with soft gold, for evening cakes and gifting.',
    tokens: { primary: '#4A3328', ink: '#F2E7D6', cream: '#1C1411', butter: '#2A1E19', accent: '#D4AE63', success: '#8BC3A0' },
    displayFont: 'gloock',
    bodyFont: 'jost',
    headingFont: 'jost',
    displayWeight: 400,
    radius: { card: 4, tile: 2, modal: 6, button: 2 },
    shadow: '0 28px 56px -28px rgb(0 0 0 / 0.7)',
  },
  atelier: {
    id: 'atelier',
    name: 'Atelier',
    mood: 'formal',
    description: 'Porcelain white and navy with crisp corners, a Paris-style pastry counter.',
    tokens: { primary: '#E6D6D0', ink: '#1E2A44', cream: '#F8F6F3', butter: '#EEE8E2', accent: '#8C5A47', success: '#2F6B55' },
    displayFont: 'bodoni',
    bodyFont: 'jost',
    headingFont: 'bodoni',
    displayWeight: 500,
    radius: { card: 2, tile: 2, modal: 4, button: 2 },
    shadow: soft('30 42 68'),
  },
  spice: {
    id: 'spice',
    name: 'Spice Route',
    mood: 'formal',
    description: 'Peacock teal and saffron, after the Malabar spice trade.',
    tokens: { primary: '#CFE0D6', ink: '#0E3B3A', cream: '#FBF8F1', butter: '#F3E9D4', accent: '#9A5B12', success: '#2C6E49' },
    displayFont: 'rozha',
    bodyFont: 'manrope',
    headingFont: 'manrope',
    displayWeight: 400,
    radius: { card: 14, tile: 10, modal: 18, button: PILL },
    shadow: soft('14 59 58'),
  },
  fresh: {
    id: 'fresh',
    name: 'Garden',
    mood: 'semi-formal',
    description: 'Sage and forest green with a beetroot accent, calm and bright.',
    tokens: { primary: '#DCE6D3', ink: '#22342B', cream: '#FAFBF8', butter: '#F1E8D8', accent: '#8E3B5A', success: '#2F7A54' },
    displayFont: 'fraunces',
    bodyFont: 'outfit',
    headingFont: 'bricolage',
    radius: { card: 20, tile: 16, modal: 28, button: PILL },
    shadow: soft('34 52 43'),
  },
  coastal: {
    id: 'coastal',
    name: 'Backwater',
    mood: 'semi-formal',
    description: 'Lagoon blue, sand and coral, light like a morning by the water.',
    tokens: { primary: '#D3E3EA', ink: '#14344A', cream: '#F6F8F8', butter: '#EDE4D3', accent: '#B2402F', success: '#2B6E58' },
    displayFont: 'dmSerif',
    bodyFont: 'manrope',
    headingFont: 'manrope',
    displayWeight: 400,
    radius: { card: 14, tile: 12, modal: 20, button: 10 },
    shadow: soft('20 52 74'),
  },
  kaapi: {
    id: 'kaapi',
    name: 'Kaapi',
    mood: 'semi-formal',
    description: 'Filter-coffee browns and a deep green, for cafés that bake.',
    tokens: { primary: '#E2C9A6', ink: '#33211A', cream: '#F7F1E8', butter: '#EEE0CC', accent: '#2F5D50', success: '#2F6E4C' },
    displayFont: 'youngSerif',
    bodyFont: 'manrope',
    headingFont: 'manrope',
    displayWeight: 400,
    radius: { card: 16, tile: 12, modal: 22, button: PILL },
    shadow: soft('51 33 26'),
  },
  candy: {
    id: 'candy',
    name: 'Candy',
    mood: 'playful',
    description: 'Pink and plum with a hand-drawn font, sweet and friendly.',
    tokens: { primary: '#F2C4DC', ink: '#4A2C22', cream: '#FBF6F1', butter: '#F3E3B5', accent: '#A8456F', success: '#3E7D55' },
    displayFont: 'gluten',
    bodyFont: 'outfit',
    headingFont: 'bricolage',
    radius: { card: 28, tile: 20, modal: 32, button: PILL },
    shadow: soft('74 44 34'),
  },
  pistachio: {
    id: 'pistachio',
    name: 'Pistachio',
    mood: 'playful',
    description: 'Pistachio green and raspberry, soft round shapes for cakes and cookies.',
    tokens: { primary: '#CFE2B6', ink: '#2D2640', cream: '#FBFBF4', butter: '#F4EDCF', accent: '#B32E63', success: '#2E6E46' },
    displayFont: 'fredoka',
    bodyFont: 'outfit',
    headingFont: 'fredoka',
    displayWeight: 600,
    radius: { card: 32, tile: 24, modal: 36, button: PILL },
    shadow: soft('45 38 64'),
  },
  sunday: {
    id: 'sunday',
    name: 'Sunday',
    mood: 'playful',
    description: 'Butter yellow and cobalt with bold type and a cut-out shadow.',
    tokens: { primary: '#F7D774', ink: '#1B2A6B', cream: '#FFFCF3', butter: '#FBEFC9', accent: '#B83B1E', success: '#2B6B45' },
    displayFont: 'bricolage',
    bodyFont: 'outfit',
    headingFont: 'bricolage',
    displayWeight: 800,
    radius: { card: 18, tile: 14, modal: 24, button: 12 },
    shadow: '6px 6px 0 0 rgb(27 42 107)',
  },
};

/** Gallery order: formal first, then semi-formal, then playful. */
export const THEME_IDS = Object.keys(THEME_DESIGNS) as ThemePresetName[];

/** Colour tokens per design (kept for older callers). */
export const THEME_PRESETS = Object.fromEntries(
  THEME_IDS.map((id) => [id, THEME_DESIGNS[id].tokens]),
) as Record<ThemePresetName, ThemeTokens>;

export function resolveThemeTokens(config: Pick<ShopConfig, 'themePreset' | 'themeOverrides'>): ThemeTokens {
  return designFor(config).tokens;
}

/** The shop's design, with its own colour overrides applied. Unknown ids fall back to Garden. */
export function designFor(config: Pick<ShopConfig, 'themePreset' | 'themeOverrides'>): ThemeDesign {
  const base = THEME_DESIGNS[config.themePreset] ?? THEME_DESIGNS.fresh;
  return { ...base, tokens: { ...base.tokens, ...(config.themeOverrides ?? {}) } };
}

/** CSS variables for a design; put them on the element that wraps the shop's pages. */
export function themeStyle(design: ThemeDesign): CSSProperties {
  const { tokens, radius } = design;
  return {
    '--c-primary': tokens.primary,
    '--c-ink': tokens.ink,
    '--c-cream': tokens.cream,
    '--c-butter': tokens.butter,
    '--c-accent': tokens.accent,
    '--c-success': tokens.success,
    '--font-display': THEME_FONTS[design.displayFont],
    '--font-body': THEME_FONTS[design.bodyFont],
    '--font-heading': THEME_FONTS[design.headingFont],
    '--radius-card': `${radius.card}px`,
    '--radius-tile': `${radius.tile}px`,
    '--radius-modal': `${radius.modal}px`,
    '--radius-button': `${radius.button}px`,
    '--shadow-warm': design.shadow,
    // Dark designs only take a hint of an item's own colour on big panels, so light text stays readable.
    '--product-tint': isDarkDesign(design) ? '14%' : '100%',
    ...(design.displayWeight ? { '--display-weight': String(design.displayWeight) } : {}),
    // Calm motion for formal designs, bouncier for playful ones (lib/motion.ts).
    ...motionStyle(design.mood),
  } as CSSProperties;
}

/** True when the page background is darker than the text (Ganache). */
export function isDarkDesign(design: Pick<ThemeDesign, 'tokens'>): boolean {
  return relativeLuminance(design.tokens.cream) < relativeLuminance(design.tokens.ink);
}

/**
 * Background for a large panel in an item's own colour (`product.bg`) with page text on top.
 * Light designs show the colour as is; dark designs blend it into the page (see --product-tint).
 */
export function productPanelBackground(bg: string): string {
  return `color-mix(in oklab, ${bg} var(--product-tint, 100%), var(--c-cream))`;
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

import type { CSSProperties } from 'react';
import type { ShopConfig, ThemeChrome, ThemePresetName, ThemeTokens } from '@/lib/types';
import { motionStyle } from '@/lib/motion';
import { normalizeThemePreset } from '@/lib/schemas';

export type ThemeMood = 'formal' | 'semi-formal' | 'playful';
export type HeaderVariant = 'bar' | 'pill' | 'poster' | 'heritage';

/** Typefaces loaded in app/layout.tsx; each maps to the CSS variable next/font sets. */
export const THEME_FONTS = {
  cormorant: 'var(--font-cormorant)',
  gloock: 'var(--font-gloock)',
  rozha: 'var(--font-rozha)',
  fraunces: 'var(--font-fraunces)',
  youngSerif: 'var(--font-youngserif)',
  bricolage: 'var(--font-bricolage)',
  fredoka: 'var(--font-fredoka)',
  gluten: 'var(--font-gluten)',
  plusJakarta: 'var(--font-plus-jakarta)',
  outfit: 'var(--font-outfit)',
  jost: 'var(--font-jost)',
  dmSans: 'var(--font-dm-sans)',
} as const;
export type ThemeFont = keyof typeof THEME_FONTS;

export interface ThemeDesign {
  id: ThemePresetName;
  name: string;
  mood: ThemeMood;
  chrome: ThemeChrome;
  headerVariant: HeaderVariant;
  borderWidth: number;
  /** One editorial line for the gallery and pickers. */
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
  buttonShadow?: string;
}

const PILL = 9999;
const atelierShadow = (rgb: string) =>
  `0 1px 2px rgb(${rgb} / 0.04), 0 14px 32px -18px rgb(${rgb} / 0.16)`;
const softShadow = (rgb: string) => `0 20px 44px -22px rgb(${rgb} / 0.24)`;

export const THEME_DESIGNS: Record<ThemePresetName, ThemeDesign> = {
  // ---------------- Formal ----------------
  maison: {
    id: 'maison',
    name: 'Maison Atelier',
    mood: 'formal',
    chrome: 'editorial',
    headerVariant: 'bar',
    borderWidth: 1,
    description: 'Warm alabaster, deep espresso and oxblood with classic Roman proportions and crisp hairlines.',
    tokens: {
      primary: '#E5DDD0',
      ink: '#1B1613',
      cream: '#FAF7F2',
      butter: '#F1ECE3',
      accent: '#7A2834',
      success: '#28593F',
    },
    displayFont: 'cormorant',
    bodyFont: 'jost',
    headingFont: 'cormorant',
    displayWeight: 600,
    radius: { card: 2, tile: 2, modal: 6, button: 2 },
    shadow: atelierShadow('27 22 19'),
  },
  velvet: {
    id: 'velvet',
    name: 'Noir Velvet',
    mood: 'formal',
    chrome: 'nocturne',
    headerVariant: 'bar',
    borderWidth: 1,
    description: 'True obsidian cacao ground and burnished brass, crafted for evening patisseries and gifting.',
    tokens: {
      primary: '#332620',
      ink: '#F4ECE1',
      cream: '#120E0C',
      butter: '#1F1815',
      accent: '#D6AE68',
      success: '#7EC297',
    },
    displayFont: 'gloock',
    bodyFont: 'plusJakarta',
    headingFont: 'gloock',
    displayWeight: 400,
    radius: { card: 4, tile: 2, modal: 8, button: 3 },
    shadow: '0 24px 48px -24px rgb(0 0 0 / 0.72)',
  },
  malabar: {
    id: 'malabar',
    name: 'Malabar Spice',
    mood: 'formal',
    chrome: 'heritage',
    headerVariant: 'heritage',
    borderWidth: 1,
    description: 'Turmeric-kissed parchment, cardamom teal and saffron inspired by Fort Kochi spice ledgers.',
    tokens: {
      primary: '#D3E2D8',
      ink: '#0D3B37',
      cream: '#FAF0D7',
      butter: '#F2E2BD',
      accent: '#8E470A',
      success: '#22593B',
    },
    displayFont: 'rozha',
    bodyFont: 'dmSans',
    headingFont: 'rozha',
    displayWeight: 400,
    radius: { card: 6, tile: 4, modal: 10, button: 4 },
    shadow: atelierShadow('13 59 55'),
  },

  // ---------------- Semi-formal ----------------
  verbena: {
    id: 'verbena',
    name: 'Verbena Studio',
    mood: 'semi-formal',
    chrome: 'botanical',
    headerVariant: 'pill',
    borderWidth: 1,
    description: 'Muted sage-mist ground, crisp cream cards and terracotta accents with soft squircle corners.',
    tokens: {
      primary: '#CFDCD0',
      ink: '#192D22',
      cream: '#E7EEE3',
      butter: '#DCE6D7',
      accent: '#8C3724',
      success: '#21573B',
    },
    displayFont: 'fraunces',
    bodyFont: 'outfit',
    headingFont: 'fraunces',
    displayWeight: 600,
    radius: { card: 14, tile: 10, modal: 18, button: 10 },
    shadow: softShadow('25 45 34'),
  },
  roastery: {
    id: 'roastery',
    name: 'Kiln & Roastery',
    mood: 'semi-formal',
    chrome: 'craft',
    headerVariant: 'bar',
    borderWidth: 0,
    description: 'Toasted oat-clay ground and borderless tonal blocks for sourdough ovens and coffee bars.',
    tokens: {
      primary: '#DFCEB8',
      ink: '#2A1A12',
      cream: '#EFE3D2',
      butter: '#E5D5C0',
      accent: '#225342',
      success: '#22573B',
    },
    displayFont: 'youngSerif',
    bodyFont: 'plusJakarta',
    headingFont: 'youngSerif',
    displayWeight: 400,
    radius: { card: 8, tile: 6, modal: 12, button: 6 },
    shadow: '0 10px 26px -18px rgb(42 26 18 / 0.18)',
  },

  // ---------------- Playful ----------------
  sunday: {
    id: 'sunday',
    name: 'Sunday Bake Sale',
    mood: 'playful',
    chrome: 'poster',
    headerVariant: 'poster',
    borderWidth: 2,
    description: 'Saturated butter yellow, cobalt ink, thick graphic borders and hard cut-out shadows.',
    tokens: {
      primary: '#AEC8F8',
      ink: '#162768',
      cream: '#FCE68A',
      butter: '#FFF8DC',
      accent: '#7E190D',
      success: '#1E5734',
    },
    displayFont: 'bricolage',
    bodyFont: 'outfit',
    headingFont: 'bricolage',
    displayWeight: 800,
    radius: { card: 12, tile: 8, modal: 16, button: 8 },
    shadow: '5px 5px 0 0 rgb(22 39 104)',
    buttonShadow: '3px 3px 0 0 rgb(22 39 104)',
  },
  candy: {
    id: 'candy',
    name: 'Candy Crumb',
    mood: 'playful',
    chrome: 'candy',
    headerVariant: 'pill',
    borderWidth: 1,
    description: 'Blush rosewater, pistachio and raspberry with rounded type, pill buttons and bouncy springs.',
    tokens: {
      primary: '#D6EBC2',
      ink: '#33172B',
      cream: '#FDEBF0',
      butter: '#FFF8FA',
      accent: '#9E1F54',
      success: '#235938',
    },
    displayFont: 'fredoka',
    bodyFont: 'outfit',
    headingFont: 'fredoka',
    displayWeight: 600,
    radius: { card: 26, tile: 18, modal: 30, button: PILL },
    shadow: softShadow('51 23 43'),
  },
};

export { normalizeThemePreset };

/** Gallery order: formal first, then semi-formal, then playful. */
export const THEME_IDS = Object.keys(THEME_DESIGNS) as ThemePresetName[];

/** Colour tokens per design (kept for older callers). */
export const THEME_PRESETS = Object.fromEntries(
  THEME_IDS.map((id) => [id, THEME_DESIGNS[id].tokens]),
) as Record<ThemePresetName, ThemeTokens>;

export function resolveThemeTokens(config: Pick<ShopConfig, 'themePreset' | 'themeOverrides'>): ThemeTokens {
  return designFor(config).tokens;
}

/** The shop's design, with legacy preset normalization and colour overrides applied. */
export function designFor(config: Pick<ShopConfig, 'themePreset' | 'themeOverrides'>): ThemeDesign {
  const canonical = normalizeThemePreset(config.themePreset as string) ?? 'verbena';
  const base = THEME_DESIGNS[canonical] ?? THEME_DESIGNS.verbena;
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
    '--border-card': `${design.borderWidth}px`,
    '--shadow-warm': design.shadow,
    '--shadow-card': design.shadow,
    '--shadow-btn': design.buttonShadow ?? 'none',
    // Dark designs only take a hint of an item's own colour on big panels, so light text stays readable.
    '--product-tint': isDarkDesign(design) ? '14%' : '100%',
    ...(design.displayWeight ? { '--display-weight': String(design.displayWeight) } : {}),
    ...motionStyle(design.mood),
  } as CSSProperties;
}

/** True when the page background is darker than the text (Noir Velvet). */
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

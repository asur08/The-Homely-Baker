import type { CSSProperties } from 'react';
import type { ShopConfig, ThemePresetName, ThemeTokens } from '@/lib/types';
import { motionStyle } from '@/lib/motion';

export type ThemeMood = 'formal' | 'semi-formal' | 'playful';

/** Typefaces served from the site itself; each maps to a CSS variable set in app/fonts/fonts.css. */
export const THEME_FONTS = {
  cormorant: 'var(--font-cormorant)',
  gloock: 'var(--font-gloock)',
  bodoni: 'var(--font-bodoni)',
  rozha: 'var(--font-rozha)',
  fraunces: 'var(--font-fraunces)',
  dmSerif: 'var(--font-dmserif)',
  youngSerif: 'var(--font-youngserif)',
  playfair: 'var(--font-playfair)',
  instrumentSerif: 'var(--font-instrument-serif)',
  lora: 'var(--font-lora)',
  bricolage: 'var(--font-bricolage)',
  libreBaskerville: 'var(--font-libre-baskerville)',
  plusJakarta: 'var(--font-plus-jakarta)',
  outfit: 'var(--font-outfit)',
  jost: 'var(--font-jost)',
  manrope: 'var(--font-manrope)',
  dmSans: 'var(--font-dm-sans)',
  inter: 'var(--font-inter)',
} as const;
export type ThemeFont = keyof typeof THEME_FONTS;

export interface ThemeDesign {
  id: ThemePresetName;
  name: string;
  mood: ThemeMood;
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
}

const atelierShadow = (rgb: string) =>
  `0 1px 2px rgb(${rgb} / 0.04), 0 14px 32px -18px rgb(${rgb} / 0.16)`;

export const THEME_DESIGNS: Record<ThemePresetName, ThemeDesign> = {
  // ---------------- Formal / Haute Patisserie ----------------
  maison: {
    id: 'maison',
    name: 'Maison Ivory',
    mood: 'formal',
    description: 'Warm alabaster, deep espresso and oxblood with classic Roman proportions.',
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
    radius: { card: 4, tile: 3, modal: 8, button: 3 },
    shadow: atelierShadow('27 22 19'),
  },
  velvet: {
    id: 'velvet',
    name: 'Noir Velvet',
    mood: 'formal',
    description: 'Deep cacao obsidian and burnished brass, crafted for evening patisseries.',
    tokens: {
      primary: '#332620',
      ink: '#F4ECE1',
      cream: '#14100E',
      butter: '#211A16',
      accent: '#D6AE68',
      success: '#7EC297',
    },
    displayFont: 'gloock',
    bodyFont: 'plusJakarta',
    headingFont: 'gloock',
    displayWeight: 400,
    radius: { card: 4, tile: 2, modal: 8, button: 3 },
    shadow: '0 24px 48px -24px rgb(0 0 0 / 0.65)',
  },
  porcelain: {
    id: 'porcelain',
    name: 'Porcelain Bleu',
    mood: 'formal',
    description: 'Fine bone porcelain and Prussian navy with high-contrast copper accents.',
    tokens: {
      primary: '#DCE3E8',
      ink: '#18253D',
      cream: '#F8F7F4',
      butter: '#ECEAE4',
      accent: '#8C3D27',
      success: '#255B48',
    },
    displayFont: 'bodoni',
    bodyFont: 'manrope',
    headingFont: 'bodoni',
    displayWeight: 500,
    radius: { card: 2, tile: 2, modal: 6, button: 2 },
    shadow: atelierShadow('24 37 61'),
  },
  saffron: {
    id: 'saffron',
    name: 'Malabar Gold',
    mood: 'formal',
    description: 'Silk ivory, deep cardamom teal and saffron inspired by old spice ledgers.',
    tokens: {
      primary: '#D8E5DD',
      ink: '#0E3632',
      cream: '#FBF8F0',
      butter: '#F2EBDB',
      accent: '#8C4D0E',
      success: '#245D3D',
    },
    displayFont: 'rozha',
    bodyFont: 'dmSans',
    headingFont: 'manrope',
    displayWeight: 400,
    radius: { card: 6, tile: 4, modal: 10, button: 4 },
    shadow: atelierShadow('14 54 50'),
  },

  // ---------------- Semi-formal / Provenance & Cafe ----------------
  verbena: {
    id: 'verbena',
    name: 'Verbena Linen',
    mood: 'semi-formal',
    description: 'Botanical sage linen and terracotta on warm stone, unhurried and crisp.',
    tokens: {
      primary: '#DDE4D9',
      ink: '#1E2E26',
      cream: '#F6F5F0',
      butter: '#ECEAE1',
      accent: '#8C3B28',
      success: '#295E42',
    },
    displayFont: 'fraunces',
    bodyFont: 'outfit',
    headingFont: 'fraunces',
    displayWeight: 600,
    radius: { card: 8, tile: 6, modal: 12, button: 6 },
    shadow: atelierShadow('30 46 38'),
  },
  monsoon: {
    id: 'monsoon',
    name: 'Backwater Slate',
    mood: 'semi-formal',
    description: 'Sea-salt mist, deep harbour slate and coral clay for coastal bakehouses.',
    tokens: {
      primary: '#D6E2E8',
      ink: '#152E3D',
      cream: '#F5F7F7',
      butter: '#EAECEF',
      accent: '#983828',
      success: '#245D4B',
    },
    displayFont: 'dmSerif',
    bodyFont: 'inter',
    headingFont: 'dmSerif',
    displayWeight: 400,
    radius: { card: 8, tile: 6, modal: 12, button: 6 },
    shadow: atelierShadow('21 46 61'),
  },
  roastery: {
    id: 'roastery',
    name: 'Single Origin',
    mood: 'semi-formal',
    description: 'Roasted espresso, oat parchment and forest moss for coffee & viennoiserie bars.',
    tokens: {
      primary: '#E5D6C3',
      ink: '#2C1C15',
      cream: '#F6EFE6',
      butter: '#ECE1D2',
      accent: '#265344',
      success: '#285E40',
    },
    displayFont: 'youngSerif',
    bodyFont: 'plusJakarta',
    headingFont: 'plusJakarta',
    displayWeight: 400,
    radius: { card: 8, tile: 6, modal: 12, button: 6 },
    shadow: atelierShadow('44 28 21'),
  },
  orchard: {
    id: 'orchard',
    name: 'Fig & Olive',
    mood: 'semi-formal',
    description: 'Cream vellum, charcoal ink and ripe fig accents for orchard tart kitchens.',
    tokens: {
      primary: '#DCE3CE',
      ink: '#23241F',
      cream: '#F8F6EE',
      butter: '#EEEADF',
      accent: '#742D4B',
      success: '#2C5E3B',
    },
    displayFont: 'playfair',
    bodyFont: 'manrope',
    headingFont: 'playfair',
    displayWeight: 600,
    radius: { card: 6, tile: 4, modal: 10, button: 4 },
    shadow: atelierShadow('35 36 31'),
  },

  // ---------------- Playful / Warm Modern Craft ----------------
  terracotta: {
    id: 'terracotta',
    name: 'Kiln & Clay',
    mood: 'playful',
    description: 'Sunlit plaster and kiln terracotta with tall, expressive editorial serifs.',
    tokens: {
      primary: '#EEDACA',
      ink: '#2B1F1B',
      cream: '#FAF4EC',
      butter: '#F2E7DA',
      accent: '#94351F',
      success: '#2B5E41',
    },
    displayFont: 'instrumentSerif',
    bodyFont: 'dmSans',
    headingFont: 'instrumentSerif',
    displayWeight: 400,
    radius: { card: 10, tile: 8, modal: 14, button: 8 },
    shadow: atelierShadow('43 31 27'),
  },
  matcha: {
    id: 'matcha',
    name: 'Kyoto Matcha',
    mood: 'playful',
    description: 'Warm rice paper, sumi ink and ceremonial matcha paired with plum berry.',
    tokens: {
      primary: '#D6E2C8',
      ink: '#1C241E',
      cream: '#F8F8F2',
      butter: '#EDEFE4',
      accent: '#88294B',
      success: '#285C3A',
    },
    displayFont: 'lora',
    bodyFont: 'outfit',
    headingFont: 'lora',
    displayWeight: 600,
    radius: { card: 12, tile: 8, modal: 16, button: 8 },
    shadow: atelierShadow('28 36 30'),
  },
  butter: {
    id: 'butter',
    name: 'Beurre Noisette',
    mood: 'playful',
    description: 'Whipped cream, roasted chestnut and brioche gold with lively modern character.',
    tokens: {
      primary: '#EFE0B8',
      ink: '#2B1E17',
      cream: '#FCF8EE',
      butter: '#F4EBDA',
      accent: '#963022',
      success: '#285C3E',
    },
    displayFont: 'bricolage',
    bodyFont: 'plusJakarta',
    headingFont: 'bricolage',
    displayWeight: 700,
    radius: { card: 12, tile: 8, modal: 16, button: 8 },
    shadow: atelierShadow('43 30 23'),
  },
  rosewater: {
    id: 'rosewater',
    name: 'Damask Rose',
    mood: 'playful',
    description: 'Blush parchment, plum espresso and rosewood for modern celebration cakes.',
    tokens: {
      primary: '#EED5DA',
      ink: '#341B22',
      cream: '#FBF5F4',
      butter: '#F4E8E8',
      accent: '#8C2C49',
      success: '#2B5E42',
    },
    displayFont: 'libreBaskerville',
    bodyFont: 'jost',
    headingFont: 'libreBaskerville',
    displayWeight: 700,
    radius: { card: 12, tile: 8, modal: 16, button: 8 },
    shadow: atelierShadow('52 27 34'),
  },
};

/** Gallery order: formal first, then semi-formal, then warm modern craft. */
/**
 * Designs no longer offered (30 Dec 2026: the dark Noir Velvet). A shop that still has one saved
 * shows the light design named here, and every picker, preview and showcase leaves it out.
 */
export const RETIRED_THEMES: Partial<Record<ThemePresetName, ThemePresetName>> = { velvet: 'maison' };

/** A design bakers can still pick. */
export type PickableThemeName = Exclude<ThemePresetName, 'velvet'>;

/** The design a shop shows: its own, or the replacement for a retired one. */
export function liveThemeId(id: ThemePresetName): PickableThemeName {
  return (RETIRED_THEMES[id] ?? id) as PickableThemeName;
}

/** The designs bakers can pick (retired ones left out). */
export const THEME_IDS = (Object.keys(THEME_DESIGNS) as ThemePresetName[]).filter((id) => !(id in RETIRED_THEMES));

/** Colour tokens per design (kept for older callers). */
export const THEME_PRESETS = Object.fromEntries(
  (Object.keys(THEME_DESIGNS) as ThemePresetName[]).map((id) => [id, THEME_DESIGNS[id].tokens]),
) as Record<ThemePresetName, ThemeTokens>;

export function resolveThemeTokens(config: Pick<ShopConfig, 'themePreset' | 'themeOverrides'>): ThemeTokens {
  return designFor(config).tokens;
}

/** The shop's design, with its own colour overrides applied. Retired ids show their replacement; unknown ids Verbena Linen. */
export function designFor(config: Pick<ShopConfig, 'themePreset' | 'themeOverrides'>): ThemeDesign {
  const base = THEME_DESIGNS[liveThemeId(config.themePreset)] ?? THEME_DESIGNS.verbena;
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

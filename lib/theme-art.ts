import type { ThemePresetName } from '@/lib/types';

/**
 * The drawn "personality" of each shop design: which little bakes and objects float round the
 * hero, what drifts through it (petals, steam, rain...), which ornament sits between sections,
 * and how the drawings are inked. Colours always come from the design's own tokens, so a shop's
 * colour overrides recolour the drawings too.
 */
export type MotifName =
  | 'tieredCake'
  | 'laurel'
  | 'bow'
  | 'sparkle'
  | 'truffle'
  | 'sunburst'
  | 'teacup'
  | 'eclair'
  | 'chinaPlate'
  | 'starAnise'
  | 'cardamom'
  | 'cinnamon'
  | 'paisley'
  | 'sprig'
  | 'loaf'
  | 'wheat'
  | 'boat'
  | 'palm'
  | 'wave'
  | 'coffeeCup'
  | 'bean'
  | 'croissant'
  | 'fig'
  | 'tart'
  | 'sun'
  | 'pot'
  | 'matchaBowl'
  | 'blossom'
  | 'dango'
  | 'butterPat'
  | 'donut'
  | 'brioche'
  | 'rose'
  | 'heart'
  | 'macaron';

/** What drifts through the hero. */
export type ParticleKind =
  | 'gold'
  | 'stars'
  | 'sugar'
  | 'spice'
  | 'leaves'
  | 'rain'
  | 'steam'
  | 'seeds'
  | 'sunbeams'
  | 'blossoms'
  | 'sprinkles'
  | 'petals';

/** The ornament drawn between page sections. */
export type DividerKind =
  | 'swag'
  | 'deco'
  | 'scallop'
  | 'kolam'
  | 'vine'
  | 'wave'
  | 'beans'
  | 'lattice'
  | 'arches'
  | 'brush'
  | 'drip'
  | 'lace';

/** A quiet background pattern behind the hero. */
export type PatternKind = 'damask' | 'rays' | 'tiles' | 'dots' | 'linen' | 'ripple' | 'grid' | 'none';

/** How the drawings are inked: fine engraving, pen-and-wash sketch, or bold cartoon with shine. */
export type LineStyle = 'fine' | 'ink' | 'bold';

export interface ThemeArt {
  /** The first is the big centrepiece; the rest float round the hero. */
  motifs: readonly [MotifName, MotifName, MotifName, MotifName];
  particles: ParticleKind;
  divider: DividerKind;
  pattern: PatternKind;
  line: LineStyle;
  /** How far the floating drawings travel: formal designs drift, playful ones bob and spin. */
  energy: 'calm' | 'lively' | 'bouncy';
}

export const THEME_ART: Record<ThemePresetName, ThemeArt> = {
  maison: {
    motifs: ['tieredCake', 'laurel', 'bow', 'sparkle'],
    particles: 'gold',
    divider: 'swag',
    pattern: 'damask',
    line: 'fine',
    energy: 'calm',
  },
  velvet: {
    motifs: ['truffle', 'sunburst', 'bow', 'sparkle'],
    particles: 'stars',
    divider: 'deco',
    pattern: 'rays',
    line: 'fine',
    energy: 'calm',
  },
  porcelain: {
    motifs: ['teacup', 'chinaPlate', 'eclair', 'sparkle'],
    particles: 'sugar',
    divider: 'scallop',
    pattern: 'tiles',
    line: 'fine',
    energy: 'calm',
  },
  saffron: {
    motifs: ['starAnise', 'cardamom', 'cinnamon', 'paisley'],
    particles: 'spice',
    divider: 'kolam',
    pattern: 'dots',
    line: 'fine',
    energy: 'calm',
  },
  verbena: {
    motifs: ['loaf', 'sprig', 'wheat', 'sprig'],
    particles: 'leaves',
    divider: 'vine',
    pattern: 'linen',
    line: 'ink',
    energy: 'lively',
  },
  monsoon: {
    motifs: ['boat', 'palm', 'wave', 'sparkle'],
    particles: 'rain',
    divider: 'wave',
    pattern: 'ripple',
    line: 'ink',
    energy: 'lively',
  },
  roastery: {
    motifs: ['coffeeCup', 'croissant', 'bean', 'bean'],
    particles: 'steam',
    divider: 'beans',
    pattern: 'grid',
    line: 'ink',
    energy: 'lively',
  },
  orchard: {
    motifs: ['tart', 'fig', 'sprig', 'fig'],
    particles: 'seeds',
    divider: 'lattice',
    pattern: 'linen',
    line: 'ink',
    energy: 'lively',
  },
  terracotta: {
    motifs: ['sun', 'pot', 'loaf', 'sparkle'],
    particles: 'sunbeams',
    divider: 'arches',
    pattern: 'dots',
    line: 'bold',
    energy: 'bouncy',
  },
  matcha: {
    motifs: ['matchaBowl', 'blossom', 'dango', 'blossom'],
    particles: 'blossoms',
    divider: 'brush',
    pattern: 'ripple',
    line: 'bold',
    energy: 'bouncy',
  },
  butter: {
    motifs: ['croissant', 'donut', 'butterPat', 'brioche'],
    particles: 'sprinkles',
    divider: 'drip',
    pattern: 'dots',
    line: 'bold',
    energy: 'bouncy',
  },
  rosewater: {
    motifs: ['tieredCake', 'rose', 'macaron', 'heart'],
    particles: 'petals',
    divider: 'lace',
    pattern: 'damask',
    line: 'bold',
    energy: 'bouncy',
  },
};

/** The art for a design id; unknown ids get Verbena Linen's (the same fallback as designFor). */
export function artFor(id: ThemePresetName | string): ThemeArt {
  return THEME_ART[id as ThemePresetName] ?? THEME_ART.verbena;
}

/** A small seeded random so the particle field is the same on the server and in the browser. */
export function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface Particle {
  /** Left position, % of the stage. */
  x: number;
  /** Start height, % of the stage (used by things that rise or twinkle in place). */
  y: number;
  size: number;
  /** Seconds. */
  duration: number;
  delay: number;
  /** Start rotation, degrees. */
  turn: number;
}

/** A fixed, even-looking spread of particles for a stage. */
export function particleField(count: number, seed = 7): Particle[] {
  const rand = seeded(seed);
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round(((i + rand() * 0.9) / count) * 1000) / 10,
    y: Math.round(rand() * 900) / 10,
    size: Math.round((0.7 + rand() * 0.8) * 100) / 100,
    duration: Math.round((7 + rand() * 7) * 10) / 10,
    delay: -Math.round(rand() * 14 * 10) / 10,
    turn: Math.round(rand() * 360),
  }));
}

/**
 * Timing for the hero cake story (see docs/superpowers/specs/2026-12-28-hero-cake-story-design.md).
 * Progress runs 0 to 1 over the scroll: 0 is the bowl being stirred, 1 the boxed cake.
 */

export type ChapterName = 'pour' | 'bake' | 'ganache' | 'toppings' | 'box';

/** The five back-to-back stretches of the scroll and what the cake does in each. */
export const CHAPTERS: readonly { name: ChapterName; from: number; to: number }[] = [
  { name: 'pour', from: 0, to: 0.2 },
  { name: 'bake', from: 0.2, to: 0.45 },
  { name: 'ganache', from: 0.45, to: 0.7 },
  { name: 'toppings', from: 0.7, to: 0.9 },
  { name: 'box', from: 0.9, to: 1 },
];

/**
 * Where each of the ticket's five beads (New, Confirmed, Baking, Ready, Handed over) lights up:
 * confirmed once the batter is in the tin, baking once the tin is in the oven, ready once the
 * ganache is on, handed over once the box is shut.
 */
export const BEAD_AT = [0, 0.12, 0.3, 0.6, 0.95] as const;

export type Lit = 1 | 2 | 3 | 4 | 5;

/** How many beads are lit at this point of the scroll (always at least the first). */
export function beadsLit(progress: number): Lit {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  return BEAD_AT.filter((at) => at <= p).length as Lit;
}

import type { ThemeMood } from '@/lib/themes';

/**
 * How a shop design moves: taps, "added" bounces, sheets and page changes.
 * Formal designs stay calm (short, no overshoot); playful ones bounce. All motion is CSS
 * (app/globals.css) that reads these variables, so it costs no extra download.
 */
export interface MotionFeel {
  /** How far a button shrinks while pressed (1 = not at all). */
  press: number;
  /** Base length of a move, in milliseconds. */
  durationMs: number;
  /** Easing for things arriving (sheets, pages, photos). */
  ease: string;
  /** Easing for the "added" bounce; values over 1 overshoot, which reads as a bounce. */
  popEase: string;
  /** How big the "added" bounce starts. */
  popScale: number;
  /** How far (px) pages and steps drift in from. */
  risePx: number;
}

const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const MOTION_FEELS: Record<ThemeMood, MotionFeel> = {
  formal: { press: 0.985, durationMs: 220, ease: EASE_OUT, popEase: EASE_OUT, popScale: 1.06, risePx: 6 },
  'semi-formal': {
    press: 0.97,
    durationMs: 260,
    ease: EASE_OUT,
    popEase: 'cubic-bezier(0.34, 1.35, 0.64, 1)',
    popScale: 1.12,
    risePx: 10,
  },
  playful: {
    press: 0.94,
    durationMs: 300,
    ease: 'cubic-bezier(0.2, 0.9, 0.3, 1.1)',
    popEase: 'cubic-bezier(0.34, 1.8, 0.64, 1)',
    popScale: 1.2,
    risePx: 14,
  },
};

/** CSS variables for a design's motion; themeStyle() adds them to the shop's wrapper. */
export function motionStyle(mood: ThemeMood): Record<string, string> {
  const feel = MOTION_FEELS[mood] ?? MOTION_FEELS['semi-formal'];
  return {
    '--motion-press': String(feel.press),
    '--motion-dur': `${feel.durationMs}ms`,
    '--motion-ease': feel.ease,
    '--motion-pop-ease': feel.popEase,
    '--motion-pop-scale': String(feel.popScale),
    '--motion-rise': `${feel.risePx}px`,
  };
}

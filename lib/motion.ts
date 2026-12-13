import type { ThemeMood } from '@/lib/themes';

/**
 * How a shop design moves: tactile press feedback, "added" settle, sheets and page changes.
 * Formal designs stay calm (short, no overshoot); playful ones snap and bounce with real spring overshoot.
 */
export interface MotionFeel {
  /** Scale factor while pointer is pressed down (0.93-0.985). */
  press: number;
  /** Base transition duration, in milliseconds. */
  durationMs: number;
  /** Strong ease-out curve for arriving UI surfaces. */
  ease: string;
  /** Overshoot curve for confirmation pops (calm ease-out for formal, lively spring for playful). */
  popEase: string;
  /** Peak scale for the "added" confirmation pulse. */
  popScale: number;
  /** Vertical drift distance (px) for gentle arrivals. */
  risePx: number;
}

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

export const MOTION_FEELS: Record<ThemeMood, MotionFeel> = {
  formal: {
    press: 0.985,
    durationMs: 210,
    ease: EASE_OUT,
    popEase: EASE_OUT,
    popScale: 1.05,
    risePx: 6,
  },
  'semi-formal': {
    press: 0.965,
    durationMs: 240,
    ease: EASE_OUT,
    popEase: 'cubic-bezier(0.34, 1.38, 0.64, 1)',
    popScale: 1.12,
    risePx: 10,
  },
  playful: {
    press: 0.93,
    durationMs: 280,
    ease: 'cubic-bezier(0.2, 0.9, 0.3, 1.08)',
    popEase: 'cubic-bezier(0.34, 1.75, 0.64, 1)',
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

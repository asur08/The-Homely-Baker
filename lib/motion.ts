import type { ThemeMood } from '@/lib/themes';

/**
 * How a shop design moves: tactile press feedback, "added" settle, sheets and page changes.
 * Calibrated to Emil Kowalski's design-engineering timing (<300ms UI) and Apple's critically
 * damped ease-out curves, while keeping distinct restraint between formal and warm-craft moods.
 */
export interface MotionFeel {
  /** Scale factor while pointer is pressed down (subtle 0.96-0.985). */
  press: number;
  /** Base transition duration, in milliseconds. */
  durationMs: number;
  /** Strong ease-out curve for arriving UI surfaces. */
  ease: string;
  /** Subtle overshoot curve for confirmation pops (capped to avoid cartoonish bounce). */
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
    durationMs: 200,
    ease: EASE_OUT,
    popEase: EASE_OUT,
    popScale: 1.04,
    risePx: 6,
  },
  'semi-formal': {
    press: 0.97,
    durationMs: 230,
    ease: EASE_OUT,
    popEase: 'cubic-bezier(0.34, 1.24, 0.64, 1)',
    popScale: 1.07,
    risePx: 8,
  },
  playful: {
    press: 0.96,
    durationMs: 260,
    ease: EASE_OUT,
    popEase: 'cubic-bezier(0.34, 1.32, 0.64, 1)',
    popScale: 1.09,
    risePx: 10,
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

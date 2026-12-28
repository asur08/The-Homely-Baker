import type { CSSProperties } from 'react';

type Bit = {
  /** Where it sits in the band, as left/top percentages. */
  x: number;
  y: number;
  /** How far it travels while the band crosses the screen, in px. Bigger = feels closer. Negative drifts down. */
  speed: number;
  /** A sprinkle (a little rod, `color` names a bk token), or a soft flour dot when left out. */
  color?: string;
  turn?: number;
  size?: number;
};

/** One fixed scatter, reused in every band so the server and browser always draw the same thing. */
const BITS: Bit[] = [
  // Sprinkles keep to the outer edges, so they never sit on top of words.
  { x: 2, y: 10, speed: 150, color: 'a', turn: 160 },
  { x: 6, y: 46, speed: 230, color: 'b', turn: -220, size: 1.2 },
  { x: 3, y: 80, speed: 110, color: 'c', turn: 140 },
  { x: 9, y: 28, speed: 70 },
  { x: 8, y: 66, speed: 180, color: 'a', turn: -120, size: 0.85 },
  { x: 94, y: 16, speed: 240, color: 'c', turn: 200, size: 1.15 },
  { x: 97, y: 52, speed: 120, color: 'a', turn: -180 },
  { x: 91, y: 38, speed: 60 },
  { x: 95, y: 86, speed: 190, color: 'b', turn: -150 },
  { x: 90, y: 70, speed: 150, color: 'c', turn: 120, size: 0.9 },
  // A few soft flour dots across the middle, faint enough to read through.
  { x: 30, y: 6, speed: 90, size: 0.8 },
  { x: 52, y: 94, speed: 140, size: 1.2 },
  { x: 70, y: 4, speed: 200 },
  { x: 44, y: 3, speed: 60, size: 0.7 },
];

/**
 * Sprinkles and flour that drift past at different speeds as a coloured band scrolls by, so the band
 * feels like it has depth. Pure CSS (scroll-driven animation, `.bk-drift`): no script, nothing runs while
 * the page is still, and with reduced motion (or a browser without scroll animations) the bits just sit
 * still. `colors` are three bk colour names for the sprinkles; `flour` is the colour of the soft dots.
 * Fewer bits on phones, to stay light on cheap ones.
 */
export function Drift({
  colors,
  flour = '#fff',
  className = '',
}: {
  colors: [string, string, string];
  flour?: string;
  className?: string;
}) {
  const pick = { a: colors[0], b: colors[1], c: colors[2] } as Record<string, string>;
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-0 bk-clip ${className}`}>
      {BITS.map((b, i) => {
        const s = b.size ?? 1;
        const rod = b.color !== undefined;
        return (
          <span
            key={i}
            className={`bk-drift absolute ${i % 2 ? 'max-sm:hidden' : ''}`}
            style={
              {
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: rod ? 7 * s : 12 * s,
                height: rod ? 20 * s : 12 * s,
                borderRadius: rod ? 4 : '50%',
                background: rod ? `var(--color-bk-${pick[b.color!]})` : flour,
                opacity: rod ? 1 : 0.4,
                '--bk-speed': `${b.speed}px`,
                '--bk-turn': `${b.turn ?? 0}deg`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

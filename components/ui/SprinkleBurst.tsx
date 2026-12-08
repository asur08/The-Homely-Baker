import type { CSSProperties } from 'react';

const COLOURS = ['bg-accent', 'bg-primary', 'bg-butter', 'bg-success', 'bg-ink/70'] as const;
const COUNT = 18;

// Fixed positions (no randomness) so every burst looks the same and renders identically.
const SPRINKLES = Array.from({ length: COUNT }, (_, i) => {
  const angle = (i / COUNT) * Math.PI * 2;
  const distance = 70 + (i % 3) * 26;
  return {
    dx: Math.round(Math.cos(angle) * distance),
    dy: Math.round(Math.sin(angle) * distance * 0.75) - 18,
    rotate: (i * 47) % 360,
    delay: (i % 4) * 30,
    colour: COLOURS[i % COLOURS.length],
    round: i % 5 === 0,
  };
});

/**
 * One-shot decorative sprinkle burst (CSS only). Hidden for people who prefer reduced motion.
 */
export function SprinkleBurst({ className = '' }: { className?: string }) {
  return (
    <div
      data-testid="sprinkle-burst"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-visible motion-reduce:hidden ${className}`}
    >
      {SPRINKLES.map((s, i) => (
        <span
          key={i}
          style={
            {
              '--dx': `${s.dx}px`,
              '--dy': `${s.dy}px`,
              '--r': `${s.rotate}deg`,
              '--delay': `${s.delay}ms`,
            } as CSSProperties
          }
          className={`animate-sprinkle-burst absolute top-1/2 left-1/2 ${s.colour} ${
            s.round ? 'h-2 w-2 rounded-full' : 'h-1.5 w-3.5 rounded-full'
          } ring-1 ring-ink/10`}
        />
      ))}
    </div>
  );
}

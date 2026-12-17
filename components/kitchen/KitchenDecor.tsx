import type { CSSProperties, ReactNode } from 'react';
import { Croissant, Donut, Macaron } from '@/components/landing/Bakes';
import { Cupcake } from '@/components/landing/Decor';

/**
 * Small decorations for the kitchen, drawn in the landing page's style (see DESIGN.md, "Kitchen").
 * All are hidden from screen readers. With reduced motion nothing floats or bursts.
 */

/** A drawing that bobs gently in place. */
export function Floating({
  children,
  className = '',
  tilt = -6,
  dur = 4.2,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  tilt?: number;
  dur?: number;
  delay?: number;
}) {
  return (
    <div
      aria-hidden="true"
      className={`k-float pointer-events-none ${className}`}
      style={{ '--k-tilt': `${tilt}deg`, '--k-dur': `${dur}s`, '--k-delay': `${delay}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}

const BURST_COLOURS = ['#F4A6B8', '#F6D58E', '#8FC7B0', '#9DB7E8', '#C8323C', '#FFFFFF'];

/** Sugar sprinkles that spray out of the middle of their box once (a finished order). */
export function SprinkleBurst() {
  return (
    <span aria-hidden="true" className="k-burst">
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          style={
            {
              background: BURST_COLOURS[i % BURST_COLOURS.length],
              boxShadow: i % 6 === 5 ? '0 0 0 1.5px rgb(59 34 24 / 0.25)' : undefined,
              '--r': `${i * 15 + (i % 3) * 6}deg`,
              '--d': `${-90 - (i % 4) * 34}px`,
              '--w': `${(i % 5) * 0.03}s`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

const ART = {
  cupcake: <Cupcake className="h-24 w-24" />,
  donut: <Donut className="h-20 w-20" />,
  croissant: <Croissant className="h-20 w-20" />,
  macaron: <Macaron className="h-20 w-20" />,
} as const;

/** A friendly empty box: a bobbing drawing above a short line that says what will appear here. */
export function KitchenEmpty({
  art = 'cupcake',
  children,
}: {
  art?: keyof typeof ART;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-cream/60 px-6 py-9 text-center text-[0.95rem] leading-relaxed text-ink/80">
      <Floating tilt={-4}>{ART[art]}</Floating>
      <div className="max-w-sm">{children}</div>
    </div>
  );
}

/** Scalloped frosting edge along the bottom of a chocolate band. */
export function Scallops({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 240 12" preserveAspectRatio="none" className={`block h-3 w-full ${className}`}>
      <path
        d="M0 0 H240 V2 Q235 12 230 2 Q225 12 220 2 Q215 12 210 2 Q205 12 200 2 Q195 12 190 2 Q185 12 180 2 Q175 12 170 2 Q165 12 160 2 Q155 12 150 2 Q145 12 140 2 Q135 12 130 2 Q125 12 120 2 Q115 12 110 2 Q105 12 100 2 Q95 12 90 2 Q85 12 80 2 Q75 12 70 2 Q65 12 60 2 Q55 12 50 2 Q45 12 40 2 Q35 12 30 2 Q25 12 20 2 Q15 12 10 2 Q5 12 0 2 Z"
        fill="var(--c-ink)"
      />
    </svg>
  );
}

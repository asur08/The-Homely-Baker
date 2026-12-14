import type { CSSProperties, ReactNode } from 'react';

type Sprinkle = { left: string; color: string; round?: boolean; long?: boolean; dur: number; delay: number };

const SPRINKLES: Sprinkle[] = [
  { left: '6%', color: 'pink', long: true, dur: 9, delay: -1 },
  { left: '14%', color: 'honey', dur: 11, delay: -6 },
  { left: '23%', color: 'pistachio', round: true, dur: 10, delay: -3 },
  { left: '34%', color: 'cherry', long: true, dur: 12, delay: -8 },
  { left: '44%', color: 'sky', dur: 9.5, delay: -4.5 },
  { left: '53%', color: 'pink', round: true, dur: 13, delay: -10 },
  { left: '62%', color: 'honey', long: true, dur: 10.5, delay: -2 },
  { left: '71%', color: 'pistachio', dur: 11.5, delay: -7 },
  { left: '80%', color: 'cherry', round: true, dur: 9, delay: -5 },
  { left: '88%', color: 'sky', long: true, dur: 12.5, delay: -9 },
  { left: '95%', color: 'pink', dur: 10, delay: -0.5 },
];

/** Sugar sprinkles drifting down behind the first screen. Hidden when motion is reduced. */
export function Sprinkles() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {SPRINKLES.map((s) => (
        <span
          key={s.left}
          className="bk-sprinkle absolute top-0"
          style={
            {
              left: s.left,
              width: s.round ? 8 : 6,
              height: s.round ? 8 : s.long ? 18 : 16,
              borderRadius: s.round ? '50%' : 3,
              background: `var(--color-bk-${s.color})`,
              '--bk-dur': `${s.dur}s`,
              '--bk-delay': `${s.delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** A wavy, frosting-like edge between two coloured bands. It swells into place as it scrolls into view. */
export function Wave({ from, to }: { from: string; to: string }) {
  return (
    <div aria-hidden="true" className="relative z-[1] leading-[0]" style={{ background: `var(--color-bk-${from})` }}>
      <svg viewBox="0 0 1200 50" preserveAspectRatio="none" className="bk-wave block h-10 w-full">
        <path
          d="M0 50 L0 25 Q30 0 60 25 T120 25 T180 25 T240 25 T300 25 T360 25 T420 25 T480 25 T540 25 T600 25 T660 25 T720 25 T780 25 T840 25 T900 25 T960 25 T1020 25 T1080 25 T1140 25 T1200 25 L1200 50 Z"
          style={{ fill: `var(--color-bk-${to})` }}
        />
      </svg>
    </div>
  );
}

/** A smiling cupcake, used beside "how it works" and on the closing card. */
export function Cupcake({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) {
  const line = onDark ? 'var(--color-bk-sugar)' : 'var(--color-bk-ink)';
  return (
    <svg
      viewBox="0 0 120 130"
      aria-hidden="true"
      className={`bk-wiggle flex-none origin-bottom ${className}`}
    >
      <path
        d="M22 70 L98 70 L88 122 L32 122 Z"
        fill={onDark ? 'var(--color-bk-honey)' : 'var(--color-bk-sky)'}
        stroke={line}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {!onDark && <path d="M40 72 L44 120 M60 72 L60 120 M80 72 L76 120" stroke={line} strokeWidth="2" opacity=".35" />}
      <path
        d="M14 74 C2 58 20 40 34 46 C32 26 58 16 66 32 C76 16 106 26 98 48 C116 50 118 74 104 76 Z"
        fill="var(--color-bk-pink)"
        stroke={line}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {!onDark && <path d="M62 12 Q66 4 74 2" fill="none" stroke={line} strokeWidth="2.5" strokeLinecap="round" />}
      <circle cx="62" cy="18" r="8" fill="var(--color-bk-cherry)" stroke={line} strokeWidth="2.5" />
      <circle cx="48" cy="92" r="4.5" fill="#2A160F" />
      <circle cx="72" cy="92" r="4.5" fill="#2A160F" />
      <ellipse cx="40" cy="101" rx="5" ry="3" fill="var(--color-bk-pink)" />
      <ellipse cx="80" cy="101" rx="5" ry="3" fill="var(--color-bk-pink)" />
      <path d="M54 101 Q60 107 66 101" fill="none" stroke="#2A160F" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** A handwritten little label above a section title. */
export function Eyebrow({ children, className = 'text-bk-terra' }: { children: ReactNode; className?: string }) {
  return <p className={`font-hand text-[1.75rem] leading-none font-semibold ${className}`}>{children}</p>;
}

export const sectionTitle =
  'bk-soft font-bake text-[clamp(2.1rem,4vw,3.25rem)] leading-[1.08] font-bold tracking-[-0.01em] text-bk-ink';

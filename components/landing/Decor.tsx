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

/** A smiling cupcake, used beside "how it works" and on the closing card. Cel-shaded, with a three-tier swirl. */
export function Cupcake({ onDark = false, className = '' }: { onDark?: boolean; className?: string }) {
  const line = onDark ? 'var(--color-bk-sugar)' : 'var(--color-bk-ink)';
  const cup = onDark ? 'var(--color-bk-honey)' : 'var(--color-bk-sky)';
  const cupShade = onDark ? '#D9AE55' : '#7C99D1';
  const frostShade = '#DD7C95';
  return (
    <svg viewBox="0 0 120 130" aria-hidden="true" className={`bk-wiggle flex-none origin-bottom overflow-visible ${className}`}>
      {!onDark && <ellipse cx="60" cy="124" rx="38" ry="4.5" fill={line} opacity="0.14" />}
      {/* Fluted paper cup: pleats, a shaded right side and a curved base */}
      <path d="M20 70 L100 70 L89 118 Q60 126 31 118 Z" fill={cup} stroke={line} strokeWidth="3" strokeLinejoin="round" />
      <path d="M80 71 L99 71 L89 117 Q84 119 76 120 Z" fill={cupShade} />
      <path d="M32 72 L38 120 M46 72 L49 122 M60 72 L60 123 M74 72 L71 122 M88 72 L82 120" stroke={cupShade} strokeWidth="2.5" />
      <path d="M26 74 L33 114" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      <path d="M20 70 L100 70 L89 118 Q60 126 31 118 Z" fill="none" stroke={line} strokeWidth="3" strokeLinejoin="round" />
      {/* Swirl: three tiers of frosting, each with a shadow underneath and a shine on top */}
      <path d="M12 72 C4 60 16 50 30 52 C38 44 82 44 90 52 C104 50 116 60 108 72 C100 80 20 80 12 72 Z" fill="var(--color-bk-pink)" stroke={line} strokeWidth="3" strokeLinejoin="round" />
      <path d="M16 72 C34 79 86 79 104 72 C100 76 84 78 60 78 C36 78 20 76 16 72 Z" fill={frostShade} />
      <path d="M24 50 C20 38 34 32 44 36 C52 30 72 30 78 36 C90 32 100 40 94 52 C86 58 32 58 24 50 Z" fill="var(--color-bk-pink)" stroke={line} strokeWidth="3" strokeLinejoin="round" />
      <path d="M28 52 C44 57 76 57 91 52 C86 55 76 57 60 57 C44 57 34 55 28 52 Z" fill={frostShade} />
      <path d="M38 32 C36 20 48 14 58 16 C62 8 72 8 74 14 C84 16 86 28 80 34 C70 40 46 40 38 32 Z" fill="var(--color-bk-pink)" stroke={line} strokeWidth="3" strokeLinejoin="round" />
      <path d="M20 62 Q26 56 36 56 M32 42 Q38 37 46 38 M44 24 Q48 19 55 20" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      {/* Sprinkles */}
      <rect x="70" y="60" width="9" height="3.5" rx="1.75" fill="var(--color-bk-honey)" transform="rotate(-30 74 62)" />
      <rect x="44" y="64" width="9" height="3.5" rx="1.75" fill="var(--color-bk-pistachio)" transform="rotate(20 48 66)" />
      <rect x="62" y="44" width="9" height="3.5" rx="1.75" fill={onDark ? '#fff' : 'var(--color-bk-sky)'} transform="rotate(50 66 46)" />
      <rect x="84" y="62" width="8" height="3.5" rx="1.75" fill="#fff" transform="rotate(10 88 64)" />
      {/* Cherry with its stem and a shine */}
      <path d="M62 8 Q66 1 75 0" fill="none" stroke={onDark ? line : '#5B7F3A'} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="61" cy="14" r="8" fill="var(--color-bk-cherry)" stroke={line} strokeWidth="2.5" />
      <path d="M58 21 A7.5 7.5 0 0 0 68 13 A9 9 0 0 1 58 21 Z" fill="#8E1F2A" />
      <ellipse cx="58" cy="11" rx="2.4" ry="1.6" fill="#fff" transform="rotate(-35 58 11)" />
      {/* Face: eyes with a sparkle, rosy cheeks and a smile */}
      <circle cx="47" cy="94" r="4.8" fill="#2A160F" />
      <circle cx="73" cy="94" r="4.8" fill="#2A160F" />
      <circle cx="48.6" cy="92.2" r="1.7" fill="#fff" />
      <circle cx="74.6" cy="92.2" r="1.7" fill="#fff" />
      <ellipse cx="38" cy="103" rx="5.5" ry="3.2" fill="var(--color-bk-pink)" opacity="0.9" />
      <ellipse cx="82" cy="103" rx="5.5" ry="3.2" fill="var(--color-bk-pink)" opacity="0.9" />
      <path d="M53 102 Q60 109 67 102" fill="none" stroke="#2A160F" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

/** A handwritten little label above a section title. */
export function Eyebrow({ children, className = 'text-bk-terra' }: { children: ReactNode; className?: string }) {
  return <p className={`font-hand text-[1.75rem] leading-none font-semibold ${className}`}>{children}</p>;
}

export const sectionTitle =
  'bk-soft font-bake text-[clamp(2.1rem,4vw,3.25rem)] leading-[1.1] font-bold tracking-[-0.01em] text-bk-ink';

/** A soft white card with big round corners, the way the landing page holds things. */
export const warmCard = 'rounded-[32px] bg-white p-6 shadow-[0_22px_44px_-26px_rgba(59,34,24,0.45)] sm:p-8';

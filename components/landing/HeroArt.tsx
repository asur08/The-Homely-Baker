import type { CSSProperties } from 'react';
import { HeroCake } from '@/components/landing/HeroCake';

const ink = 'var(--color-bk-ink)';

// Chocolate chips: [x, y, size]
const CHIPS: [number, number, number][] = [
  [32, 36, 5.5], [56, 50, 6], [70, 70, 5], [30, 66, 4.5], [50, 74, 5], [58, 26, 4],
];

/**
 * The first-screen drawing: a frosted cake on a stand with a candle, a glass of chai and a cookie,
 * while a new order pops up. No faces on these bakes (only the cupcakes further down smile).
 */
export function HeroArt() {
  return (
    <div
      role="img"
      aria-label="A pink-frosted cake on a cake stand with a lit candle, a glass of chai and a cookie, while a new order pops up: chocolate truffle, 1 kg, Saturday 4 to 6 PM, pickup, with Happy Birthday Ammu on the cake."
      className="relative flex min-h-[470px] items-center justify-center"
    >
      <div aria-hidden="true" className="bk-glow absolute top-4 aspect-square w-[440px] max-w-[96%] rounded-full" />

      <HeroCake />

      {/* Cutting-chai glass with rising steam */}
      <svg viewBox="0 0 100 150" aria-hidden="true" className="absolute bottom-[18px] left-[2%] w-[92px] overflow-visible">
        {[40, 55, 70].map((x, i) => (
          <path
            key={x}
            className="bk-steam"
            style={{ '--bk-delay': `${i}s` } as CSSProperties}
            d={`M${x} 40 C${x - 8} 30 ${x + 8} 22 ${x} 10`}
            fill="none"
            stroke="#B89A8C"
            strokeWidth="4"
            strokeLinecap="round"
          />
        ))}
        <ellipse cx="55" cy="146" rx="34" ry="4" fill={ink} opacity="0.12" />
        <path d="M20 50 L90 50 L82 140 Q55 147 28 140 Z" fill="#F6EEE6" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M24 72 L86 72 L81.5 136 Q55 142 28.5 136 Z" fill="#C98B4E" />
        <path d="M68 72 L86 72 L81.5 136 Q75 138 66 139 Z" fill="#A86A34" />
        <ellipse cx="55" cy="72" rx="31" ry="5" fill="#F2DDBF" />
        <path d="M38 52 L41 138 M55 52 L55 142 M72 52 L69 138" stroke="#fff" strokeWidth="2" opacity="0.45" />
        <path d="M27 58 L33 128" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
        <ellipse cx="55" cy="50" rx="35" ry="5.5" fill="#FBF7F2" stroke={ink} strokeWidth="3" />
      </svg>

      {/* Bitten chocolate-chip cookie, bobbing */}
      <svg viewBox="0 0 100 100" aria-hidden="true" className="bk-bob absolute right-[4%] bottom-10 w-[86px] overflow-visible">
        <mask id="bk-cookie-bite">
          <rect width="100" height="100" fill="#fff" />
          <circle cx="88" cy="22" r="13" fill="#000" />
          <circle cx="96" cy="40" r="11" fill="#000" />
        </mask>
        <clipPath id="bk-cookie-disc">
          <circle cx="50" cy="50" r="43.5" />
        </clipPath>
        <g mask="url(#bk-cookie-bite)">
          <circle cx="50" cy="50" r="42" fill="#C98A3E" stroke={ink} strokeWidth="3" />
          <circle cx="47" cy="46" r="35" fill="#E7AE62" />
          <path d="M22 40 Q28 30 38 26" fill="none" stroke="#F6D29A" strokeWidth="4" strokeLinecap="round" />
          <path d="M60 58 L66 54 M34 64 L40 66 M56 30 L60 36" stroke="#B57A32" strokeWidth="2" strokeLinecap="round" />
          {CHIPS.map(([x, y, r]) => (
            <g key={`${x}-${y}`}>
              <path d={`M${x - r} ${y + r * 0.6} Q${x - r} ${y - r} ${x} ${y - r} Q${x + r} ${y - r * 0.8} ${x + r} ${y + r * 0.5} Q${x} ${y + r * 1.1} ${x - r} ${y + r * 0.6} Z`} fill="#4A2A1F" />
              <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#7A4E3A" />
            </g>
          ))}
        </g>
        <g clipPath="url(#bk-cookie-disc)" mask="url(#bk-cookie-bite)" fill="none" stroke={ink} strokeWidth="6">
          <circle cx="88" cy="22" r="13" />
          <circle cx="96" cy="40" r="11" />
        </g>
        <circle cx="76" cy="12" r="2.5" fill="#C98A3E" />
        <circle cx="84" cy="6" r="1.8" fill="#C98A3E" />
      </svg>

      {/* The new order, popping up */}
      <div
        aria-hidden="true"
        className="bk-pop absolute top-1.5 right-0 w-[230px] rounded-[18px] border-[2.5px] border-bk-ink bg-white px-4 py-3.5 text-left shadow-[0_6px_0_var(--color-bk-ink)]"
      >
        <div className="flex items-center justify-between text-sm font-extrabold">
          <span>New order</span>
          <span className="font-hand text-xl text-bk-terra">just now!</span>
        </div>
        <p className="mt-2 text-[15px] font-bold">Chocolate truffle · 1 kg</p>
        <p className="mt-0.5 text-sm text-bk-cocoa">Sat, 4 to 6 PM · Pickup</p>
        <p className="mt-1.5 font-hand text-[22px] text-bk-ink">&ldquo;Happy Birthday Ammu&rdquo;</p>
      </div>
    </div>
  );
}

import type { CSSProperties } from 'react';

const ink = 'var(--color-bk-ink)';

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
      <div aria-hidden="true" className="absolute top-7 aspect-square w-[420px] max-w-[92%] rounded-full bg-bk-peach" />

      <svg viewBox="0 0 420 380" aria-hidden="true" className="relative w-full max-w-[440px] overflow-visible">
        <ellipse cx="210" cy="320" rx="170" ry="20" fill="#fff" stroke={ink} strokeWidth="3" />
        <path d="M188 334 L180 362 L240 362 L232 334 Z" fill="#fff" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="210" cy="364" rx="58" ry="9" fill="#fff" stroke={ink} strokeWidth="3" />
        <rect x="88" y="186" width="244" height="128" rx="12" fill="#7B3F26" stroke={ink} strokeWidth="3" />
        <rect x="91" y="240" width="238" height="14" fill="#FCE6CF" />
        <rect x="91" y="280" width="238" height="12" fill="#FCE6CF" />
        <path
          d="M86 198 C86 166 334 166 334 198 L334 212 C334 224 318 224 318 212 C318 236 296 236 296 214 C296 224 276 224 276 212 C276 244 250 244 250 214 C250 224 228 224 228 212 C228 232 206 232 206 214 C206 224 186 224 186 212 C186 240 160 240 160 214 C160 224 140 224 140 212 C140 230 116 230 116 212 C116 224 86 224 86 212 Z"
          fill="var(--color-bk-pink)"
          stroke={ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="210" cy="186" rx="112" ry="14" fill="#F8C6D1" />
        <rect x="124" y="180" width="12" height="4" rx="2" fill="var(--color-bk-honey)" transform="rotate(-25 130 182)" />
        <rect x="250" y="178" width="12" height="4" rx="2" fill="var(--color-bk-pistachio)" transform="rotate(30 256 180)" />
        <rect x="282" y="188" width="12" height="4" rx="2" fill="var(--color-bk-sky)" transform="rotate(-10 288 190)" />
        <rect x="160" y="190" width="12" height="4" rx="2" fill="#fff" transform="rotate(45 166 192)" />
        <circle cx="150" cy="176" r="10" fill="var(--color-bk-cherry)" stroke={ink} strokeWidth="2.5" />
        <circle cx="272" cy="176" r="10" fill="var(--color-bk-cherry)" stroke={ink} strokeWidth="2.5" />
        <rect x="204" y="118" width="12" height="56" rx="3" fill="var(--color-bk-sugar)" stroke={ink} strokeWidth="2.5" />
        <path d="M205 132 L215 126 M205 146 L215 140 M205 160 L215 154" stroke="var(--color-bk-pink)" strokeWidth="3" />
        <path
          className="bk-flame"
          d="M210 80 C223 96 221 110 210 112 C199 110 197 96 210 80 Z"
          fill="#F6B53B"
          stroke={ink}
          strokeWidth="2"
        />
      </svg>

      {/* Chai glass with rising steam */}
      <svg viewBox="0 0 100 150" aria-hidden="true" className="absolute bottom-[18px] left-[2%] w-[92px] overflow-visible">
        {[38, 54, 70].map((x, i) => (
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
        <path d="M22 52 L88 52 L80 142 L30 142 Z" fill="#E9D9C9" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M25 70 L85 70 L80 140 L30 140 Z" fill="#C98B4E" />
        <path d="M25 70 L85 70 L84 80 L26 80 Z" fill="#F2DDBF" />
      </svg>

      {/* Bitten cookie, bobbing */}
      <svg viewBox="0 0 100 100" aria-hidden="true" className="bk-bob absolute right-[4%] bottom-10 w-[86px] overflow-visible">
        <mask id="bk-cookie-bite">
          <rect width="100" height="100" fill="#fff" />
          <circle cx="88" cy="22" r="13" fill="#000" />
          <circle cx="96" cy="40" r="11" fill="#000" />
        </mask>
        <g mask="url(#bk-cookie-bite)">
          <circle cx="50" cy="50" r="42" fill="#E0A458" stroke={ink} strokeWidth="3" />
          <circle cx="30" cy="34" r="5" fill="#8A5530" />
          <circle cx="72" cy="70" r="5" fill="#8A5530" />
          <circle cx="26" cy="66" r="4" fill="#8A5530" />
          <circle cx="46" cy="48" r="5" fill="#4A2A1F" />
          <circle cx="58" cy="30" r="4" fill="#4A2A1F" />
          <circle cx="50" cy="72" r="4.5" fill="#4A2A1F" />
        </g>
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

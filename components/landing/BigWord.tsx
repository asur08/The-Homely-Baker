import type { CSSProperties } from 'react';

/** A glossy cherry with its stem, standing in for the full stop after the big word. */
function Cherry() {
  return (
    <svg viewBox="0 0 60 80" aria-hidden="true" className="bk-cherry-dot ml-[0.02em] inline-block h-[0.42em] w-[0.32em] overflow-visible">
      <path d="M30 34 C31 20 38 8 52 2" fill="none" stroke="var(--color-bk-ink)" strokeWidth="5" strokeLinecap="round" />
      <path d="M44 6 C50 2 58 4 58 10 C52 12 46 10 44 6 Z" fill="#5B7F3A" stroke="var(--color-bk-ink)" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="30" cy="54" r="22" fill="var(--color-bk-cherry)" stroke="var(--color-bk-ink)" strokeWidth="5" />
      <path d="M16 64 A20 20 0 0 0 48 62 A24 24 0 0 1 16 64 Z" fill="#8E1F2A" />
      <ellipse cx="22" cy="46" rx="6" ry="4" fill="#fff" transform="rotate(-35 22 46)" />
    </svg>
  );
}

/**
 * The giant word on the first screen: "Baked" in pink frosting letters with sugar sprinkles and a
 * chocolate outline, ending in a cherry for a full stop. It stretches the width of the page, and the
 * hero phone stands in front of its foot. On load the letters drop in one by one like dough on a tray;
 * as the page scrolls away it sinks a little slower than everything else. With reduced motion it simply
 * stands still. Decoration only: the real headline (h1) comes right after it.
 */
export function BigWord({ className = '' }: { className?: string }) {
  const letters = 'Baked'.split('');
  return (
    <p aria-hidden="true" className={`bk-bigword pointer-events-none select-none ${className}`}>
      <span className="bk-bigword-inner bk-soft-xl block font-bake leading-[0.82] font-[800] tracking-[-0.045em] whitespace-nowrap">
        {letters.map((ch, i) => (
          <span key={i} className="bk-letter relative inline-block" style={{ '--bk-i': i } as CSSProperties}>
            {/* Two layers: a chocolate outline-and-ledge copy behind, and the clean frosting face on top
                (a stroke on the face itself would trace the font's inner overlaps). */}
            <span className="bk-letter-back absolute inset-0">{ch}</span>
            <span className="bk-letter-face relative">{ch}</span>
          </span>
        ))}
        <span className="bk-letter inline-block" style={{ '--bk-i': letters.length } as CSSProperties}>
          <Cherry />
        </span>
      </span>
    </p>
  );
}

import Link from 'next/link';
import { THEME_DESIGNS, THEME_FONTS, THEME_IDS } from '@/lib/themes';

/** White or near-black, whichever reads better on a design's accent colour. */
function textOn(hex: string): string {
  const lin = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.05 ? '#ffffff' : '#141414';
}

/** The yellow triplicate: all twelve shop designs, each drawn in its own colours and faces. */
export function DesignsBand() {
  return (
    <section id="designs" aria-labelledby="designs-title" className="ob-section ob-band-yellow ob-on-light scroll-mt-4">
      <div className="ob-wrap">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <h2 id="designs-title" className="ob-h2 max-w-[38rem]">
            Twelve shop designs. Change yours any day.
          </h2>
          <Link href="/themes" className="ob-btn justify-self-start lg:justify-self-end">
            See every design up close
          </Link>
        </div>
        <ul className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {THEME_IDS.map((id) => {
            const d = THEME_DESIGNS[id];
            return (
              <li key={id} className="h-full">
                <div
                  className="flex h-full flex-col gap-5 overflow-hidden p-5 shadow-[0_1px_2px_rgb(16_26_51/0.1),0_16px_32px_-22px_rgb(16_26_51/0.5)]"
                  style={{ background: d.tokens.cream, color: d.tokens.ink, borderRadius: Math.max(d.radius.card, 6) }}
                >
                  <span className="flex gap-1.5" aria-hidden="true">
                    {[d.tokens.primary, d.tokens.accent, d.tokens.success].map((c) => (
                      <span key={c} className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: c }} />
                    ))}
                  </span>
                  <span
                    className="block text-[clamp(1.3rem,2.2vw,1.7rem)] leading-[1.05]"
                    style={{ fontFamily: THEME_FONTS[d.displayFont], fontWeight: d.displayWeight ?? 600 }}
                  >
                    {d.name}
                  </span>
                  <span className="block text-[0.88rem] leading-snug opacity-80" style={{ fontFamily: THEME_FONTS[d.bodyFont] }}>
                    {d.description}
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-auto inline-flex self-start px-3 py-1.5 text-[0.8rem] font-semibold"
                    style={{ background: d.tokens.accent, color: textOn(d.tokens.accent), borderRadius: d.radius.button, fontFamily: THEME_FONTS[d.bodyFont] }}
                  >
                    Order now
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

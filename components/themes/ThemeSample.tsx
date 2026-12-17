import { formatInr } from '@/lib/format';
import { themeStyle, type ThemeDesign } from '@/lib/themes';
import { ArtStage } from '@/components/themes/art/ArtStage';
import { ArtMiniRibbon } from '@/components/themes/art/ArtMiniRibbon';
import { Motif } from '@/components/themes/art/Motif';
import { artFor } from '@/lib/theme-art';

const SAMPLE_ITEMS = [
  { name: 'Plum cake', note: 'Half kg', pricePaise: 65000 },
  { name: 'Brownie box', note: 'Box of 6', pricePaise: 48000 },
] as const;
const RIBBON_WORDS = ['Plum cake', 'Brownie box', 'Tea cake'] as const;

/**
 * A live storefront preview drawn in one design: header, a hero with the design's drawings
 * drifting round it, its moving ribbon, two items and the usual chips. Moves while pointed at.
 */
export function ThemeSample({ design, compact = false }: { design: ThemeDesign; compact?: boolean }) {
  const art = artFor(design.id);
  return (
    <div
      data-theme={design.id}
      data-display-weight={design.displayWeight ? '' : undefined}
      style={themeStyle(design)}
      className="theme-sample overflow-hidden bg-cream font-sans text-ink"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between border-b border-ink/12 px-4 py-3">
        <span className="font-display text-base">Your bakery</span>
        <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold text-cream">Basket · 2</span>
      </div>

      {!compact && (
        <div className="relative overflow-hidden border-b border-ink/10 bg-butter px-4 pt-5 pb-5">
          <ArtStage id={design.id} variant="sample" />
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-[1.55rem] leading-[1.06]">Cakes baked to order, ready on your day.</p>
            <div className="theme-art sample-centre" data-art-line={art.line} data-art-energy={art.energy}>
              <div className="art-float">
                <Motif name={art.motifs[0]} className="h-full w-full" />
              </div>
            </div>
          </div>
          <p className="mt-2 max-w-[24ch] text-xs leading-relaxed text-ink/75">
            Order by 6 PM for tomorrow. Pick up in Kochi or schedule delivery.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-semibold text-cream">See the menu</span>
            <span className="rounded-full border border-ink/25 bg-cream/70 px-3.5 py-1.5 text-[11px] font-semibold">Custom cake</span>
          </div>
        </div>
      )}

      <ArtMiniRibbon id={design.id} words={RIBBON_WORDS} />

      <div className="theme-art grid grid-cols-2 gap-3 p-4" data-art-line={art.line}>
        {SAMPLE_ITEMS.map((item, i) => (
          <div key={item.name} className="rounded-[var(--radius-card)] border border-ink/12 bg-cream p-2.5">
            <div className="flex h-14 items-center justify-center rounded-[var(--radius-tile)] bg-primary">
              <Motif name={art.motifs[i === 0 ? 0 : 2]} className="h-11 w-11" />
            </div>
            <p className="mt-2 font-display text-sm leading-tight">{item.name}</p>
            <p className="text-[11px] text-ink/70">{item.note}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs font-semibold tabular-nums">{formatInr(item.pricePaise)}</span>
              <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-cream">Add</span>
            </div>
          </div>
        ))}
      </div>
      {!compact && (
        <div className="flex items-center gap-2 border-t border-ink/10 px-4 py-2.5 text-[10px]">
          <span className="rounded-full bg-success/15 px-2 py-0.5 font-semibold text-success-ink">Eggless</span>
          <span className="rounded-full border border-ink/15 px-2 py-0.5 text-ink/80">Same day</span>
          <span className="ml-auto font-semibold text-accent">Sold out tomorrow</span>
        </div>
      )}
    </div>
  );
}

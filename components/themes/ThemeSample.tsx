import { formatInr } from '@/lib/format';
import { themeStyle, type ThemeDesign } from '@/lib/themes';

const SAMPLE_ITEMS = [
  { name: 'Plum cake', note: 'Half kg', pricePaise: 65000, shape: 'round' },
  { name: 'Brownie box', note: 'Box of 6', pricePaise: 48000, shape: 'square' },
] as const;

/**
 * A live storefront preview drawn in one edition: hairline header, serif hero, two items and actions.
 */
export function ThemeSample({ design, compact = false }: { design: ThemeDesign; compact?: boolean }) {
  return (
    <div
      data-theme={design.id}
      data-chrome={design.chrome}
      data-display-weight={design.displayWeight ? '' : undefined}
      style={themeStyle(design)}
      className="overflow-hidden bg-cream font-sans text-ink"
      aria-hidden="true"
    >
      <div className="theme-sample-header flex items-center justify-between border-b border-ink/12 px-4 py-3">
        <span className="font-display text-base">Your bakery</span>
        <span className="theme-cta rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold text-cream">Basket · 2</span>
      </div>

      {!compact && (
        <div className="border-b border-ink/10 bg-butter px-4 pt-5 pb-5">
          <p className="font-display text-[1.55rem] leading-[1.06]">Cakes baked to order, ready on your day.</p>
          <p className="mt-2 max-w-[30ch] text-xs leading-relaxed text-ink/75">
            Order by 6 PM for tomorrow. Pick up in Kochi or schedule delivery.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="theme-cta rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-semibold text-cream">See the menu</span>
            <span className="theme-cta rounded-full border border-ink/25 bg-cream px-3.5 py-1.5 text-[11px] font-semibold">Custom cake</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 p-4">
        {SAMPLE_ITEMS.map((item) => (
          <div
            key={item.name}
            className="theme-card rounded-[var(--radius-card)] bg-cream p-2.5"
          >
            <div className="flex h-14 items-center justify-center rounded-[var(--radius-tile)] bg-primary">
              <span
                className={`block h-7 w-7 border border-ink/20 bg-accent/80 ${item.shape === 'round' ? 'rounded-full' : 'rounded-[3px]'}`}
              />
            </div>
            <p className="mt-2 font-display text-sm leading-tight">{item.name}</p>
            <p className="text-[11px] text-ink/70">{item.note}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs font-semibold tabular-nums">{formatInr(item.pricePaise)}</span>
              <span className="theme-cta rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-cream">Add</span>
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

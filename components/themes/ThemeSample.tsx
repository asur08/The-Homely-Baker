import { formatInr } from '@/lib/format';
import { themeStyle, type ThemeDesign } from '@/lib/themes';

const SAMPLE_ITEMS = [
  { name: 'Plum cake', note: 'Half kg', pricePaise: 65000, shape: 'round' },
  { name: 'Brownie box', note: 'Box of 6', pricePaise: 48000, shape: 'square' },
] as const;

/**
 * A small, live storefront drawn in one design: header, hero, two items and buttons.
 * `compact` drops the hero text for pickers.
 */
export function ThemeSample({ design, compact = false }: { design: ThemeDesign; compact?: boolean }) {
  return (
    <div
      data-theme={design.id}
      data-display-weight={design.displayWeight ? '' : undefined}
      style={themeStyle(design)}
      className="overflow-hidden bg-cream font-sans text-ink"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
        <span className="font-display text-base">Your bakery</span>
        <span className="rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-cream">Your basket · 2</span>
      </div>

      {!compact && (
        <div className="bg-butter px-4 pt-6 pb-5">
          <p className="font-display text-[1.75rem] leading-[1.1]">Cakes baked to order, ready on your day.</p>
          <p className="mt-2 max-w-[30ch] text-xs leading-relaxed text-ink/75">
            Order by 6 PM for tomorrow. Pick up in Kochi or get it delivered.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream">See the menu</span>
            <span className="rounded-full border border-ink/25 px-4 py-2 text-xs font-semibold">Custom cake</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 p-4">
        {SAMPLE_ITEMS.map((item) => (
          <div
            key={item.name}
            className="rounded-[var(--radius-card)] border border-ink/10 bg-cream p-2.5 shadow-[var(--shadow-warm)]"
          >
            <div className="flex h-16 items-center justify-center rounded-[var(--radius-tile)] bg-primary">
              <span
                className={`block h-9 w-9 bg-accent/80 ${item.shape === 'round' ? 'rounded-full' : 'rounded-[4px]'}`}
              />
            </div>
            <p className="mt-2 font-display text-sm leading-tight">{item.name}</p>
            <p className="text-[11px] text-ink/70">{item.note}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs font-semibold">{formatInr(item.pricePaise)}</span>
              <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold text-cream">Add</span>
            </div>
          </div>
        ))}
      </div>
      {!compact && (
        <div className="flex items-center gap-2 px-4 pb-4 text-[11px]">
          <span className="rounded-full bg-success/15 px-2.5 py-0.5 font-semibold text-success-ink">Eggless</span>
          <span className="rounded-full border border-ink/15 px-2.5 py-0.5 text-ink/80">Same day</span>
          <span className="ml-auto font-semibold text-accent">Sold out tomorrow</span>
        </div>
      )}
    </div>
  );
}

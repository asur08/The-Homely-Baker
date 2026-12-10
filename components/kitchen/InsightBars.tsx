import { formatInr } from '@/lib/format';
import type { PeriodCount } from '@/lib/insights/shop-insights';

interface InsightBarsProps {
  title: string;
  periods: PeriodCount[];
  /** Key of the busiest period, labelled under its bar. */
  highlightKey?: string;
  orientation: 'columns' | 'rows';
}

const tip = (p: PeriodCount) => `${p.label}: ${p.orders} ${p.orders === 1 ? 'order' : 'orders'}, ${formatInr(p.revenuePaise)}`;

/**
 * Orders per month or weekday as simple bars in the shop's colour. One series, so no legend;
 * every bar has a hover tip and the numbers are in a screen-reader list.
 */
export function InsightBars({ title, periods, highlightKey, orientation }: InsightBarsProps) {
  const max = Math.max(1, ...periods.map((p) => p.orders));

  return (
    <figure className="space-y-2">
      <figcaption className="text-xs font-semibold text-ink">{title}</figcaption>
      <ul className="sr-only">
        {periods.map((p) => (
          <li key={p.key}>{tip(p)}</li>
        ))}
      </ul>
      {orientation === 'columns' ? (
        <div aria-hidden="true" className="flex h-32 items-end gap-1 border-b border-ink/25">
          {periods.map((p) => (
            <div key={p.key} title={tip(p)} className="group flex h-full flex-1 flex-col items-center justify-end">
              {p.key === highlightKey && <span className="mb-0.5 text-[10px] font-bold text-ink">{p.orders}</span>}
              {p.orders > 0 && (
                <div
                  className={`w-full max-w-6 rounded-t-[4px] border border-b-0 bg-primary transition-opacity group-hover:opacity-80 ${
                    p.key === highlightKey ? 'border-ink' : 'border-ink/20'
                  }`}
                  style={{ height: `${Math.max(4, (p.orders / max) * 100)}%` }}
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <ul aria-hidden="true" className="space-y-1">
          {periods.map((p) => (
            <li key={p.key} title={tip(p)} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-2 text-[11px] text-ink">
              <span className={p.key === highlightKey ? 'font-bold' : ''}>{p.label}</span>
              <span className="h-3 rounded-r-[4px] bg-ink/5">
                {p.orders > 0 && (
                  <span
                    className={`block h-full rounded-r-[4px] border bg-primary ${p.key === highlightKey ? 'border-ink' : 'border-ink/20'}`}
                    style={{ width: `${Math.max(3, (p.orders / max) * 100)}%` }}
                  />
                )}
              </span>
              <span className="text-right text-ink/75">{p.orders}</span>
            </li>
          ))}
        </ul>
      )}
      {orientation === 'columns' && (
        <div aria-hidden="true" className="flex gap-1">
          {periods.map((p) => (
            <span key={p.key} className="flex-1 truncate text-center text-[9px] text-ink/75">
              {p.label.split(' ')[0]}
            </span>
          ))}
        </div>
      )}
    </figure>
  );
}

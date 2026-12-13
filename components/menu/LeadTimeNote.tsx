'use client';

import { Clock } from 'lucide-react';
import { formatTime12h } from '@/lib/format';
import { calculateEarliestDates } from '@/lib/lead-time';
import type { Product, ShopConfig, TrayLine } from '@/lib/types';

interface LeadTimeNoteProps {
  shop: ShopConfig;
  products: Product[];
  lines: TrayLine[];
  /** Products the baker marked sold out, by IST date. */
  soldOutProductIdsByDay?: Record<string, string[]>;
}

/**
 * Displays the earliest eligible pickup/delivery date, operating hours, and cut-off for the current tray.
 */
export function LeadTimeNote({ shop, products, lines, soldOutProductIdsByDay }: LeadTimeNoteProps) {
  const result = calculateEarliestDates({ config: shop, products, lines, soldOutProductIdsByDay });
  const earliestDay = result.days.find((d) => d.date === result.earliestDate);

  return (
    <div className="rounded-[var(--radius-tile)] border border-ink/10 bg-butter/55 px-3.5 py-2.5 text-xs text-ink">
      <div className="flex items-start gap-2">
        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
        <div className="space-y-0.5">
          {earliestDay ? (
            <p className="font-semibold">Earliest slot: {earliestDay.label}</p>
          ) : (
            <p className="font-semibold">No open slots in the next {shop.bookingWindowDays} days</p>
          )}
          {lines.length > 0 && result.reasonItemName && result.reasonHours > 0 && (
            <p className="text-ink/75">
              {result.reasonItemName} needs {result.reasonHours}h notice.
            </p>
          )}
          <p className="text-ink/75">
            {shop.hours} · Same-day cut-off {formatTime12h(shop.sameDayCutoff)} IST.
          </p>
        </div>
      </div>
    </div>
  );
}

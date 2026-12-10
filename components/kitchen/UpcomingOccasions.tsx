'use client';

import { CalendarHeart, MessageCircle } from 'lucide-react';
import type { UpcomingOccasion } from '@/lib/occasions';

const whenText = (days: number) => (days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`);
const dayText = (date: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

/** "Coming up in the next 14 days": birthdays and anniversaries customers asked to be reminded of. */
export function UpcomingOccasions({ items }: { items: UpcomingOccasion[] }) {
  return (
    <section
      aria-labelledby="upcoming-occasions-title"
      className="rounded-[var(--radius-card)] border border-ink/15 bg-butter/50 p-4"
    >
      <h3 id="upcoming-occasions-title" className="flex items-center gap-2 font-heading text-base font-semibold text-ink">
        <CalendarHeart className="h-4 w-4 text-accent" aria-hidden="true" />
        Coming up in the next 14 days
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 text-xs text-ink/75">
          No birthdays or anniversaries coming up. They appear here when customers tick &ldquo;Remind me next year&rdquo; at
          checkout.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((o) => (
            <li
              key={o.key}
              data-testid="upcoming-occasion"
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-tile)] bg-cream p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  {o.personName}&rsquo;s {o.kind} · {dayText(o.date)}
                </p>
                <p className="text-[11px] text-ink/75">
                  {whenText(o.daysAway)} · asked by {o.customerName}
                  {o.alreadyOrdered && ' · already ordered ✓'}
                </p>
              </div>
              {!o.alreadyOrdered && (
                <a
                  href={o.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-cream hover:opacity-90"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Send reminder
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

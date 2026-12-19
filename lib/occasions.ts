import { addDaysToDateString } from '@/lib/lead-time';
import { normalizeIndianPhone, toWhatsAppNumber } from '@/lib/phone';
import type { OccasionReminder, Order } from '@/lib/types';

/** Days ahead the "Coming up" list looks. */
export const REMINDER_WINDOW_DAYS = 14;

export interface UpcomingOccasion {
  /** Stable key: phone, kind, person and month-day. */
  key: string;
  kind: OccasionReminder['kind'];
  personName: string;
  customerName: string;
  whatsapp: string;
  /** This year's date for it (YYYY-MM-DD). */
  date: string;
  daysAway: number;
  /** The customer already has an order for the two weeks before it. */
  alreadyOrdered: boolean;
  /** A ready-written WhatsApp link the baker sends by hand. */
  whatsappUrl: string;
}

const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
const pad = (n: number) => String(n).padStart(2, '0');

/** The occasion's date in `year`; 29 February falls on the 28th in other years. */
export function occasionDateInYear(date: string, year: number): string {
  const [, m, d] = date.split('-').map(Number);
  const day = m === 2 && d === 29 && !isLeap(year) ? 28 : d;
  return `${year}-${pad(m)}-${pad(day)}`;
}

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

const monthDayLabel = (date: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

/** The message the baker sends: friendly, one time, and easy to ignore. */
export function reminderMessage(shopName: string, o: Pick<UpcomingOccasion, 'customerName' | 'personName' | 'kind' | 'date'>): string {
  const what = o.kind === 'birthday' ? 'birthday' : 'anniversary';
  const first = o.customerName.trim().split(/\s+/)[0] || 'there';
  return (
    `Hi ${first}! This is ${shopName}. Last year you asked us to remind you: ` +
    `${o.personName}'s ${what} is on ${monthDayLabel(o.date)}. ` +
    `Would you like us to bake something for the day? Just reply here.\n\n` +
    `Reply STOP and we won't remind you again.`
  );
}

/**
 * Birthdays and anniversaries coming up in the next `windowDays` days (today included), soonest
 * first. Only from orders whose customer ticked "remind me next year", never in the same year as
 * the original date, and never from cancelled orders.
 */
export function upcomingOccasions(
  orders: Order[],
  today: string,
  shopName: string,
  windowDays = REMINDER_WINDOW_DAYS,
): UpcomingOccasion[] {
  const end = addDaysToDateString(today, windowDays);
  const latest = new Map<string, { order: Order; reminder: OccasionReminder }>();

  for (const order of orders) {
    const reminder = order.reminder;
    if (!reminder || reminder.consent !== true || order.status === 'cancelled') continue;
    const phone = normalizeIndianPhone(order.whatsapp);
    const key = [phone, reminder.kind, reminder.personName.trim().toLowerCase(), reminder.date.slice(5)].join('|');
    const seen = latest.get(key);
    if (!seen || order.createdAt > seen.order.createdAt) latest.set(key, { order, reminder });
  }

  const results: UpcomingOccasion[] = [];
  for (const [key, { order, reminder }] of latest) {
    const firstYear = Number(reminder.date.slice(0, 4));
    const thisYear = Number(today.slice(0, 4));
    // Check this year's date and next year's (for a late-December "today").
    for (const year of [thisYear, thisYear + 1]) {
      if (year <= firstYear) continue;
      const date = occasionDateInYear(reminder.date, year);
      if (date < today || date > end) continue;
      const phone = normalizeIndianPhone(order.whatsapp);
      const windowStart = addDaysToDateString(date, -REMINDER_WINDOW_DAYS);
      const alreadyOrdered = orders.some(
        (o) =>
          o.id !== order.id &&
          o.status !== 'cancelled' &&
          normalizeIndianPhone(o.whatsapp) === phone &&
          o.fulfilDate >= windowStart &&
          o.fulfilDate <= date,
      );
      const base = { kind: reminder.kind, personName: reminder.personName, customerName: order.customerName, date };
      results.push({
        key,
        ...base,
        whatsapp: phone,
        daysAway: daysBetween(today, date),
        alreadyOrdered,
        whatsappUrl: `https://wa.me/${toWhatsAppNumber(phone)}?text=${encodeURIComponent(reminderMessage(shopName, base))}`,
      });
      break;
    }
  }
  return results.sort((a, b) => a.daysAway - b.daysAway || a.personName.localeCompare(b.personName));
}

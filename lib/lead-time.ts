import { MAX_BOOKING_WINDOW_DAYS } from '@/lib/order-limits';
import { flattenTrayLineItems } from '@/lib/tray-format';
import type { Product, ShopConfig, TrayLine } from '@/lib/types';

export interface LeadTimeDay {
  date: string;
  label: string;
  enabled: boolean;
  disabledReason?: string;
}

export interface LeadTimeResult {
  earliestDate: string | null;
  reasonItemName: string | null;
  reasonHours: number;
  days: LeadTimeDay[];
}

export interface CalculateEarliestDatesParams {
  config: ShopConfig;
  products: Product[];
  lines: TrayLine[];
  soldOutProductIdsByDay?: Record<string, string[]>;
  now?: Date;
}

const istPartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const istLabelFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

function getIstParts(date: Date): { dateString: string; minutesSinceMidnight: number } {
  const parts = istPartsFormatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00';
  const hour = Number(pick('hour')) % 24;
  const minute = Number(pick('minute'));
  return {
    dateString: `${pick('year')}-${pick('month')}-${pick('day')}`,
    minutesSinceMidnight: hour * 60 + minute,
  };
}

/** Converts a Date instant to a `YYYY-MM-DD` calendar string in `Asia/Kolkata` (IST). */
export function toIstDateString(date: Date): string {
  return getIstParts(date).dateString;
}

function toUtcMidnight(dateStr: string, offsetDays = 0): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + offsetDays));
}

function formatUtcDateString(utc: Date): string {
  const y = String(utc.getUTCFullYear()).padStart(4, '0');
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Adds whole calendar days to a `YYYY-MM-DD` date string without timezone drift. */
export function addDaysToDateString(dateStr: string, offsetDays: number): string {
  return formatUtcDateString(toUtcMidnight(dateStr, offsetDays));
}

function formatIstDayLabel(utcMidnight: Date): string {
  // +6.5h puts UTC midnight at 12:00 IST on the exact same calendar day.
  return istLabelFormatter.format(new Date(utcMidnight.getTime() + 6.5 * 60 * 60 * 1000));
}

function parseCutoffMinutes(cutoff: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(cutoff.trim());
  if (!match) return 24 * 60;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return 24 * 60;
  return hours * 60 + minutes;
}

function collectTrayProducts(lines: TrayLine[], products: Product[]): Product[] {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const collected: Product[] = [];

  for (const item of flattenTrayLineItems(lines)) {
    if (item.qty <= 0 || seen.has(item.productId)) continue;
    const product = productMap.get(item.productId);
    if (!product) continue;
    seen.add(item.productId);
    collected.push(product);
  }
  return collected;
}

function resolveDayDisabledReason(ctx: {
  dateStr: string;
  dayOfWeek: number;
  todayIst: string;
  pastCutoff: boolean;
  sameDayCutoff: string;
  minLeadDate: string;
  maxLeadHours: number;
  closedDays: number[];
  trayProducts: Product[];
  soldOutIds: Set<string>;
}): string | undefined {
  if (ctx.closedDays.includes(ctx.dayOfWeek)) return 'Closed';
  if (ctx.dateStr < ctx.minLeadDate) return `Needs ${ctx.maxLeadHours}h notice`;
  if (ctx.dateStr === ctx.todayIst && ctx.pastCutoff) return `Past ${ctx.sameDayCutoff} cutoff`;

  for (const product of ctx.trayProducts) {
    if (
      product.seasonal &&
      (ctx.dateStr < product.seasonal.start || ctx.dateStr > product.seasonal.end)
    ) {
      return 'Seasonal';
    }
  }
  for (const product of ctx.trayProducts) {
    if (product.availableDays?.length && !product.availableDays.includes(ctx.dayOfWeek)) {
      return 'Unavailable';
    }
  }
  for (const product of ctx.trayProducts) {
    if (ctx.soldOutIds.has(product.id)) return 'Sold out';
  }
  return undefined;
}

/**
 * Computes eligible fulfilment dates across the shop booking window in `Asia/Kolkata` (IST),
 * accounting for item lead hours (including items inside boxes), same-day cutoff, shop closed days,
 * seasonal windows, per-product day schedules, and per-day sold-out overrides.
 */
export function calculateEarliestDates({
  config,
  products,
  lines,
  soldOutProductIdsByDay = {},
  now = new Date(),
}: CalculateEarliestDatesParams): LeadTimeResult {
  const trayProducts = collectTrayProducts(lines, products);

  let maxLeadHours = 0;
  let reasonItemName: string | null = null;
  for (const product of trayProducts) {
    if (product.leadHours > maxLeadHours) {
      maxLeadHours = product.leadHours;
      reasonItemName = product.name;
    }
  }

  const { dateString: todayIst, minutesSinceMidnight: nowMinutes } = getIstParts(now);
  const pastCutoff = nowMinutes >= parseCutoffMinutes(config.sameDayCutoff);
  const minLeadDate = toIstDateString(new Date(now.getTime() + maxLeadHours * 60 * 60 * 1000));

  // Capped, so a huge value saved straight into the database can't hang the page.
  const windowLength = Math.min(Math.max(0, config.bookingWindowDays), MAX_BOOKING_WINDOW_DAYS);
  const days: LeadTimeDay[] = [];
  let earliestDate: string | null = null;

  for (let offset = 0; offset < windowLength; offset++) {
    const utcMidnight = toUtcMidnight(todayIst, offset);
    const dateStr = formatUtcDateString(utcMidnight);
    const disabledReason = resolveDayDisabledReason({
      dateStr,
      dayOfWeek: utcMidnight.getUTCDay(),
      todayIst,
      pastCutoff,
      sameDayCutoff: config.sameDayCutoff,
      minLeadDate,
      maxLeadHours,
      closedDays: config.closedDays,
      trayProducts,
      soldOutIds: new Set(soldOutProductIdsByDay[dateStr] ?? []),
    });

    const enabled = disabledReason === undefined;
    if (enabled && earliestDate === null) earliestDate = dateStr;

    days.push({
      date: dateStr,
      label: formatIstDayLabel(utcMidnight),
      enabled,
      ...(disabledReason !== undefined ? { disabledReason } : {}),
    });
  }

  return { earliestDate, reasonItemName, reasonHours: maxLeadHours, days };
}

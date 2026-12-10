import { buildCustomerList, isRepeatCustomer, type CustomerSummary } from '@/lib/customers';
import { addDaysToDateString } from '@/lib/lead-time';
import { DEFAULT_SLOT_CAPACITY } from '@/lib/slots';
import type { Order, Product, ShopConfig } from '@/lib/types';
import { countItemSales, sortBySales, type ItemSales } from './item-sales';

export interface PeriodCount {
  key: string;
  label: string;
  orders: number;
  revenuePaise: number;
}

export interface MarginStat {
  productId: string;
  name: string;
  pricePaise: number;
  costPaise: number;
  /** Price minus cost, for one unit. */
  marginPaise: number;
  marginPct: number;
  qtySold: number;
  /** Money from sales minus cost of the units sold. */
  profitPaise: number;
}

export interface SlotFill {
  slotId: string;
  label: string;
  capacity: number;
  /** Days with at least one booking in this slot. */
  daysUsed: number;
  /** Days this slot filled right up. */
  fullDays: number;
  /** Average share of the slot booked, on days it was used. */
  avgFillPct: number;
}

export interface ShopInsights {
  orderCount: number;
  revenuePaise: number;
  cancelledCount: number;
  cancelRatePct: number;
  cancelledPaise: number;
  topItems: ItemSales[];
  /** Items selling least, unsold active items first. For the baker only. */
  slowItems: ItemSales[];
  /** The last 12 months, oldest first. */
  byMonth: PeriodCount[];
  busiestMonth?: PeriodCount;
  quietestMonth?: PeriodCount;
  /** Monday first. */
  byWeekday: PeriodCount[];
  busiestWeekday?: PeriodCount;
  quietestWeekday?: PeriodCount;
  margins: MarginStat[];
  /** Active items with no cost typed in yet. */
  missingCosts: { productId: string; name: string }[];
  customers: { total: number; repeat: number; repeatPct: number; top: CustomerSummary[] };
  slots: SlotFill[];
  /** Weekdays on which some slot filled up, most often first. */
  fullWeekdays: { label: string; times: number }[];
}

export interface InsightsInput {
  orders: Order[];
  products: Product[];
  shop: Pick<ShopConfig, 'slots'>;
  /** What each item costs to make, by product id (paise). */
  costs: Record<string, number>;
  /** Today in IST (YYYY-MM-DD). */
  today: string;
  /** Look back this many days by fulfil date (future bookings included); null for all time. */
  rangeDays: number | null;
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** 0 = Monday … 6 = Sunday, for a YYYY-MM-DD date. */
const weekdayIndex = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
const pct = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100));

const monthShort = (key: string) =>
  new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));

function lastTwelveMonths(today: string): string[] {
  const [y, m] = today.split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (11 - i), 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

function pickExtremes(periods: PeriodCount[]) {
  if (!periods.some((p) => p.orders > 0)) return {};
  const busiest = periods.reduce((a, b) => (b.orders > a.orders ? b : a));
  const quietest = periods.reduce((a, b) => (b.orders < a.orders ? b : a));
  return { busiest, quietest: quietest.key === busiest.key ? undefined : quietest };
}

export function computeShopInsights(input: InsightsInput): ShopInsights {
  const { products, costs, today } = input;
  const from = input.rangeDays === null ? '' : addDaysToDateString(today, -input.rangeDays);
  const inRange = input.orders.filter((o) => o.fulfilDate >= from);
  const sold = inRange.filter((o) => o.status !== 'cancelled');
  const cancelled = inRange.filter((o) => o.status === 'cancelled');

  // Items: best and slowest. Active, orderable items that sold nothing count as slowest.
  const sales = countItemSales(sold, products);
  const ranked = [...sales.values()].sort(sortBySales);
  const unsold: ItemSales[] = products
    .filter((p) => p.active && p.orderStyle !== 'enquiry' && !sales.has(p.id))
    .map((p) => ({ productId: p.id, name: p.name, qty: 0, revenuePaise: 0, orderCount: 0 }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const topItems = ranked.slice(0, 5);
  const topIds = new Set(topItems.map((i) => i.productId));
  const slowItems = [...unsold, ...[...ranked].reverse()].filter((i) => !topIds.has(i.productId)).slice(0, 5);

  // Seasons: the last 12 months (whatever the range), and weekdays within the range.
  const months = lastTwelveMonths(today);
  const byMonth: PeriodCount[] = months.map((key) => ({ key, label: monthShort(key), orders: 0, revenuePaise: 0 }));
  const monthIndex = new Map(months.map((k, i) => [k, i]));
  for (const o of input.orders) {
    if (o.status === 'cancelled') continue;
    const i = monthIndex.get(o.fulfilDate.slice(0, 7));
    if (i === undefined) continue;
    byMonth[i].orders += 1;
    byMonth[i].revenuePaise += o.totalPaise;
  }
  // Quiet months only count from the shop's first order onwards.
  const firstActive = byMonth.findIndex((m) => m.orders > 0);
  const monthExtremes = pickExtremes(firstActive === -1 ? [] : byMonth.slice(firstActive));

  const byWeekday: PeriodCount[] = WEEKDAYS.map((label, i) => ({ key: String(i), label, orders: 0, revenuePaise: 0 }));
  for (const o of sold) {
    const w = byWeekday[weekdayIndex(o.fulfilDate)];
    w.orders += 1;
    w.revenuePaise += o.totalPaise;
  }
  const weekdayExtremes = pickExtremes(byWeekday);

  // Margins, from the costs the baker typed in.
  const margins: MarginStat[] = products
    .filter((p) => costs[p.id] !== undefined && p.orderStyle !== 'enquiry')
    .map((p) => {
      const costPaise = costs[p.id];
      const stat = sales.get(p.id);
      const qtySold = stat?.qty ?? 0;
      return {
        productId: p.id,
        name: p.name,
        pricePaise: p.pricePaise,
        costPaise,
        marginPaise: p.pricePaise - costPaise,
        marginPct: pct(p.pricePaise - costPaise, p.pricePaise),
        qtySold,
        profitPaise: (stat?.revenuePaise ?? 0) - costPaise * qtySold,
      };
    })
    .sort((a, b) => b.marginPct - a.marginPct || b.profitPaise - a.profitPaise);
  const missingCosts = products
    .filter((p) => p.active && p.orderStyle !== 'enquiry' && costs[p.id] === undefined)
    .map((p) => ({ productId: p.id, name: p.name }));

  // Customers who came back.
  const customerList = buildCustomerList(inRange, [], products).filter((c) => c.orderCount > 0);
  const repeaters = customerList.filter(isRepeatCustomer);

  // Slots: how full each one got.
  const slots: SlotFill[] = [];
  const fullByWeekday = new Map<number, number>();
  for (const slot of input.shop.slots) {
    const capacity = slot.capacity ?? DEFAULT_SLOT_CAPACITY;
    const perDay = new Map<string, number>();
    for (const o of sold) if (o.slotId === slot.id) perDay.set(o.fulfilDate, (perDay.get(o.fulfilDate) ?? 0) + 1);
    let fullDays = 0;
    let fillSum = 0;
    for (const [day, count] of perDay) {
      fillSum += Math.min(1, count / capacity);
      if (count >= capacity) {
        fullDays += 1;
        fullByWeekday.set(weekdayIndex(day), (fullByWeekday.get(weekdayIndex(day)) ?? 0) + 1);
      }
    }
    slots.push({
      slotId: slot.id,
      label: slot.label,
      capacity,
      daysUsed: perDay.size,
      fullDays,
      avgFillPct: perDay.size === 0 ? 0 : Math.round((fillSum / perDay.size) * 100),
    });
  }

  return {
    orderCount: sold.length,
    revenuePaise: sold.reduce((sum, o) => sum + o.totalPaise, 0),
    cancelledCount: cancelled.length,
    cancelRatePct: pct(cancelled.length, inRange.length),
    cancelledPaise: cancelled.reduce((sum, o) => sum + o.totalPaise, 0),
    topItems,
    slowItems,
    byMonth,
    busiestMonth: monthExtremes.busiest,
    quietestMonth: monthExtremes.quietest,
    byWeekday,
    busiestWeekday: weekdayExtremes.busiest,
    quietestWeekday: weekdayExtremes.quietest,
    margins,
    missingCosts,
    customers: {
      total: customerList.length,
      repeat: repeaters.length,
      repeatPct: pct(repeaters.length, customerList.length),
      top: [...repeaters].sort((a, b) => b.orderCount - a.orderCount || b.totalSpentPaise - a.totalSpentPaise).slice(0, 5),
    },
    slots,
    fullWeekdays: [...fullByWeekday.entries()]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .map(([i, times]) => ({ label: WEEKDAYS[i], times })),
  };
}

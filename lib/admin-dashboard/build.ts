// Turns the raw rows into the admin dashboard's numbers. Pure: no database, easy to test.
import type { OrderStatus, PaymentStatus } from '@/lib/types';
import type {
  AdminBakerRow,
  AdminDashboard,
  AdminOrderInput,
  AdminRawData,
  AdminShopInput,
  AdminWeek,
  EnquiryState,
  FssaiState,
} from '@/lib/admin-dashboard/types';

const DAY = 86_400_000;
const IST_OFFSET = 330 * 60_000;
const WEEKS = 8;

/** The IST Monday (YYYY-MM-DD) of the week a moment falls in. */
export function istWeekStart(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET);
  const sinceMonday = (ist.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - sinceMonday))
    .toISOString()
    .slice(0, 10);
}

const counter = <K extends string>(keys: readonly K[]): Record<K, number> =>
  Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;

const ORDER_STATUSES: readonly OrderStatus[] = ['new', 'confirmed', 'preparing', 'ready', 'handed', 'cancelled'];
const PAYMENT_STATUSES: readonly PaymentStatus[] = ['unpaid', 'deposit_paid', 'paid'];
const ENQUIRY_STATES: readonly EnquiryState[] = ['new', 'quoted', 'won', 'lost'];
const FSSAI_STATES: readonly FssaiState[] = ['none', 'pending', 'checking', 'approved', 'rejected'];

const value = (o: AdminOrderInput) => (o.status === 'cancelled' ? 0 : o.totalPaise);
const phoneKey = (phone: string | null) => {
  const digits = (phone ?? '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : null;
};

function emptyWeeks(now: Date): AdminWeek[] {
  const thisWeek = new Date(`${istWeekStart(now)}T00:00:00.000Z`).getTime();
  return Array.from({ length: WEEKS }, (_, i) => ({
    weekStart: new Date(thisWeek - (WEEKS - 1 - i) * 7 * DAY).toISOString().slice(0, 10),
    newBakers: 0,
    orders: 0,
    valuePaise: 0,
  }));
}

function bakerRows(shops: AdminShopInput[], orders: AdminOrderInput[], since30: number): AdminBakerRow[] {
  const rows = new Map<string, AdminBakerRow>(
    shops.map((s) => [
      s.id,
      {
        id: s.id,
        slug: s.slug,
        name: s.name,
        ownerEmail: s.ownerEmail,
        plan: s.plan,
        createdAt: s.createdAt,
        active: s.active,
        listed: s.listed,
        hiddenByAdmin: s.hiddenByAdmin,
        takingOrders: s.takingOrders,
        activeItems: s.activeItems,
        fssai: s.fssai,
        fssaiLookLater: s.fssaiLookLater,
        ordersAll: 0,
        orders30d: 0,
        value30dPaise: 0,
        valueAllPaise: 0,
        lastOrderAt: null,
      },
    ]),
  );
  for (const o of orders) {
    const row = rows.get(o.shopId);
    if (!row) continue;
    row.ordersAll += 1;
    row.valueAllPaise += value(o);
    if (Date.parse(o.createdAt) >= since30) {
      row.orders30d += 1;
      row.value30dPaise += value(o);
    }
    if (!row.lastOrderAt || o.createdAt > row.lastOrderAt) row.lastOrderAt = o.createdAt;
  }
  return [...rows.values()];
}

export function buildAdminDashboard(raw: AdminRawData, now: Date): AdminDashboard {
  const t = now.getTime();
  const since7 = t - 7 * DAY;
  const since30 = t - 30 * DAY;
  const within = (iso: string, since: number) => Date.parse(iso) >= since;
  const { shops, orders } = raw;

  const plans = { free: 0, baker: 0, pro: 0 };
  const fssai = { ...counter(FSSAI_STATES), lookLater: 0, autoAttempts: raw.fssaiAutoAttempts };
  for (const s of shops) {
    plans[s.plan] += 1;
    fssai[s.fssai] += 1;
    if (s.fssaiLookLater) fssai.lookLater += 1;
  }

  const recent = orders.filter((o) => within(o.createdAt, since30));
  const byStatus = counter(ORDER_STATUSES);
  const byPayment = counter(PAYMENT_STATUSES);
  let receivedPaise = 0;
  for (const o of recent) {
    byStatus[o.status] += 1;
    byPayment[o.paymentStatus] += 1;
    if (o.status !== 'cancelled') receivedPaise += o.paidPaise;
  }
  const kept = recent.filter((o) => o.status !== 'cancelled');
  const value30dPaise = kept.reduce((sum, o) => sum + o.totalPaise, 0);

  const perCustomer = new Map<string, number>();
  for (const o of orders) {
    const key = phoneKey(o.phone);
    if (key) perCustomer.set(key, (perCustomer.get(key) ?? 0) + 1);
  }

  // Admin accounts count only when they also run a shop (a test shop, say), so the funnel adds up.
  const people = raw.accounts.filter((a) => !a.isAdmin || a.hasShop);
  const weeks = emptyWeeks(now);
  const week = new Map(weeks.map((w) => [w.weekStart, w]));
  for (const s of shops) {
    const w = week.get(istWeekStart(new Date(s.createdAt)));
    if (w) w.newBakers += 1;
  }
  for (const o of orders) {
    const w = week.get(istWeekStart(new Date(o.createdAt)));
    if (w) {
      w.orders += 1;
      w.valuePaise += value(o);
    }
  }

  const enquiries = counter(ENQUIRY_STATES);
  for (const e of raw.enquiries) enquiries[e.status] += 1;
  const decided = enquiries.won + enquiries.lost;

  const bakers = bakerRows(shops, orders, since30);
  const shopsWithOrders = new Set(orders.map((o) => o.shopId));
  const live = shops.filter((s) => s.active);

  return {
    generatedAt: now.toISOString(),
    ordersCapped: raw.ordersCapped,
    attention: {
      fssaiWaiting: fssai.pending,
      fssaiLookLater: fssai.lookLater,
      paymentReportsOld: raw.paymentReports.filter((r) => r.state === 'waiting' && !within(r.createdAt, t - DAY)).length,
      paymentReportsOpen: raw.paymentReports.filter((r) => r.state === 'waiting').length,
      ordersStuckNew: orders.filter((o) => o.status === 'new' && !within(o.createdAt, t - DAY)).length,
      bakersNoItems: live.filter((s) => s.activeItems === 0).length,
      bakersPaused: live.filter((s) => !s.takingOrders).length,
    },
    headline: {
      bakers: shops.length,
      bakersNew7d: shops.filter((s) => within(s.createdAt, since7)).length,
      bakersNew30d: shops.filter((s) => within(s.createdAt, since30)).length,
      paidBakers: plans.baker + plans.pro,
      freeBakers: plans.free,
      orders: orders.length,
      orders7d: orders.filter((o) => within(o.createdAt, since7)).length,
      orders30d: recent.length,
      value30dPaise,
      valueAllPaise: orders.reduce((sum, o) => sum + value(o), 0),
      customers: perCustomer.size,
      repeatCustomers: [...perCustomer.values()].filter((n) => n > 1).length,
      accounts: people.length,
      accountsActive7d: people.filter((a) => a.lastSignInAt && within(a.lastSignInAt, since7)).length,
      accountsWithoutShop: people.filter((a) => !a.hasShop).length,
    },
    plans,
    funnel: [
      { label: 'Signed in', count: people.length },
      { label: 'Opened a shop', count: shops.length },
      { label: 'Added menu items', count: shops.filter((s) => s.activeItems > 0).length },
      { label: 'FSSAI checked', count: fssai.approved },
      { label: 'Shown in Find a baker', count: live.filter((s) => s.listed && !s.hiddenByAdmin).length },
      { label: 'Got a first order', count: shops.filter((s) => shopsWithOrders.has(s.id)).length },
    ],
    weeks,
    orders30d: {
      byStatus,
      byPayment,
      cancelled: byStatus.cancelled,
      receivedPaise,
      averagePaise: kept.length ? Math.round(value30dPaise / kept.length) : 0,
    },
    enquiries: {
      total: raw.enquiries.length,
      byStatus: enquiries,
      winRatePercent: decided ? Math.round((enquiries.won / decided) * 100) : null,
    },
    fssai,
    topBakers: bakers
      .filter((b) => b.ordersAll > 0)
      .sort((a, b) => b.orders30d - a.orders30d || b.valueAllPaise - a.valueAllPaise)
      .slice(0, 10),
    bakers: [...bakers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

import { describe, expect, it } from 'vitest';
import { buildAdminDashboard, istWeekStart } from '@/lib/admin-dashboard/build';
import type { AdminOrderInput, AdminRawData, AdminShopInput } from '@/lib/admin-dashboard/types';

const NOW = new Date('2026-12-28T06:30:00.000Z'); // Mon 28 Dec, 12:00 IST
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

const shop = (over: Partial<AdminShopInput>): AdminShopInput => ({
  id: 'shop-a',
  slug: 'asha-bakes',
  name: 'Asha Bakes',
  plan: 'free',
  active: true,
  createdAt: daysAgo(40),
  listed: true,
  hiddenByAdmin: false,
  takingOrders: true,
  ownerEmail: 'asha@example.com',
  activeItems: 4,
  fssai: 'approved',
  fssaiLookLater: false,
  ...over,
});

const order = (over: Partial<AdminOrderInput>): AdminOrderInput => ({
  shopId: 'shop-a',
  status: 'handed',
  paymentStatus: 'paid',
  totalPaise: 100_000,
  paidPaise: 100_000,
  createdAt: daysAgo(2),
  phone: '9876543210',
  ...over,
});

const raw = (over: Partial<AdminRawData>): AdminRawData => ({
  shops: [],
  orders: [],
  accounts: [],
  enquiries: [],
  paymentReports: [],
  fssaiAutoAttempts: 0,
  ordersCapped: false,
  ...over,
});

describe('admin dashboard numbers', () => {
  it('is all zeros, with no division errors, for an empty site', () => {
    const d = buildAdminDashboard(raw({}), NOW);
    expect(d.headline.bakers).toBe(0);
    expect(d.orders30d.averagePaise).toBe(0);
    expect(d.enquiries.winRatePercent).toBeNull();
    expect(d.weeks).toHaveLength(8);
    expect(d.topBakers).toEqual([]);
  });

  it('splits plans honestly: paid is Home Baker plus Pro', () => {
    const d = buildAdminDashboard(
      raw({ shops: [shop({ id: 'a' }), shop({ id: 'b', plan: 'baker' }), shop({ id: 'c', plan: 'pro' })] }),
      NOW,
    );
    expect(d.plans).toEqual({ free: 1, baker: 1, pro: 1 });
    expect(d.headline.paidBakers).toBe(2);
    expect(d.headline.freeBakers).toBe(1);
  });

  it('counts orders and order value by window, leaving cancelled orders out of value', () => {
    const d = buildAdminDashboard(
      raw({
        shops: [shop({})],
        orders: [
          order({ createdAt: daysAgo(1) }),
          order({ createdAt: daysAgo(10), totalPaise: 50_000, paidPaise: 0, paymentStatus: 'unpaid', status: 'confirmed' }),
          order({ createdAt: daysAgo(3), status: 'cancelled', totalPaise: 999_900, paidPaise: 0, paymentStatus: 'unpaid' }),
          order({ createdAt: daysAgo(60), totalPaise: 20_000 }),
        ],
      }),
      NOW,
    );
    expect(d.headline.orders).toBe(4);
    expect(d.headline.orders7d).toBe(2);
    expect(d.headline.orders30d).toBe(3);
    expect(d.headline.value30dPaise).toBe(150_000);
    expect(d.headline.valueAllPaise).toBe(170_000);
    expect(d.orders30d.cancelled).toBe(1);
    expect(d.orders30d.receivedPaise).toBe(100_000);
    expect(d.orders30d.averagePaise).toBe(75_000);
    expect(d.orders30d.byStatus.cancelled).toBe(1);
    expect(d.orders30d.byPayment.unpaid).toBe(2);
  });

  it('counts each customer once across shops by the last 10 digits, and spots repeat customers', () => {
    const d = buildAdminDashboard(
      raw({
        shops: [shop({ id: 'a' }), shop({ id: 'b', slug: 'b' })],
        orders: [
          order({ shopId: 'a', phone: '+91 98765 43210' }),
          order({ shopId: 'b', phone: '9876543210' }),
          order({ shopId: 'a', phone: '9000000001' }),
          order({ shopId: 'a', phone: null }),
        ],
      }),
      NOW,
    );
    expect(d.headline.customers).toBe(2);
    expect(d.headline.repeatCustomers).toBe(1);
  });

  it('ranks top bakers by orders in the last 30 days, then by value, and skips bakers with no orders', () => {
    const d = buildAdminDashboard(
      raw({
        shops: [shop({ id: 'a', name: 'A' }), shop({ id: 'b', name: 'B', slug: 'b' }), shop({ id: 'c', name: 'C', slug: 'c' })],
        orders: [
          order({ shopId: 'a' }),
          order({ shopId: 'b', totalPaise: 10 }),
          order({ shopId: 'b', totalPaise: 10 }),
          order({ shopId: 'a', createdAt: daysAgo(90) }),
        ],
      }),
      NOW,
    );
    expect(d.topBakers.map((b) => b.name)).toEqual(['B', 'A']);
    expect(d.topBakers[1]).toMatchObject({ orders30d: 1, ordersAll: 2, valueAllPaise: 200_000 });
    expect(d.topBakers[1].lastOrderAt).toBe(daysAgo(2));
  });

  it('lists what needs the admin', () => {
    const d = buildAdminDashboard(
      raw({
        shops: [
          shop({ id: 'a', fssai: 'pending' }),
          shop({ id: 'b', fssai: 'approved', fssaiLookLater: true, activeItems: 0 }),
          shop({ id: 'c', takingOrders: false }),
          shop({ id: 'd', active: false, activeItems: 0, takingOrders: false }),
        ],
        orders: [order({ status: 'new', createdAt: daysAgo(2) }), order({ status: 'new', createdAt: daysAgo(0.5) })],
        paymentReports: [
          { state: 'waiting', createdAt: daysAgo(2) },
          { state: 'waiting', createdAt: daysAgo(0.1) },
          { state: 'found', createdAt: daysAgo(5) },
        ],
      }),
      NOW,
    );
    expect(d.attention).toEqual({
      fssaiWaiting: 1,
      fssaiLookLater: 1,
      paymentReportsOld: 1,
      paymentReportsOpen: 2,
      ordersStuckNew: 1,
      bakersNoItems: 1,
      bakersPaused: 1,
    });
  });

  it('leaves admin accounts without a shop out of the account numbers and counts sign-ins with no shop', () => {
    const d = buildAdminDashboard(
      raw({
        accounts: [
          { createdAt: daysAgo(30), lastSignInAt: daysAgo(1), hasShop: true, isAdmin: false },
          { createdAt: daysAgo(3), lastSignInAt: daysAgo(3), hasShop: false, isAdmin: false },
          { createdAt: daysAgo(50), lastSignInAt: daysAgo(20), hasShop: false, isAdmin: false },
          { createdAt: daysAgo(50), lastSignInAt: daysAgo(0), hasShop: false, isAdmin: true },
          { createdAt: daysAgo(50), lastSignInAt: daysAgo(0), hasShop: true, isAdmin: true },
        ],
      }),
      NOW,
    );
    expect(d.headline.accounts).toBe(4);
    expect(d.headline.accountsActive7d).toBe(3);
    expect(d.headline.accountsWithoutShop).toBe(2);
  });

  it('builds the sign-up funnel step by step', () => {
    const d = buildAdminDashboard(
      raw({
        accounts: [1, 2, 3, 4].map(() => ({ createdAt: daysAgo(1), lastSignInAt: null, hasShop: false, isAdmin: false })),
        shops: [
          shop({ id: 'a' }),
          shop({ id: 'b', activeItems: 0, fssai: 'none', listed: false }),
          shop({ id: 'c', fssai: 'pending' }),
        ],
        orders: [order({ shopId: 'a' })],
      }),
      NOW,
    );
    expect(d.funnel.map((s) => s.count)).toEqual([4, 3, 2, 1, 2, 1]);
  });

  it('leaves shops the admin hid out of the Find a baker count', () => {
    const d = buildAdminDashboard(raw({ shops: [shop({ id: 'a' }), shop({ id: 'b', hiddenByAdmin: true })] }), NOW);
    expect(d.funnel.find((s) => s.label === 'Shown in Find a baker')?.count).toBe(1);
    expect(d.bakers.find((b) => b.id === 'b')?.hiddenByAdmin).toBe(true);
  });

  it('works out enquiry win rate from decided enquiries only', () => {
    const d = buildAdminDashboard(
      raw({
        enquiries: [
          { status: 'won', createdAt: daysAgo(1) },
          { status: 'lost', createdAt: daysAgo(1) },
          { status: 'won', createdAt: daysAgo(1) },
          { status: 'new', createdAt: daysAgo(1) },
        ],
      }),
      NOW,
    );
    expect(d.enquiries.total).toBe(4);
    expect(d.enquiries.winRatePercent).toBe(67);
  });

  it('puts sign-ups and orders into IST weeks starting Monday, oldest first', () => {
    // Sun 27 Dec 20:00 IST is still last week; Mon 28 Dec 00:30 IST is this week.
    const d = buildAdminDashboard(
      raw({
        shops: [shop({ createdAt: '2026-12-27T14:30:00.000Z' })],
        orders: [order({ createdAt: '2026-12-27T19:00:00.000Z' })],
      }),
      NOW,
    );
    expect(d.weeks.at(-1)).toMatchObject({ weekStart: '2026-12-28', orders: 1, newBakers: 0 });
    expect(d.weeks.at(-2)).toMatchObject({ weekStart: '2026-12-21', newBakers: 1, orders: 0 });
    expect(d.weeks[0].weekStart).toBe('2026-11-09');
    expect(istWeekStart(new Date('2026-12-27T18:29:00.000Z'))).toBe('2026-12-21');
  });

  it('lists every baker newest first with FSSAI and order counts', () => {
    const d = buildAdminDashboard(
      raw({
        shops: [shop({ id: 'old', name: 'Old', createdAt: daysAgo(40) }), shop({ id: 'new', name: 'New', createdAt: daysAgo(1) })],
        orders: [order({ shopId: 'old' })],
      }),
      NOW,
    );
    expect(d.bakers.map((b) => b.name)).toEqual(['New', 'Old']);
    expect(d.bakers[1].ordersAll).toBe(1);
    expect(d.headline.bakersNew7d).toBe(1);
  });
});

import { describe, expect, it } from 'vitest';
import { rankBestsellers } from '@/lib/bestsellers';
import { buildCustomerList } from '@/lib/customers';
import { computeShopInsights } from '@/lib/insights/shop-insights';
import { buildMonthReport, csvCell, monthReportCsv, reportMonths } from '@/lib/money-report';
import { occasionDateInYear, upcomingOccasions } from '@/lib/occasions';
import type { Enquiry, Expense } from '@/lib/types';
import { makeOrder, makeProduct } from './fixtures/stage-d-orders';

const plum = makeProduct('plum-cake', 'Plum Cake', 50000);
const brownie = makeProduct('brownie', 'Brownie', 10000);
const tart = makeProduct('lemon-tart', 'Lemon Tart', 20000);
const custom = makeProduct('custom', 'Custom Cake', 150000, { orderStyle: 'enquiry' });
const products = [plum, brownie, tart, custom];

const simple = (productId: string, qty: number, unit: number) => ({ type: 'simple' as const, productId, qty, pricePaise: unit * qty });

describe('customer list', () => {
  it('groups by cleaned WhatsApp number and adds up orders and spend', () => {
    const orders = [
      makeOrder({ whatsapp: '+91 98470 12345', customerName: 'Anu', fulfilDate: '2026-11-02', createdAt: '2026-11-01T00:00:00Z', lines: [simple('brownie', 4, 10000)] }),
      makeOrder({ whatsapp: '09847012345', customerName: 'Anu Joseph', fulfilDate: '2026-12-05', createdAt: '2026-12-01T00:00:00Z', lines: [simple('brownie', 2, 10000), simple('plum-cake', 1, 50000)] }),
      makeOrder({ whatsapp: '9847012345', status: 'cancelled', fulfilDate: '2026-12-09', createdAt: '2026-12-02T00:00:00Z' }),
      makeOrder({ whatsapp: '9000000001', customerName: 'Ravi', fulfilDate: '2026-12-01' }),
    ];
    const enquiries = [{ whatsapp: '9000000002', customerName: 'Meera', createdAt: '2026-12-03T00:00:00Z' } as Enquiry];
    const list = buildCustomerList(orders, enquiries, products);

    const anu = list.find((c) => c.key === '9847012345')!;
    expect(anu).toMatchObject({
      name: 'Anu Joseph',
      orderCount: 2,
      cancelledCount: 1,
      totalSpentPaise: 40000 + 70000,
      lastOrderDate: '2026-12-05',
      firstOrderDate: '2026-11-02',
      favouriteItem: 'Brownie',
    });
    expect(list.map((c) => c.name)).toEqual(['Anu Joseph', 'Ravi', 'Meera']);
    expect(list.find((c) => c.name === 'Meera')).toMatchObject({ orderCount: 0, enquiryCount: 1 });
  });
});

describe('birthday and anniversary reminders', () => {
  const reminder = { kind: 'birthday' as const, personName: 'Diya', date: '2025-12-20', consent: true as const };

  it('lists a reminder from last year that falls in the next 14 days', () => {
    const order = makeOrder({ reminder, customerName: 'Anu Joseph', fulfilDate: '2025-12-20', createdAt: '2025-12-15T00:00:00Z' });
    const [up] = upcomingOccasions([order], '2026-12-10', 'Eroor Crumb & Whisk');
    expect(up).toMatchObject({ personName: 'Diya', date: '2026-12-20', daysAway: 10, alreadyOrdered: false });
    expect(decodeURIComponent(up.whatsappUrl)).toContain("Diya's birthday is on 20 December");
    expect(up.whatsappUrl.startsWith('https://wa.me/919847012345?text=')).toBe(true);
  });

  it('skips the same year, far-off dates, cancelled orders and missing consent', () => {
    const thisYear = makeOrder({ reminder: { ...reminder, date: '2026-12-20' } });
    const farOff = makeOrder({ reminder: { ...reminder, date: '2025-02-01' } });
    const cancelled = makeOrder({ reminder, status: 'cancelled' });
    const noConsent = makeOrder({ reminder: { ...reminder, consent: false as unknown as true } });
    expect(upcomingOccasions([thisYear, farOff, cancelled, noConsent], '2026-12-10', 'Shop')).toEqual([]);
  });

  it('wraps into next year and marks customers who already ordered', () => {
    const jan = makeOrder({ reminder: { ...reminder, date: '2025-01-03' }, createdAt: '2025-01-01T00:00:00Z' });
    const repeat = makeOrder({ fulfilDate: '2027-01-02', createdAt: '2026-12-20T00:00:00Z' });
    const [up] = upcomingOccasions([jan, repeat], '2026-12-25', 'Shop');
    expect(up).toMatchObject({ date: '2027-01-03', daysAway: 9, alreadyOrdered: true });
  });

  it('moves 29 February to the 28th in other years', () => {
    expect(occasionDateInYear('2024-02-29', 2026)).toBe('2026-02-28');
    expect(occasionDateInYear('2024-02-29', 2028)).toBe('2028-02-29');
  });
});

describe('monthly money report', () => {
  const orders = [
    makeOrder({ fulfilDate: '2026-11-03', status: 'handed', lines: [simple('plum-cake', 2, 50000)], paidPaise: 100000 }),
    makeOrder({ fulfilDate: '2026-11-10', status: 'confirmed', lines: [simple('brownie', 3, 10000)], paidPaise: 0 }),
    makeOrder({
      fulfilDate: '2026-11-20',
      status: 'confirmed',
      source: 'enquiry',
      lines: [],
      totalPaise: 200000,
      subtotalPaise: 200000,
      depositPaise: 100000,
      paidPaise: 40000,
      customerName: 'Meera',
    }),
    makeOrder({ fulfilDate: '2026-11-25', status: 'cancelled', lines: [simple('lemon-tart', 1, 20000)], paidPaise: 0 }),
    makeOrder({ fulfilDate: '2026-12-01', status: 'handed', lines: [simple('plum-cake', 1, 50000)] }),
  ];
  const expenses: Expense[] = [
    { id: 'e1', day: '2026-11-04', item: 'Flour and butter', amountPaise: 30000, createdAt: '' },
    { id: 'e2', day: '2026-11-15', item: 'Gas', amountPaise: 20000, createdAt: '' },
    { id: 'e3', day: '2026-12-02', item: 'Boxes', amountPaise: 5000, createdAt: '' },
  ];

  it('matches a hand count for a test month', () => {
    const r = buildMonthReport('2026-11', { orders, enquiries: [], expenses, products });
    expect(r.label).toBe('November 2026');
    expect(r.orderCount).toBe(3);
    expect(r.bookedPaise).toBe(100000 + 30000 + 200000);
    expect(r.collectedPaise).toBe(100000 + 0 + 40000);
    expect(r.balanceDuePaise).toBe(0 + 30000 + 160000);
    expect(r.depositsOwed).toEqual([
      expect.objectContaining({ customerName: 'Meera', owedPaise: 60000, fulfilDate: '2026-11-20' }),
    ]);
    expect(r.cancelledCount).toBe(1);
    expect(r.cancelledPaise).toBe(20000);
    expect(r.expensesPaise).toBe(50000);
    expect(r.profitPaise).toBe(140000 - 50000);
    expect(r.bestSellers.map((s) => [s.name, s.qty])).toEqual([
      ['Brownie', 3],
      ['Plum Cake', 2],
    ]);
  });

  it('lists months with data, newest first', () => {
    expect(reportMonths(orders, expenses, '2027-01')).toEqual(['2027-01', '2026-12', '2026-11']);
  });

  it('writes a CSV a spreadsheet opens safely', () => {
    const r = buildMonthReport('2026-11', { orders, enquiries: [], expenses, products });
    const csv = monthReportCsv(r, 'Eroor, Crumb & Whisk');
    expect(csv).toContain('"Eroor, Crumb & Whisk"');
    expect(csv).toContain('Profit (collected minus expenses),900.00');
    expect(csv).toContain('Meera,');
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-120.50')).toBe('-120.50');
  });
});

describe('shop insights for the baker', () => {
  const shop = { slots: [{ id: 'am', label: 'Morning', capacity: 2 }, { id: 'pm', label: 'Evening' }] };
  const orders = [
    // Saturdays in December, morning slot full on the 5th
    makeOrder({ fulfilDate: '2026-12-05', slotId: 'am', whatsapp: '9000000001', lines: [simple('plum-cake', 3, 50000)] }),
    makeOrder({ fulfilDate: '2026-12-05', slotId: 'am', whatsapp: '9000000002', lines: [simple('brownie', 1, 10000)] }),
    makeOrder({ fulfilDate: '2026-12-12', slotId: 'am', whatsapp: '9000000001', lines: [simple('plum-cake', 1, 50000)] }),
    // A Monday in November
    makeOrder({ fulfilDate: '2026-11-02', slotId: 'pm', whatsapp: '9000000003', lines: [simple('brownie', 2, 10000)] }),
    makeOrder({ fulfilDate: '2026-11-03', status: 'cancelled', whatsapp: '9000000003', lines: [simple('lemon-tart', 5, 20000)] }),
  ];
  const insights = computeShopInsights({
    orders,
    products,
    shop,
    costs: { 'plum-cake': 20000, brownie: 6000 },
    today: '2026-12-10',
    rangeDays: null,
  });

  it('finds best and slowest sellers; unsold items count as slowest', () => {
    expect(insights.topItems.map((i) => [i.productId, i.qty])).toEqual([
      ['plum-cake', 4],
      ['brownie', 3],
    ]);
    expect(insights.slowItems.map((i) => i.productId)).toEqual(['lemon-tart']);
  });

  it('counts cancellations', () => {
    expect(insights).toMatchObject({ orderCount: 4, cancelledCount: 1, cancelRatePct: 20, cancelledPaise: 100000 });
  });

  it('finds busy and quiet months and weekdays', () => {
    expect(insights.byMonth).toHaveLength(12);
    expect(insights.byMonth.at(-1)).toMatchObject({ key: '2026-12', orders: 3 });
    expect(insights.busiestMonth?.key).toBe('2026-12');
    expect(insights.quietestMonth?.key).toBe('2026-11');
    expect(insights.busiestWeekday?.label).toBe('Saturday');
    expect(insights.byWeekday[0]).toMatchObject({ label: 'Monday', orders: 1 });
  });

  it('ranks margins from typed-in costs and lists items with no cost', () => {
    expect(insights.margins.map((m) => [m.productId, m.marginPct, m.profitPaise])).toEqual([
      ['plum-cake', 60, 4 * 50000 - 4 * 20000],
      ['brownie', 40, 3 * 10000 - 3 * 6000],
    ]);
    expect(insights.missingCosts.map((m) => m.productId)).toEqual(['lemon-tart']);
  });

  it('counts repeat customers and full slots', () => {
    expect(insights.customers).toMatchObject({ total: 3, repeat: 1, repeatPct: 33 });
    expect(insights.slots[0]).toMatchObject({ slotId: 'am', daysUsed: 2, fullDays: 1, avgFillPct: 75 });
    expect(insights.fullWeekdays).toEqual([{ label: 'Saturday', times: 1 }]);
  });

  it('limits to a date range', () => {
    const recent = computeShopInsights({ orders, products, shop, costs: {}, today: '2026-12-10', rangeDays: 30 });
    expect(recent.orderCount).toBe(3);
  });
});

describe('public bestsellers (demo rule)', () => {
  const now = new Date('2026-12-10T12:00:00Z');
  it('picks the top 3 with at least 3 units in 90 days, and never shows counts', () => {
    const orders = [
      makeOrder({ createdAt: '2026-12-01T00:00:00Z', lines: [simple('plum-cake', 5, 1), simple('brownie', 2, 1)] }),
      makeOrder({ createdAt: '2026-12-02T00:00:00Z', lines: [{ type: 'box', boxId: 'b', size: 6, pricePaise: 600, items: [{ productId: 'brownie', qty: 2 }, { productId: 'cookie', qty: 4 }] }] }),
      makeOrder({ createdAt: '2026-12-03T00:00:00Z', lines: [simple('tea-cake', 3, 1)] }),
      makeOrder({ createdAt: '2026-12-03T00:00:00Z', status: 'cancelled', lines: [simple('lemon-tart', 40, 1)] }),
      makeOrder({ createdAt: '2026-06-01T00:00:00Z', lines: [simple('old', 50, 1)] }),
      makeOrder({ createdAt: '2026-12-03T00:00:00Z', lines: [simple('single', 2, 1)] }),
    ];
    expect(rankBestsellers(orders, now)).toEqual(['plum-cake', 'brownie', 'cookie']);
  });

  it('shows nothing for a brand-new shop', () => {
    expect(rankBestsellers([makeOrder({ createdAt: '2026-12-09T00:00:00Z' })], now)).toEqual([]);
  });
});

describe('reminder on the order (server side)', () => {
  const base = {
    customerName: 'Kavya Das',
    whatsapp: '9847012345',
    method: 'pickup',
    fulfilDate: '2026-12-20',
    slotId: null,
    lines: [{ type: 'simple', productId: 'plum-cake', qty: 1, pricePaise: 50000 }],
  };
  const reminder = { kind: 'birthday', personName: 'Diya', date: '2026-12-20', consent: true };

  it('keeps a reminder with consent, and refuses one without', async () => {
    const { CheckoutInputSchema } = await import('@/lib/schemas');
    const { buildSiteOrder } = await import('@/lib/build-order');
    const ok = CheckoutInputSchema.parse({ ...base, reminder });
    const order = buildSiteOrder({
      id: 'o1',
      shopSlug: 'eroor-demo',
      code: 'ED-1',
      accessToken: 't',
      input: ok,
      totals: { lines: [], subtotalPaise: 0, deliveryPaise: 0, totalPaise: 0 },
      now: '2026-12-10T00:00:00Z',
    });
    expect(order.reminder).toEqual(reminder);
    expect(CheckoutInputSchema.safeParse({ ...base, reminder: { ...reminder, consent: false } }).success).toBe(false);
    expect(CheckoutInputSchema.safeParse({ ...base, reminder: { ...reminder, personName: ' ' } }).success).toBe(false);
    expect(buildSiteOrder({ ...{ id: 'o2', shopSlug: 's', code: 'C', accessToken: 't', now: '' }, input: CheckoutInputSchema.parse(base), totals: { lines: [], subtotalPaise: 0, deliveryPaise: 0, totalPaise: 0 } }).reminder).toBeUndefined();
  });
});

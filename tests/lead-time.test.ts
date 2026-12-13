import { describe, expect, it } from 'vitest';
import { formatOperatingHours, formatTime12h } from '@/lib/format';
import { calculateEarliestDates, toIstDateString } from '@/lib/lead-time';
import { getSlotAvailability } from '@/lib/slots';
import type { Order, Product, ShopConfig } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

describe('formatTime12h and formatOperatingHours', () => {
  it('formats 24h HH:mm strings to 12-hour AM/PM strings', () => {
    expect(formatTime12h('00:00')).toBe('12:00 AM');
    expect(formatTime12h('10:00')).toBe('10:00 AM');
    expect(formatTime12h('10:30')).toBe('10:30 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('18:00')).toBe('6:00 PM');
    expect(formatTime12h('20:30')).toBe('8:30 PM');
    expect(formatTime12h('21:00')).toBe('9:00 PM');
    expect(formatTime12h('bad')).toBe('bad');
  });

  it('formats operating hours with open/close times and closedDays', () => {
    expect(formatOperatingHours('10:00', '21:00', [])).toBe('Every day, 10:00 AM – 9:00 PM');
    expect(formatOperatingHours('10:30', '20:30', [1])).toBe('Tue–Sun, 10:30 AM – 8:30 PM (Mon closed)');
    expect(formatOperatingHours('10:00', '20:00', [0, 6])).toBe('Mon–Fri, 10:00 AM – 8:00 PM (Sun, Sat closed)');
    expect(formatOperatingHours('10:00', '20:00', [1, 4])).toBe('10:00 AM – 8:00 PM (Mon, Thu closed)');
  });
});

describe('toIstDateString', () => {
  it('converts UTC instants near midnight into Asia/Kolkata YYYY-MM-DD', () => {
    // 2026-12-04 18:29 UTC = 2026-12-04 23:59 IST
    expect(toIstDateString(new Date('2026-12-04T18:29:00Z'))).toBe('2026-12-04');
    // 2026-12-04 18:30 UTC = 2026-12-05 00:00 IST
    expect(toIstDateString(new Date('2026-12-04T18:30:00Z'))).toBe('2026-12-05');
  });
});

describe('IST lead-time calculation', () => {
  it('allows same-day before 11:00 IST for 0h items and pushes to next day at 11:05 IST', () => {
    const sameDayItem = { ...products.find((p) => p.orderStyle === 'simple')!, leadHours: 0 };
    const beforeCutoff = new Date('2026-12-04T05:15:00Z'); // 10:45 IST
    const afterCutoff = new Date('2026-12-04T05:35:00Z'); // 11:05 IST

    const r1 = calculateEarliestDates({
      config,
      products: [sameDayItem],
      lines: [{ type: 'simple', productId: sameDayItem.id, qty: 1, pricePaise: 100 }],
      now: beforeCutoff,
    });
    const r2 = calculateEarliestDates({
      config,
      products: [sameDayItem],
      lines: [{ type: 'simple', productId: sameDayItem.id, qty: 1, pricePaise: 100 }],
      now: afterCutoff,
    });

    expect(r1.earliestDate).toBe('2026-12-04');
    expect(r2.earliestDate).toBe('2026-12-05');
    expect(r2.days[0]).toMatchObject({
      date: '2026-12-04',
      enabled: false,
    });
  });

  it('uses the longest leadHours in a mixed tray and skips closedDays', () => {
    const fast = { ...products.find((p) => p.orderStyle === 'simple')!, id: 'fast', leadHours: 6 };
    const slow = {
      ...products.find((p) => p.orderStyle === 'options')!,
      id: 'slow',
      name: 'Celebration Cake',
      leadHours: 48,
    };
    const cfg = { ...config, closedDays: [0] }; // Sunday closed
    const fridayMorning = new Date('2026-12-04T04:00:00Z'); // Fri 09:30 IST -> +48h = Sun (closed) -> Mon 2026-12-07

    const res = calculateEarliestDates({
      config: cfg,
      products: [fast, slow],
      lines: [
        { type: 'simple', productId: 'fast', qty: 1, pricePaise: 100 },
        { type: 'options', productId: 'slow', choices: {}, qty: 1, pricePaise: 100 },
      ],
      now: fridayMorning,
    });

    expect(res.earliestDate).toBe('2026-12-07');
    expect(res.reasonItemName).toBe('Celebration Cake');
    expect(res.reasonHours).toBe(48);
    expect(res.days.find((d) => d.date === '2026-12-05')?.disabledReason).toBe('Needs 48h notice');
    expect(res.days.find((d) => d.date === '2026-12-06')?.disabledReason).toBe('Closed');
  });

  it('expands box line items for leadHours, seasonal windows, availableDays, and sold-out days', () => {
    const boxItemA: Product = {
      ...products[0],
      id: 'box-a',
      name: 'Pistachio Macaron',
      leadHours: 12,
    };
    const boxItemB: Product = {
      ...products[1],
      id: 'box-b',
      name: 'Plum Seasonal Tart',
      leadHours: 24,
      seasonal: { start: '2026-12-08', end: '2026-12-12' },
      availableDays: [2, 3, 4, 5, 6], // Tue-Sat only (not Sun/Mon)
    };
    const fridayMorning = new Date('2026-12-04T04:00:00Z'); // Fri 09:30 IST

    const res = calculateEarliestDates({
      config: { ...config, closedDays: [1], bookingWindowDays: 10 }, // Mon closed
      products: [boxItemA, boxItemB],
      lines: [
        {
          type: 'box',
          boxId: 'tasting-box',
          size: 4,
          items: [
            { productId: 'box-a', qty: 2 },
            { productId: 'box-b', qty: 2 },
          ],
          pricePaise: 52000,
        },
      ],
      soldOutProductIdsByDay: {
        '2026-12-08': ['box-b'],
      },
      now: fridayMorning,
    });

    // Dec 4: Needs 24h notice; Dec 5-6: Seasonal; Dec 7: Closed (Mon); Dec 8: Sold out -> Dec 9
    expect(res.reasonItemName).toBe('Plum Seasonal Tart');
    expect(res.reasonHours).toBe(24);
    expect(res.days.find((d) => d.date === '2026-12-06')?.disabledReason).toBe('Seasonal');
    expect(res.days.find((d) => d.date === '2026-12-07')?.disabledReason).toBe('Closed');
    expect(res.days.find((d) => d.date === '2026-12-08')?.disabledReason).toBe('Sold out');
    expect(res.earliestDate).toBe('2026-12-09');
    expect(res.days.find((d) => d.date === '2026-12-13')?.enabled).toBe(false);
  });

  it('respects availableDays for non-closed weekdays and returns null when no day is available', () => {
    const weekendOnly: Product = {
      ...products[4],
      id: 'weekend-loaf',
      leadHours: 0,
      availableDays: [6, 0], // Sat & Sun only
      seasonal: { start: '2026-12-20', end: '2026-12-25' },
    };
    const fridayMorning = new Date('2026-12-04T04:00:00Z');

    const rAvailable = calculateEarliestDates({
      config: { ...config, bookingWindowDays: 7 },
      products: [{ ...weekendOnly, seasonal: undefined }],
      lines: [{ type: 'simple', productId: 'weekend-loaf', qty: 1, pricePaise: 38000 }],
      now: fridayMorning,
    });
    expect(rAvailable.days.find((d) => d.date === '2026-12-04')?.enabled).toBe(false);
    expect(rAvailable.earliestDate).toBe('2026-12-05'); // Saturday

    const rNone = calculateEarliestDates({
      config: { ...config, bookingWindowDays: 7 },
      products: [weekendOnly],
      lines: [{ type: 'simple', productId: 'weekend-loaf', qty: 1, pricePaise: 38000 }],
      now: fridayMorning,
    });
    expect(rNone.earliestDate).toBeNull();
  });

  it('handles an empty tray cleanly', () => {
    const fridayMorning = new Date('2026-12-04T04:00:00Z'); // Fri 09:30 IST
    const res = calculateEarliestDates({
      config,
      products,
      lines: [],
      now: fridayMorning,
    });

    expect(res.earliestDate).toBe('2026-12-04');
    expect(res.reasonItemName).toBeNull();
    expect(res.reasonHours).toBe(0);
    expect(res.days).toHaveLength(config.bookingWindowDays);
  });

  it('disables today after 18:00 IST cut-off even when closing time is 21:00, leaving tomorrow enabled', () => {
    const sameDayItem = { ...products.find((p) => p.orderStyle === 'simple')!, leadHours: 0 };
    const cfg: ShopConfig = {
      ...config,
      openTime: '10:00',
      closeTime: '21:00',
      sameDayCutoff: '18:00',
      closedDays: [],
    };
    const at1830Ist = new Date('2026-12-04T13:00:00Z'); // 18:30 IST

    const res = calculateEarliestDates({
      config: cfg,
      products: [sameDayItem],
      lines: [{ type: 'simple', productId: sameDayItem.id, qty: 1, pricePaise: sameDayItem.pricePaise }],
      now: at1830Ist,
    });

    expect(res.days[0]).toMatchObject({
      date: '2026-12-04',
      enabled: false,
      disabledReason: 'Past 18:00 cutoff',
    });
    expect(res.days[1]).toMatchObject({
      date: '2026-12-05',
      enabled: true,
    });
    expect(res.earliestDate).toBe('2026-12-05');
  });
});

describe('getSlotAvailability', () => {
  function makeOrder(overrides: Partial<Order>): Order {
    return {
      id: 'ord-1',
      shopSlug: 'eroor-demo',
      code: 'ED-101',
      accessToken: 'tok',
      status: 'confirmed',
      paymentStatus: 'unpaid',
      paidPaise: 0,
      depositPaise: 0,
      customerName: 'Asha',
      whatsapp: '919876543210',
      method: 'pickup',
      fulfilDate: '2026-12-05',
      slotId: 'morning',
      lines: [],
      subtotalPaise: 38000,
      deliveryPaise: 0,
      totalPaise: 38000,
      source: 'site',
      createdAt: '2026-12-04T04:00:00Z',
      statusChangedAt: '2026-12-04T04:00:00Z',
      ...overrides,
    };
  }

  it('counts active orders per slot for the target date and ignores cancelled & null-slot orders', () => {
    const orders: Order[] = [
      makeOrder({ id: 'o1', slotId: 'morning', status: 'new' }),
      makeOrder({ id: 'o2', slotId: 'morning', status: 'confirmed' }),
      makeOrder({ id: 'o3', slotId: 'morning', status: 'cancelled' }), // ignored
      makeOrder({ id: 'o4', slotId: null, status: 'confirmed', source: 'enquiry' }), // ignored
      makeOrder({ id: 'o5', slotId: 'morning', fulfilDate: '2026-12-06', status: 'confirmed' }), // other day
      ...Array.from({ length: 11 }, (_, idx) =>
        makeOrder({ id: `af-${idx}`, slotId: 'afternoon', status: 'preparing' }),
      ),
    ];

    const slots = getSlotAvailability(config, orders, '2026-12-05');

    expect(slots).toEqual([
      { id: 'morning', label: '11:00 AM – 1:30 PM', remaining: 6, full: false },
      { id: 'afternoon', label: '2:00 PM – 5:00 PM', remaining: 0, full: true },
      { id: 'evening', label: '5:30 PM – 8:00 PM', remaining: 10, full: false },
    ]);
  });

  it('defaults capacity to 10 when slot.capacity is omitted', () => {
    const cfgWithoutCap: ShopConfig = {
      ...config,
      slots: [{ id: 'morning', label: '11:00 AM – 1:30 PM' }],
    };

    const slots = getSlotAvailability(cfgWithoutCap, [makeOrder({ slotId: 'morning' })], '2026-12-05');
    expect(slots).toEqual([
      { id: 'morning', label: '11:00 AM – 1:30 PM', remaining: 9, full: false },
    ]);
  });
});

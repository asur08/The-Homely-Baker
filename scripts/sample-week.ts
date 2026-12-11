// A believable busy stretch for the landing page's kitchen screenshots (scripts/landing-shots.ts):
// about 28 orders over eight weeks for the candy-demo shop, with repeat customers and a real-looking
// bestseller list. Screenshot data only: never loaded by the app itself.
import { buildSiteOrder } from '@/lib/build-order';
import { addDaysToDateString } from '@/lib/lead-time';
import { recalculateOrderTotals } from '@/lib/pricing';
import { config } from '@/tenants/candy-demo/config';
import { products } from '@/tenants/candy-demo/products';
import type { Order, OrderStatus, TrayLine } from '@/lib/types';

// Fictional customers; the numbers are clearly made up (90000 000xx).
const CUSTOMERS = [
  'Meera Joseph', 'Arjun Nair', 'Fathima Rahman', 'Anu Thomas', 'Rahul Menon', 'Divya Pillai', 'Sneha George',
  'Nikhil Varma', 'Aysha Kareem', 'Joel Mathew', 'Lakshmi Iyer', 'Vivek Krishnan', 'Neha Paul', 'Hari Shankar',
  'Riya Abraham', 'Sanjay Kurup', 'Teena Jacob', 'Adil Basheer', 'Gayathri Nambiar', 'Kevin Antony',
];

const CAKE = (weight: string, finish: string, message: string): TrayLine => ({
  type: 'options',
  productId: 'malt-biscuit-mousse-cake',
  choices: { weight, finish, message },
  qty: 1,
  pricePaise: 0,
});
const BOX = (size: number, items: [string, number][]): TrayLine => ({
  type: 'box',
  boxId: 'treat-box',
  size,
  items: items.map(([productId, qty]) => ({ productId, qty })),
  pricePaise: 0,
});
const ROLL = (productId: string, qty: number): TrayLine => ({ type: 'simple', productId, qty, pricePaise: 0 });

const BASKETS: TrayLine[][] = [
  [CAKE('1kg', 'spiced-cookie-drip', 'Happy Birthday Ammu')],
  [BOX(6, [['pistachio-macaron', 2], ['malt-biscuit-cheesecake', 2], ['red-velvet-brownie', 2]])],
  [ROLL('blueberry-cinnamon-roll', 2)],
  [CAKE('500g', 'macaron-crown', 'Happy Anniversary')],
  [BOX(12, [['pistachio-macaron', 4], ['blueberry-macaron', 4], ['lavender-caramel-macaron', 4]])],
  [ROLL('caramel-walnut-roll', 1), BOX(4, [['spiced-cookie-blondie', 2], ['red-velvet-brownie', 2]])],
  [CAKE('1.5kg', 'spiced-cookie-drip', 'Congrats Diya!')],
  [BOX(6, [['malt-biscuit-cheesecake', 3], ['pistachio-macaron', 3]])],
];

/** Orders for the eight weeks before `today` (IST date), plus a few for today and tomorrow. */
export function sampleWeekOrders(today: string): Order[] {
  const orders: Order[] = [];
  for (let i = 0; i < 28; i += 1) {
    const daysAgo = i < 6 ? -(i % 2) : Math.round((i - 5) * 2.1);
    const fulfilDate = addDaysToDateString(today, -daysAgo);
    const upcoming = daysAgo <= 0;
    const status: OrderStatus = upcoming ? (['new', 'confirmed', 'preparing'] as const)[i % 3] : 'handed';
    // A few regulars come back, so "repeat customers" looks like a real shop.
    const customer = CUSTOMERS[(i * 7) % CUSTOMERS.length];
    const basket = BASKETS[(i * 3) % BASKETS.length];
    const totals = recalculateOrderTotals(config, products, basket, 'pickup');
    const createdAt = new Date(`${addDaysToDateString(fulfilDate, -2)}T10:00:00+05:30`).toISOString();
    const order = buildSiteOrder({
      id: `sample-${i}`,
      shopSlug: config.slug,
      code: `CD-${(4100 + i * 7).toString(16).toUpperCase()}`,
      accessToken: `sample-${i}`,
      advancePercent: config.advancePercent,
      input: {
        customerName: customer,
        whatsapp: `90000000${String(10 + CUSTOMERS.indexOf(customer)).padStart(2, '0')}`,
        method: 'pickup',
        fulfilDate,
        slotId: config.slots[i % config.slots.length].id,
        lines: basket,
      },
      totals,
      now: createdAt,
    });
    orders.push({
      ...order,
      status,
      paymentStatus: status === 'handed' ? 'paid' : status === 'new' ? 'unpaid' : 'deposit_paid',
      paidPaise: status === 'handed' ? order.totalPaise : status === 'new' ? 0 : order.depositPaise,
      ...(status !== 'new' ? { confirmedAt: createdAt } : {}),
    });
  }
  return orders;
}

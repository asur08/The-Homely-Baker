import type { Order, Product, TrayLine } from '@/lib/types';

let n = 0;

/** A small order for Stage D tests; override what matters. */
export function makeOrder(patch: Partial<Order> & { lines?: TrayLine[] } = {}): Order {
  n += 1;
  const lines = patch.lines ?? [{ type: 'simple', productId: 'plum-cake', qty: 1, pricePaise: 50000 }];
  const subtotal = lines.reduce((s, l) => s + l.pricePaise, 0);
  return {
    id: `order-${n}`,
    shopSlug: 'eroor-demo',
    code: `ED-${String(n).padStart(4, '0')}`,
    accessToken: 'token',
    status: 'handed',
    paymentStatus: 'paid',
    paidPaise: subtotal,
    depositPaise: 0,
    customerName: 'Anu Joseph',
    whatsapp: '9847012345',
    method: 'pickup',
    fulfilDate: '2026-12-05',
    slotId: null,
    lines,
    subtotalPaise: subtotal,
    deliveryPaise: 0,
    totalPaise: subtotal,
    source: 'site',
    createdAt: '2026-12-01T10:00:00.000Z',
    statusChangedAt: '2026-12-01T10:00:00.000Z',
    ...patch,
  };
}

export function makeProduct(id: string, name: string, pricePaise: number, patch: Partial<Product> = {}): Product {
  return {
    id,
    name,
    tagline: '',
    category: 'cakes',
    occasions: [],
    orderStyle: 'simple',
    pricePaise,
    unit: 'each',
    tags: [],
    eggless: false,
    veg: true,
    leadHours: 24,
    shape: 'round',
    bg: '#f5e6d3',
    featured: false,
    active: true,
    sort: 0,
    ...patch,
  };
}

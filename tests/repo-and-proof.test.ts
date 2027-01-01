// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeProofMetrics } from '@/lib/proof';
import { writeStorage } from '@/lib/repo/demo-storage';
import { createDemoOrderRepository, createDemoShopRepository } from '@/lib/repo/demo';
import { getOrderRepository, getShopRepository } from '@/lib/repo';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import type { Enquiry, Order } from '@/lib/types';
import { NEAR_PIN, NEAR_PINCODE } from './fixtures/delivery-pins';

describe('DemoShopRepository', () => {
  it('resolves eroor-demo config, products, and copy and returns null/empty for unknown shops', async () => {
    const shopRepo = createDemoShopRepository();
    const shop = await shopRepo.getShopBySlug('eroor-demo');
    expect(shop?.name).toBe(config.name);

    const shopProducts = await shopRepo.listProducts('eroor-demo');
    expect(shopProducts).toHaveLength(products.length);

    const copy = await shopRepo.getCopy('eroor-demo');
    expect(copy?.heroPrimaryCta).toBeTruthy();

    expect(await shopRepo.getShopBySlug('non-existent')).toBeNull();
    expect(await shopRepo.listProducts('non-existent')).toEqual([]);
    expect(await shopRepo.getCopy('non-existent')).toBeNull();
  });
});

describe('demo OrderRepository isolation and proof tracking', () => {
  beforeEach(() => {
    localStorage.clear();
    delete process.env.NEXT_PUBLIC_DATA_MODE;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.NEXT_PUBLIC_DATA_MODE;
  });

  it('isolates orders, enquiries, and settings strictly by shopSlug', async () => {
    const repo = createDemoOrderRepository();
    const simple = products.find((p) => p.orderStyle === 'simple')!;
    const created = await repo.createOrder('eroor-demo', {
      customerName: 'Anu',
      whatsapp: '9876543210',
      method: 'pickup',
      fulfilDate: '2026-12-10',
      slotId: config.slots[0].id,
      lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: 0 }],
    });

    expect(await repo.listOrders('eroor-demo')).toHaveLength(1);
    expect(await repo.listOrders('other-shop')).toHaveLength(0);
    expect(await repo.getOrderByCode('eroor-demo', created.code.toLowerCase())).toMatchObject({
      id: created.id,
      shopSlug: 'eroor-demo',
    });
    expect(await repo.getOrderByCode('other-shop', created.code)).toBeNull();

    await repo.createEnquiry('eroor-demo', {
      occasion: 'Birthday',
      neededDate: '2026-12-12',
      weightKg: 1.5,
      flavour: 'Chocolate Truffle',
      eggless: true,
      notes: 'Minimal icing',
      photoUrls: [],
      method: 'pickup',
      customerName: 'Anu',
      whatsapp: '9876543210',
    });
    expect(await repo.listEnquiries('eroor-demo')).toHaveLength(1);
    expect(await repo.listEnquiries('other-shop')).toHaveLength(0);

    await repo.setTakingOrders('eroor-demo', false);
    expect((await repo.getSettings('eroor-demo')).takingOrders).toBe(false);
    expect((await repo.getSettings('other-shop')).takingOrders).toBe(true);
  });

  it('recomputes canonical prices and rejects orders when shop is paused or unknown', async () => {
    const repo = createDemoOrderRepository();
    const simple = products.find((p) => p.orderStyle === 'simple')!;

    const order = await repo.createOrder('eroor-demo', {
      customerName: 'Meera',
      whatsapp: '9876543210',
      method: 'delivery',
      pin: NEAR_PIN,
      pincode: NEAR_PINCODE,
      address: 'Eroor South Junction',
      fulfilDate: '2026-12-10',
      slotId: null,
      lines: [{ type: 'simple', productId: simple.id, qty: 2, pricePaise: 1 }],
    });

    expect(order.subtotalPaise).toBe(simple.pricePaise * 2);
    expect(order.deliveryPaise).toBe(4000);
    expect(order.totalPaise).toBe(simple.pricePaise * 2 + 4000);
    expect(order.status).toBe('new');
    expect(order.paymentStatus).toBe('unpaid');
    expect(order.paidPaise).toBe(0);
    expect(order.depositPaise).toBe(Math.ceil(order.totalPaise / 2 / 100) * 100);
    expect(order.source).toBe('site');
    expect(order.slotId).toBeNull();

    await repo.setTakingOrders('eroor-demo', false);
    await expect(
      repo.createOrder('eroor-demo', {
        customerName: 'Meera',
        whatsapp: '9876543210',
        method: 'pickup',
        fulfilDate: '2026-12-10',
        slotId: config.slots[0].id,
        lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: 0 }],
      }),
    ).rejects.toThrow();

    await expect(
      repo.createOrder('missing-shop', {
        customerName: 'Meera',
        whatsapp: '9876543210',
        method: 'pickup',
        fulfilDate: '2026-12-10',
        slotId: null,
        lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: 0 }],
      }),
    ).rejects.toThrow();
  });

  it('demo createOrder enforces delivery minimum, slot capacity, and terminal status guards', async () => {
    const repo = createDemoOrderRepository();
    const simple = products.find((p) => p.orderStyle === 'simple')!; // ₹380 (< ₹500 minDeliveryOrderPaise)

    // Below delivery minimum
    await expect(
      repo.createOrder('eroor-demo', {
        customerName: 'Meera',
        whatsapp: '9876543210',
        method: 'delivery',
        pin: NEAR_PIN,
      pincode: NEAR_PINCODE,
        address: 'Eroor South Junction',
        fulfilDate: '2026-12-20',
        slotId: config.slots[0].id,
        lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: simple.pricePaise }],
      }),
    ).rejects.toThrow(/minimum order/);

    // Fill slot capacity (morning = 8) then reject 9th
    for (let i = 0; i < config.slots[0].capacity!; i++) {
      await repo.createOrder('eroor-demo', {
        customerName: `Guest ${i}`,
        whatsapp: '9876543210',
        method: 'pickup',
        fulfilDate: '2026-12-20',
        slotId: config.slots[0].id,
        lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: simple.pricePaise }],
      });
    }
    await expect(
      repo.createOrder('eroor-demo', {
        customerName: 'Guest 9',
        whatsapp: '9876543210',
        method: 'pickup',
        fulfilDate: '2026-12-20',
        slotId: config.slots[0].id,
        lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: simple.pricePaise }],
      }),
    ).rejects.toThrow(/slot/i);

    // Terminal status guards on demo updateOrderStatus
    const list = await repo.listOrders('eroor-demo');
    await repo.updateOrderStatus('eroor-demo', list[0].id, 'cancelled');
    await expect(repo.updateOrderStatus('eroor-demo', list[0].id, 'confirmed')).rejects.toThrow(/cancelled/i);

    await repo.updateOrderStatus('eroor-demo', list[1].id, 'handed');
    await expect(repo.updateOrderStatus('eroor-demo', list[1].id, 'cancelled')).rejects.toThrow(/completed|handed/i);
  });

  it('excludes unconfirmed new orders from Confirmed ₹ and converts enquiries cleanly', async () => {
    const repo = createDemoOrderRepository();
    const simple = products.find((p) => p.orderStyle === 'simple')!;
    const newOrder = await repo.createOrder('eroor-demo', {
      customerName: 'Unconfirmed',
      whatsapp: '9876543210',
      method: 'pickup',
      fulfilDate: '2026-12-10',
      slotId: config.slots[0].id,
      lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: 0 }],
    });

    let metrics = computeProofMetrics(await repo.listOrders('eroor-demo'), []);
    expect(metrics.confirmedCount).toBe(0);
    expect(metrics.bookedPaise).toBe(0);

    const enq = await repo.createEnquiry('eroor-demo', {
      occasion: 'Birthday',
      neededDate: '2026-12-12',
      weightKg: 2,
      flavour: 'Chocolate Truffle',
      eggless: true,
      notes: 'Gold drip',
      photoUrls: [],
      method: 'delivery',
      pin: NEAR_PIN,
      pincode: NEAR_PINCODE,
      address: 'Near Eroor Temple',
      landmark: 'Opposite library',
      customerName: 'Dev',
      whatsapp: '9876543211',
    });
    await repo.saveQuote('eroor-demo', enq.id, {
      quotePaise: 240000,
      depositPaise: 100000,
      quoteNote: 'Includes topper',
    });
    const converted = await repo.convertEnquiryToOrder('eroor-demo', enq.id);

    expect(converted.status).toBe('confirmed');
    expect(converted.confirmedAt).toBeTruthy();
    expect(converted.source).toBe('enquiry');
    expect(converted.slotId).toBeNull();
    expect(converted.lines).toEqual([]);
    expect(converted.depositPaise).toBe(100000);
    expect(converted.address).toBe('Near Eroor Temple');
    expect(converted.landmark).toBe('Opposite library');
    expect(converted.totalPaise).toBe(240000 + 4000);

    // Prevent duplicate conversion
    await expect(repo.convertEnquiryToOrder('eroor-demo', enq.id)).rejects.toThrow();

    await repo.updateOrderPayment('eroor-demo', converted.id, 'deposit_paid', 100000);
    metrics = computeProofMetrics(
      await repo.listOrders('eroor-demo'),
      await repo.listEnquiries('eroor-demo'),
    );
    expect(metrics.confirmedCount).toBe(1);
    expect(metrics.pendingNewCount).toBe(1);
    expect(metrics.bookedPaise).toBe(converted.totalPaise);
    expect(metrics.collectedPaise).toBe(100000);
    expect(metrics.conversionPct).toBe(100);
    expect(newOrder.status).toBe('new');

    const confirmedSiteOrder = await repo.updateOrderStatus('eroor-demo', newOrder.id, 'confirmed');
    expect(confirmedSiteOrder.confirmedAt).toBeTruthy();
    const afterConfirmMetrics = computeProofMetrics(
      await repo.listOrders('eroor-demo'),
      await repo.listEnquiries('eroor-demo'),
    );
    expect(afterConfirmMetrics.confirmedCount).toBe(2);
    expect(afterConfirmMetrics.pendingNewCount).toBe(0);
    expect(afterConfirmMetrics.bookedPaise).toBe(converted.totalPaise + newOrder.totalPaise);
  });

  it('demo getOrderByCode requires the matching token', async () => {
    const repo = createDemoOrderRepository();
    const simple = products.find((p) => p.orderStyle === 'simple')!;
    const input = {
      customerName: 'Anu',
      whatsapp: '9876543210',
      method: 'pickup' as const,
      fulfilDate: '2026-12-10',
      slotId: config.slots[0].id,
      lines: [{ type: 'simple' as const, productId: simple.id, qty: 1, pricePaise: 0 }],
    };
    const first = await repo.createOrder('eroor-demo', input);
    const second = await repo.createOrder('eroor-demo', input);
    expect(first.accessToken).toMatch(/^[A-Za-z0-9_-]{32}$/);

    expect((await repo.getOrderByCode('eroor-demo', first.code, first.accessToken))?.id).toBe(first.id);
    expect(await repo.getOrderByCode('eroor-demo', first.code, 'wrong')).toBeNull();
    expect(await repo.getOrderByCode('eroor-demo', second.code, first.accessToken)).toBeNull();
    expect((await repo.getOrderByCode('eroor-demo', first.code))?.id).toBe(first.id);
  });

  it('treats legacy orders without a token as staff-only', async () => {
    const repo = createDemoOrderRepository();
    writeStorage('orders:eroor-demo', [
      { id: 'old', shopSlug: 'eroor-demo', code: 'ED-2222', lines: [] },
    ]);
    expect(await repo.getOrderByCode('eroor-demo', 'ED-2222', '')).toBeNull();
    expect(await repo.getOrderByCode('eroor-demo', 'ED-2222', 'anything')).toBeNull();
    expect((await repo.getOrderByCode('eroor-demo', 'ED-2222'))?.id).toBe('old');
  });

  it('excludes cancelled orders from bookedPaise and collectedPaise in computeProofMetrics', () => {
    const baseOrder: Order = {
      id: 'ord-1',
      shopSlug: 'eroor-demo',
      code: 'ED-2345',
      status: 'handed',
      paymentStatus: 'paid',
      paidPaise: 50000,
      depositPaise: 0,
      customerName: 'Asha',
      whatsapp: '9876543210',
      method: 'pickup',
      fulfilDate: '2026-12-10',
      slotId: 'morning',
      lines: [],
      subtotalPaise: 50000,
      deliveryPaise: 0,
      totalPaise: 50000,
      source: 'site',
      accessToken: 'tok-1',
      createdAt: '2026-12-04T10:00:00Z',
      confirmedAt: '2026-12-04T10:05:00Z',
      statusChangedAt: '2026-12-04T12:00:00Z',
    };
    const cancelledOrder: Order = {
      ...baseOrder,
      id: 'ord-2',
      code: 'ED-6789',
      status: 'cancelled',
      paidPaise: 25000,
      totalPaise: 70000,
    };
    const enquiries: Enquiry[] = [
      {
        id: 'enq-1',
        shopSlug: 'eroor-demo',
        status: 'won',
        occasion: 'Birthday',
        neededDate: '2026-12-12',
        weightKg: 1,
        flavour: 'Vanilla',
        eggless: true,
        notes: '',
        photoUrls: [],
        method: 'pickup',
        customerName: 'Asha',
        whatsapp: '9876543210',
        createdAt: '2026-12-04T09:00:00Z',
      },
      {
        id: 'enq-2',
        shopSlug: 'eroor-demo',
        status: 'quoted',
        occasion: 'Anniversary',
        neededDate: '2026-12-13',
        weightKg: 2,
        flavour: 'Chocolate',
        eggless: false,
        notes: '',
        photoUrls: [],
        method: 'pickup',
        customerName: 'Bala',
        whatsapp: '9876543211',
        createdAt: '2026-12-04T09:30:00Z',
      },
      {
        id: 'enq-3',
        shopSlug: 'eroor-demo',
        status: 'lost',
        occasion: 'Office',
        neededDate: '2026-12-14',
        weightKg: 1,
        flavour: 'Coffee',
        eggless: true,
        notes: '',
        photoUrls: [],
        method: 'pickup',
        customerName: 'Chitra',
        whatsapp: '9876543212',
        createdAt: '2026-12-04T09:45:00Z',
      },
    ];

    const metrics = computeProofMetrics([baseOrder, cancelledOrder], enquiries);
    expect(metrics).toEqual({
      confirmedCount: 1,
      pendingNewCount: 0,
      bookedPaise: 50000,
      collectedPaise: 50000,
      enquiryCount: 3,
      wonEnquiryCount: 1,
      conversionPct: 33,
    });
  });

  it('notifies slug-scoped subscribers via BroadcastChannel and storage events without leaking across shops', async () => {
    const repo = createDemoOrderRepository();
    const eroorCb = vi.fn();
    const otherCb = vi.fn();

    const unsubEroor = repo.subscribe('eroor-demo', eroorCb);
    const unsubOther = repo.subscribe('other-shop', otherCb);

    await repo.setTakingOrders('eroor-demo', false);
    expect(eroorCb).toHaveBeenCalledTimes(1);
    expect(otherCb).not.toHaveBeenCalled();

    // Simulate cross-tab storage event for eroor-demo vs other-shop
    window.dispatchEvent(new StorageEvent('storage', { key: 'orders:eroor-demo' }));
    expect(eroorCb).toHaveBeenCalledTimes(2);
    expect(otherCb).not.toHaveBeenCalled();

    window.dispatchEvent(new StorageEvent('storage', { key: 'orders:other-shop' }));
    expect(eroorCb).toHaveBeenCalledTimes(2);
    expect(otherCb).toHaveBeenCalledTimes(1);

    unsubEroor();
    unsubOther();
  });

  it('does not double-fire same-tab subscribers when BroadcastChannel delivers across instances', async () => {
    class SpecBroadcastChannel {
      private static channels = new Map<string, Set<SpecBroadcastChannel>>();
      readonly name: string;
      onmessage: ((event: MessageEvent) => void) | null = null;
      private closed = false;

      constructor(name: string) {
        this.name = name;
        let peers = SpecBroadcastChannel.channels.get(name);
        if (!peers) {
          peers = new Set();
          SpecBroadcastChannel.channels.set(name, peers);
        }
        peers.add(this);
      }

      postMessage(data: unknown): void {
        if (this.closed) return;
        const peers = SpecBroadcastChannel.channels.get(this.name);
        if (!peers) return;
        for (const peer of peers) {
          if (peer !== this && !peer.closed && peer.onmessage) {
            peer.onmessage(new MessageEvent('message', { data }));
          }
        }
      }

      close(): void {
        this.closed = true;
        SpecBroadcastChannel.channels.get(this.name)?.delete(this);
      }
    }

    vi.stubGlobal('BroadcastChannel', SpecBroadcastChannel);

    const repo = createDemoOrderRepository();
    const cb = vi.fn();
    const unsub = repo.subscribe('eroor-demo', cb);

    await repo.setTakingOrders('eroor-demo', false);
    expect(cb).toHaveBeenCalledTimes(1);

    // Cross-tab BroadcastChannel message for the same shop still notifies
    const otherTabChannel = new SpecBroadcastChannel('platform-orders:eroor-demo');
    otherTabChannel.postMessage({ type: 'sync', slug: 'eroor-demo', senderId: 'other-tab' });
    expect(cb).toHaveBeenCalledTimes(2);
    otherTabChannel.close();

    // Cross-tab BroadcastChannel message for another shop stays isolated
    const otherShopChannel = new SpecBroadcastChannel('platform-orders:other-shop');
    otherShopChannel.postMessage({ type: 'sync', slug: 'other-shop', senderId: 'other-tab' });
    expect(cb).toHaveBeenCalledTimes(2);
    otherShopChannel.close();

    unsub();
  });

  it('handles SSR (no window / no BroadcastChannel) gracefully', async () => {
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('BroadcastChannel', undefined);

    const repo = createDemoOrderRepository();
    expect(await repo.listOrders('eroor-demo')).toEqual([]);
    expect(await repo.listEnquiries('eroor-demo')).toEqual([]);
    expect(await repo.getSettings('eroor-demo')).toEqual({
      shopSlug: 'eroor-demo',
      takingOrders: true,
    });

    const unsub = repo.subscribe('eroor-demo', () => {});
    expect(() => unsub()).not.toThrow();
  });

  it('factory returns demo repos by default', async () => {
    expect(getShopRepository()).toBeDefined();
    expect(getOrderRepository()).toBeDefined();
    expect(await getShopRepository().getShopByDomain('cakes.example.com')).toBeNull();
  });

  it('live mode without env explains what is missing', () => {
    const saved = {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    };
    process.env.NEXT_PUBLIC_DATA_MODE = 'live';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
    try {
      const message =
        'Live mode needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. See .env.example.';
      expect(() => getShopRepository()).toThrow(message);
      expect(() => getOrderRepository()).toThrow(message);
    } finally {
      if (saved.url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = saved.url;
      if (saved.key === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = saved.key;
    }
  });

  it('live mode with env returns live repositories without loading Supabase up front', () => {
    process.env.NEXT_PUBLIC_DATA_MODE = 'live';
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    try {
      const shopRepo = getShopRepository();
      const orderRepo = getOrderRepository();
      expect(shopRepo).not.toBe(createDemoShopRepository());
      expect(typeof shopRepo.getShopByDomain).toBe('function');
      expect((shopRepo as unknown as { then?: unknown }).then).toBeUndefined();
      const unsubscribe = orderRepo.subscribe('eroor-demo', () => {});
      expect(typeof unsubscribe).toBe('function');
      unsubscribe();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('rejects a paid amount above the order total', async () => {
    const repo = createDemoOrderRepository();
    const simple = products.find((p) => p.orderStyle === 'simple')!;
    const order = await repo.createOrder('eroor-demo', {
      customerName: 'Anu',
      whatsapp: '9876543210',
      method: 'pickup',
      fulfilDate: '2026-12-10',
      slotId: config.slots[0].id,
      lines: [{ type: 'simple', productId: simple.id, qty: 1, pricePaise: 0 }],
    });
    await expect(
      repo.updateOrderPayment('eroor-demo', order.id, 'paid', order.totalPaise + 1),
    ).rejects.toThrow('Paid amount cannot be more than the order total');
    expect((await repo.updateOrderPayment('eroor-demo', order.id, 'paid', order.totalPaise)).paidPaise).toBe(
      order.totalPaise,
    );
  });
});

describe('writeStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports a full browser storage clearly', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(() => writeStorage('k', 1)).toThrow(
      'Your browser storage is full. Remove a photo or try a smaller one.',
    );
  });
});

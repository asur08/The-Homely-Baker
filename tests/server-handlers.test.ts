import { describe, expect, it, vi } from 'vitest';
import { OrderRejection } from '@/lib/order-validation';
import { handleCreateEnquiry } from '@/lib/server/create-enquiry';
import { handleCreateOrder, type OrderDeps } from '@/lib/server/create-order';
import type { EnquiryDeps } from '@/lib/server/create-enquiry';
import { OrderCodeConflict, UnknownShopError } from '@/lib/server/errors';
import type { Enquiry, Order, ShopSettings, TrayLine } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

const NOW = new Date('2026-12-15T04:30:00Z'); // Tuesday 10:00 IST
const SHOP_ID = '7e57ab1e-0000-4000-8000-000000000001';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const rolls = (qty: number, pricePaise = 38000 * qty): TrayLine => ({
  type: 'simple',
  productId: 'wheat-cinnamon-rolls-4',
  qty,
  pricePaise,
});

const orderBody = (over: Record<string, unknown> = {}) => ({
  customerName: 'Asha',
  whatsapp: '9000000002',
  method: 'pickup',
  fulfilDate: '2026-12-16',
  slotId: 'afternoon',
  lines: [rolls(2)],
  ...over,
});

const enquiryBody = (over: Record<string, unknown> = {}) => ({
  occasion: 'birthday',
  neededDate: '2026-12-18',
  weightKg: 1,
  flavour: 'Chocolate',
  eggless: false,
  notes: '',
  photoUrls: [],
  method: 'pickup',
  customerName: 'Asha',
  whatsapp: '9000000002',
  ...over,
});

function fakeDeps(settings: ShopSettings = { shopSlug: 'eroor-demo', takingOrders: true }) {
  const placeOrder = vi.fn<OrderDeps['placeOrder']>(async () => undefined);
  const insertEnquiry = vi.fn<EnquiryDeps['insertEnquiry']>(async () => undefined);
  const deps: OrderDeps & EnquiryDeps = {
    getShop: async (slug) => (slug === 'eroor-demo' ? { id: SHOP_ID, config, products } : null),
    isShopLive: async () => true,
    getSettings: async () => settings,
    listOrdersForDate: async () => [],
    listSoldOut: async () => [],
    placeOrder,
    insertEnquiry,
    supabaseUrl: 'https://test.supabase.co',
    now: () => NOW,
  };
  const stored = (call = 0): Order => placeOrder.mock.calls[call][1];
  return { deps, placeOrder, insertEnquiry, stored };
}

describe('handleCreateOrder', () => {
  it('creates an order with canonical totals and a token', async () => {
    const { deps, placeOrder } = fakeDeps();
    const res = await handleCreateOrder(deps, 'eroor-demo', orderBody());
    const { order } = res.body as { order: Order };
    expect(res.status).toBe(201);
    expect(order.totalPaise).toBe(76000);
    expect(order.accessToken).toHaveLength(32);
    expect(placeOrder).toHaveBeenCalledTimes(1);
    const [shopId, placed, slotCapacity, dailyLimits] = placeOrder.mock.calls[0];
    expect(shopId).toBe(SHOP_ID);
    expect(slotCapacity).toBe(10);
    expect(dailyLimits).toEqual({ 'wheat-cinnamon-rolls-4': 18 });
    expect(placed).toEqual(order);
  });

  it('passes dailyLimits for limited items to placeOrder and maps daily_limit_exceeded', async () => {
    const { deps, placeOrder } = fakeDeps();
    const limitedProducts = products.map((p) =>
      p.id === 'wheat-cinnamon-rolls-4' ? { ...p, dailyLimit: 5 } : p,
    );
    const limitedDeps = {
      ...deps,
      getShop: async (slug: string) => (slug === 'eroor-demo' ? { id: SHOP_ID, config, products: limitedProducts } : null),
    };
    const res = await handleCreateOrder(limitedDeps, 'eroor-demo', orderBody());
    expect(res.status).toBe(201);
    expect(placeOrder.mock.calls[0][3]).toEqual({ 'wheat-cinnamon-rolls-4': 5 });

    const { mapPlaceOrderError } = await import('@/lib/server/errors');
    const mapped = mapPlaceOrderError({ code: 'P0001', message: 'daily_limit_exceeded' });
    expect(mapped).toBeInstanceOf(OrderRejection);
    expect((mapped as OrderRejection).code).toBe('daily_limit');
  });

  it('ignores client prices', async () => {
    const { deps, stored } = fakeDeps();
    await handleCreateOrder(deps, 'eroor-demo', orderBody({ lines: [rolls(2, 1)] }));
    expect(stored().subtotalPaise).toBe(76000);
    expect(stored().lines[0].pricePaise).toBe(76000);
  });

  it('ignores client status, payment, code, token and id', async () => {
    const { deps, stored } = fakeDeps();
    await handleCreateOrder(
      deps,
      'eroor-demo',
      orderBody({
        id: 'mine',
        code: 'ED-HACK',
        accessToken: 'known',
        status: 'handed',
        paymentStatus: 'paid',
        paidPaise: 76000,
        depositPaise: 5,
        source: 'enquiry',
        shopSlug: 'other-shop',
      }),
    );
    const order = stored();
    expect(order).toMatchObject({
      shopSlug: 'eroor-demo',
      status: 'new',
      paymentStatus: 'unpaid',
      paidPaise: 0,
      source: 'site',
      createdAt: NOW.toISOString(),
    });
    // The advance is the shop's (50% in the demo), worked out on the server's total, never the client's.
    expect(order.depositPaise).toBe(Math.ceil(order.totalPaise / 2 / 100) * 100);
    expect(order.id).toMatch(UUID);
    expect(order.code).toMatch(/^ED-[2-9A-HJKMNP-Z]{4}$/);
    expect(order.accessToken).not.toBe('known');
  });

  it('normalizes the phone', async () => {
    const { deps, stored } = fakeDeps();
    await handleCreateOrder(deps, 'eroor-demo', orderBody({ whatsapp: '098470 12345' }));
    expect(stored().whatsapp).toBe('9847012345');
  });

  it('returns 422 with the rejection code', async () => {
    const { deps, placeOrder } = fakeDeps({ shopSlug: 'eroor-demo', takingOrders: false });
    const res = await handleCreateOrder(deps, 'eroor-demo', orderBody());
    expect(res).toMatchObject({ status: 422, body: { code: 'paused' } });
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it('handler passes sold-out days to validation', async () => {
    const { deps, placeOrder } = fakeDeps();
    const listSoldOut = vi.fn<OrderDeps['listSoldOut']>(async () => ['wheat-cinnamon-rolls-4']);
    const res = await handleCreateOrder({ ...deps, listSoldOut }, 'eroor-demo', orderBody());
    expect(res).toMatchObject({ status: 422, body: { code: 'date_unavailable' } });
    expect(listSoldOut).toHaveBeenCalledWith(SHOP_ID, '2026-12-16');
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it('maps a slot race to slot_unavailable', async () => {
    const { deps, placeOrder } = fakeDeps();
    placeOrder.mockRejectedValueOnce(new OrderRejection('slot_unavailable', 'Slot just filled.'));
    const res = await handleCreateOrder(deps, 'eroor-demo', orderBody());
    expect(res).toMatchObject({ status: 422, body: { code: 'slot_unavailable' } });
  });

  it('retries with a new code on a code conflict', async () => {
    const { deps, placeOrder, stored } = fakeDeps();
    placeOrder.mockRejectedValueOnce(new OrderCodeConflict()).mockRejectedValueOnce(new OrderCodeConflict());
    const res = await handleCreateOrder(deps, 'eroor-demo', orderBody());
    expect(res.status).toBe(201);
    expect(placeOrder).toHaveBeenCalledTimes(3);
    expect((res.body as { order: Order }).order.code).toBe(stored(2).code);
  });

  it('gives up after 3 retries', async () => {
    const { deps, placeOrder } = fakeDeps();
    placeOrder.mockRejectedValue(new OrderCodeConflict());
    await expect(handleCreateOrder(deps, 'eroor-demo', orderBody())).rejects.toBeInstanceOf(OrderCodeConflict);
    expect(placeOrder).toHaveBeenCalledTimes(4);
  });

  it('returns 404 when the shop disappears before the insert', async () => {
    const { deps, placeOrder } = fakeDeps();
    placeOrder.mockRejectedValueOnce(new UnknownShopError());
    const res = await handleCreateOrder(deps, 'eroor-demo', orderBody());
    expect(res).toEqual({ status: 404, body: { code: 'unknown_shop' } });
  });

  it('returns 400 for malformed input', async () => {
    const { deps } = fakeDeps();
    for (const body of [null, 'x', orderBody({ lines: [] }), orderBody({ whatsapp: '12345' })]) {
      const res = await handleCreateOrder(deps, 'eroor-demo', body);
      expect(res).toMatchObject({ status: 400, body: { code: 'bad_request' } });
      expect(typeof (res.body as { message: unknown }).message).toBe('string');
    }
  });

  it('returns 404 for unknown shop', async () => {
    const { deps } = fakeDeps();
    const res = await handleCreateOrder(deps, 'nope', orderBody());
    expect(res).toEqual({ status: 404, body: { code: 'unknown_shop' } });
  });
});

describe('handleCreateEnquiry', () => {
  it('enquiry needs customLeadDays notice', async () => {
    const { deps, insertEnquiry } = fakeDeps();
    const early = await handleCreateEnquiry(deps, 'eroor-demo', enquiryBody({ neededDate: '2026-12-17' }));
    expect(early).toMatchObject({ status: 422, body: { code: 'date_unavailable' } });
    expect(insertEnquiry).not.toHaveBeenCalled();
    const ok = await handleCreateEnquiry(deps, 'eroor-demo', enquiryBody({ neededDate: '2026-12-18' }));
    expect(ok.status).toBe(201);
    expect(insertEnquiry).toHaveBeenCalledTimes(1);
    const [shopId, stored] = insertEnquiry.mock.calls[0];
    expect(shopId).toBe(SHOP_ID);
    expect((ok.body as { enquiry: Enquiry }).enquiry).toEqual(stored);
  });

  it('builds the enquiry itself and normalizes the phone', async () => {
    const { deps, insertEnquiry } = fakeDeps();
    await handleCreateEnquiry(
      deps,
      'eroor-demo',
      enquiryBody({ whatsapp: '+91 90000 00002', status: 'won', quotePaise: 1, id: 'mine', shopSlug: 'x' }),
    );
    const stored = insertEnquiry.mock.calls[0][1];
    expect(stored).toMatchObject({ shopSlug: 'eroor-demo', status: 'new', whatsapp: '9000000002' });
    expect(stored.id).toMatch(UUID);
    expect(stored).not.toHaveProperty('quotePaise');
    expect(stored.createdAt).toBe(NOW.toISOString());
  });

  it('rejects a paused shop', async () => {
    const { deps } = fakeDeps({ shopSlug: 'eroor-demo', takingOrders: false });
    const res = await handleCreateEnquiry(deps, 'eroor-demo', enquiryBody());
    expect(res).toMatchObject({ status: 422, body: { code: 'paused' } });
  });

  it('returns 400 for malformed input and 404 for unknown shop', async () => {
    const { deps } = fakeDeps();
    expect(await handleCreateEnquiry(deps, 'eroor-demo', enquiryBody({ weightKg: -1 }))).toMatchObject({
      status: 400,
      body: { code: 'bad_request' },
    });
    expect(await handleCreateEnquiry(deps, 'nope', enquiryBody())).toEqual({
      status: 404,
      body: { code: 'unknown_shop' },
    });
  });
});

describe('a shop that is not live yet (FSSAI not checked)', () => {
  it('refuses orders and enquiries on the server, before anything is saved', async () => {
    const { deps, placeOrder, insertEnquiry } = fakeDeps();
    const closed = { ...deps, isShopLive: vi.fn(async () => false) };
    const order = await handleCreateOrder(closed, 'eroor-demo', orderBody());
    expect(order).toMatchObject({ status: 403, body: { code: 'not_live' } });
    const enquiry = await handleCreateEnquiry(closed, 'eroor-demo', enquiryBody());
    expect(enquiry).toMatchObject({ status: 403, body: { code: 'not_live' } });
    expect(closed.isShopLive).toHaveBeenCalledWith(SHOP_ID);
    expect(placeOrder).not.toHaveBeenCalled();
    expect(insertEnquiry).not.toHaveBeenCalled();
  });
});

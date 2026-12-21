import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSupabaseOrderRepository, createSupabaseShopRepository } from '@/lib/repo/supabase';
import { orderToRow } from '@/lib/repo/supabase-mappers';
import { postToApi } from '@/lib/repo/supabase-orders';
import type { Order } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

const SHOP_ID = '9e0c3b2a-1d4f-4a5b-8c6d-7e8f9a0b1c2d';
const SHOP_ROW = { id: SHOP_ID, slug: 'eroor-demo', config };

const ORDER: Order = {
  id: '0b6f7a8e-3c1d-4f2a-9b7e-1a2b3c4d5e6f',
  shopSlug: 'eroor-demo',
  code: 'ED-4F88',
  accessToken: 'abcdefghijklmnopqrstuvwxyz012345',
  status: 'confirmed',
  paymentStatus: 'unpaid',
  paidPaise: 0,
  depositPaise: 0,
  customerName: 'Demo Customer',
  whatsapp: '9000000002',
  method: 'pickup',
  fulfilDate: '2026-12-16',
  slotId: null,
  lines: [],
  subtotalPaise: 65000,
  deliveryPaise: 0,
  totalPaise: 65000,
  source: 'site',
  createdAt: '2026-12-15T04:30:00.000Z',
  statusChangedAt: '2026-12-15T04:30:00.000Z',
};

import { fakeClient, type QueryCall, type Result } from './fixtures/fake-supabase';

const has = (call: QueryCall, method: string, ...args: unknown[]) =>
  call.ops.some(([m, a]) => m === method && args.every((arg, i) => a[i] === arg));

/** Answers shop lookups with SHOP_ROW and order reads with ORDER; everything else is empty. */
const basic = (call: QueryCall): Result => {
  if (call.table === 'shops') return { data: SHOP_ROW, error: null };
  if (call.table === 'orders' && has(call, 'select', '*')) return { data: orderToRow(ORDER), error: null };
  return { data: null, error: null };
};

describe('live ShopRepository', () => {
  it('getShopByDomain looks up an active shop by custom_domain', async () => {
    const { client, calls } = fakeClient(basic);
    const shop = await createSupabaseShopRepository(client).getShopByDomain('cakes.example.com');
    expect(shop).toMatchObject({ id: SHOP_ID, slug: 'eroor-demo', name: config.name });
    expect(calls[0].table).toBe('shops');
    expect(has(calls[0], 'eq', 'custom_domain', 'cakes.example.com')).toBe(true);
    expect(has(calls[0], 'eq', 'active', true)).toBe(true);
  });

  it('listMarketplaceShops calls get_marketplace_directory RPC and maps summaries', async () => {
    const { client, rpcCalls } = fakeClient(basic, () => ({
      data: [
        {
          id: SHOP_ID,
          slug: 'eroor-demo',
          plan: 'free',
          config,
          taking_orders: true,
          products: products.slice(0, 2).map((p) => ({ product_id: p.id, details: p })),
        },
      ],
      error: null,
    }));
    const list = await createSupabaseShopRepository(client).listMarketplaceShops();
    expect(rpcCalls[0]).toEqual(['get_marketplace_directory', undefined]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ slug: 'eroor-demo', localityId: 'eroor-tripunithura', takingOrders: true });
    expect(list[0].featuredProducts).toHaveLength(2);
    // The tick comes from the database's approved check, not from the number a baker typed.
    expect(list[0].fssaiVerified).toBe(false);
  });

  it('listMarketplaceShops shows the FSSAI tick only for an approved number and skips a broken shop', async () => {
    const { client } = fakeClient(basic, () => ({
      data: [
        { id: SHOP_ID, slug: 'eroor-demo', plan: 'free', config, taking_orders: true, products: [], fssai_verified: true },
        { id: 'broken-id', slug: 'broken-shop', plan: 'free', config: {}, taking_orders: true, products: [] },
      ],
      error: null,
    }));
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const list = await createSupabaseShopRepository(client).listMarketplaceShops();
    expect(list.map((s) => [s.slug, s.fssaiVerified])).toEqual([['eroor-demo', true]]);
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe('live OrderRepository', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('customer getOrderByCode goes through get_order_for_customer', async () => {
    const { client, rpcCalls, calls } = fakeClient(basic, (_name, args) => ({
      data: args.p_token === ORDER.accessToken ? orderToRow(ORDER) : null,
      error: null,
    }));
    const repo = createSupabaseOrderRepository(client);
    expect(await repo.getOrderByCode('eroor-demo', 'ED-4F88', ORDER.accessToken)).toEqual(ORDER);
    expect(await repo.getOrderByCode('eroor-demo', 'ED-4F88', 'wrong')).toBeNull();
    expect(rpcCalls[0]).toEqual([
      'get_order_for_customer',
      { p_slug: 'eroor-demo', p_code: 'ED-4F88', p_token: ORDER.accessToken },
    ]);
    expect(calls.filter((c) => c.table === 'orders')).toHaveLength(0);
  });

  it('updateOrderPayment rejects paidPaise above the total without writing', async () => {
    const { client, calls } = fakeClient(basic);
    const repo = createSupabaseOrderRepository(client);
    await expect(repo.updateOrderPayment('eroor-demo', ORDER.id, 'paid', 65001)).rejects.toThrow(
      'Paid amount cannot be more than the order total',
    );
    await expect(repo.updateOrderPayment('eroor-demo', ORDER.id, 'paid', -1)).rejects.toThrow(/non-negative/);
    expect(calls.some((c) => has(c, 'update'))).toBe(false);
  });

  it('updateOrderStatus calls set_order_status and changes no other column', async () => {
    const { client, rpcCalls, calls } = fakeClient(basic, () => ({
      data: orderToRow({ ...ORDER, status: 'preparing' }),
      error: null,
    }));
    const saved = await createSupabaseOrderRepository(client).updateOrderStatus('eroor-demo', ORDER.id, 'preparing');
    expect(saved.status).toBe('preparing');
    expect(rpcCalls[0][0]).toBe('set_order_status');
    expect(rpcCalls[0][1]).toMatchObject({ p_order_id: ORDER.id, p_status: 'preparing' });
    expect(typeof rpcCalls[0][1].p_at).toBe('string');
    expect(calls.some((c) => has(c, 'update'))).toBe(false);
  });

  it('updateOrderPayment calls set_order_payment', async () => {
    const { client, rpcCalls, calls } = fakeClient(basic, () => ({
      data: orderToRow({ ...ORDER, paymentStatus: 'paid', paidPaise: 65000 }),
      error: null,
    }));
    const saved = await createSupabaseOrderRepository(client).updateOrderPayment('eroor-demo', ORDER.id, 'paid', 65000);
    expect(saved).toMatchObject({ paymentStatus: 'paid', paidPaise: 65000 });
    expect(rpcCalls[0]).toEqual(['set_order_payment', { p_order_id: ORDER.id, p_payment_status: 'paid', p_paid_paise: 65000 }]);
    expect(calls.some((c) => has(c, 'update'))).toBe(false);
  });

  it('convertEnquiryToOrder uses convert_enquiry_to_order and retries a code clash', async () => {
    const enquiryRow = {
      id: 'e1',
      status: 'quoted',
      needed_date: '2026-12-20',
      quote_paise: 120000,
      deposit_paise: null,
      order_id: null,
      details: { customerName: 'Demo Customer', whatsapp: '9000000002', method: 'pickup', occasion: 'birthday' },
      created_at: '2026-12-15T04:30:00.000Z',
    };
    const respond = (call: QueryCall): Result =>
      call.table === 'enquiries' ? { data: enquiryRow, error: null } : basic(call);
    let n = 0;
    const { client, rpcCalls, calls } = fakeClient(respond, () =>
      n++ === 0
        ? { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint "orders_shop_id_code_key"' } }
        : { data: 'new-order-id', error: null },
    );
    const order = await createSupabaseOrderRepository(client).convertEnquiryToOrder('eroor-demo', 'e1');
    expect(rpcCalls.map(([name]) => name)).toEqual(['convert_enquiry_to_order', 'convert_enquiry_to_order']);
    expect(rpcCalls[1][1]).toMatchObject({ p_enquiry_id: 'e1', p_order: { code: order.code, total_paise: order.totalPaise } });
    expect(rpcCalls[0][1].p_order).not.toEqual(rpcCalls[1][1].p_order);
    expect(calls.some((c) => has(c, 'insert') || has(c, 'update'))).toBe(false);
  });

  it('convertEnquiryToOrder explains a second conversion', async () => {
    const { client } = fakeClient(
      (call) =>
        call.table === 'enquiries'
          ? { data: { id: 'e1', status: 'quoted', needed_date: '2026-12-20', quote_paise: 1000, deposit_paise: null, order_id: null, details: { method: 'pickup' } }, error: null }
          : basic(call),
      () => ({ data: null, error: { code: 'P0001', message: 'already_converted' } }),
    );
    await expect(createSupabaseOrderRepository(client).convertEnquiryToOrder('eroor-demo', 'e1')).rejects.toThrow(
      'has already been converted',
    );
  });

  it('saveQuote guards against concurrent conversion and deposit > quote', async () => {
    const enquiryRow = {
      id: 'e1',
      status: 'new',
      needed_date: '2026-12-20',
      quote_paise: null,
      deposit_paise: null,
      order_id: null,
      details: { customerName: 'Demo Customer', whatsapp: '9000000002', method: 'pickup', occasion: 'birthday' },
      created_at: '2026-12-15T04:30:00.000Z',
    };
    const { client, calls } = fakeClient((call) => {
      if (call.table === 'enquiries' && has(call, 'update')) {
        // Simulates 0 rows updated because another session converted the enquiry between read and update.
        return { data: null, error: null };
      }
      if (call.table === 'enquiries') return { data: enquiryRow, error: null };
      return basic(call);
    });
    const repo = createSupabaseOrderRepository(client);
    await expect(repo.saveQuote('eroor-demo', 'e1', { quotePaise: 50000, depositPaise: 60000 })).rejects.toThrow(
      /Deposit cannot exceed/,
    );
    await expect(repo.saveQuote('eroor-demo', 'e1', { quotePaise: 50000, depositPaise: 20000 })).rejects.toThrow(
      /already been converted/,
    );
    const updateCall = calls.find((c) => c.table === 'enquiries' && has(c, 'update'))!;
    expect(has(updateCall, 'neq', 'status', 'won')).toBe(true);
    expect(has(updateCall, 'is', 'order_id', null)).toBe(true);
  });

  it('createOrder posts to the order endpoint and surfaces the server message', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ order: ORDER }), { status: 201 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'slot_unavailable', message: 'Sorry, that slot is full.' }), {
          status: 422,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);
    const repo = createSupabaseOrderRepository(fakeClient(basic).client);
    const input = {
      customerName: 'Demo Customer',
      whatsapp: '9000000002',
      method: 'pickup' as const,
      fulfilDate: '2026-12-16',
      slotId: null,
      lines: [],
    };
    expect(await repo.createOrder('eroor-demo', input)).toEqual(ORDER);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/shops/eroor-demo/orders');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(input);
    await expect(repo.createOrder('eroor-demo', input)).rejects.toThrow('Sorry, that slot is full.');
  });

  it('postToApi explains an unknown shop and rejects a success body without the expected key', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: 'unknown_shop' }), { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 201 }))
      .mockResolvedValueOnce(new Response('not json', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(postToApi('/api/shops/x/orders', {}, 'order')).rejects.toThrow(
      "This shop isn't taking online orders right now.",
    );
    await expect(postToApi('/api/shops/x/orders', {}, 'order')).rejects.toThrow(
      'Unexpected reply from the server (no order). Please try again.',
    );
    await expect(postToApi('/api/shops/x/enquiries', {}, 'enquiry')).rejects.toThrow(
      'Unexpected reply from the server (no enquiry). Please try again.',
    );
  });

  it('customer feedback needs the order token and goes through the token-checked functions', async () => {
    const feedbackRow = {
      id: 'f1',
      order_id: ORDER.id,
      order_code: ORDER.code,
      created_at: '2026-12-16T10:00:00Z',
      details: { customerName: 'Demo Customer', rating: 5, tags: [], comment: 'Lovely', googleClicked: false },
    };
    const { client, rpcCalls } = fakeClient(basic, () => ({ data: feedbackRow, error: null }));
    const repo = createSupabaseOrderRepository(client);
    const input = {
      orderId: ORDER.id,
      orderCode: ORDER.code,
      customerName: 'Demo Customer',
      rating: 5,
      tags: [],
      comment: 'Lovely',
    };

    await expect(repo.submitFeedback('eroor-demo', input)).rejects.toThrow(/order link/);
    const saved = await repo.submitFeedback('eroor-demo', input, 'tok');
    expect(saved).toMatchObject({ id: 'f1', shopSlug: 'eroor-demo', orderCode: ORDER.code, rating: 5 });
    expect(rpcCalls[0]).toEqual([
      'submit_feedback_for_customer',
      { p_slug: 'eroor-demo', p_code: ORDER.code, p_token: 'tok', p_details: { rating: 5, tags: [], comment: 'Lovely' } },
    ]);

    await repo.getFeedbackForOrder('eroor-demo', ORDER.code, 'tok');
    expect(rpcCalls[1]).toEqual([
      'get_feedback_for_customer',
      { p_slug: 'eroor-demo', p_code: ORDER.code, p_token: 'tok' },
    ]);

    await repo.markFeedbackGoogleClicked('eroor-demo', 'f1', 'tok');
    expect(rpcCalls[2]).toEqual([
      'mark_feedback_google_clicked_for_customer',
      { p_slug: 'eroor-demo', p_feedback_id: 'f1', p_token: 'tok' },
    ]);
  });
});

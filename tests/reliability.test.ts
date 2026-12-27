import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, isOutageError } from '@/lib/api-error';
import { customersCsv, everythingJson, menuCsv, ordersCsv, toCsv, type ShopDataBundle } from '@/lib/data-export';
import { postToApi } from '@/lib/repo/supabase-orders';
import { handleCreateOrder, type OrderDeps } from '@/lib/server/create-order';
import { checkHealth } from '@/lib/server/health';
import {
  flattenForTemplate,
  orderCopySenderFromEnv,
  orderCopyText,
  sendOrderCopy,
  type OrderCopyMessage,
} from '@/lib/server/order-copy';
import type { Order } from '@/lib/types';
import { buildWhatsAppBackupOrderUrl } from '@/lib/whatsapp';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { GET as getHealth } from '@/app/api/health/route';

const NOW = new Date('2026-12-15T04:30:00Z'); // Tuesday 10:00 IST

const order = (over: Partial<Order> = {}): Order => ({
  id: 'o1',
  shopSlug: 'eroor-demo',
  code: 'ED-ABCD',
  accessToken: 'secret-token-0000000000000000000',
  status: 'new',
  paymentStatus: 'unpaid',
  paidPaise: 0,
  depositPaise: 0,
  customerName: 'Asha',
  whatsapp: '9000000002',
  method: 'pickup',
  fulfilDate: '2026-12-16',
  slotId: 'afternoon',
  lines: [{ type: 'simple', productId: 'wheat-cinnamon-rolls-4', qty: 2, pricePaise: 76000 }],
  subtotalPaise: 76000,
  deliveryPaise: 0,
  totalPaise: 76000,
  source: 'site',
  createdAt: NOW.toISOString(),
  statusChangedAt: NOW.toISOString(),
  ...over,
});

const okFetch = () => vi.fn<typeof fetch>(async () => new Response('{}', { status: 200 }));

afterEach(() => vi.restoreAllMocks());

describe('order copy to the baker', () => {
  it('is off unless a provider and its settings are given', () => {
    expect(orderCopySenderFromEnv({})).toBeNull();
    expect(orderCopySenderFromEnv({ ORDER_COPY_PROVIDER: 'off' })).toBeNull();
    expect(orderCopySenderFromEnv({ ORDER_COPY_PROVIDER: 'whatsapp_cloud', WHATSAPP_CLOUD_TOKEN: 't' })).toBeNull();
    expect(orderCopySenderFromEnv({ ORDER_COPY_PROVIDER: 'webhook', ORDER_COPY_WEBHOOK_URL: 'http://x.test' })).toBeNull();
  });

  it('sends a WhatsApp Cloud template with the order as one flat parameter', async () => {
    const fetchFn = okFetch();
    const send = orderCopySenderFromEnv(
      { ORDER_COPY_PROVIDER: 'whatsapp_cloud', WHATSAPP_CLOUD_TOKEN: 'tok', WHATSAPP_CLOUD_PHONE_NUMBER_ID: '123' },
      fetchFn,
    )!;
    await send({ to: '919000000001', text: 'New order ED-ABCD\nName: Asha', shopSlug: 'eroor-demo', orderCode: 'ED-ABCD' });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://graph.facebook.com/v27.0/123/messages');
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    const body = JSON.parse(init!.body as string);
    expect(body.to).toBe('919000000001');
    expect(body.template.name).toBe('new_order_copy');
    expect(body.template.components[0].parameters[0].text).toBe('New order ED-ABCD | Name: Asha');
  });

  it('posts JSON to an https webhook with its secret', async () => {
    const fetchFn = okFetch();
    const send = orderCopySenderFromEnv(
      { ORDER_COPY_PROVIDER: 'webhook', ORDER_COPY_WEBHOOK_URL: 'https://hooks.example.test/x', ORDER_COPY_WEBHOOK_SECRET: 's3' },
      fetchFn,
    )!;
    const message: OrderCopyMessage = { to: '919000000001', text: 'hi', shopSlug: 'eroor-demo', orderCode: 'ED-ABCD' };
    await send(message);
    const [, init] = fetchFn.mock.calls[0];
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer s3');
    expect(JSON.parse(init!.body as string)).toEqual(message);
  });

  it('flattens text for WhatsApp templates and caps its length', () => {
    expect(flattenForTemplate('a\n\n  b   c\n')).toBe('a | b c');
    expect(flattenForTemplate('x'.repeat(2000))).toHaveLength(1000);
  });

  it('builds the copy with items, total and a kitchen link', () => {
    const text = orderCopyText(config, order(), products, 'https://bakes.example.test/');
    expect(text).toContain('New order ED-ABCD for');
    expect(text).toContain('2x');
    expect(text).toContain('Kitchen: https://bakes.example.test/s/eroor-demo/kitchen');
  });

  it('sends to the shop number and never throws when the service fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const good = vi.fn(async () => undefined);
    expect(await sendOrderCopy(good, config, order(), products)).toBe(true);
    expect(good.mock.calls[0]).toEqual([expect.objectContaining({ to: '919000000001', orderCode: 'ED-ABCD' })]);
    const bad = vi.fn(async () => {
      throw new Error('service down');
    });
    expect(await sendOrderCopy(bad, config, order(), products)).toBe(false);
    expect(error).toHaveBeenCalled();
  });

  it('is asked for after the order is saved, and a failure there never breaks the order', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const placeOrder = vi.fn<OrderDeps['placeOrder']>(async () => undefined);
    const sendCopy = vi.fn<NonNullable<OrderDeps['sendOrderCopy']>>(() => {
      throw new Error('boom');
    });
    const deps: OrderDeps = {
      getShop: async () => ({ id: 'shop-1', config, products }),
      isShopLive: async () => true,
      getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true }),
      listOrdersForDate: async () => [],
      listSoldOut: async () => [],
      placeOrder,
      supabaseUrl: 'https://test.supabase.co',
      now: () => NOW,
      sendOrderCopy: sendCopy,
    };
    const body = {
      customerName: 'Asha',
      whatsapp: '9000000002',
      method: 'pickup',
      fulfilDate: '2026-12-16',
      slotId: 'afternoon',
      lines: [{ type: 'simple', productId: 'wheat-cinnamon-rolls-4', qty: 2, pricePaise: 76000 }],
    };
    const res = await handleCreateOrder(deps, 'eroor-demo', body);
    expect(res.status).toBe(201);
    expect(sendCopy).toHaveBeenCalledTimes(1);
    expect(sendCopy.mock.calls[0][1]).toEqual(placeOrder.mock.calls[0][1]);

    const rejected = await handleCreateOrder(deps, 'eroor-demo', { ...body, slotId: 'nope' });
    expect(rejected.status).toBe(422);
    expect(sendCopy).toHaveBeenCalledTimes(1);
  });
});

describe('health check', () => {
  const now = () => NOW;
  it('is fine in demo mode and says when live mode is not set up', async () => {
    expect((await checkHealth({ mode: 'demo', pingDatabase: null, now })).status).toBe(200);
    const missing = await checkHealth({ mode: 'live', pingDatabase: null, now });
    expect(missing).toEqual({ status: 503, body: expect.objectContaining({ ok: false, database: 'not_configured' }) });
  });

  it('reports the database up or down without leaking details', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const up = await checkHealth({ mode: 'live', pingDatabase: async () => {}, now });
    expect(up).toEqual({ status: 200, body: expect.objectContaining({ ok: true, database: 'ok' }) });
    const down = await checkHealth({
      mode: 'live',
      pingDatabase: async () => {
        throw new Error('password authentication failed for user x');
      },
      now,
    });
    expect(down.status).toBe(503);
    expect(JSON.stringify(down.body)).not.toContain('password');
  });

  it('answers on /api/health without caching', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual(expect.objectContaining({ ok: true }));
  });
});

describe('WhatsApp plan B when orders cannot be saved', () => {
  it('only counts connection failures and 5xx answers as an outage', () => {
    expect(isOutageError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isOutageError(new ApiError('Something went wrong', 500))).toBe(true);
    expect(isOutageError(new ApiError('Online ordering is not set up yet.', 503))).toBe(true);
    expect(isOutageError(new ApiError('That slot is full', 422))).toBe(false);
    expect(isOutageError(new ApiError('Too many tries', 429))).toBe(false);
    expect(isOutageError(new Error('other'))).toBe(false);
  });

  it('postToApi reports the status of a failed answer', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));
    await expect(postToApi('/api/x', {}, 'order')).rejects.toMatchObject({ name: 'ApiError', status: 502 });
  });

  it('puts the whole order in a WhatsApp message to the shop', () => {
    const url = buildWhatsAppBackupOrderUrl(
      config,
      { ...order(), method: 'delivery', address: '14 Palm Grove Lane', note: 'No nuts' },
      products,
    );
    expect(url.startsWith('https://wa.me/919000000001?text=')).toBe(true);
    const text = decodeURIComponent(url.split('text=')[1]);
    expect(text).toContain("couldn't save it");
    expect(text).toContain('Asha (9000000002)');
    expect(text).toContain('14 Palm Grove Lane');
    expect(text).toContain('+ delivery');
    expect(text).toContain('Note: No nuts');
  });
});

describe('download my data', () => {
  const bundle = (over: Partial<ShopDataBundle> = {}): ShopDataBundle => ({
    shop: config,
    products,
    orders: [order()],
    enquiries: [],
    feedback: [],
    offers: [],
    expenses: [],
    productCosts: { 'wheat-cinnamon-rolls-4': 20000 },
    ...over,
  });

  it('writes spreadsheet-safe CSV', () => {
    const csv = toCsv(['A', 'B'], [['=HYPERLINK("x")', 'a, "b"'], [12, null]]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")","a, ""b"""`);
    expect(csv).toContain('12,\r\n');
  });

  it('exports orders, customers and menu in rupees', () => {
    const orders = ordersCsv(bundle());
    expect(orders).toContain('ED-ABCD');
    expect(orders).toContain('760.00');
    expect(orders).not.toContain('secret-token');
    expect(customersCsv(bundle())).toContain('"Asha","9000000002",1,0,0,"760.00"');
    expect(menuCsv(bundle())).toContain('200.00');
  });

  it('exports everything as one backup file without order link keys', () => {
    const json = JSON.parse(everythingJson(bundle(), NOW));
    expect(json.exportedAt).toBe(NOW.toISOString());
    expect(json.orders[0].code).toBe('ED-ABCD');
    expect(json.orders[0].accessToken).toBeUndefined();
    expect(json.customers).toHaveLength(1);
    expect(json.productCosts['wheat-cinnamon-rolls-4']).toBe(20000);
  });
});

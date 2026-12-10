import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { POST as postEnquiry } from '@/app/api/shops/[slug]/enquiries/route';
import { POST as postOrder } from '@/app/api/shops/[slug]/orders/route';
import { OrderRejection } from '@/lib/order-validation';
import { mapPlaceOrderError, NotConfiguredError, OrderCodeConflict, UnknownShopError } from '@/lib/server/errors';
import { createAdminDeps } from '@/lib/server/supabase-admin';

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'] as const;
const saved: Partial<Record<(typeof ENV_KEYS)[number], string>> = {};

beforeEach(() => {
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

const ctx = { params: Promise.resolve({ slug: 'eroor-demo' }) };
const post = (body: string) =>
  new Request('http://localhost/api/shops/eroor-demo/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });

describe('mapPlaceOrderError', () => {
  it('maps slot_full to slot_unavailable', () => {
    const e = mapPlaceOrderError({ code: 'P0001', message: 'slot_full' });
    expect(e).toBeInstanceOf(OrderRejection);
    expect((e as OrderRejection).code).toBe('slot_unavailable');
  });

  it('maps shop_not_found and code conflicts', () => {
    expect(mapPlaceOrderError({ code: 'P0002', message: 'shop_not_found' })).toBeInstanceOf(UnknownShopError);
    expect(
      mapPlaceOrderError({
        code: '23505',
        message: 'duplicate key value violates unique constraint "orders_shop_id_code_key"',
      }),
    ).toBeInstanceOf(OrderCodeConflict);
  });

  it('keeps other errors generic', () => {
    const e = mapPlaceOrderError({ code: '23505', message: 'duplicate key value violates unique constraint "orders_pkey"' });
    expect(e).not.toBeInstanceOf(OrderCodeConflict);
    expect(e.message).toMatch(/orders_pkey/);
  });
});

describe('createAdminDeps', () => {
  it('throws NotConfiguredError only when called without env vars', () => {
    expect(() => createAdminDeps()).toThrow(NotConfiguredError);
  });
});

describe('order and enquiry routes', () => {
  it('return 400 bad_request for invalid JSON', async () => {
    for (const handler of [postOrder, postEnquiry]) {
      const res = await handler(post('{nope'), ctx);
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ code: 'bad_request' });
    }
  });

  it('return 503 not_configured when Supabase env vars are missing', async () => {
    for (const handler of [postOrder, postEnquiry]) {
      const res = await handler(post('{}'), ctx);
      expect(res.status).toBe(503);
      expect(await res.json()).toMatchObject({ code: 'not_configured' });
    }
  });
});

describe('request size cap', () => {
  it('answers 413 too_large for a body over 64 KB, before anything else', async () => {
    const big = JSON.stringify({ note: 'x'.repeat(70 * 1024) });
    for (const handler of [postOrder, postEnquiry]) {
      const res = await handler(post(big), ctx);
      expect(res.status).toBe(413);
      expect(await res.json()).toMatchObject({ code: 'too_large' });
    }
  });

  it('trusts a too-large Content-Length without reading the body', async () => {
    const req = new Request('http://localhost/api/shops/eroor-demo/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': String(5 * 1024 * 1024) },
      body: '{}',
    });
    const res = await postOrder(req, ctx);
    expect(res.status).toBe(413);
  });
});

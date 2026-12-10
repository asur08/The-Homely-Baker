import { afterEach, describe, expect, it, vi } from 'vitest';
import { clientIp, hashIp, isRateLimited, RATE_RULES, rateKey, type HitRateLimit } from '@/lib/server/rate-limit';

const counter = (): HitRateLimit => {
  const hits = new Map<string, number>();
  return async (key, limit) => {
    const n = (hits.get(key) ?? 0) + 1;
    hits.set(key, n);
    return n <= limit;
  };
};

const request = (headers: Record<string, string>) => new Request('http://localhost/x', { headers });

describe('clientIp and keys', () => {
  it('reads the first forwarded address, then x-real-ip', () => {
    expect(clientIp(request({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' }))).toBe('1.2.3.4');
    expect(clientIp(request({ 'x-real-ip': '5.6.7.8' }))).toBe('5.6.7.8');
    expect(clientIp(request({}))).toBe('unknown');
  });

  it('never puts a raw IP address in a key', () => {
    const key = rateKey(RATE_RULES.orders[0], '1.2.3.4', 'amma');
    expect(key).not.toContain('1.2.3.4');
    expect(key).toBe(`orders:ip:${hashIp('1.2.3.4')}`);
    expect(rateKey(RATE_RULES.orders[1], '1.2.3.4', 'Amma')).toBe('orders:shop:amma');
  });
});

describe('isRateLimited', () => {
  it('sixty fast orders from one address: ten pass, fifty are refused', async () => {
    const hit = counter();
    let refused = 0;
    for (let i = 0; i < 60; i++) if (await isRateLimited(hit, RATE_RULES.orders, '9.9.9.9', 'amma')) refused++;
    expect(refused).toBe(50);
    // A different customer of the same shop still gets through.
    expect(await isRateLimited(hit, RATE_RULES.orders, '8.8.8.8', 'amma')).toBe(false);
  });

  it('lets the request through when the database check fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken: HitRateLimit = async () => {
      throw new Error('function hit_rate_limit does not exist');
    };
    expect(await isRateLimited(broken, RATE_RULES.orders, '1.1.1.1', 'amma')).toBe(false);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('order route with rate limits', () => {
  afterEach(() => {
    vi.doUnmock('@/lib/server/supabase-admin');
    vi.resetModules();
  });

  it('answers 429 rate_limited once an address is over the limit', async () => {
    const handler = vi.fn(async () => ({ status: 201, body: { order: {} } }));
    const hit = counter();
    vi.doMock('@/lib/server/supabase-admin', () => ({ createAdminDeps: () => ({ hitRateLimit: hit }) }));
    const { runJsonRoute } = await import('@/lib/server/json-route');
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) {
      const req = new Request('http://localhost/api/shops/amma/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '7.7.7.7' },
        body: '{}',
      });
      const res = await runJsonRoute(req, 'amma', handler, RATE_RULES.orders);
      statuses.push(res.status);
      if (res.status === 429) expect(await res.json()).toMatchObject({ code: 'rate_limited' });
    }
    expect(statuses.filter((s) => s === 201)).toHaveLength(10);
    expect(statuses.slice(10)).toEqual([429, 429]);
    expect(handler).toHaveBeenCalledTimes(10);
  });
});

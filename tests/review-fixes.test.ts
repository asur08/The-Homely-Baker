// Fixes from the 23 Dec 2026 code review (docs: the review report in the project).
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseOrderRepository } from '@/lib/repo/supabase';
import { PAGE_SIZE, unwrapAll } from '@/lib/repo/supabase-shop';

/** A pretend table of `total` rows that, like Supabase, never returns more than PAGE_SIZE at once. */
function pagedTable(total: number) {
  const rows = Array.from({ length: total }, (_, i) => ({ n: i }));
  const ranges: Array<[number, number]> = [];
  const page = async (from: number, to: number) => {
    ranges.push([from, to]);
    return { data: rows.slice(from, Math.min(to + 1, from + PAGE_SIZE)), error: null };
  };
  return { page, ranges };
}

describe('lists longer than Supabase’s 1,000-row cap', () => {
  it('reads every page until a short one comes back', async () => {
    const { page, ranges } = pagedTable(2_345);
    const rows = await unwrapAll('test', page);
    expect(rows).toHaveLength(2_345);
    expect(rows.at(-1)).toEqual({ n: 2_344 });
    expect(ranges).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it('asks once more when the list is an exact multiple of a page, then stops', async () => {
    const { page, ranges } = pagedTable(PAGE_SIZE);
    expect(await unwrapAll('test', page)).toHaveLength(PAGE_SIZE);
    expect(ranges).toHaveLength(2);
  });

  it('throws on a database error', async () => {
    await expect(
      unwrapAll('listOrders', async () => ({ data: null, error: { message: 'boom' } })),
    ).rejects.toThrow('listOrders failed: boom');
  });

  it('the kitchen’s order list loads all 1,500 orders of a busy shop', async () => {
    const orderRows = Array.from({ length: 1_500 }, (_, i) => ({
      id: `o${i}`,
      shop_id: 'shop-1',
      code: `ED-${i}`,
      status: 'new',
      payment_status: 'unpaid',
      fulfil_date: '2026-12-20',
      slot_id: null,
      customer: { name: 'A', whatsapp: '9000000000' },
      lines: [],
      subtotal_paise: 0,
      delivery_paise: 0,
      total_paise: 0,
      paid_paise: 0,
      details: {},
      created_at: '2026-12-01T00:00:00Z',
    }));
    const range = vi.fn(async (from: number, to: number) => ({
      data: orderRows.slice(from, Math.min(to + 1, from + PAGE_SIZE)),
      error: null,
    }));
    const query = { select: () => query, eq: () => query, order: () => query, range, maybeSingle: async () => ({ data: { id: 'shop-1' }, error: null }) };
    const client = { from: () => query } as unknown as SupabaseClient;
    const orders = await createSupabaseOrderRepository(client).listOrders('eroor-demo');
    expect(orders).toHaveLength(1_500);
    expect(range).toHaveBeenCalledTimes(2);
  });
});

describe('GitHub checks run once per change', () => {
  it('CI runs on pushes to main and on pull requests, not twice for every PR push', async () => {
    const { readFileSync } = await import('node:fs');
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
    expect(ci).toMatch(/push:\n\s+branches: \[main\]/);
    expect(ci).toContain('pull_request:');
    expect(ci).toContain('workflow_dispatch:');
    expect(ci).not.toContain("branches: ['**']");
  });
});

describe('visitor addresses in the spam counter', () => {
  it('are hashed with a server secret, so the stored value can’t be turned back into the address', async () => {
    const { createHash } = await import('node:crypto');
    const { hashIp } = await import('@/lib/server/rate-limit');
    const env = { SUPABASE_SERVICE_ROLE_KEY: 'service-secret' };
    const keyed = hashIp('1.2.3.4', env);
    expect(keyed).toHaveLength(24);
    expect(keyed).toBe(hashIp('1.2.3.4', env));
    expect(keyed).not.toBe(hashIp('1.2.3.5', env));
    // A different secret gives a different value, and it is not the old unkeyed hash.
    expect(keyed).not.toBe(hashIp('1.2.3.4', { RATE_LIMIT_SECRET: 'other' }));
    expect(keyed).not.toBe(createHash('sha256').update('{PLATFORM}:1.2.3.4').digest('hex').slice(0, 24));
  });
});

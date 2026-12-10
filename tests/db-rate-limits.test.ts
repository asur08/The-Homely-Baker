import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0007: hit_rate_limit counts hits per key per window (service role only).
const hit = (db: PGlite, key: string, limit = 3, windowSeconds = 600) =>
  withRole(db, 'service_role', null, async (tx) => {
    const r = await tx.query<{ ok: boolean }>(`select public.hit_rate_limit($1, $2, $3) as ok`, [key, limit, windowSeconds]);
    return r.rows[0].ok;
  });

describe('migration 0007: rate limits', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb();
  }, 30_000);

  afterAll(() => db?.close());

  it('allows hits up to the limit, then refuses', async () => {
    const results = [];
    for (let i = 0; i < 5; i++) results.push(await hit(db, 'orders:ip:abc'));
    expect(results).toEqual([true, true, true, false, false]);
  });

  it('counts each key on its own', async () => {
    expect(await hit(db, 'orders:ip:other')).toBe(true);
  });

  it('sixty fast orders from one address: only the first ten pass', async () => {
    let passed = 0;
    for (let i = 0; i < 60; i++) if (await hit(db, 'orders:ip:flood', 10)) passed++;
    expect(passed).toBe(10);
  });

  it('refuses nonsense arguments', async () => {
    await expect(hit(db, '', 3)).rejects.toThrow(/invalid_rate_limit/);
    await expect(hit(db, 'k', 0)).rejects.toThrow(/invalid_rate_limit/);
  });

  it('customers and bakers can neither call it nor read the table', async () => {
    for (const role of ['anon', 'authenticated'] as const) {
      await expect(
        withRole(db, role, null, (tx) => tx.query(`select public.hit_rate_limit('x', 1, 60)`)),
      ).rejects.toThrow(/permission denied/);
      await expect(withRole(db, role, null, (tx) => tx.query(`select * from public.rate_limits`))).rejects.toThrow(
        /permission denied/,
      );
    }
  });
});

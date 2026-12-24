import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0018: phone alert subscriptions. Staff add and see only their own, for their own shop.
const OWNER_A = '00000000-0000-4000-8000-0000000000aa';
const OWNER_B = '00000000-0000-4000-8000-0000000000bb';

describe('migration 0018: push subscriptions', () => {
  let db: PGlite;
  let shopA: string;

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy) values ('shop-a', '{}', '{}'), ('shop-b', '{}', '{}') returning id, slug`,
    );
    shopA = shops.rows.find((r) => r.slug === 'shop-a')!.id;
    const shopB = shops.rows.find((r) => r.slug === 'shop-b')!.id;
    await db.query(`insert into staff (shop_id, user_id) values ($1, $2), ($3, $4)`, [shopA, OWNER_A, shopB, OWNER_B]);
  }, 30_000);

  afterAll(() => db?.close());

  const add = (user: string, endpoint: string) =>
    withRole(db, 'authenticated', user, (tx) =>
      tx.query(`insert into push_subscriptions (shop_id, user_id, endpoint, p256dh, auth) values ($1, $2, $3, 'k', 'a')`, [
        shopA,
        user,
        endpoint,
      ]),
    );

  it('lets the shop owner save their phone and keeps it from others', async () => {
    await add(OWNER_A, 'https://push.example/a');
    const own = await withRole(db, 'authenticated', OWNER_A, async (tx) => (await tx.query('select endpoint from push_subscriptions')).rows);
    expect(own).toEqual([{ endpoint: 'https://push.example/a' }]);
    const other = await withRole(db, 'authenticated', OWNER_B, async (tx) => (await tx.query('select endpoint from push_subscriptions')).rows);
    expect(other).toEqual([]);
    const pub = await withRole(db, 'anon', null, async (tx) => (await tx.query('select endpoint from push_subscriptions')).rows);
    expect(pub).toEqual([]);
  });

  it('refuses a phone for a shop the user does not work at, and plain http links', async () => {
    await expect(add(OWNER_B, 'https://push.example/b')).rejects.toThrow();
    await expect(add(OWNER_A, 'http://push.example/c')).rejects.toThrow();
  });
});

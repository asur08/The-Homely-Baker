import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0004: shop creation in one step (service role only) and per-day sold-out lists.
const OWNER_1 = '21111111-1111-4111-8111-111111111111';
const OWNER_2 = '22222222-2222-4222-8222-222222222222';
const OWNER_3 = '23333333-3333-4333-8333-333333333333';

const products = JSON.stringify([
  { product_id: 'plum-cake', details: { name: 'Plum Cake' }, sort: 0 },
  { product_id: 'brownies', details: { name: 'Brownies' }, sort: 1 },
]);

const createShop = (db: PGlite, role: 'service_role' | 'authenticated' | 'anon', userId: string, slug: string) =>
  withRole(db, role, role === 'service_role' ? null : userId, async (tx) => {
    const r = await tx.query<{ id: string }>(
      `select public.create_shop_for_owner($1::uuid, $2, $3::jsonb, $4::jsonb, $5::jsonb) as id`,
      [userId, slug, JSON.stringify({ name: slug }), JSON.stringify({ heroTitle: 'Hi' }), products],
    );
    return r.rows[0].id;
  });

describe('migration 0004: create_shop_for_owner and sold_out', () => {
  let db: PGlite;
  let shopA: string;
  let shopB: string;

  beforeAll(async () => {
    db = await createTestDb();
    shopA = await createShop(db, 'service_role', OWNER_1, 'shop-a');
    shopB = await createShop(db, 'service_role', OWNER_2, 'shop-b');
  }, 30_000);

  afterAll(() => db?.close());

  it('create_shop_for_owner creates shop, owner, settings and products', async () => {
    const shop = await db.query<{ slug: string; active: boolean; plan: string }>(`select slug, active, plan from shops where id = $1`, [shopA]);
    expect(shop.rows[0]).toEqual({ slug: 'shop-a', active: true, plan: 'free' });
    const staff = await db.query<{ user_id: string; role: string }>(`select user_id, role from staff where shop_id = $1`, [shopA]);
    expect(staff.rows).toEqual([{ user_id: OWNER_1, role: 'owner' }]);
    const settings = await db.query(`select taking_orders from shop_settings where shop_id = $1`, [shopA]);
    expect(settings.rows).toEqual([{ taking_orders: true }]);
    const rows = await db.query<{ product_id: string; sort: number }>(
      `select product_id, sort from products where shop_id = $1 order by sort`,
      [shopA],
    );
    expect(rows.rows).toEqual([
      { product_id: 'plum-cake', sort: 0 },
      { product_id: 'brownies', sort: 1 },
    ]);
  });

  it('rejects a second shop for the same user', async () => {
    await expect(createShop(db, 'service_role', OWNER_1, 'shop-a2')).rejects.toThrow(/already_has_shop/);
    expect((await db.query(`select 1 from shops where slug = 'shop-a2'`)).rows).toHaveLength(0);
  });

  it('rejects a taken slug', async () => {
    await expect(createShop(db, 'service_role', OWNER_3, 'shop-a')).rejects.toThrow(/slug_taken/);
    expect((await db.query(`select 1 from staff where user_id = $1`, [OWNER_3])).rows).toHaveLength(0);
  });

  it('only service_role can call create_shop_for_owner', async () => {
    await expect(createShop(db, 'authenticated', OWNER_3, 'shop-c')).rejects.toThrow(/permission denied/);
    await expect(createShop(db, 'anon', OWNER_3, 'shop-c')).rejects.toThrow(/permission denied/);
  });

  it('sold_out is public-readable for active shops only', async () => {
    await db.query(`insert into sold_out (shop_id, day, product_ids) values ($1, '2026-12-16', '{plum-cake}'), ($2, '2026-12-16', '{x}')`, [
      shopA,
      shopB,
    ]);
    await db.query(`update shops set active = false where id = $1`, [shopB]);
    const seen = await withRole(db, 'anon', null, (tx) =>
      tx.query<{ shop_id: string; product_ids: string[] }>(`select shop_id, product_ids from sold_out`),
    );
    expect(seen.rows).toEqual([{ shop_id: shopA, product_ids: ['plum-cake'] }]);
    await db.query(`update shops set active = true where id = $1`, [shopB]);
  });

  it('staff of A cannot write B\'s sold_out', async () => {
    await withRole(db, 'authenticated', OWNER_1, (tx) =>
      tx.query(`insert into sold_out (shop_id, day, product_ids) values ($1, '2026-12-17', '{brownies}')`, [shopA]),
    );
    await expect(
      withRole(db, 'authenticated', OWNER_1, (tx) =>
        tx.query(`insert into sold_out (shop_id, day, product_ids) values ($1, '2026-12-17', '{x}')`, [shopB]),
      ),
    ).rejects.toThrow(/row-level security/);
    const updated = await withRole(db, 'authenticated', OWNER_1, (tx) =>
      tx.query(`update sold_out set product_ids = '{}' where shop_id = $1`, [shopB]),
    );
    expect(updated.affectedRows).toBe(0);
    await expect(
      withRole(db, 'anon', null, (tx) => tx.query(`insert into sold_out (shop_id, day) values ($1, '2026-12-18')`, [shopA])),
    ).rejects.toThrow(/row-level security|permission denied/);
  });
});

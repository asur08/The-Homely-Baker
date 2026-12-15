import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0004: create_shop_for_owner (service role only) and the sold_out days table.
const OWNER = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';
const STAFF_B = '44444444-4444-4444-8444-444444444444';

const products = JSON.stringify([
  { product_id: 'plum-cake', details: { name: 'Plum Cake' }, sort: 0 },
  { product_id: 'brownie', details: { name: 'Brownie' }, sort: 1 },
]);

const create = (db: PGlite, role: 'service_role' | 'authenticated' | 'anon', userId: string, slug: string) =>
  withRole(db, role, role === 'service_role' ? null : userId, async (tx) => {
    const r = await tx.query<{ id: string }>('select public.create_shop_for_owner($1, $2, $3, $4, $5) as id', [
      userId,
      slug,
      JSON.stringify({ name: 'Demo Shop' }),
      JSON.stringify({ heroTitle: 'Demo' }),
      products,
    ]);
    return r.rows[0].id;
  });

describe('migration 0004: shop creation and sold-out days', () => {
  let db: PGlite;
  let shopId: string;
  let shopB: string;
  let hidden: string;

  beforeAll(async () => {
    db = await createTestDb();
    const r = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy, active) values ('b-demo', '{}', '{}', true), ('hidden-demo', '{}', '{}', false) returning id, slug`,
    );
    shopB = r.rows.find((x) => x.slug === 'b-demo')!.id;
    hidden = r.rows.find((x) => x.slug === 'hidden-demo')!.id;
    await db.query('insert into staff (shop_id, user_id) values ($1, $2)', [shopB, STAFF_B]);
  }, 30_000);

  afterAll(() => db?.close());

  it('create_shop_for_owner creates shop, owner, settings and products', async () => {
    shopId = await create(db, 'service_role', OWNER, 'new-demo');
    const shop = await db.query<{ slug: string; active: boolean; plan: string }>('select slug, active, plan from shops where id = $1', [shopId]);
    expect(shop.rows[0]).toEqual({ slug: 'new-demo', active: true, plan: 'free' });
    const staff = await db.query<{ role: string }>('select role from staff where shop_id = $1 and user_id = $2', [shopId, OWNER]);
    expect(staff.rows).toEqual([{ role: 'owner' }]);
    const settings = await db.query('select taking_orders from shop_settings where shop_id = $1', [shopId]);
    expect(settings.rows).toEqual([{ taking_orders: true }]);
    const prods = await db.query<{ product_id: string; sort: number }>('select product_id, sort from products where shop_id = $1 order by sort', [shopId]);
    expect(prods.rows).toEqual([{ product_id: 'plum-cake', sort: 0 }, { product_id: 'brownie', sort: 1 }]);
  });

  it('rejects a second shop for the same user', async () => {
    await expect(create(db, 'service_role', OWNER, 'second-demo')).rejects.toThrow(/already_has_shop/);
    const count = await db.query<{ n: number }>("select count(*)::int as n from shops where slug = 'second-demo'");
    expect(count.rows[0].n).toBe(0);
  });

  it('rejects a taken slug', async () => {
    await expect(create(db, 'service_role', OTHER, 'new-demo')).rejects.toThrow(/slug_taken/);
    const staff = await db.query<{ n: number }>('select count(*)::int as n from staff where user_id = $1', [OTHER]);
    expect(staff.rows[0].n).toBe(0);
  });

  it('only service_role can call create_shop_for_owner', async () => {
    await expect(create(db, 'authenticated', OTHER, 'mine-demo')).rejects.toThrow(/permission denied/);
    await expect(create(db, 'anon', OTHER, 'mine-demo')).rejects.toThrow(/permission denied/);
  });

  it('sold_out is public-readable for active shops only', async () => {
    await db.query(`insert into sold_out (shop_id, day, product_ids) values ($1, '2026-12-16', '{brownie}'), ($2, '2026-12-16', '{x}')`, [shopB, hidden]);
    const rows = await withRole(db, 'anon', null, (tx) => tx.query<{ shop_id: string }>('select shop_id from sold_out'));
    expect(rows.rows.map((r) => r.shop_id)).toEqual([shopB]);
  });

  it("staff of A cannot write B's sold_out", async () => {
    // OWNER is staff of the new shop only.
    await withRole(db, 'authenticated', OWNER, (tx) =>
      tx.query(`insert into sold_out (shop_id, day, product_ids) values ($1, '2026-12-17', '{plum-cake}')`, [shopId]),
    );
    await expect(
      withRole(db, 'authenticated', OWNER, (tx) =>
        tx.query(`insert into sold_out (shop_id, day, product_ids) values ($1, '2026-12-17', '{brownie}')`, [shopB]),
      ),
    ).rejects.toThrow(/row-level security/);
    const changed = await withRole(db, 'authenticated', OWNER, (tx) =>
      tx.query(`update sold_out set product_ids = '{}' where shop_id = $1`, [shopB]),
    );
    expect(changed.affectedRows).toBe(0);
    const deleted = await withRole(db, 'authenticated', OWNER, (tx) => tx.query('delete from sold_out where shop_id = $1', [shopB]));
    expect(deleted.affectedRows).toBe(0);
    await withRole(db, 'authenticated', STAFF_B, (tx) =>
      tx.query(`update sold_out set product_ids = '{}' where shop_id = $1 and day = '2026-12-16'`, [shopB]),
    );
  });
});

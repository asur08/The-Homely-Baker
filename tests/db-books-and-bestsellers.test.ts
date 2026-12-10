import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0010: staff-only expenses and item costs, and the public bestseller list (ids only).
const BAKER = '11111111-1111-4111-8111-111111111111';
const OTHER_BAKER = '22222222-2222-4222-8222-222222222222';

const simple = (productId: string, qty: number) => ({ type: 'simple', productId, qty, pricePaise: 100 * qty });
const box = (items: [string, number][]) => ({
  type: 'box',
  boxId: 'b',
  size: 6,
  pricePaise: 600,
  items: items.map(([productId, qty]) => ({ productId, qty })),
});

describe('migration 0010: books and bestsellers', () => {
  let db: PGlite;
  let shopId: string;
  let otherShopId: string;

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy, active) values
         ('cake-shop', '{}', '{}', true), ('other-shop', '{}', '{}', true), ('paused-shop', '{}', '{}', false)
       returning id, slug`,
    );
    shopId = shops.rows.find((r) => r.slug === 'cake-shop')!.id;
    otherShopId = shops.rows.find((r) => r.slug === 'other-shop')!.id;
    const pausedId = shops.rows.find((r) => r.slug === 'paused-shop')!.id;
    await db.query(`insert into staff (shop_id, user_id) values ($1, $2), ($3, $4)`, [shopId, BAKER, otherShopId, OTHER_BAKER]);

    let n = 0;
    const add = (shop: string, status: string, lines: unknown[], age = '1 day') =>
      db.query(
        `insert into orders (shop_id, code, access_token, status, payment_status, fulfil_date,
           subtotal_paise, delivery_paise, total_paise, source, details, created_at)
         values ($1, $2, 't', $3, 'unpaid', '2026-12-20', 0, 0, 0, 'site', $4, now() - $5::interval)`,
        [shop, `C-${++n}`, status, JSON.stringify({ lines }), age],
      );
    await add(shopId, 'handed', [simple('plum-cake', 5), simple('brownie', 2)]);
    await add(shopId, 'new', [box([['brownie', 2], ['cookie', 4]])]);
    await add(shopId, 'confirmed', [simple('tea-cake', 3)]);
    await add(shopId, 'cancelled', [simple('lemon-tart', 40)]); // cancelled: never counts
    await add(shopId, 'handed', [simple('old-favourite', 50)], '200 days'); // too old
    await add(shopId, 'handed', [simple('single', 2)]); // under 3 units
    await add(shopId, 'handed', [{ type: 'simple', productId: 'bad', qty: 'lots' }]); // bad data is skipped
    await add(pausedId, 'handed', [simple('plum-cake', 9)]);
  }, 30_000);

  afterAll(() => db?.close());

  const bestsellers = (slug: string) =>
    withRole(db, 'anon', null, async (tx) => {
      const r = await tx.query<{ ids: string[] }>(`select public.get_bestsellers($1) as ids`, [slug]);
      return r.rows[0].ids;
    });

  it('lists the top 3 by units in the last 90 days, ids only', async () => {
    // plum 5, brownie 4 (2 + 2 in a box), cookie 4, tea-cake 3 → top 3, ties by id
    expect(await bestsellers('cake-shop')).toEqual(['plum-cake', 'brownie', 'cookie']);
  });

  it('gives nothing for a paused or unknown shop, or a shop with no sales', async () => {
    expect(await bestsellers('paused-shop')).toEqual([]);
    expect(await bestsellers('nope')).toEqual([]);
    expect(await bestsellers('other-shop')).toEqual([]);
  });

  it('lets a baker keep expenses for their own shop only', async () => {
    await withRole(db, 'authenticated', BAKER, (tx) =>
      tx.query(`insert into expenses (shop_id, day, item, amount_paise) values ($1, '2026-12-05', 'Flour', 120000)`, [shopId]),
    );
    const own = await withRole(db, 'authenticated', BAKER, (tx) => tx.query(`select item from expenses`));
    expect(own.rows).toEqual([{ item: 'Flour' }]);
    const other = await withRole(db, 'authenticated', OTHER_BAKER, (tx) => tx.query(`select * from expenses`));
    expect(other.rows).toHaveLength(0);
    await expect(
      withRole(db, 'authenticated', OTHER_BAKER, (tx) =>
        tx.query(`insert into expenses (shop_id, day, item, amount_paise) values ($1, '2026-12-05', 'X', 100)`, [shopId]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it('refuses zero, negative or blank expenses', async () => {
    for (const [item, amount] of [['Gas', 0], ['Gas', -5], ['  ', 100]] as const) {
      await expect(
        withRole(db, 'authenticated', BAKER, (tx) =>
          tx.query(`insert into expenses (shop_id, day, item, amount_paise) values ($1, '2026-12-05', $2, $3)`, [shopId, item, amount]),
        ),
      ).rejects.toThrow(/check constraint/);
    }
  });

  it('keeps item costs private to the shop staff', async () => {
    await withRole(db, 'authenticated', BAKER, (tx) =>
      tx.query(`insert into product_costs (shop_id, product_id, cost_paise) values ($1, 'plum-cake', 30000)`, [shopId]),
    );
    const own = await withRole(db, 'authenticated', BAKER, (tx) => tx.query(`select cost_paise from product_costs`));
    expect(own.rows).toEqual([{ cost_paise: 30000 }]);
    const other = await withRole(db, 'authenticated', OTHER_BAKER, (tx) => tx.query(`select * from product_costs`));
    expect(other.rows).toHaveLength(0);
  });

  it('customers can read neither expenses nor costs', async () => {
    for (const table of ['expenses', 'product_costs']) {
      await expect(withRole(db, 'anon', null, (tx) => tx.query(`select * from ${table}`))).rejects.toThrow(/permission denied/);
    }
  });
});

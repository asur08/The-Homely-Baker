import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

const STAFF_A = '11111111-1111-4111-8111-111111111111';

type Seed = { shopA: string; shopB: string; orderA: string; orderB: string };

function orderJson(code: string, overrides: Record<string, unknown> = {}) {
  return {
    code,
    access_token: `tok-${code}`,
    status: 'pending',
    payment_status: 'unpaid',
    paid_paise: 0,
    deposit_paise: 0,
    fulfil_date: '2026-12-20',
    slot_id: 'morning',
    subtotal_paise: 65000,
    delivery_paise: 0,
    total_paise: 65000,
    source: 'web',
    details: { customer: { name: 'Demo' }, lines: [] },
    ...overrides,
  };
}

async function seed(db: PGlite): Promise<Seed> {
  const shops = await db.query<{ id: string; slug: string }>(
    `insert into shops (slug, config, copy) values
       ('eroor-demo', '{}', '{}'), ('other-demo', '{}', '{}')
     returning id, slug`,
  );
  const shopA = shops.rows.find((r) => r.slug === 'eroor-demo')!.id;
  const shopB = shops.rows.find((r) => r.slug === 'other-demo')!.id;
  await db.query(`insert into products (shop_id, product_id, details) values ($1, 'p1', '{}'), ($2, 'p2', '{}')`, [
    shopA,
    shopB,
  ]);
  await db.query(`insert into staff (shop_id, user_id) values ($1, $2)`, [shopA, STAFF_A]);
  const insertOrder = `insert into orders (shop_id, code, access_token, status, payment_status, fulfil_date,
      subtotal_paise, delivery_paise, total_paise, source, details)
    values ($1, $2, $3, 'pending', 'unpaid', '2026-12-20', 65000, 0, 65000, 'web', '{}') returning id`;
  const a = await db.query<{ id: string }>(insertOrder, [shopA, 'ED-AAAA', 'token-a']);
  const b = await db.query<{ id: string }>(insertOrder, [shopB, 'ED-BBBB', 'token-b']);
  for (const [shop, order, code] of [
    [shopA, a.rows[0].id, 'ED-AAAA'],
    [shopB, b.rows[0].id, 'ED-BBBB'],
  ]) {
    await db.query(`insert into enquiries (shop_id, status, needed_date, details) values ($1, 'new', '2026-12-28', '{}')`, [
      shop,
    ]);
    await db.query(`insert into feedback (shop_id, order_id, order_code, details) values ($1, $2, $3, '{}')`, [
      shop,
      order,
      code,
    ]);
  }
  return { shopA, shopB, orderA: a.rows[0].id, orderB: b.rows[0].id };
}

describe('database schema and RLS', () => {
  let db: PGlite;
  let s: Seed;

  beforeAll(async () => {
    db = await createTestDb();
    s = await seed(db);
  }, 30_000);

  afterAll(() => db?.close());

  it('anon can read active shops and products but not orders', async () => {
    const result = await withRole(db, 'anon', null, async (tx) => ({
      shops: (await tx.query('select id from shops')).rows.length,
      products: (await tx.query('select id from products')).rows.length,
      orders: (await tx.query('select id from orders')).rows.length,
    }));
    expect(result).toEqual({ shops: 2, products: 2, orders: 0 });
  });

  it('staff of shop A sees only shop A orders', async () => {
    const ids = await withRole(db, 'authenticated', STAFF_A, async (tx) =>
      (await tx.query<{ id: string }>('select id from orders')).rows.map((r) => r.id),
    );
    expect(ids).toHaveLength(1);
    expect(ids).toContain(s.orderA);
    expect(ids).not.toContain(s.orderB);
  });

  it('a signed-in user who is not staff sees no orders, enquiries or feedback', async () => {
    const stranger = '22222222-2222-4222-8222-222222222222';
    const counts = await withRole(db, 'authenticated', stranger, async (tx) => [
      (await tx.query('select id from orders')).rows.length,
      (await tx.query('select id from enquiries')).rows.length,
      (await tx.query('select id from feedback')).rows.length,
    ]);
    expect(counts).toEqual([0, 0, 0]);
  });

  it('anon cannot insert orders', async () => {
    await expect(
      withRole(db, 'anon', null, (tx) =>
        tx.query(
          `insert into orders (shop_id, code, access_token, status, payment_status, fulfil_date,
             subtotal_paise, delivery_paise, total_paise, source, details)
           values ($1, 'ED-HACK', 't', 'paid', 'paid', '2026-12-20', 0, 0, 0, 'web', '{}')`,
          [s.shopA],
        ),
      ),
    ).rejects.toThrow();
  });

  it('place_order inserts and returns an id', async () => {
    const id = await withRole(db, 'service_role', null, async (tx) => {
      const r = await tx.query<{ id: string }>('select place_order($1, $2, 5) as id', [
        s.shopA,
        JSON.stringify(orderJson('ED-PLC1', { slot_id: 'evening' })),
      ]);
      return r.rows[0].id;
    });
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    const row = await db.query<{ shop_id: string; code: string }>('select shop_id, code from orders where id = $1', [
      id,
    ]);
    expect(row.rows[0]).toEqual({ shop_id: s.shopA, code: 'ED-PLC1' });
  });

  it('place_order rejects when slot is at capacity', async () => {
    const place = (code: string) =>
      withRole(db, 'service_role', null, (tx) =>
        tx.query('select place_order($1, $2, 1)', [
          s.shopB,
          JSON.stringify(orderJson(code, { fulfil_date: '2026-12-24', slot_id: 'noon' })),
        ]),
      );
    await place('ED-CAP1');
    await expect(place('ED-CAP2')).rejects.toThrow(/slot_full/);
    await db.query(`update orders set status = 'cancelled' where code = 'ED-CAP1'`);
    await expect(place('ED-CAP3')).resolves.toBeDefined();
  });

  it('get_order_for_customer needs slug, code and token', async () => {
    const lookup = (slug: string, code: string, token: string) =>
      withRole(db, 'anon', null, async (tx) => {
        const r = await tx.query<{ o: Record<string, unknown> | null }>(
          'select get_order_for_customer($1, $2, $3) as o',
          [slug, code, token],
        );
        return r.rows[0].o;
      });
    expect(await lookup('eroor-demo', 'ED-AAAA', 'token-a')).toMatchObject({ code: 'ED-AAAA' });
    expect(await lookup('eroor-demo', 'ED-AAAA', 'wrong')).toBeNull();
    expect(await lookup('other-demo', 'ED-AAAA', 'token-a')).toBeNull();
    expect(await lookup('eroor-demo', 'ed-aaaa', 'token-a')).toMatchObject({ code: 'ED-AAAA' });
    await db.query(
      `insert into orders (shop_id, code, access_token, status, payment_status, fulfil_date,
         subtotal_paise, delivery_paise, total_paise, source, details)
       values ($1, 'ED-OLD1', '', 'pending', 'unpaid', '2026-12-20', 0, 0, 0, 'web', '{}')`,
      [s.shopA],
    );
    expect(await lookup('eroor-demo', 'ED-OLD1', '')).toBeNull();
  });

  it('only service_role can call place_order', async () => {
    const call = (role: 'anon' | 'authenticated', userId: string | null) =>
      withRole(db, role, userId, (tx) =>
        tx.query('select place_order($1, $2, 5)', [s.shopA, JSON.stringify(orderJson('ED-NOPE'))]),
      );
    await expect(call('anon', null)).rejects.toThrow(/permission denied/);
    await expect(call('authenticated', STAFF_A)).rejects.toThrow(/permission denied/);
  });

  it('staff of shop A cannot change or claim shop B data', async () => {
    const result = await withRole(db, 'authenticated', STAFF_A, async (tx) => ({
      updated: (await tx.query(`update orders set status = 'cancelled' where id = $1`, [s.orderB])).affectedRows,
      bProducts: (await tx.query(`delete from products where shop_id = $1`, [s.shopB])).affectedRows,
    }));
    expect(result).toEqual({ updated: 0, bProducts: 0 });
    // No WHERE clause: since 0005 the column grant refuses shop_id outright (before 0005 the
    // policy's WITH CHECK stopped the row moving to shop B).
    await expect(
      withRole(db, 'authenticated', STAFF_A, (tx) => tx.query(`update orders set shop_id = $1`, [s.shopB])),
    ).rejects.toThrow(/row-level security|permission denied/);
    await expect(
      withRole(db, 'authenticated', STAFF_A, (tx) =>
        tx.query(`insert into staff (shop_id, user_id) values ($1, $2)`, [s.shopB, STAFF_A]),
      ),
    ).rejects.toThrow();
    await expect(
      withRole(db, 'authenticated', STAFF_A, (tx) =>
        tx.query(`update shops set plan = 'pro' where id = $1`, [s.shopA]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it('anon reads shop_settings but staff alone can update them', async () => {
    await db.query(`insert into shop_settings (shop_id) values ($1), ($2)`, [s.shopA, s.shopB]);
    const anon = await withRole(db, 'anon', null, async (tx) => ({
      rows: (await tx.query('select shop_id from shop_settings')).rows.length,
      updated: (await tx.query('update shop_settings set taking_orders = false')).affectedRows,
    }));
    expect(anon).toEqual({ rows: 2, updated: 0 });
    const staff = await withRole(db, 'authenticated', STAFF_A, async (tx) =>
      (await tx.query('update shop_settings set chime = false')).affectedRows,
    );
    expect(staff).toBe(1);
  });
});

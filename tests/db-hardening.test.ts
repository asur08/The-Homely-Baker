import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0002: caller-chosen order ids, case-insensitive unique codes, inactive shops hidden.
const STAFF_B = '33333333-3333-4333-8333-333333333333';
const ORDER_ID = 'a0a0a0a0-0000-4000-8000-00000000000a';

function orderJson(code: string, overrides: Record<string, unknown> = {}) {
  return {
    code,
    access_token: `tok-${code}`,
    status: 'new',
    payment_status: 'unpaid',
    paid_paise: 0,
    deposit_paise: 0,
    fulfil_date: '2026-12-20',
    slot_id: 'morning',
    subtotal_paise: 65000,
    delivery_paise: 0,
    total_paise: 65000,
    source: 'site',
    details: {},
    ...overrides,
  };
}

const place = (db: PGlite, shopId: string, order: object) =>
  withRole(db, 'service_role', null, async (tx) => {
    const r = await tx.query<{ id: string }>('select place_order($1, $2, 5) as id', [shopId, JSON.stringify(order)]);
    return r.rows[0].id;
  });

describe('migration 0002: order ids and hardening', () => {
  let db: PGlite;
  let live: string;
  let closed: string;

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy, active) values
         ('live-demo', '{}', '{}', true), ('closed-demo', '{}', '{}', false)
       returning id, slug`,
    );
    live = shops.rows.find((r) => r.slug === 'live-demo')!.id;
    closed = shops.rows.find((r) => r.slug === 'closed-demo')!.id;
    for (const shop of [live, closed]) {
      await db.query(`insert into products (shop_id, product_id, details) values ($1, 'p1', '{}')`, [shop]);
      await db.query(`insert into offers (shop_id, offer_id, active, details) values ($1, 'o1', true, '{}')`, [shop]);
      await db.query(`insert into shop_settings (shop_id) values ($1)`, [shop]);
      await db.query(
        `insert into orders (shop_id, code, access_token, status, payment_status, fulfil_date,
           subtotal_paise, delivery_paise, total_paise, source, details)
         values ($1, 'ED-TOKN', 'secret', 'new', 'unpaid', '2026-12-20', 0, 0, 0, 'site', '{}')`,
        [shop],
      );
    }
    await db.query(`insert into staff (shop_id, user_id) values ($1, $2)`, [closed, STAFF_B]);
  }, 30_000);

  afterAll(() => db?.close());

  it('place_order uses the id from p_order when given', async () => {
    const id = await place(db, live, { ...orderJson('ED-IDID'), id: ORDER_ID });
    expect(id).toBe(ORDER_ID);
    const row = await db.query<{ code: string }>('select code from orders where id = $1', [ORDER_ID]);
    expect(row.rows[0].code).toBe('ED-IDID');
  });

  it('place_order still generates an id when none is given', async () => {
    expect(await place(db, live, orderJson('ED-NOID'))).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('order codes are unique per shop regardless of case', async () => {
    await place(db, live, orderJson('ED-CASE'));
    await expect(place(db, live, orderJson('ed-case'))).rejects.toMatchObject({ code: '23505' });
    const other = await db.query<{ id: string }>(`insert into shops (slug, config, copy) values ('x-demo', '{}', '{}') returning id`);
    await expect(place(db, other.rows[0].id, orderJson('ed-case'))).resolves.toBeDefined();
  });

  it('place_order on an inactive shop raises shop_not_found', async () => {
    await expect(place(db, closed, orderJson('ED-SHUT'))).rejects.toThrow(/shop_not_found/);
  });

  it('anon cannot read products, offers or settings of an inactive shop', async () => {
    const shopIds = await withRole(db, 'anon', null, async (tx) => ({
      products: (await tx.query<{ shop_id: string }>('select shop_id from products')).rows.map((r) => r.shop_id),
      offers: (await tx.query<{ shop_id: string }>('select shop_id from offers')).rows.map((r) => r.shop_id),
      settings: (await tx.query<{ shop_id: string }>('select shop_id from shop_settings')).rows.map((r) => r.shop_id),
    }));
    expect(shopIds).toEqual({ products: [live], offers: [live], settings: [live] });
  });

  it('get_order_for_customer returns nothing for an inactive shop', async () => {
    const lookup = (slug: string) =>
      withRole(db, 'anon', null, async (tx) => {
        const r = await tx.query<{ o: unknown }>(`select get_order_for_customer($1, 'ED-TOKN', 'secret') as o`, [slug]);
        return r.rows[0].o;
      });
    expect(await lookup('live-demo')).toMatchObject({ code: 'ED-TOKN' });
    expect(await lookup('closed-demo')).toBeNull();
  });

  it('staff of an inactive shop still read and update their own settings and products', async () => {
    const result = await withRole(db, 'authenticated', STAFF_B, async (tx) => ({
      settings: (await tx.query('select shop_id from shop_settings where shop_id = $1', [closed])).rows.length,
      updated: (await tx.query('update shop_settings set chime = false where shop_id = $1', [closed])).affectedRows,
      products: (await tx.query('select id from products where shop_id = $1', [closed])).rows.length,
    }));
    expect(result).toEqual({ settings: 1, updated: 1, products: 1 });
  });

  it('place_order stays service-role only', async () => {
    await expect(
      withRole(db, 'anon', null, (tx) => tx.query('select place_order($1, $2, 5)', [live, JSON.stringify(orderJson('ED-ANON'))])),
    ).rejects.toThrow(/permission denied/);
  });
});

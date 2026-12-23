import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0015: fixes from the 19 Dec 2026 security check.
const BAKER_A = '11111111-1111-4111-8111-11111111aaaa';
const BAKER_B = '22222222-2222-4222-8222-22222222bbbb';

const config = (name: string, extra: object = {}) =>
  JSON.stringify({ name, upiId: 'shop@okbank', upiName: name, whatsapp: '9847000000', ...extra });

describe('migration 0015: security fixes', () => {
  let db: PGlite;
  let shopA: string;
  let shopB: string;

  const asBaker = <T>(userId: string, fn: Parameters<typeof withRole<T>>[3]) => withRole(db, 'authenticated', userId, fn);

  beforeAll(async () => {
    db = await createTestDb();
    const rows = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy, active) values
        ('shop-a', $1::jsonb, '{}', true),
        ('shop-b', $2::jsonb, '{}', true)
      returning id, slug`,
      [config('Amma Cakes', { googleRating: { value: 4.2, count: 12 } }), config('Banana Bakes')],
    );
    shopA = rows.rows.find((r) => r.slug === 'shop-a')!.id;
    shopB = rows.rows.find((r) => r.slug === 'shop-b')!.id;
    await db.query(`insert into staff (shop_id, user_id, role) values ($1, $2, 'owner'), ($3, $4, 'owner')`, [
      shopA,
      BAKER_A,
      shopB,
      BAKER_B,
    ]);
  }, 30_000);

  afterAll(() => db?.close());

  it('Find a baker lists only shops whose FSSAI number an admin approved', async () => {
    const before = await withRole(db, 'anon', null, (tx) =>
      tx.query<{ slug: string }>('select slug from get_marketplace_directory()'),
    );
    expect(before.rows).toEqual([]);

    await db.query(
      `insert into fssai_checks (shop_id, fssai_number, status, name_on_record, valid_till, checked_at)
       values ($1, '21326000000001', 'approved', 'Amma', '2099-01-01', now()),
              ($2, '21326000000002', 'pending', null, null, null)`,
      [shopA, shopB],
    );
    const after = await withRole(db, 'anon', null, (tx) =>
      tx.query<{ slug: string; fssai_verified: boolean }>('select slug, fssai_verified from get_marketplace_directory()'),
    );
    expect(after.rows).toEqual([{ slug: 'shop-a', fssai_verified: true }]);
  });

  it('an expired approval drops the shop from Find a baker', async () => {
    await db.query(`update fssai_checks set valid_till = '2020-01-01' where shop_id = $1`, [shopA]);
    const rows = await withRole(db, 'anon', null, (tx) => tx.query('select slug from get_marketplace_directory()'));
    expect(rows.rows).toEqual([]);
    await db.query(`update fssai_checks set valid_till = '2099-01-01' where shop_id = $1`, [shopA]);
  });

  it('a baker cannot give their shop Google stars, but keeps the ones the server set', async () => {
    await asBaker(BAKER_B, (tx) =>
      tx.query(`update shops set config = config || '{"googleRating": {"value": 5, "count": 999}}' where id = $1`, [shopB]),
    );
    await asBaker(BAKER_A, (tx) =>
      tx.query(`update shops set config = config || '{"googleRating": {"value": 5, "count": 999}}' where id = $1`, [shopA]),
    );
    const r = await db.query<{ slug: string; rating: unknown }>(
      `select slug, config->'googleRating' as rating from shops order by slug`,
    );
    expect(r.rows).toEqual([
      { slug: 'shop-a', rating: { value: 4.2, count: 12 } },
      { slug: 'shop-b', rating: null },
    ]);
  });

  it('the server (no baker login) can still set the Google rating', async () => {
    await db.query(`update shops set config = config || '{"googleRating": {"value": 4.6, "count": 30}}' where id = $1`, [shopB]);
    const r = await db.query<{ rating: unknown }>(`select config->'googleRating' as rating from shops where id = $1`, [shopB]);
    expect(r.rows[0].rating).toEqual({ value: 4.6, count: 30 });
  });

  it("a baker cannot rename their shop to another shop's name", async () => {
    await expect(
      asBaker(BAKER_B, (tx) =>
        tx.query(`update shops set config = jsonb_set(config, '{name}', '"AMMA cakes!"') where id = $1`, [shopB]),
      ),
    ).rejects.toThrow(/name_taken/);
    await asBaker(BAKER_B, (tx) =>
      tx.query(`update shops set config = jsonb_set(config, '{name}', '"Banana Bakes Kakkanad"') where id = $1`, [shopB]),
    );
  });

  it('a baker cannot save settings without a name', async () => {
    await expect(
      asBaker(BAKER_B, (tx) => tx.query(`update shops set config = '{}' where id = $1`, [shopB])),
    ).rejects.toThrow(/invalid_shop_config/);
  });

  it('records changes to the UPI ID and WhatsApp number for the shop to see', async () => {
    await asBaker(BAKER_A, (tx) =>
      tx.query(`update shops set config = config || '{"upiId": "thief@okbank"}' where id = $1`, [shopA]),
    );
    const own = await asBaker(BAKER_A, (tx) =>
      tx.query<{ field: string; old_value: string; new_value: string; changed_by: string }>(
        'select field, old_value, new_value, changed_by from shop_change_log',
      ),
    );
    expect(own.rows).toEqual([{ field: 'upiId', old_value: 'shop@okbank', new_value: 'thief@okbank', changed_by: BAKER_A }]);

    const other = await asBaker(BAKER_B, (tx) => tx.query('select 1 from shop_change_log'));
    expect(other.rows).toEqual([]);
    await expect(
      asBaker(BAKER_A, (tx) =>
        tx.query(`insert into shop_change_log (shop_id, field) values ($1, 'upiId')`, [shopA]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it('sign-up refuses a name another shop already uses', async () => {
    await expect(
      withRole(db, 'service_role', null, (tx) =>
        tx.query(`select public.create_shop_for_owner($1::uuid, 'shop-c', $2::jsonb, '{}'::jsonb, '[]'::jsonb)`, [
          '33333333-3333-4333-8333-333333333333',
          config('AMMA-cakes'),
        ]),
      ),
    ).rejects.toThrow(/name_taken/);
  });

  it('blocked numbers are visible and editable only by the shop', async () => {
    await asBaker(BAKER_A, (tx) => tx.query(`insert into blocked_customers (shop_id, phone) values ($1, '9847012345')`, [shopA]));
    await expect(
      asBaker(BAKER_B, (tx) => tx.query(`insert into blocked_customers (shop_id, phone) values ($1, '9847099999')`, [shopA])),
    ).rejects.toThrow(/row-level security/);

    const seenByB = await asBaker(BAKER_B, (tx) => tx.query('select phone from blocked_customers'));
    expect(seenByB.rows).toEqual([]);
    await expect(withRole(db, 'anon', null, (tx) => tx.query('select phone from blocked_customers'))).rejects.toThrow(
      /permission denied/,
    );
    const seenByA = await asBaker(BAKER_A, (tx) => tx.query<{ phone: string }>('select phone from blocked_customers'));
    expect(seenByA.rows).toEqual([{ phone: '9847012345' }]);
  });

  it('browser roles can no longer empty a table with TRUNCATE', async () => {
    await expect(withRole(db, 'anon', null, (tx) => tx.query('truncate orders'))).rejects.toThrow(/permission denied/);
    await expect(asBaker(BAKER_A, (tx) => tx.query('truncate orders'))).rejects.toThrow(/permission denied/);
  });
});

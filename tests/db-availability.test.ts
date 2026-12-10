import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0006: customers see how full each slot is (counts only), never the orders themselves.
const DAY = '2026-12-20';

describe('migration 0006: get_slot_availability', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy, active) values
         ('open-shop', '{}', '{}', true), ('closed-shop', '{}', '{}', false) returning id, slug`,
    );
    const open = shops.rows.find((r) => r.slug === 'open-shop')!.id;
    const closed = shops.rows.find((r) => r.slug === 'closed-shop')!.id;
    const add = (shop: string, code: string, slot: string | null, status: string, day = DAY) =>
      db.query(
        `insert into orders (shop_id, code, access_token, status, payment_status, fulfil_date, slot_id,
           subtotal_paise, delivery_paise, total_paise, source, details)
         values ($1, $2, 'secret', $3, 'unpaid', $4, $5, 0, 0, 0, 'site', '{}')`,
        [shop, code, status, day, slot],
      );
    await add(open, 'A-1', 'morning', 'new');
    await add(open, 'A-2', 'morning', 'confirmed');
    await add(open, 'A-3', 'evening', 'ready');
    await add(open, 'A-4', 'evening', 'cancelled');
    await add(open, 'A-5', null, 'confirmed');
    await add(open, 'A-6', 'morning', 'new', '2026-12-21');
    await add(closed, 'B-1', 'morning', 'new');
    await db.query(`insert into sold_out (shop_id, day, product_ids) values ($1, $2, '{plum-cake}')`, [open, DAY]);
  }, 30_000);

  afterAll(() => db?.close());

  const call = (slug: string, day = DAY) =>
    withRole(db, 'anon', null, async (tx) => {
      const r = await tx.query<{ a: unknown }>(`select public.get_slot_availability($1, $2::date) as a`, [slug, day]);
      return r.rows[0].a;
    });

  it('counts non-cancelled orders per slot and lists sold-out products', async () => {
    expect(await call('open-shop')).toEqual({
      bookedBySlot: { morning: 2, evening: 1 },
      soldOutProductIds: ['plum-cake'],
    });
  });

  it('returns empty counts for a quiet day', async () => {
    expect(await call('open-shop', '2026-12-25')).toEqual({ bookedBySlot: {}, soldOutProductIds: [] });
  });

  it('returns null for a paused or unknown shop', async () => {
    expect(await call('closed-shop')).toBeNull();
    expect(await call('no-such-shop')).toBeNull();
  });

  it('anon still cannot read orders directly', async () => {
    const rows = await withRole(db, 'anon', null, (tx) => tx.query(`select * from orders`));
    expect(rows.rows).toHaveLength(0);
  });
});

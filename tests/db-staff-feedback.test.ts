import type { PGlite, Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0003: staff may insert orders for their own shop (enquiry conversion), customer
// feedback goes through token-checked functions, and paid_paise can never exceed total_paise.
const STAFF_A = '11111111-1111-4111-8111-111111111111';
const ORDER_A = 'a0a0a0a0-0000-4000-8000-0000000000a1';
const ORDER_A2 = 'a0a0a0a0-0000-4000-8000-0000000000a2';

const insertOrder = (tx: Transaction | PGlite, shopId: string, code: string, extra: { id?: string; paid?: number } = {}) =>
  tx.query(
    `insert into public.orders (id, shop_id, code, access_token, status, payment_status, paid_paise,
       fulfil_date, subtotal_paise, delivery_paise, total_paise, source, details)
     values (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4, 'confirmed', 'unpaid', $5,
       '2026-12-20', 65000, 0, 65000, 'enquiry', '{"customerName":"Demo Customer"}')`,
    [extra.id ?? null, shopId, code, `tok-${code}`, extra.paid ?? 0],
  );

type Fb = { id: string; order_id: string; order_code: string; details: Record<string, unknown> } | null;

const submit = (db: PGlite, slug: string, code: string, token: string | null, details: object) =>
  withRole(db, 'anon', null, async (tx) => {
    const r = await tx.query<{ fb: Fb }>('select public.submit_feedback_for_customer($1, $2, $3, $4) as fb', [
      slug,
      code,
      token,
      JSON.stringify(details),
    ]);
    return r.rows[0].fb;
  });

const read = (db: PGlite, slug: string, code: string, token: string | null) =>
  withRole(db, 'anon', null, async (tx) => {
    const r = await tx.query<{ fb: Fb }>('select public.get_feedback_for_customer($1, $2, $3) as fb', [slug, code, token]);
    return r.rows[0].fb;
  });

const markClicked = (db: PGlite, slug: string, id: string, token: string | null) =>
  withRole(db, 'anon', null, async (tx) => {
    const r = await tx.query<{ ok: boolean }>('select public.mark_feedback_google_clicked_for_customer($1, $2, $3) as ok', [
      slug,
      id,
      token,
    ]);
    return r.rows[0].ok;
  });

describe('migration 0003: staff order insert, customer feedback functions, paid cap', () => {
  let db: PGlite;
  let shopA: string;
  let shopB: string;

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy) values ('a-demo', '{}', '{}'), ('b-demo', '{}', '{}') returning id, slug`,
    );
    shopA = shops.rows.find((r) => r.slug === 'a-demo')!.id;
    shopB = shops.rows.find((r) => r.slug === 'b-demo')!.id;
    await db.query(`insert into staff (shop_id, user_id) values ($1, $2)`, [shopA, STAFF_A]);
    await insertOrder(db, shopA, 'ED-FDBK', { id: ORDER_A });
    await insertOrder(db, shopA, 'ED-OTHR', { id: ORDER_A2 });
  }, 30_000);

  afterAll(() => db?.close());

  it('staff of shop A can insert an order for A but not for B', async () => {
    await withRole(db, 'authenticated', STAFF_A, (tx) => insertOrder(tx, shopA, 'ED-CONV'));
    await expect(withRole(db, 'authenticated', STAFF_A, (tx) => insertOrder(tx, shopB, 'ED-CONV'))).rejects.toThrow(
      /row-level security/,
    );
    await expect(withRole(db, 'anon', null, (tx) => insertOrder(tx, shopA, 'ED-ANON'))).rejects.toThrow(
      /row-level security/,
    );
  });

  it('paid_paise can never exceed total_paise', async () => {
    await expect(insertOrder(db, shopA, 'ED-OVER', { paid: 65001 })).rejects.toThrow(/orders_paid_within_total/);
    await expect(db.query(`update orders set paid_paise = 70000 where id = $1`, [ORDER_A])).rejects.toThrow(
      /orders_paid_within_total/,
    );
  });

  it('a customer with the right token submits and reads feedback; a wrong token gets nothing', async () => {
    const details = { rating: 5, tags: ['Fresh & warm'], comment: 'Lovely' };
    expect(await submit(db, 'a-demo', 'ED-FDBK', 'wrong', details)).toBeNull();
    expect(await submit(db, 'a-demo', 'ED-FDBK', '', details)).toBeNull();
    expect(await submit(db, 'a-demo', 'ED-FDBK', null, details)).toBeNull();
    expect(await submit(db, 'b-demo', 'ED-FDBK', 'tok-ED-FDBK', details)).toBeNull();
    // The token of another order of the same shop does not unlock this one.
    expect(await submit(db, 'a-demo', 'ED-FDBK', 'tok-ED-OTHR', details)).toBeNull();

    const saved = await submit(db, 'a-demo', 'ed-fdbk', 'tok-ED-FDBK', { ...details, customerName: 'Spoofed' });
    expect(saved).toMatchObject({
      order_id: ORDER_A,
      order_code: 'ED-FDBK',
      details: { rating: 5, tags: ['Fresh & warm'], comment: 'Lovely', customerName: 'Demo Customer', googleClicked: false },
    });

    expect((await read(db, 'a-demo', 'ED-FDBK', 'tok-ED-FDBK'))?.id).toBe(saved!.id);
    expect(await read(db, 'a-demo', 'ED-FDBK', 'wrong')).toBeNull();
    expect(await read(db, 'a-demo', 'ED-FDBK', '')).toBeNull();
    expect(await read(db, 'a-demo', 'ED-FDBK', 'tok-ED-OTHR')).toBeNull();

    expect(await markClicked(db, 'a-demo', saved!.id, 'wrong')).toBe(false);
    expect(await markClicked(db, 'a-demo', saved!.id, 'tok-ED-FDBK')).toBe(true);

    // Resubmitting replaces the answers but keeps the Google click.
    const again = await submit(db, 'a-demo', 'ED-FDBK', 'tok-ED-FDBK', { rating: 3, tags: [], comment: '' });
    expect(again).toMatchObject({ id: saved!.id, details: { rating: 3, googleClicked: true } });
  });

  it('rejects malformed feedback', async () => {
    for (const bad of [
      { rating: 6, tags: [], comment: '' },
      { rating: 2.5, tags: [], comment: '' },
      { rating: '5', tags: [], comment: '' },
      { rating: 5, tags: ['a', 'b', 'c', 'd', 'e', 'f'], comment: '' },
      { rating: 5, tags: [1], comment: '' },
      { rating: 5, tags: [], comment: 'x'.repeat(401) },
    ]) {
      await expect(submit(db, 'a-demo', 'ED-OTHR', 'tok-ED-OTHR', bad), JSON.stringify(bad)).rejects.toThrow(
        /invalid_feedback/,
      );
    }
  });

  it('anon cannot read or write the feedback table directly', async () => {
    const rows = await withRole(db, 'anon', null, (tx) => tx.query('select * from public.feedback'));
    expect(rows.rows).toHaveLength(0);
    await expect(
      withRole(db, 'anon', null, (tx) =>
        tx.query(`insert into public.feedback (shop_id, order_code, details) values ($1, 'ED-X', '{}')`, [shopA]),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});

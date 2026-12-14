import type { PGlite, Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0005: staff change orders only through narrow functions and column grants, and an
// enquiry becomes an order in one locked step.
const STAFF_A = '31111111-1111-4111-8111-111111111111';
const ORDER_A = 'b0b0b0b0-0000-4000-8000-0000000000a1';
const ORDER_B = 'b0b0b0b0-0000-4000-8000-0000000000b1';
const ENQ_A = 'e0e0e0e0-0000-4000-8000-0000000000a1';
const ENQ_B = 'e0e0e0e0-0000-4000-8000-0000000000b1';

const orderJson = (code: string) =>
  JSON.stringify({
    id: crypto.randomUUID(),
    code,
    access_token: `tok-${code}`,
    status: 'confirmed',
    payment_status: 'unpaid',
    paid_paise: 0,
    deposit_paise: 0,
    fulfil_date: '2026-12-20',
    slot_id: null,
    subtotal_paise: 120000,
    delivery_paise: 0,
    total_paise: 120000,
    source: 'enquiry',
    details: { customerName: 'Demo Customer', createdAt: '2026-12-15T04:30:00.000Z' },
  });

const asStaff = <T>(db: PGlite, fn: (tx: Transaction) => Promise<T>) => withRole(db, 'authenticated', STAFF_A, fn);

describe('migration 0005: column-safe order edits and one-step conversion', () => {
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
    for (const [id, shop, code] of [
      [ORDER_A, shopA, 'AD-0001'],
      [ORDER_B, shopB, 'BD-0001'],
    ]) {
      await db.query(
        `insert into orders (id, shop_id, code, access_token, status, payment_status, fulfil_date,
           subtotal_paise, delivery_paise, total_paise, source, details)
         values ($1, $2, $3, 'secret', 'new', 'unpaid', '2026-12-20', 65000, 0, 65000, 'site', '{"customerName":"Demo"}')`,
        [id, shop, code],
      );
    }
    for (const [id, shop] of [
      [ENQ_A, shopA],
      [ENQ_B, shopB],
    ]) {
      await db.query(
        `insert into enquiries (id, shop_id, status, needed_date, quote_paise, details) values ($1, $2, 'quoted', '2026-12-20', 120000, '{}')`,
        [id, shop],
      );
    }
  }, 30_000);

  afterAll(() => db?.close());

  it('staff cannot update code, access_token or created_at', async () => {
    for (const column of [`code = 'X-1'`, `access_token = 'stolen'`, `created_at = now()`, `shop_id = '${shopB}'`, `id = gen_random_uuid()`]) {
      await expect(asStaff(db, (tx) => tx.query(`update orders set ${column} where id = $1`, [ORDER_A]))).rejects.toThrow(
        /permission denied/,
      );
    }
    await expect(
      asStaff(db, (tx) => tx.query(`update enquiries set shop_id = $2 where id = $1`, [ENQ_A, shopB])),
    ).rejects.toThrow(/permission denied/);
    const ok = await asStaff(db, (tx) => tx.query(`update orders set status = 'preparing' where id = $1`, [ORDER_A]));
    expect(ok.affectedRows).toBe(1);
  });

  it('status and payment updates do not overwrite each other', async () => {
    await asStaff(db, (tx) => tx.query(`select public.set_order_payment($1, 'paid', 65000)`, [ORDER_A]));
    await asStaff(db, (tx) => tx.query(`select public.set_order_status($1, 'ready', '2026-12-16T10:00:00Z')`, [ORDER_A]));
    const row = await db.query<{ status: string; payment_status: string; paid_paise: number }>(
      `select status, payment_status, paid_paise from orders where id = $1`,
      [ORDER_A],
    );
    expect(row.rows[0]).toEqual({ status: 'ready', payment_status: 'paid', paid_paise: 65000 });
  });

  it('set_order_status sets confirmedAt once', async () => {
    const first = await asStaff(db, (tx) =>
      tx.query<{ o: { details: Record<string, string> } }>(`select public.set_order_status($1, 'confirmed', '2026-12-16T10:00:00Z') as o`, [ORDER_A]),
    );
    expect(first.rows[0].o.details).toMatchObject({ confirmedAt: '2026-12-16T10:00:00+00:00', statusChangedAt: '2026-12-16T10:00:00+00:00' });
    const second = await asStaff(db, (tx) =>
      tx.query<{ o: { details: Record<string, string> } }>(`select public.set_order_status($1, 'confirmed', '2026-12-17T10:00:00Z') as o`, [ORDER_A]),
    );
    expect(second.rows[0].o.details.confirmedAt).toBe('2026-12-16T10:00:00+00:00');
    expect(second.rows[0].o.details.statusChangedAt).toBe('2026-12-17T10:00:00+00:00');
  });

  it('set_order_payment rejects paid above total', async () => {
    await expect(asStaff(db, (tx) => tx.query(`select public.set_order_payment($1, 'paid', 65001)`, [ORDER_A]))).rejects.toThrow(
      /paid_exceeds_total/,
    );
  });

  it("staff of A cannot change B's order through the functions", async () => {
    const r = await asStaff(db, (tx) => tx.query<{ o: unknown }>(`select public.set_order_status($1, 'ready', now()) as o`, [ORDER_B]));
    expect(r.rows[0].o).toBeNull();
    const b = await db.query<{ status: string }>(`select status from orders where id = $1`, [ORDER_B]);
    expect(b.rows[0].status).toBe('new');
  });

  it('convert_enquiry_to_order converts once', async () => {
    const id = await asStaff(db, (tx) =>
      tx.query<{ id: string }>(`select public.convert_enquiry_to_order($1, $2::jsonb) as id`, [ENQ_A, orderJson('AD-0002')]),
    );
    const enquiry = await db.query<{ status: string; order_id: string }>(`select status, order_id from enquiries where id = $1`, [ENQ_A]);
    expect(enquiry.rows[0]).toEqual({ status: 'won', order_id: id.rows[0].id });
    const order = await db.query<{ shop_id: string }>(`select shop_id from orders where id = $1`, [id.rows[0].id]);
    expect(order.rows[0].shop_id).toBe(shopA);

    await expect(
      asStaff(db, (tx) => tx.query(`select public.convert_enquiry_to_order($1, $2::jsonb)`, [ENQ_A, orderJson('AD-0003')])),
    ).rejects.toThrow(/already_converted/);
    const count = await db.query<{ n: number }>(`select count(*)::int as n from orders where source = 'enquiry'`);
    expect(count.rows[0].n).toBe(1);
  });

  it("staff of A cannot convert B's enquiry", async () => {
    await expect(
      asStaff(db, (tx) => tx.query(`select public.convert_enquiry_to_order($1, $2::jsonb)`, [ENQ_B, orderJson('BD-0002')])),
    ).rejects.toThrow(/enquiry_not_found|row-level security/);
    const b = await db.query<{ status: string }>(`select status from enquiries where id = $1`, [ENQ_B]);
    expect(b.rows[0].status).toBe('quoted');
  });

  it('anon cannot call the staff functions', async () => {
    await expect(
      withRole(db, 'anon', null, (tx) => tx.query(`select public.set_order_status($1, 'ready', now())`, [ORDER_A])),
    ).rejects.toThrow(/permission denied/);
  });

  it('migration 0012: set_order_status blocks transitions out of cancelled or handed', async () => {
    const cancelledId = 'b0b0b0b0-0000-4000-8000-0000000000c1';
    const handedId = 'b0b0b0b0-0000-4000-8000-0000000000d1';
    await db.query(
      `insert into orders (id, shop_id, code, access_token, status, payment_status, fulfil_date,
         subtotal_paise, delivery_paise, total_paise, source, details)
       values
         ($1, $3, 'AD-CANC', 'sec-c', 'cancelled', 'unpaid', '2026-12-20', 65000, 0, 65000, 'site', '{}'),
         ($2, $3, 'AD-HAND', 'sec-h', 'handed', 'paid', '2026-12-20', 65000, 0, 65000, 'site', '{}')`,
      [cancelledId, handedId, shopA],
    );

    await expect(
      asStaff(db, (tx) => tx.query(`select public.set_order_status($1, 'confirmed', now())`, [cancelledId])),
    ).rejects.toThrow(/invalid_status_transition/);
    await expect(
      asStaff(db, (tx) => tx.query(`select public.set_order_status($1, 'cancelled', now())`, [handedId])),
    ).rejects.toThrow(/invalid_status_transition/);
    // Idempotent same-status update remains allowed
    await expect(
      asStaff(db, (tx) => tx.query(`select public.set_order_status($1, 'cancelled', now())`, [cancelledId])),
    ).resolves.toBeDefined();
  });

  it('migration 0012: won enquiries cannot be reverted to quoted or unlinked', async () => {
    await expect(
      asStaff(db, (tx) =>
        tx.query(`update enquiries set status = 'quoted', order_id = null where id = $1`, [ENQ_A]),
      ),
    ).rejects.toThrow(/already_converted/);
  });

  it('migration 0012: place_order enforces daily limits atomically across simple and box lines', async () => {
    const orderWithLines = (code: string, lines: unknown[]) =>
      JSON.stringify({
        code,
        access_token: `tok-${code}`,
        status: 'new',
        payment_status: 'unpaid',
        paid_paise: 0,
        deposit_paise: 0,
        fulfil_date: '2026-12-25',
        slot_id: 'morning',
        subtotal_paise: 65000,
        delivery_paise: 0,
        total_paise: 65000,
        source: 'site',
        details: { lines },
      });

    const limits = JSON.stringify({ 'limited-loaf': 3 });
    await withRole(db, 'service_role', null, (tx) =>
      tx.query(`select public.place_order($1, $2::jsonb, 10, $3::jsonb)`, [
        shopA,
        orderWithLines('AD-LIM1', [{ type: 'simple', productId: 'limited-loaf', qty: 2 }]),
        limits,
      ]),
    );

    // Concurrent/second order pushing total to 4 (> 3) including a box item fails atomically
    await expect(
      withRole(db, 'service_role', null, (tx) =>
        tx.query(`select public.place_order($1, $2::jsonb, 10, $3::jsonb)`, [
          shopA,
          orderWithLines('AD-LIM2', [
            { type: 'box', boxId: 'tasting', size: 2, items: [{ productId: 'limited-loaf', qty: 2 }] },
          ]),
          limits,
        ]),
      ),
    ).rejects.toThrow(/daily_limit_exceeded/);

    // Exactly 1 remaining unit still succeeds
    await expect(
      withRole(db, 'service_role', null, (tx) =>
        tx.query(`select public.place_order($1, $2::jsonb, 10, $3::jsonb)`, [
          shopA,
          orderWithLines('AD-LIM3', [{ type: 'simple', productId: 'limited-loaf', qty: 1 }]),
          limits,
        ]),
      ),
    ).resolves.toBeDefined();
  });
});

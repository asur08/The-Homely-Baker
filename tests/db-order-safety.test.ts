import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0005: staff change orders only through column-safe functions, so two phones
// editing different fields never overwrite each other; enquiries convert exactly once.
const STAFF_A = '55555555-5555-4555-8555-555555555555';
const AT = '2026-12-15T04:30:00.000Z';
const LATER = '2026-12-15T06:00:00.000Z';

type Row = { status: string; payment_status: string; paid_paise: number; details: Record<string, unknown> };

const asStaff = <T>(db: PGlite, fn: Parameters<typeof withRole<T>>[3]) => withRole(db, 'authenticated', STAFF_A, fn);

const orderJson = (code: string) =>
  JSON.stringify({
    code,
    access_token: `tok-${code}`,
    status: 'confirmed',
    payment_status: 'unpaid',
    paid_paise: 0,
    deposit_paise: 20000,
    fulfil_date: '2026-12-20',
    slot_id: null,
    subtotal_paise: 65000,
    delivery_paise: 0,
    total_paise: 65000,
    source: 'enquiry',
    details: { customerName: 'Demo Customer' },
  });

describe('migration 0005: order edit safety', () => {
  let db: PGlite;
  let shopA: string;
  let shopB: string;
  let order: string;
  let enquiryA: string;
  let enquiryB: string;

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy) values ('a-demo', '{}', '{}'), ('b-demo', '{}', '{}') returning id, slug`,
    );
    shopA = shops.rows.find((r) => r.slug === 'a-demo')!.id;
    shopB = shops.rows.find((r) => r.slug === 'b-demo')!.id;
    await db.query('insert into staff (shop_id, user_id) values ($1, $2)', [shopA, STAFF_A]);
    const o = await db.query<{ id: string }>(
      `insert into orders (shop_id, code, access_token, status, payment_status, fulfil_date, subtotal_paise,
         delivery_paise, total_paise, source, details)
       values ($1, 'ED-SAFE', 'tok-safe', 'new', 'unpaid', '2026-12-20', 65000, 0, 65000, 'site', '{"customerName":"Demo Customer"}')
       returning id`,
      [shopA],
    );
    order = o.rows[0].id;
    const e = await db.query<{ id: string; shop_id: string }>(
      `insert into enquiries (shop_id, status, needed_date, quote_paise, details)
       values ($1, 'quoted', '2026-12-20', 65000, '{}'), ($2, 'quoted', '2026-12-20', 65000, '{}') returning id, shop_id`,
      [shopA, shopB],
    );
    enquiryA = e.rows.find((r) => r.shop_id === shopA)!.id;
    enquiryB = e.rows.find((r) => r.shop_id === shopB)!.id;
  }, 30_000);

  afterAll(() => db?.close());

  const read = async () => (await db.query<Row>('select status, payment_status, paid_paise, details from orders where id = $1', [order])).rows[0];

  it('staff cannot update code, access_token or created_at', async () => {
    for (const set of ["code = 'ED-HACK'", "access_token = 'x'", 'created_at = now()', 'shop_id = shop_id']) {
      await expect(asStaff(db, (tx) => tx.query(`update orders set ${set} where id = $1`, [order]))).rejects.toThrow(
        /permission denied/,
      );
    }
    await asStaff(db, (tx) => tx.query("update orders set details = details where id = $1", [order]));
  });

  it('status and payment updates do not overwrite each other', async () => {
    await asStaff(db, (tx) => tx.query("select public.set_order_payment($1, 'paid', 65000)", [order]));
    await asStaff(db, (tx) => tx.query("select public.set_order_status($1, 'preparing', $2)", [order, AT]));
    const row = await read();
    expect(row).toMatchObject({ status: 'preparing', payment_status: 'paid', paid_paise: 65000 });
    expect(row.details.statusChangedAt).toBe(AT);
    expect(row.details.customerName).toBe('Demo Customer');
  });

  it('set_order_status sets confirmedAt once', async () => {
    const first = await asStaff(db, (tx) =>
      tx.query<{ o: { status: string; details: Record<string, unknown> } }>("select public.set_order_status($1, 'confirmed', $2) as o", [order, AT]),
    );
    expect(first.rows[0].o.status).toBe('confirmed');
    await asStaff(db, (tx) => tx.query("select public.set_order_status($1, 'confirmed', $2)", [order, LATER]));
    const row = await read();
    expect(row.details.confirmedAt).toBe(AT);
    expect(row.details.statusChangedAt).toBe(LATER);
  });

  it('set_order_payment rejects paid above total', async () => {
    await expect(asStaff(db, (tx) => tx.query("select public.set_order_payment($1, 'paid', 70000)", [order]))).rejects.toThrow(
      /paid_exceeds_total/,
    );
    expect((await read()).paid_paise).toBe(65000);
  });

  it('convert_enquiry_to_order converts once', async () => {
    const r = await asStaff(db, (tx) => tx.query<{ id: string }>('select public.convert_enquiry_to_order($1, $2) as id', [enquiryA, orderJson('ED-CONV')]));
    const orderId = r.rows[0].id;
    await expect(
      asStaff(db, (tx) => tx.query('select public.convert_enquiry_to_order($1, $2)', [enquiryA, orderJson('ED-CON2')])),
    ).rejects.toThrow(/already_converted/);
    const orders = await db.query<{ id: string; shop_id: string }>("select id, shop_id from orders where source = 'enquiry'");
    expect(orders.rows).toEqual([{ id: orderId, shop_id: shopA }]);
    const enq = await db.query('select status, order_id from enquiries where id = $1', [enquiryA]);
    expect(enq.rows[0]).toEqual({ status: 'won', order_id: orderId });
  });

  it("staff of A cannot convert B's enquiry", async () => {
    await expect(
      asStaff(db, (tx) => tx.query('select public.convert_enquiry_to_order($1, $2)', [enquiryB, orderJson('ED-BBBB')])),
    ).rejects.toThrow(/enquiry_not_found/);
    const enq = await db.query('select status, order_id from enquiries where id = $1', [enquiryB]);
    expect(enq.rows[0]).toEqual({ status: 'quoted', order_id: null });
  });

  it('anon cannot call the order functions', async () => {
    await expect(
      withRole(db, 'anon', null, (tx) => tx.query("select public.set_order_status($1, 'ready', now())", [order])),
    ).rejects.toThrow(/permission denied/);
  });
});

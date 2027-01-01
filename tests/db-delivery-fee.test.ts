import type { PGlite, Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0024: the baker sets a delivery fee on a new order (or one still waiting for its fee),
// before any payment; the total and the advance follow. An order waiting for its fee can't be
// confirmed, so the customer never pays before seeing the full price.
const STAFF_A = '11111111-1111-4111-8111-11111111dddd';
const STAFF_B = '22222222-2222-4222-8222-22222222dddd';

type Row = { delivery_paise: number; total_paise: number; deposit_paise: number; status: string; details: Record<string, unknown> };

describe('migration 0024: delivery fee by the baker', () => {
  let db: PGlite;
  let shopA: string;
  let n = 0;

  const newOrder = async (
    extra: { status?: string; method?: string; pending?: boolean; payment?: string; paid?: number; source?: string; deposit?: number } = {},
  ) => {
    n += 1;
    const details = {
      customerName: 'Riya',
      method: extra.method ?? 'delivery',
      ...(extra.pending === false ? {} : { deliveryFeePending: true }),
    };
    const r = await db.query<{ id: string }>(
      `insert into public.orders (shop_id, code, access_token, status, payment_status, paid_paise, deposit_paise,
         fulfil_date, subtotal_paise, delivery_paise, total_paise, source, details)
       values ($1, $2, $3, $4, $5, $6, $7, '2027-01-05', 76000, 0, 76000, $8, $9::jsonb)
       returning id`,
      [
        shopA,
        `ED-F${n}`,
        `tok-${n}`,
        extra.status ?? 'new',
        extra.payment ?? 'unpaid',
        extra.paid ?? 0,
        extra.deposit ?? 38000,
        extra.source ?? 'site',
        JSON.stringify(details),
      ],
    );
    return r.rows[0].id;
  };

  const setFee = (userId: string, orderId: string, fee: number) =>
    withRole(db, 'authenticated', userId, async (tx: Transaction) => {
      const r = await tx.query<{ o: Row | null }>('select public.set_order_delivery_fee($1, $2) as o', [orderId, fee]);
      return r.rows[0].o;
    });
  const setStatus = (userId: string, orderId: string, status: string) =>
    withRole(db, 'authenticated', userId, async (tx: Transaction) => {
      const r = await tx.query<{ o: Row | null }>('select public.set_order_status($1, $2, now()) as o', [orderId, status]);
      return r.rows[0].o;
    });

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy) values ('fee-a', '{"advancePercent": 50}', '{}'), ('fee-b', '{}', '{}') returning id, slug`,
    );
    shopA = shops.rows.find((r) => r.slug === 'fee-a')!.id;
    const shopB = shops.rows.find((r) => r.slug === 'fee-b')!.id;
    await db.query(`insert into staff (shop_id, user_id) values ($1, $2), ($3, $4)`, [shopA, STAFF_A, shopB, STAFF_B]);
  }, 30_000);

  afterAll(() => db?.close());

  it('sets the fee, the new total and the shop advance, and clears the waiting flag', async () => {
    const id = await newOrder();
    const saved = await setFee(STAFF_A, id, 9000);
    expect(saved).toMatchObject({ delivery_paise: 9000, total_paise: 85000, deposit_paise: 42500 });
    expect(saved!.details.deliveryFeePending).toBeUndefined();
  });

  it('refuses to confirm while the fee is waiting, and allows it once set', async () => {
    const id = await newOrder();
    await expect(setStatus(STAFF_A, id, 'confirmed')).rejects.toThrow(/delivery_fee_pending/);
    // Cancelling is always possible.
    const other = await newOrder();
    expect((await setStatus(STAFF_A, other, 'cancelled'))!.status).toBe('cancelled');
    await setFee(STAFF_A, id, 5000);
    expect((await setStatus(STAFF_A, id, 'confirmed'))!.status).toBe('confirmed');
  });

  it('lets the baker change the fee on a new order, but not after confirming', async () => {
    const id = await newOrder({ pending: false });
    expect((await setFee(STAFF_A, id, 3000))!.total_paise).toBe(79000);
    await setStatus(STAFF_A, id, 'confirmed');
    await expect(setFee(STAFF_A, id, 4000)).rejects.toThrow(/order_already_confirmed/);
  });

  it('refuses pickup orders, paid orders, silly fees and closed orders', async () => {
    await expect(setFee(STAFF_A, await newOrder({ method: 'pickup' }), 1000)).rejects.toThrow(/not_a_delivery/);
    await expect(setFee(STAFF_A, await newOrder({ payment: 'deposit_paid', paid: 38000 }), 1000)).rejects.toThrow(
      /payment_already_started/,
    );
    await expect(setFee(STAFF_A, await newOrder(), -5)).rejects.toThrow(/invalid_delivery_fee/);
    await expect(setFee(STAFF_A, await newOrder(), 600000)).rejects.toThrow(/invalid_delivery_fee/);
    await expect(setFee(STAFF_A, await newOrder({ status: 'cancelled' }), 1000)).rejects.toThrow(/order_closed/);
  });

  it('keeps a custom order advance, never above the new total', async () => {
    const id = await newOrder({ source: 'enquiry', status: 'confirmed', deposit: 50000 });
    expect((await setFee(STAFF_A, id, 2000))!.deposit_paise).toBe(50000);
  });

  it('never reaches another shop\'s order, or a customer', async () => {
    const id = await newOrder();
    expect(await setFee(STAFF_B, id, 1000)).toBeNull();
    await expect(
      withRole(db, 'anon', null, (tx: Transaction) => tx.query('select public.set_order_delivery_fee($1, 1000)', [id])),
    ).rejects.toThrow(/permission denied/);
  });
});

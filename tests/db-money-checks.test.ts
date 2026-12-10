import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from './db/pglite-harness';

// Migration 0008: the database refuses impossible money and status values.
describe('migration 0008: money and status checks', () => {
  let db: PGlite;
  let shopId: string;
  let n = 0;

  const insertOrder = (over: Partial<Record<'status' | 'payment' | 'paid' | 'deposit' | 'total', string | number>> = {}) => {
    n += 1;
    return db.query(
      `insert into orders (shop_id, code, access_token, status, payment_status, paid_paise, deposit_paise,
         fulfil_date, subtotal_paise, delivery_paise, total_paise, source, details)
       values ($1, $2, 'tok', $3, $4, $5, $6, '2026-12-20', $7, 0, $7, 'site', '{}')`,
      [
        shopId,
        `ED-M${n}`,
        over.status ?? 'new',
        over.payment ?? 'unpaid',
        over.paid ?? 0,
        over.deposit ?? 0,
        over.total ?? 50000,
      ],
    );
  };

  const insertEnquiry = (status: string, quote: number | null, deposit: number | null) =>
    db.query(
      `insert into enquiries (shop_id, status, needed_date, quote_paise, deposit_paise, details)
       values ($1, $2, '2026-12-28', $3, $4, '{}')`,
      [shopId, status, quote, deposit],
    );

  beforeAll(async () => {
    db = await createTestDb();
    const shop = await db.query<{ id: string }>(`insert into shops (slug, config, copy) values ('money-shop', '{}', '{}') returning id`);
    shopId = shop.rows[0].id;
  }, 30_000);

  afterAll(() => db?.close());

  it('accepts a normal order and a fully paid one', async () => {
    await expect(insertOrder()).resolves.toBeDefined();
    await expect(insertOrder({ payment: 'paid', paid: 50000, deposit: 20000 })).resolves.toBeDefined();
  });

  it('refuses made-up order and payment statuses', async () => {
    await expect(insertOrder({ status: 'shipped' })).rejects.toThrow(/orders_status_check/);
    await expect(insertOrder({ payment: 'refunded' })).rejects.toThrow(/orders_payment_status_check/);
  });

  it('refuses negative money and payments above the total', async () => {
    await expect(insertOrder({ deposit: -1 })).rejects.toThrow(/orders_money_not_negative_check/);
    await expect(insertOrder({ paid: -1 })).rejects.toThrow(/orders_paid_within_total/);
    await expect(insertOrder({ paid: 50001 })).rejects.toThrow(/orders_paid_within_total/);
    await expect(insertOrder({ deposit: 60000 })).rejects.toThrow(/orders_deposit_within_total_check/);
  });

  it('refuses a later update that breaks the rules too', async () => {
    await insertOrder();
    await expect(db.query(`update orders set deposit_paise = total_paise + 1 where code = $1`, [`ED-M${n}`])).rejects.toThrow(
      /orders_deposit_within_total_check/,
    );
  });

  it('enquiries: allowed statuses, no negative quote, deposit within the quote', async () => {
    await expect(insertEnquiry('new', null, null)).resolves.toBeDefined();
    await expect(insertEnquiry('quoted', 120000, 50000)).resolves.toBeDefined();
    await expect(insertEnquiry('maybe', null, null)).rejects.toThrow(/enquiries_status_check/);
    await expect(insertEnquiry('quoted', -5, null)).rejects.toThrow(/enquiries_money_not_negative_check/);
    await expect(insertEnquiry('quoted', 100000, 100001)).rejects.toThrow(/enquiries_deposit_within_quote_check/);
  });
});

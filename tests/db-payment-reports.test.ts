import type { PGlite, Transaction } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0021: the "I've paid" step. Customers report a UPI reference through a service-role
// function (after the API route's rate limits); only the shop's staff can say "Found it" or
// "Can't find it", and only "Found it" marks anything paid.
const STAFF_A = '11111111-1111-4111-8111-111111111111';
const STAFF_B = '22222222-2222-4222-8222-222222222222';

type OrderJson = {
  id: string;
  payment_status: string;
  paid_paise: number;
  payment_report: { id: string; stage: string; amountPaise: number; reference: string; payerName?: string; state: string } | null;
  payment_report_count: number;
  payment_report_misses: number;
};

describe('migration 0021: payment reports', () => {
  let db: PGlite;
  let shopA: string;
  let shopB: string;
  let n = 0;

  const newOrder = async (shopId: string, extra: { status?: string; deposit?: number; payment?: string; paid?: number } = {}) => {
    n += 1;
    const code = `ED-P${String(n).padStart(3, '0')}`;
    const r = await db.query<{ id: string }>(
      `insert into public.orders (shop_id, code, access_token, status, payment_status, paid_paise, deposit_paise,
         fulfil_date, subtotal_paise, delivery_paise, total_paise, source, details)
       values ($1, $2, $3, $4, $5, $6, $7, '2026-12-30', 65000, 0, 65000, 'site', '{"customerName":"Riya"}')
       returning id`,
      [shopId, code, `tok-${code}`, extra.status ?? 'confirmed', extra.payment ?? 'unpaid', extra.paid ?? 0, extra.deposit ?? 0],
    );
    return { id: r.rows[0].id, code, token: `tok-${code}` };
  };

  const report = (slug: string, code: string, token: string | null, reference: string, payer: string | null = null, role: 'service_role' | 'anon' | 'authenticated' = 'service_role') =>
    withRole(db, role, null, async (tx: Transaction) => {
      const r = await tx.query<{ o: OrderJson }>('select public.report_payment_for_customer($1, $2, $3, $4, $5) as o', [
        slug,
        code,
        token,
        reference,
        payer,
      ]);
      return r.rows[0].o;
    });

  const decide = (fn: 'confirm_payment_report' | 'dismiss_payment_report', userId: string | null, orderId: string, reportId: string) =>
    withRole(db, userId ? 'authenticated' : 'anon', userId, async (tx: Transaction) => {
      const r = await tx.query<{ o: OrderJson }>(`select public.${fn}($1, $2) as o`, [orderId, reportId]);
      return r.rows[0].o;
    });

  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy) values ('a-demo', '{}', '{}'), ('b-demo', '{}', '{}') returning id, slug`,
    );
    shopA = shops.rows.find((r) => r.slug === 'a-demo')!.id;
    shopB = shops.rows.find((r) => r.slug === 'b-demo')!.id;
    await db.query(`insert into staff (shop_id, user_id) values ($1, $2), ($3, $4)`, [shopA, STAFF_A, shopB, STAFF_B]);
  }, 30_000);

  afterAll(() => db?.close());

  let ref = 100000000000;
  const nextRef = () => String(++ref);

  it('saves a waiting report for the advance and marks nothing paid', async () => {
    const o = await newOrder(shopA, { deposit: 20000 });
    const saved = await report('a-demo', o.code, o.token, '402133459012', ' Riya M ');
    expect(saved.payment_status).toBe('unpaid');
    expect(saved.paid_paise).toBe(0);
    expect(saved.payment_report).toMatchObject({ stage: 'deposit', amountPaise: 20000, reference: '402133459012', payerName: 'Riya M', state: 'waiting' });
    expect(saved.payment_report_count).toBe(1);
  });

  it('works out the amount on the server: the whole total with no advance, the balance after it', async () => {
    const full = await newOrder(shopA);
    expect((await report('a-demo', full.code, full.token, nextRef())).payment_report).toMatchObject({ stage: 'full', amountPaise: 65000 });
    const balance = await newOrder(shopA, { deposit: 20000, payment: 'deposit_paid', paid: 20000 });
    expect((await report('a-demo', balance.code, balance.token, nextRef())).payment_report).toMatchObject({
      stage: 'balance',
      amountPaise: 45000,
    });
  });

  it('needs the private link token and the right shop', async () => {
    const o = await newOrder(shopA);
    await expect(report('a-demo', o.code, 'wrong', nextRef())).rejects.toThrow(/order_not_found/);
    await expect(report('a-demo', o.code, null, nextRef())).rejects.toThrow(/order_not_found/);
    await expect(report('b-demo', o.code, o.token, nextRef())).rejects.toThrow(/order_not_found/);
  });

  it('is not callable by customers or staff directly (only through the API route)', async () => {
    const o = await newOrder(shopA);
    await expect(report('a-demo', o.code, o.token, nextRef(), null, 'anon')).rejects.toThrow(/permission denied/);
    await expect(report('a-demo', o.code, o.token, nextRef(), null, 'authenticated')).rejects.toThrow(/permission denied/);
  });

  it('refuses bad references', async () => {
    const o = await newOrder(shopA);
    await expect(report('a-demo', o.code, o.token, '12345')).rejects.toThrow(/bad_reference/);
    await expect(report('a-demo', o.code, o.token, '000000000000')).rejects.toThrow(/bad_reference/);
    await expect(report('a-demo', o.code, o.token, '4021 3345 9012')).rejects.toThrow(/bad_reference/);
    await expect(report('a-demo', o.code, o.token, nextRef(), 'x'.repeat(61))).rejects.toThrow(/bad_payer_name/);
  });

  it('only for confirmed orders with something owed', async () => {
    for (const extra of [{ status: 'new' }, { status: 'handed' }, { status: 'cancelled' }, { payment: 'paid', paid: 65000 }]) {
      const o = await newOrder(shopA, extra);
      await expect(report('a-demo', o.code, o.token, nextRef())).rejects.toThrow(/not_payable/);
    }
  });

  it('a second report replaces the waiting one ("Fix the reference")', async () => {
    const o = await newOrder(shopA);
    const first = await report('a-demo', o.code, o.token, nextRef());
    const fixed = await report('a-demo', o.code, o.token, nextRef());
    expect(fixed.payment_report!.id).not.toBe(first.payment_report!.id);
    expect(fixed.payment_report_count).toBe(2);
    const states = await db.query<{ state: string }>('select state from payment_reports where order_id = $1 order by created_at', [o.id]);
    expect(states.rows.map((r) => r.state).sort()).toEqual(['replaced', 'waiting']);
  });

  it('one reference can\'t be used on two orders of a shop, but another shop may have it', async () => {
    const shared = nextRef();
    const one = await newOrder(shopA);
    const two = await newOrder(shopA);
    await report('a-demo', one.code, one.token, shared);
    await expect(report('a-demo', two.code, two.token, shared)).rejects.toThrow(/reference_used/);
    const other = await newOrder(shopB);
    await expect(report('b-demo', other.code, other.token, shared)).resolves.toBeTruthy();
  });

  it('allows at most 5 reports on one order', async () => {
    const o = await newOrder(shopA);
    for (let i = 0; i < 5; i += 1) await report('a-demo', o.code, o.token, nextRef());
    await expect(report('a-demo', o.code, o.token, nextRef())).rejects.toThrow(/too_many_reports/);
  });

  it('"Found it" records the advance, then the balance', async () => {
    const o = await newOrder(shopA, { deposit: 20000 });
    const r1 = await report('a-demo', o.code, o.token, nextRef());
    const afterDeposit = await decide('confirm_payment_report', STAFF_A, o.id, r1.payment_report!.id);
    expect(afterDeposit).toMatchObject({ payment_status: 'deposit_paid', paid_paise: 20000, payment_report: null });
    const r2 = await report('a-demo', o.code, o.token, nextRef());
    const afterBalance = await decide('confirm_payment_report', STAFF_A, o.id, r2.payment_report!.id);
    expect(afterBalance).toMatchObject({ payment_status: 'paid', paid_paise: 65000, payment_report: null });
    const found = await db.query<{ state: string; decided_by: string }>(
      `select state, decided_by from payment_reports where order_id = $1 and state = 'found'`,
      [o.id],
    );
    expect(found.rows).toHaveLength(2);
    expect(found.rows[0].decided_by).toBe(STAFF_A);
  });

  it('a found reference stays used', async () => {
    const used = nextRef();
    const one = await newOrder(shopA);
    const r = await report('a-demo', one.code, one.token, used);
    await decide('confirm_payment_report', STAFF_A, one.id, r.payment_report!.id);
    const two = await newOrder(shopA);
    await expect(report('a-demo', two.code, two.token, used)).rejects.toThrow(/reference_used/);
  });

  it('"Found it" never lowers a payment the baker already marked by hand', async () => {
    const o = await newOrder(shopA, { deposit: 20000 });
    const r = await report('a-demo', o.code, o.token, nextRef());
    await db.query(`update orders set payment_status = 'paid', paid_paise = 65000 where id = $1`, [o.id]);
    const saved = await decide('confirm_payment_report', STAFF_A, o.id, r.payment_report!.id);
    expect(saved).toMatchObject({ payment_status: 'paid', paid_paise: 65000, payment_report: null });
  });

  it('"Can\'t find it" marks nothing paid, tells the customer, and closes after 2', async () => {
    const o = await newOrder(shopA);
    const r1 = await report('a-demo', o.code, o.token, nextRef());
    const miss1 = await decide('dismiss_payment_report', STAFF_A, o.id, r1.payment_report!.id);
    expect(miss1).toMatchObject({ payment_status: 'unpaid', paid_paise: 0, payment_report_misses: 1 });
    expect(miss1.payment_report!.state).toBe('not_found');
    const r2 = await report('a-demo', o.code, o.token, nextRef());
    await decide('dismiss_payment_report', STAFF_A, o.id, r2.payment_report!.id);
    await expect(report('a-demo', o.code, o.token, nextRef())).rejects.toThrow(/reports_closed/);
  });

  it('a not-found reference may be sent again (a typo fixed by the customer)', async () => {
    const same = nextRef();
    const o = await newOrder(shopA);
    const r1 = await report('a-demo', o.code, o.token, same);
    await decide('dismiss_payment_report', STAFF_A, o.id, r1.payment_report!.id);
    await expect(report('a-demo', o.code, o.token, same)).resolves.toBeTruthy();
  });

  it('only the shop\'s own staff can decide, and only on the current report', async () => {
    const o = await newOrder(shopA);
    const r = await report('a-demo', o.code, o.token, nextRef());
    const id = r.payment_report!.id;
    await expect(decide('confirm_payment_report', STAFF_B, o.id, id)).rejects.toThrow(/order_not_found/);
    await expect(decide('confirm_payment_report', null, o.id, id)).rejects.toThrow(/permission denied/);
    await expect(decide('dismiss_payment_report', STAFF_A, o.id, '00000000-0000-4000-8000-000000000000')).rejects.toThrow(/report_gone/);
    await decide('confirm_payment_report', STAFF_A, o.id, id);
    await expect(decide('confirm_payment_report', STAFF_A, o.id, id)).rejects.toThrow(/report_gone/);
  });

  it('staff can\'t write the report columns or table directly, and see only their shop\'s reports', async () => {
    const o = await newOrder(shopA);
    await report('a-demo', o.code, o.token, nextRef());
    await expect(
      withRole(db, 'authenticated', STAFF_A, (tx) => tx.query(`update orders set payment_report = null where id = $1`, [o.id])),
    ).rejects.toThrow(/permission denied/);
    await expect(
      withRole(db, 'authenticated', STAFF_A, (tx) =>
        tx.query(`insert into payment_reports (shop_id, order_id, stage, amount_paise, reference) values ($1, $2, 'full', 1, '123456789012')`, [shopA, o.id]),
      ),
    ).rejects.toThrow(/permission denied/);
    const seenByB = await withRole(db, 'authenticated', STAFF_B, (tx) =>
      tx.query<{ n: number }>('select count(*)::int as n from payment_reports where shop_id = $1', [shopA]),
    );
    expect(seenByB.rows[0].n).toBe(0);
    const seenByA = await withRole(db, 'authenticated', STAFF_A, (tx) =>
      tx.query<{ n: number }>('select count(*)::int as n from payment_reports where shop_id = $1', [shopA]),
    );
    expect(seenByA.rows[0].n).toBeGreaterThan(0);
    await expect(
      withRole(db, 'anon', null, (tx) => tx.query('select count(*) from payment_reports')),
    ).rejects.toThrow(/permission denied/);
  });

  it('the customer\'s order lookup shows the report', async () => {
    const o = await newOrder(shopA);
    await report('a-demo', o.code, o.token, nextRef());
    const seen = await withRole(db, 'anon', null, async (tx) => {
      const r = await tx.query<{ o: OrderJson }>('select public.get_order_for_customer($1, $2, $3) as o', ['a-demo', o.code, o.token]);
      return r.rows[0].o;
    });
    expect(seen.payment_report!.state).toBe('waiting');
  });
});

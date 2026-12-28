import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0023: the platform admin can hide a shop (a test shop, say) from Find a baker.
const BAKER = '33333333-3333-4333-8333-33333333cccc';
const config = (name: string) => JSON.stringify({ name, upiId: 'shop@okbank', upiName: name, whatsapp: '9847000000' });

describe('migration 0023: admin hides a shop from Find a baker', () => {
  let db: PGlite;
  let testShop: string;

  const directory = async () =>
    (await withRole(db, 'anon', null, (tx) => tx.query<{ slug: string }>('select slug from get_marketplace_directory()')))
      .rows.map((r) => r.slug)
      .sort();

  beforeAll(async () => {
    db = await createTestDb();
    const rows = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy, active) values
        ('real-baker', $1::jsonb, '{}', true),
        ('test-baker', $2::jsonb, '{}', true)
      returning id, slug`,
      [config('Real Baker'), config('Test Baker')],
    );
    testShop = rows.rows.find((r) => r.slug === 'test-baker')!.id;
    await db.query(`insert into staff (shop_id, user_id, role) values ($1, $2, 'owner')`, [testShop, BAKER]);
    await db.query(
      `insert into fssai_checks (shop_id, fssai_number, status, name_on_record, valid_till, checked_at)
       select id, '2132600000000' || row_number() over (), 'approved', 'Demo', '2099-01-01', now() from shops`,
    );
  }, 30_000);

  afterAll(() => db?.close());

  it('starts with every shop shown', async () => {
    const r = await db.query<{ hidden_by_admin: boolean }>('select hidden_by_admin from shops');
    expect(r.rows.every((row) => row.hidden_by_admin === false)).toBe(true);
    expect(await directory()).toEqual(['real-baker', 'test-baker']);
  });

  it('a hidden shop leaves Find a baker but its own page stays readable', async () => {
    await withRole(db, 'service_role', null, (tx) =>
      tx.query('update shops set hidden_by_admin = true where id = $1', [testShop]),
    );
    expect(await directory()).toEqual(['real-baker']);
    const page = await withRole(db, 'anon', null, (tx) =>
      tx.query<{ slug: string }>(`select slug from shops where slug = 'test-baker'`),
    );
    expect(page.rows).toEqual([{ slug: 'test-baker' }]);
  });

  it('the baker cannot undo the admin hiding their shop', async () => {
    await expect(
      withRole(db, 'authenticated', BAKER, (tx) =>
        tx.query('update shops set hidden_by_admin = false where id = $1', [testShop]),
      ),
    ).rejects.toThrow(/permission denied/);
    expect(await directory()).toEqual(['real-baker']);
  });

  it('showing it again puts it back', async () => {
    await withRole(db, 'service_role', null, (tx) =>
      tx.query('update shops set hidden_by_admin = false where id = $1', [testShop]),
    );
    expect(await directory()).toEqual(['real-baker', 'test-baker']);
  });
});

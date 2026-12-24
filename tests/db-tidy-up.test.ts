import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0019: indexes and a faster staff rule. Staff still see only their own staff rows.
const OWNER_A = '00000000-0000-4000-8000-0000000000aa';
const OWNER_B = '00000000-0000-4000-8000-0000000000bb';

describe('migration 0019: database tidy-up', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
    const shops = await db.query<{ id: string }>(`insert into shops (slug, config, copy) values ('a', '{}', '{}'), ('b', '{}', '{}') returning id`);
    await db.query(`insert into staff (shop_id, user_id) values ($1, $2), ($3, $4)`, [shops.rows[0].id, OWNER_A, shops.rows[1].id, OWNER_B]);
  }, 30_000);
  afterAll(() => db?.close());

  it('adds the two indexes', async () => {
    const names = (await db.query<{ indexname: string }>(`select indexname from pg_indexes where schemaname = 'public'`)).rows.map((r) => r.indexname);
    expect(names).toEqual(expect.arrayContaining(['enquiries_shop_order_idx', 'feedback_shop_order_idx']));
  });

  it('still shows a baker only their own staff row', async () => {
    const rows = await withRole(db, 'authenticated', OWNER_A, async (tx) => (await tx.query('select user_id from staff')).rows);
    expect(rows).toEqual([{ user_id: OWNER_A }]);
  });
});

import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0023: a demo shop made in a baker's name never blocks that baker's own sign-up or rename.
const BAKER = '11111111-1111-4111-8111-11111111dddd';
const OTHER = '11111111-1111-4111-8111-11111111eeee';

describe('migration 0023: demo shops and shop names', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb();
    await db.query(
      `insert into shops (slug, config, copy, active) values
         ('demo-cakeo', '{"name":"Cakeo","demo":true}', '{}', true),
         ('real-shop', '{"name":"Real Cakes"}', '{}', true)`,
    );
  }, 30_000);

  afterAll(() => db?.close());

  const signUp = (user: string, slug: string, name: string) =>
    db.query(`select public.create_shop_for_owner($1, $2, $3::jsonb, '{}'::jsonb, '[]'::jsonb) as id`, [
      user,
      slug,
      JSON.stringify({ name }),
    ]);

  it('lets the real baker sign up with the name their demo shop uses', async () => {
    const r = await signUp(BAKER, 'cakeo', 'Cakeo');
    expect((r.rows[0] as { id: string }).id).toBeTruthy();
  });

  it('still refuses a name a real shop uses', async () => {
    await expect(signUp(OTHER, 'real-copy', 'Real Cakes!')).rejects.toThrow(/name_taken/);
  });

  it("lets a baker rename to a demo shop's name, but not to a real shop's", async () => {
    await db.query(
      `insert into shops (slug, config, copy, active) values ('demo-sweet', '{"name":"Sweet Little","demo":true}', '{}', true)`,
    );
    const own = await db.query<{ id: string }>(`select id from shops where slug = 'cakeo'`);
    const shopId = own.rows[0].id;
    const rename = (name: string) =>
      withRole(db, 'authenticated', BAKER, (tx) =>
        tx.query(`update shops set config = jsonb_set(config, '{name}', to_jsonb($1::text)) where id = $2`, [name, shopId]),
      );
    await rename('Sweet Little');
    await expect(rename('Real Cakes')).rejects.toThrow(/name_taken/);
  });
});

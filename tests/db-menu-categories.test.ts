import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';

// Migration 0022: the database refuses a bad category list from a baker's own save.
const BAKER = '11111111-1111-4111-8111-11111111cccc';

const startCats = [
  { id: 'cakes', label: 'Cakes' },
  { id: 'bakes', label: 'Bakes & treats' },
];

describe('migration 0022: menu categories', () => {
  let db: PGlite;
  let shopId: string;

  const saveCats = (cats: unknown) =>
    withRole(db, 'authenticated', BAKER, (tx) =>
      tx.query(`update shops set config = jsonb_set(config, '{categories}', $1::jsonb) where id = $2`, [
        JSON.stringify(cats),
        shopId,
      ]),
    );
  const current = async () =>
    (await db.query<{ cats: unknown }>(`select config->'categories' as cats from shops where id = $1`, [shopId])).rows[0].cats;

  beforeAll(async () => {
    db = await createTestDb();
    const r = await db.query<{ id: string }>(
      `insert into shops (slug, config, copy, active) values ('cat-shop', $1::jsonb, '{}', true) returning id`,
      [JSON.stringify({ name: 'Category Cakes', categories: startCats })],
    );
    shopId = r.rows[0].id;
    await db.query(`insert into staff (shop_id, user_id, role) values ($1, $2, 'owner')`, [shopId, BAKER]);
  }, 30_000);

  afterAll(() => db?.close());

  it('lets a baker save their own list, in their order', async () => {
    const mine = [
      { id: 'christmas-plum-cakes', label: 'Christmas plum cakes' },
      { id: 'brownies-blondies', label: 'Brownies & blondies' },
      { id: 'category', label: 'ജാർ കേക്ക്' },
    ];
    await saveCats(mine);
    expect(await current()).toEqual(mine);
  });

  it.each([
    ['an empty list', []],
    ['13 categories', Array.from({ length: 13 }, (_, i) => ({ id: `c${i}`, label: `Cat ${i}` }))],
    ['a blank name', [{ id: 'cakes', label: '   ' }]],
    ['a 41-character name', [{ id: 'cakes', label: 'x'.repeat(41) }]],
    ['an id with spaces', [{ id: 'my cakes', label: 'Cakes' }]],
    ['an upper-case id', [{ id: 'Cakes', label: 'Cakes' }]],
    ['two of the same id', [{ id: 'a', label: 'One' }, { id: 'a', label: 'Two' }]],
    ['two of the same name', [{ id: 'a', label: 'Cakes' }, { id: 'b', label: ' cakes ' }]],
    ['a label that is not text', [{ id: 'a', label: 5 }]],
    ['something that is not a list', { id: 'a', label: 'A' }],
  ])('refuses %s', async (_name, cats) => {
    const before = await current();
    await expect(saveCats(cats)).rejects.toThrow(/invalid_categories/);
    expect(await current()).toEqual(before);
  });

  it('allows exactly 12 and a 40-character name', async () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, label: i === 0 ? 'y'.repeat(40) : `Cat ${i}` }));
    await saveCats(twelve);
    expect(await current()).toEqual(twelve);
  });

  it('does not block other settings saves when the list is unchanged', async () => {
    // A list saved by the server (no baker login) is trusted, even if it breaks the rules.
    await db.query(`update shops set config = jsonb_set(config, '{categories}', '[]'::jsonb) where id = $1`, [shopId]);
    await withRole(db, 'authenticated', BAKER, (tx) =>
      tx.query(`update shops set config = jsonb_set(config, '{hours}', '"10 to 6"') where id = $1`, [shopId]),
    );
    expect((await db.query<{ h: string }>(`select config->>'hours' as h from shops where id = $1`, [shopId])).rows[0].h).toBe('10 to 6');
  });
});

import type { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from './db/pglite-harness';

// Migration 0016: the nightly photo clean-up looks only at the photo's own shop and recent orders.
describe('migration 0016: faster photo clean-up', () => {
  let db: PGlite;
  let shopA: string;
  let shopB: string;
  const photo = (shop: string, file: string) => `shops/${shop}/reference/${file}.jpg`;
  const addPhoto = (name: string, ageDays: number) =>
    db.query(`insert into storage.objects (bucket_id, name, created_at) values ('photos', $1, now() - $2 * interval '1 day')`, [
      name,
      ageDays,
    ]);
  const addOrder = (shop: string, code: string, photoName: string, ageDays: number) =>
    db.query(
      `insert into orders (shop_id, code, access_token, status, payment_status, fulfil_date, subtotal_paise,
         delivery_paise, total_paise, source, details, created_at)
       values ($1, $2, 'tok', 'new', 'unpaid', '2026-12-20', 1000, 0, 1000, 'site', $3::jsonb, now() - $4 * interval '1 day')`,
      [shop, code, JSON.stringify({ lines: [{ referencePhotos: [`https://x.supabase.co/storage/v1/object/public/photos/${photoName}`] }] }), ageDays],
    );
  const stale = async () =>
    (await db.query<{ name: string }>('select name from list_stale_reference_photos(1000)')).rows.map((r) => r.name).sort();

  beforeAll(async () => {
    db = await createTestDb();
    // Stand-in for Supabase Storage's table, then the migration again so the function is created.
    await db.exec(`create table storage.objects (bucket_id text, name text, created_at timestamptz default now())`);
    await db.exec(await readFile('supabase/migrations/0016_faster_photo_cleanup.sql', 'utf8'));
    const rows = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy, active) values
        ('shop-a', '{"name":"A"}', '{}', true), ('shop-b', '{"name":"B"}', '{}', true) returning id, slug`,
    );
    shopA = rows.rows.find((r) => r.slug === 'shop-a')!.id;
    shopB = rows.rows.find((r) => r.slug === 'shop-b')!.id;
  }, 30_000);

  afterAll(() => db?.close());

  it('lists only unused photos older than a day, and leaves used, new and very old ones alone', async () => {
    const used = photo(shopA, 'used');
    const unused = photo(shopA, 'unused');
    const fresh = photo(shopA, 'fresh');
    const ancient = photo(shopA, 'ancient');
    await addPhoto(used, 3);
    await addPhoto(unused, 3);
    await addPhoto(fresh, 0.1);
    await addPhoto(ancient, 60);
    await addOrder(shopA, 'A-1', used, 3);
    expect(await stale()).toEqual([unused]);
  });

  it('a photo is not saved by a mention in another shop’s order', async () => {
    const lookalike = photo(shopB, 'b-photo');
    await addPhoto(lookalike, 2);
    await addOrder(shopA, 'A-2', lookalike, 2);
    expect(await stale()).toContain(lookalike);
  });

  it('a file whose folder is not a shop id belongs to no order, so it is cleaned up (and never errors)', async () => {
    await addPhoto('shops/not-a-uuid/reference/x.jpg', 2);
    expect(await stale()).toContain('shops/not-a-uuid/reference/x.jpg');
  });
});

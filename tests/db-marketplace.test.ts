import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, withRole } from './db/pglite-harness';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';

describe('get_marketplace_directory()', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createTestDb();
    const inserted = await db.query<{ id: string; slug: string }>(
      `insert into shops (slug, config, copy, active) values
        ('listed-shop', $1::jsonb, '{}', true),
        ('unlisted-shop', $2::jsonb, '{}', true),
        ('inactive-shop', $1::jsonb, '{}', false)
      returning id, slug`,
      [
        JSON.stringify({ ...eroorConfig, slug: 'listed-shop', listedInDirectory: true }),
        JSON.stringify({ ...eroorConfig, slug: 'unlisted-shop', listedInDirectory: false }),
      ],
    );
    const listedId = inserted.rows.find((r) => r.slug === 'listed-shop')!.id;
    const unlistedId = inserted.rows.find((r) => r.slug === 'unlisted-shop')!.id;
    // Migration 0015: only shops with an approved FSSAI number are listed.
    await db.query(
      `insert into fssai_checks (shop_id, fssai_number, status, name_on_record, valid_till, checked_at)
       select id, '2132600000000' || row_number() over (), 'approved', 'Demo', '2099-01-01', now() from shops`,
    );
    await db.query(`insert into shop_settings (shop_id, taking_orders) values ($1, false), ($2, true)`, [
      listedId,
      unlistedId,
    ]);
    await db.query(
      `insert into products (shop_id, product_id, details, active, sort) values
        ($1, $2, $3::jsonb, true, 1),
        ($1, 'hidden-item', $4::jsonb, false, 2)`,
      [
        listedId,
        eroorProducts[0].id,
        JSON.stringify(eroorProducts[0]),
        JSON.stringify({ ...eroorProducts[1], id: 'hidden-item', active: false }),
      ],
    );
  }, 30_000);

  afterAll(() => db?.close());

  it('returns only active, directory-listed shops with taking_orders and active products to anon', async () => {
    const rows = await withRole(db, 'anon', null, async (tx) => {
      const res = await tx.query<{
        slug: string;
        taking_orders: boolean;
        products: { product_id: string }[];
      }>('select slug, taking_orders, products from get_marketplace_directory()');
      return res.rows;
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].slug).toBe('listed-shop');
    expect(rows[0].taking_orders).toBe(false);
    expect(rows[0].products.map((p) => p.product_id)).toEqual([eroorProducts[0].id]);
  });
});

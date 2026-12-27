import { describe, expect, it } from 'vitest';
import { createSupabaseAdminRepository, INVALID_CATEGORIES_TEXT } from '@/lib/repo/supabase-admin-repo';
import { createDemoAdminRepository } from '@/lib/repo/demo-admin';
import type { Product } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { fakeClient, type QueryCall, type Result } from './fixtures/fake-supabase';

const SHOP_ID = '9e0c3b2a-1d4f-4a5b-8c6d-7e8f9a0b1c2d';
const has = (call: QueryCall, method: string, ...args: unknown[]) =>
  call.ops.some(([m, a]) => m === method && args.every((arg, i) => JSON.stringify(a[i]) === JSON.stringify(arg)));
const opArgs = (call: QueryCall, method: string) => call.ops.find(([m]) => m === method)?.[1];

const plum: Product = {
  id: 'plum-cake',
  name: 'Plum Cake',
  tagline: 'Baked to order',
  category: 'cakes',
  occasions: [],
  orderStyle: 'simple',
  pricePaise: 65000,
  unit: 'each',
  tags: [],
  eggless: false,
  veg: false,
  leadHours: 24,
  shape: 'round',
  bg: '#F4DCE2',
  featured: false,
  active: true,
  sort: 3,
};

const respond = (call: QueryCall): Result => {
  if (call.table === 'shops' && has(call, 'select', 'id')) return { data: { id: SHOP_ID }, error: null };
  if (call.table === 'shops' && has(call, 'update')) {
    const patch = opArgs(call, 'update')![0] as { config: unknown };
    return { data: { id: SHOP_ID, slug: 'eroor-demo', config: patch.config }, error: null };
  }
  if (call.table === 'shops' && has(call, 'select', 'id, slug, config')) return { data: { id: SHOP_ID, slug: 'eroor-demo', config }, error: null };
  if (call.table === 'products' && has(call, 'upsert')) {
    const row = opArgs(call, 'upsert')![0] as { product_id: string; details: unknown };
    return { data: row, error: null };
  }
  if (call.table === 'products') return { data: [{ product_id: 'plum-cake', details: plum, active: false }], error: null };
  return { data: null, error: null };
};

describe('live ShopAdminRepository', () => {
  it('live saveProduct upserts and rejects invalid products', async () => {
    const { client, calls } = fakeClient(respond);
    const repo = createSupabaseAdminRepository(client);
    expect(repo.editable).toBe(true);
    const saved = await repo.saveProduct('eroor-demo', plum);
    expect(saved).toEqual(plum);
    const upsert = calls.find((c) => c.table === 'products' && has(c, 'upsert'))!;
    expect(opArgs(upsert, 'upsert')).toEqual([
      { shop_id: SHOP_ID, product_id: 'plum-cake', details: plum, active: true, sort: 3 },
      { onConflict: 'shop_id,product_id' },
    ]);
    await expect(repo.saveProduct('eroor-demo', { ...plum, pricePaise: -1 })).rejects.toThrow();
  });

  it('listAllProducts includes hidden items, with active from the row', async () => {
    const { client, calls } = fakeClient(respond);
    const list = await createSupabaseAdminRepository(client).listAllProducts('eroor-demo');
    expect(list).toEqual([{ ...plum, active: false }]);
    const read = calls.find((c) => c.table === 'products')!;
    expect(has(read, 'eq', 'active', true)).toBe(false);
    expect(has(read, 'order', 'sort')).toBe(true);
  });

  it('updateShopConfig keeps id and slug from the row', async () => {
    const { client, calls } = fakeClient(respond);
    const saved = await createSupabaseAdminRepository(client).updateShopConfig('eroor-demo', {
      ...config,
      id: 'evil',
      slug: 'other-shop',
      hours: 'Weekends only',
    });
    expect(saved).toMatchObject({ id: SHOP_ID, slug: 'eroor-demo', hours: 'Weekends only' });
    const update = calls.find((c) => c.table === 'shops' && has(c, 'update'))!;
    expect(has(update, 'eq', 'id', SHOP_ID)).toBe(true);
    expect((opArgs(update, 'update')![0] as { config: { slug: string } }).config.slug).toBe('eroor-demo');
  });

  it('updateShopConfig refuses a bad category list before writing anything', async () => {
    const { client, calls } = fakeClient(respond);
    const repo = createSupabaseAdminRepository(client);
    const thirteen = Array.from({ length: 13 }, (_, i) => ({ id: `c${i}`, label: `Cat ${i}` }));
    await expect(repo.updateShopConfig('eroor-demo', { ...config, categories: thirteen })).rejects.toThrow('You can have up to 12 categories');
    await expect(repo.updateShopConfig('eroor-demo', { ...config, categories: [{ id: 'a', label: ' ' }] })).rejects.toThrow('Give each category a name');
    expect(calls.some((c) => c.table === 'shops' && has(c, 'update'))).toBe(false);
  });

  it("updateShopConfig explains the database's category refusal in plain words", async () => {
    const { client } = fakeClient((call) =>
      call.table === 'shops' && has(call, 'update')
        ? { data: null, error: { message: 'invalid_categories' } as never }
        : respond(call),
    );
    await expect(createSupabaseAdminRepository(client).updateShopConfig('eroor-demo', config)).rejects.toThrow(INVALID_CATEGORIES_TEXT);
  });

  it('setSoldOut upserts a day and deletes an empty one', async () => {
    const { client, calls } = fakeClient(respond);
    const repo = createSupabaseAdminRepository(client);
    await repo.setSoldOut('eroor-demo', '2026-12-16', ['plum-cake']);
    await repo.setSoldOut('eroor-demo', '2026-12-17', []);
    const soldOut = calls.filter((c) => c.table === 'sold_out');
    expect(has(soldOut[0], 'upsert', { shop_id: SHOP_ID, day: '2026-12-16', product_ids: ['plum-cake'] })).toBe(true);
    expect(has(soldOut[1], 'delete')).toBe(true);
    expect(has(soldOut[1], 'eq', 'day', '2026-12-17')).toBe(true);
  });
});

describe('demo ShopAdminRepository', () => {
  it('demo admin repo is read-only', async () => {
    const repo = createDemoAdminRepository();
    expect(repo.editable).toBe(false);
    expect((await repo.listAllProducts('eroor-demo')).map((p) => p.id)).toEqual(products.map((p) => p.id));
    for (const write of [
      () => repo.saveProduct('eroor-demo', plum),
      () => repo.setProductActive('eroor-demo', 'plum-cake', false),
      () => repo.setSoldOut('eroor-demo', '2026-12-16', []),
      () => repo.updateShopConfig('eroor-demo', config),
      () => repo.setChime('eroor-demo', false),
    ]) {
      await expect(write()).rejects.toThrow('Editing needs live mode.');
    }
  });
});

import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { createSupabaseAdminRepository } from '@/lib/repo/supabase-admin-repo';
import { createDemoAdminRepository } from '@/lib/repo/demo-admin';
import { DEMO_TENANTS } from '@/lib/repo/demo-shop';
import type { Product } from '@/lib/types';

const SHOP_ID = '9e0c3b2a-1d4f-4a5b-8c6d-7e8f9a0b1c2d';
const tenant = DEMO_TENANTS['candy-demo'];

type Op = [string, unknown[]];
interface Call { table: string; ops: Op[] }
type Result = { data: unknown; error: { message: string } | null };

/** Records chained Supabase query calls; answers each query through `respond`. */
function fakeClient(respond: (call: Call) => Result) {
  const calls: Call[] = [];
  const from = (table: string) => {
    const call: Call = { table, ops: [] };
    calls.push(call);
    const builder: object = new Proxy({}, {
      get(_t, prop) {
        if (prop === 'then') {
          return (resolve: (r: Result) => unknown, reject: (e: unknown) => unknown) =>
            Promise.resolve().then(() => respond(call)).then(resolve, reject);
        }
        return (...args: unknown[]) => {
          call.ops.push([String(prop), args]);
          return builder;
        };
      },
    });
    return builder;
  };
  return { client: { from } as unknown as SupabaseClient, calls };
}

const op = (call: Call, name: string) => call.ops.find(([n]) => n === name)?.[1];
const shopRow = { id: SHOP_ID, slug: 'candy-demo' };

describe('live ShopAdminRepository', () => {
  it('live saveProduct upserts and rejects invalid products', async () => {
    const { client, calls } = fakeClient((call) =>
      call.table === 'shops' ? { data: shopRow, error: null } : { data: null, error: null },
    );
    const repo = createSupabaseAdminRepository(client);
    const product: Product = { ...tenant.products[0], name: 'Renamed' };
    const saved = await repo.saveProduct('candy-demo', product);
    expect(saved.name).toBe('Renamed');
    const upsert = calls.find((c) => c.table === 'products' && op(c, 'upsert'))!;
    const [row, options] = op(upsert, 'upsert') as [Record<string, unknown>, Record<string, unknown>];
    expect(row).toMatchObject({ shop_id: SHOP_ID, product_id: product.id, active: product.active, sort: product.sort });
    expect((row.details as Product).name).toBe('Renamed');
    expect(options).toEqual({ onConflict: 'shop_id,product_id' });

    await expect(repo.saveProduct('candy-demo', { ...product, pricePaise: -1 })).rejects.toThrow();
    expect(calls.filter((c) => c.table === 'products' && op(c, 'upsert'))).toHaveLength(1);
  });

  it('updateShopConfig keeps id and slug from the row', async () => {
    const { client, calls } = fakeClient((call) =>
      call.table === 'shops' && op(call, 'select') ? { data: shopRow, error: null } : { data: null, error: null },
    );
    const repo = createSupabaseAdminRepository(client);
    const saved = await repo.updateShopConfig('candy-demo', { ...tenant.config, id: 'forged', slug: 'other-shop', name: 'New name' });
    expect(saved).toMatchObject({ id: SHOP_ID, slug: 'candy-demo', name: 'New name' });
    const update = calls.find((c) => c.table === 'shops' && op(c, 'update'))!;
    expect((op(update, 'update') as [{ config: { slug: string } }])[0].config.slug).toBe('candy-demo');
    expect(op(update, 'eq')).toEqual(['id', SHOP_ID]);
  });

  it('setSoldOut with no products deletes the day', async () => {
    const { client, calls } = fakeClient((call) =>
      call.table === 'shops' ? { data: shopRow, error: null } : { data: null, error: null },
    );
    const repo = createSupabaseAdminRepository(client);
    await repo.setSoldOut('candy-demo', '2026-12-16', []);
    await repo.setSoldOut('candy-demo', '2026-12-17', ['a']);
    const soldOut = calls.filter((c) => c.table === 'sold_out');
    expect(soldOut[0].ops.map(([n]) => n)).toContain('delete');
    expect(op(soldOut[1], 'upsert')).toEqual([
      { shop_id: SHOP_ID, day: '2026-12-17', product_ids: ['a'] },
      { onConflict: 'shop_id,day' },
    ]);
  });

  it('is editable', () => {
    expect(createSupabaseAdminRepository(fakeClient(() => ({ data: null, error: null })).client).editable).toBe(true);
  });
});

describe('demo ShopAdminRepository', () => {
  it('demo admin repo is read-only', async () => {
    const repo = createDemoAdminRepository();
    expect(repo.editable).toBe(false);
    expect((await repo.listAllProducts('candy-demo')).map((p) => p.id)).toEqual(tenant.products.map((p) => p.id));
    const writes = [
      () => repo.saveProduct('candy-demo', tenant.products[0]),
      () => repo.setProductActive('candy-demo', 'x', false),
      () => repo.setSoldOut('candy-demo', '2026-12-16', []),
      () => repo.updateShopConfig('candy-demo', tenant.config),
      () => repo.updateShopCopy('candy-demo', tenant.copy),
      () => repo.setChime('candy-demo', true),
    ];
    for (const write of writes) await expect(write()).rejects.toThrow('Editing needs live mode.');
  });
});

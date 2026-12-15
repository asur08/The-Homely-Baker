import { createDemoOrderRepository, createDemoShopRepository } from '@/lib/repo/demo';
import { createLazyLiveOrderRepository, createLazyLiveShopRepository } from '@/lib/repo/live-lazy';
import type { OrderRepository, ShopRepository } from '@/lib/repo/types';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { createDemoAdminRepository } from '@/lib/repo/demo-admin';
import { createLazyLiveAdminRepository } from '@/lib/repo/live-lazy';
import { readLiveEnv } from '@/lib/supabase-env';

export type * from '@/lib/repo/types';
export type * from '@/lib/repo/admin-types';

type DataMode = 'demo' | 'live';

const repos: Record<DataMode, { shop: ShopRepository | null; order: OrderRepository | null }> = {
  demo: { shop: null, order: null },
  live: { shop: null, order: null },
};

/** NEXT_PUBLIC_DATA_MODE: 'demo' (default, browser storage) or 'live' (Supabase). */
function dataMode(): DataMode {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE || 'demo';
  if (mode !== 'demo' && mode !== 'live') {
    throw new Error(`Unsupported NEXT_PUBLIC_DATA_MODE: ${mode}`);
  }
  if (mode === 'live') readLiveEnv(); // fail fast, with the fix, when Supabase is not configured
  return mode;
}

/** True when NEXT_PUBLIC_DATA_MODE is 'live' (Supabase with baker login). */
export function isLiveMode(): boolean {
  return dataMode() === 'live';
}

/** Returns the active ShopRepository configured by NEXT_PUBLIC_DATA_MODE. */
export function getShopRepository(): ShopRepository {
  const mode = dataMode();
  const cache = repos[mode];
  cache.shop ??= mode === 'live' ? createLazyLiveShopRepository() : createDemoShopRepository();
  return cache.shop;
}

/** Returns the active OrderRepository configured by NEXT_PUBLIC_DATA_MODE. */
export function getOrderRepository(): OrderRepository {
  const mode = dataMode();
  const cache = repos[mode];
  cache.order ??= mode === 'live' ? createLazyLiveOrderRepository() : createDemoOrderRepository(getShopRepository());
  return cache.order;
}

const adminRepos: Partial<Record<DataMode, ShopAdminRepository>> = {};

/** The kitchen's editing repository: read-only in demo mode, the baker's own shop in live mode. */
export function getShopAdminRepository(): ShopAdminRepository {
  const mode = dataMode();
  adminRepos[mode] ??= mode === 'live' ? createLazyLiveAdminRepository() : createDemoAdminRepository();
  return adminRepos[mode];
}

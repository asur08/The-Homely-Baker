import { createDemoOrderRepository, createDemoShopRepository } from '@/lib/repo/demo';
import { createLazyLiveOrderRepository, createLazyLiveShopRepository } from '@/lib/repo/live-lazy';
import type { OrderRepository, ShopRepository } from '@/lib/repo/types';
import { readLiveEnv } from '@/lib/supabase-env';

export type * from '@/lib/repo/types';

type DataMode = 'demo' | 'live';

const repos: Record<DataMode, { shop: ShopRepository | null; order: OrderRepository | null }> = {
  demo: { shop: null, order: null },
  live: { shop: null, order: null },
};

/** NEXT_PUBLIC_DATA_MODE: 'demo' (default, browser storage) or 'live' (Supabase). */
export function dataMode(): DataMode {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE || 'demo';
  if (mode !== 'demo' && mode !== 'live') {
    throw new Error(`Unsupported NEXT_PUBLIC_DATA_MODE: ${mode}`);
  }
  if (mode === 'live') readLiveEnv(); // fail fast, with the fix, when Supabase is not configured
  return mode;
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

/** True when NEXT_PUBLIC_DATA_MODE is 'live' (Supabase, baker login required). */
export function isLiveMode(): boolean {
  return dataMode() === 'live';
}

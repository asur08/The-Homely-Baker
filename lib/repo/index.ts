import { createDemoOrderRepository, createDemoShopRepository } from '@/lib/repo/demo';
import type { OrderRepository, ShopRepository } from '@/lib/repo/types';

export type * from '@/lib/repo/types';

let demoShopRepo: ShopRepository | null = null;
let demoOrderRepo: OrderRepository | null = null;

function assertDemoMode(): void {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE || 'demo';
  if (mode === 'live') {
    throw new Error(
      'Live Supabase repositories are not implemented yet (Stage 2). Set NEXT_PUBLIC_DATA_MODE=demo.',
    );
  }
  if (mode !== 'demo') {
    throw new Error(`Unsupported NEXT_PUBLIC_DATA_MODE: ${mode}`);
  }
}

/** Returns the active ShopRepository configured by NEXT_PUBLIC_DATA_MODE. */
export function getShopRepository(): ShopRepository {
  assertDemoMode();
  if (!demoShopRepo) {
    demoShopRepo = createDemoShopRepository();
  }
  return demoShopRepo;
}

/** Returns the active OrderRepository configured by NEXT_PUBLIC_DATA_MODE. */
export function getOrderRepository(): OrderRepository {
  assertDemoMode();
  if (!demoOrderRepo) {
    demoOrderRepo = createDemoOrderRepository(getShopRepository());
  }
  return demoOrderRepo;
}

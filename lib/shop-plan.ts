import type { ShopConfig } from '@/lib/types';

export type ShopPlan = 'free' | 'baker' | 'pro';

/** Free and Baker plans get the light, fast order page; Pro (and the demo shops) keep the full storefront. */
export function isLightPlan(shop: Pick<ShopConfig, 'plan'>): boolean {
  return shop.plan === 'free' || shop.plan === 'baker';
}

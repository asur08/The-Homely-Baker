import { cache } from 'react';
import { storefrontAccess, type StorefrontAccess } from '@/lib/go-live';
import { isLiveMode } from '@/lib/repo';
import { getCachedFssaiBadge, getCachedShop } from '@/lib/repo/request-shop';

const perRequest = typeof cache === 'function' ? cache : <T extends (...args: never[]) => unknown>(fn: T): T => fn;

/**
 * Per-request: may this visitor see the shop's pages? A shop with a current "FSSAI number
 * checked" badge is open to all. Before that only its signed-in staff see it (a private preview),
 * so the link can't be shared yet. Orders are refused on the server too (isShopLive).
 */
export const getCachedStorefrontAccess = perRequest(async (slug: string): Promise<StorefrontAccess> => {
  // A sample storefront for outreach: anyone with the link may look; the server still refuses its orders.
  if ((await getCachedShop(slug))?.demo) return 'demo';
  if (!isLiveMode()) return 'open';
  const verified = (await getCachedFssaiBadge(slug)) !== null;
  if (verified) return 'open';
  let isStaff = false;
  try {
    const { isStaffOf } = await import('@/lib/auth/server');
    isStaff = await isStaffOf(slug);
  } catch (error) {
    console.error('[storefront] staff check failed', slug, error);
  }
  return storefrontAccess({ liveMode: true, verified, isStaff });
});

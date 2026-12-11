import type { ShopConfig } from '@/lib/types';

/**
 * The advance a customer pays by UPI once the baker confirms, and what is left for pickup or
 * delivery. The advance is rounded up to a whole rupee. No advance set: the full amount is paid
 * after confirming.
 */
export function advanceFor(
  shop: Pick<ShopConfig, 'advancePercent'>,
  totalPaise: number,
): { advancePaise: number; balancePaise: number } {
  const percent = Math.min(100, Math.max(0, shop.advancePercent ?? 0));
  const advancePaise = Math.min(totalPaise, Math.ceil((totalPaise * percent) / 100 / 100) * 100);
  return { advancePaise, balancePaise: totalPaise - advancePaise };
}

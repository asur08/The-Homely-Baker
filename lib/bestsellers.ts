import { countItemSales } from '@/lib/insights/item-sales';
import type { Order } from '@/lib/types';

/**
 * The public "Bestseller" rule. The database function get_bestsellers (migration 0010) follows
 * the same rule for live shops:
 *   - orders placed in the last 90 days, cancelled ones left out
 *   - an item needs at least 3 units sold to count
 *   - the top 3 by units, ties broken by product id
 * Only ids come out: customers never see counts, and never the slow sellers.
 */
export const BESTSELLER_RULE = { days: 90, minUnits: 3, limit: 3 } as const;

export function rankBestsellers(orders: Order[], now: Date, rule = BESTSELLER_RULE): string[] {
  const since = now.getTime() - rule.days * 24 * 60 * 60 * 1000;
  const recent = orders.filter((o) => {
    const placed = Date.parse(o.createdAt);
    return Number.isFinite(placed) && placed >= since;
  });
  return [...countItemSales(recent).values()]
    .filter((s) => s.qty >= rule.minUnits)
    .sort((a, b) => b.qty - a.qty || (a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0))
    .slice(0, rule.limit)
    .map((s) => s.productId);
}

import { itemName } from '@/lib/tray-format';
import type { Order, Product } from '@/lib/types';

/** How one menu item sold across a set of orders. */
export interface ItemSales {
  productId: string;
  name: string;
  /** Units sold (items inside boxes count one each). */
  qty: number;
  /** Money from this item; a box's price is shared between its items by count. */
  revenuePaise: number;
  /** Orders that had this item at least once. */
  orderCount: number;
}

/** Orders that count as sales: everything except cancelled ones. */
export const countsAsSale = (order: Order): boolean => order.status !== 'cancelled';

/**
 * Units and money per item over `orders` (cancelled orders are skipped). Enquiry orders have no
 * item lines, so they add nothing here.
 */
export function countItemSales(orders: Order[], products: Product[] = []): Map<string, ItemSales> {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const stats = new Map<string, ItemSales>();

  const add = (seen: Set<string>, productId: string, storedName: string | undefined, qty: number, revenuePaise: number) => {
    if (!productId || !(qty > 0)) return;
    const stat = stats.get(productId) ?? {
      productId,
      name: itemName(productId, storedName, productMap),
      qty: 0,
      revenuePaise: 0,
      orderCount: 0,
    };
    stat.qty += qty;
    stat.revenuePaise += revenuePaise;
    if (!seen.has(productId)) {
      seen.add(productId);
      stat.orderCount += 1;
    }
    stats.set(productId, stat);
  };

  for (const order of orders) {
    if (!countsAsSale(order)) continue;
    const seen = new Set<string>();
    for (const line of order.lines ?? []) {
      if (line.type === 'box') {
        const units = line.items.reduce((sum, item) => sum + Math.max(0, item.qty), 0);
        let shared = 0;
        line.items.forEach((item, index) => {
          // The last item takes the rounding remainder, so the box price adds up exactly.
          const isLast = index === line.items.length - 1;
          const share = units === 0 ? 0 : isLast ? line.pricePaise - shared : Math.round((line.pricePaise * item.qty) / units);
          shared += share;
          add(seen, item.productId, item.name, item.qty, share);
        });
      } else {
        add(seen, line.productId, line.name, line.qty, line.pricePaise);
      }
    }
  }
  return stats;
}

/** Most units first; ties go to more money, then the name. */
export function sortBySales(a: ItemSales, b: ItemSales): number {
  return b.qty - a.qty || b.revenuePaise - a.revenuePaise || a.name.localeCompare(b.name);
}

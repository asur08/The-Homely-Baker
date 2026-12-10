import { formatInr } from '@/lib/format';
import type { Order } from '@/lib/types';

/**
 * Customer orders in `next` whose ids are not in `seen`. `seen === null` means the first load,
 * which never alerts. Orders the baker made from an enquiry are skipped.
 */
export function newOrders(seen: ReadonlySet<string> | null, next: Order[]): Order[] {
  if (seen === null) return [];
  return next.filter((o) => !seen.has(o.id) && o.source === 'site');
}

/** "New order AB-1234 · ₹650" */
export function alertText(order: Order): string {
  return `New order ${order.code} · ${formatInr(order.totalPaise)}`;
}

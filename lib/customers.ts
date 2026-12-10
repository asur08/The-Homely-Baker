import { countItemSales, sortBySales } from '@/lib/insights/item-sales';
import { normalizeIndianPhone } from '@/lib/phone';
import type { Enquiry, Order, Product } from '@/lib/types';

/** One customer, built from their orders and enquiries (matched by WhatsApp number). */
export interface CustomerSummary {
  /** The cleaned 10-digit number, used as the customer's id. */
  key: string;
  /** The name on their latest order or enquiry. */
  name: string;
  whatsapp: string;
  /** Orders that were not cancelled. */
  orderCount: number;
  cancelledCount: number;
  enquiryCount: number;
  /** Total of their orders that were not cancelled. */
  totalSpentPaise: number;
  /** Fulfil date of their latest order (YYYY-MM-DD), if they have one. */
  lastOrderDate?: string;
  firstOrderDate?: string;
  /** The item they ordered most. */
  favouriteItem?: string;
}

const laterOf = (a: string | undefined, b: string) => (!a || b > a ? b : a);
const earlierOf = (a: string | undefined, b: string) => (!a || b < a ? b : a);

/**
 * Groups past orders and enquiries by WhatsApp number. Latest customers come first; people who
 * only sent an enquiry are listed too.
 */
export function buildCustomerList(orders: Order[], enquiries: Enquiry[], products: Product[] = []): CustomerSummary[] {
  type Acc = CustomerSummary & { latestAt: string; orders: Order[] };
  const byKey = new Map<string, Acc>();

  const touch = (rawPhone: string, name: string, at: string): Acc | null => {
    const key = normalizeIndianPhone(rawPhone ?? '');
    if (!key) return null;
    let acc = byKey.get(key);
    if (!acc) {
      acc = { key, name, whatsapp: key, orderCount: 0, cancelledCount: 0, enquiryCount: 0, totalSpentPaise: 0, latestAt: at, orders: [] };
      byKey.set(key, acc);
    }
    if (at >= acc.latestAt) {
      acc.latestAt = at;
      if (name?.trim()) acc.name = name.trim();
    }
    return acc;
  };

  for (const order of orders) {
    const acc = touch(order.whatsapp, order.customerName, order.createdAt ?? '');
    if (!acc) continue;
    if (order.status === 'cancelled') {
      acc.cancelledCount += 1;
      continue;
    }
    acc.orderCount += 1;
    acc.totalSpentPaise += order.totalPaise;
    acc.lastOrderDate = laterOf(acc.lastOrderDate, order.fulfilDate);
    acc.firstOrderDate = earlierOf(acc.firstOrderDate, order.fulfilDate);
    acc.orders.push(order);
  }
  for (const enquiry of enquiries) {
    const acc = touch(enquiry.whatsapp, enquiry.customerName, enquiry.createdAt ?? '');
    if (acc) acc.enquiryCount += 1;
  }

  return [...byKey.values()]
    .map(({ latestAt: _latestAt, orders: own, ...customer }) => {
      void _latestAt;
      const favourite = [...countItemSales(own, products).values()].sort(sortBySales)[0];
      return favourite ? { ...customer, favouriteItem: favourite.name } : customer;
    })
    .sort(
      (a, b) =>
        (b.lastOrderDate ?? '').localeCompare(a.lastOrderDate ?? '') ||
        b.orderCount - a.orderCount ||
        a.name.localeCompare(b.name),
    );
}

/** Customers with two or more orders. */
export const isRepeatCustomer = (c: CustomerSummary): boolean => c.orderCount >= 2;

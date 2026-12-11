import type { Order } from '@/lib/types';

/** Where the demo sign-up and login send a visitor (design audit F5). */
export const DEMO_KITCHEN = '/s/candy-demo/kitchen';

/**
 * Customer-facing order status path. Includes the secret `?k=` token when the order has one
 * (orders saved before tokens existed have none and get the bare path).
 */
export function orderStatusPath(
  shopSlug: string,
  order: Pick<Order, 'code' | 'accessToken'>,
): string {
  const base = `/s/${shopSlug}/order/${order.code}`;
  return order.accessToken ? `${base}?k=${order.accessToken}` : base;
}

/** The site origin for absolute links in WhatsApp messages ('' outside the browser). */
export function browserOrigin(): string {
  return typeof window === 'undefined' ? '' : window.location.origin;
}

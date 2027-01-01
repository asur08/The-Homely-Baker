import { advanceFor } from '@/lib/advance';
import type { Order, ShopConfig } from '@/lib/types';

/** Highest delivery fee a baker can set on one order (₹5,000). */
export const MAX_DELIVERY_FEE_PAISE = 500_000;

/** Why the baker can't set the fee on this order, in plain words, or null when they can. */
export function deliveryFeeBlock(order: Order): string | null {
  if (order.method !== 'delivery') return 'This order is for pickup.';
  if (order.status === 'cancelled' || order.status === 'handed') return 'This order is closed.';
  if (order.status !== 'new' && !order.deliveryFeePending) return 'Set the fee before you confirm the order.';
  if (order.paymentStatus !== 'unpaid' || order.paidPaise > 0) return 'A payment is already recorded on this order.';
  if (order.paymentReport?.state === 'waiting') return 'The customer has sent a payment to check first.';
  return null;
}

/**
 * The order with the baker's delivery fee, a new total and, for storefront orders, the shop's
 * advance on the new total. Enquiry orders keep the advance the baker quoted (never above the total).
 */
export function applyDeliveryFee(
  order: Order,
  deliveryPaise: number,
  shop: Pick<ShopConfig, 'advancePercent'>,
): Order {
  if (!Number.isInteger(deliveryPaise) || deliveryPaise < 0 || deliveryPaise > MAX_DELIVERY_FEE_PAISE) {
    throw new Error('Enter a delivery fee between ₹0 and ₹5,000');
  }
  const block = deliveryFeeBlock(order);
  if (block) throw new Error(block);
  const totalPaise = order.subtotalPaise + deliveryPaise;
  const depositPaise =
    order.source === 'site' ? advanceFor(shop, totalPaise).advancePaise : Math.min(order.depositPaise, totalPaise);
  const { deliveryFeePending: _pending, ...rest } = order;
  void _pending;
  return { ...rest, deliveryPaise, totalPaise, depositPaise };
}

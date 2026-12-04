import type { Order, ShopConfig } from '@/lib/types';

/**
 * Builds a UPI deep link for an order according to payment status:
 * - unpaid + depositPaise > 0 -> requests depositPaise
 * - deposit_paid -> requests remaining balance (totalPaise - paidPaise)
 * - otherwise -> requests totalPaise
 */
export function buildUpiLink(
  config: ShopConfig,
  order: Pick<Order, 'code' | 'totalPaise' | 'depositPaise' | 'paidPaise' | 'paymentStatus'>,
): { url: string; amountRupees: number; label: string } {
  let targetPaise: number;
  let label: string;

  if (order.paymentStatus === 'unpaid' && order.depositPaise > 0) {
    targetPaise = order.depositPaise;
    label = 'Pay deposit via UPI';
  } else if (order.paymentStatus === 'deposit_paid') {
    targetPaise = Math.max(0, order.totalPaise - order.paidPaise);
    label = 'Pay remaining balance';
  } else {
    targetPaise = order.totalPaise;
    label = 'Pay via UPI';
  }

  const amountRupees = Number((targetPaise / 100).toFixed(2));
  const payeeName = config.upiName || config.name;

  const url =
    `upi://pay?pa=${encodeURIComponent(config.upiId)}` +
    `&pn=${encodeURIComponent(payeeName)}` +
    `&am=${encodeURIComponent(String(amountRupees))}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(order.code)}`;

  return { url, amountRupees, label };
}

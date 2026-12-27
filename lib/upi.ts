import { nextPaymentFor } from '@/lib/payment-report';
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
  // One rule for what is owed next, shared with the "I've paid" step (lib/payment-report.ts).
  const { stage, amountPaise: targetPaise } = nextPaymentFor(order);
  const label =
    stage === 'deposit' ? 'Pay deposit via UPI' : stage === 'balance' ? 'Pay remaining balance' : 'Pay via UPI';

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

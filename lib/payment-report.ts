import type { Order, OrderStatus, PaymentReportStage } from '@/lib/types';

/**
 * The "I've paid" step (plan of 27 Dec 2026). After paying by UPI, the customer types the 12-digit
 * UPI reference (UTR) from their payment app, and the baker checks it in their own bank or UPI
 * app. A reference is only the customer's word: the order is marked paid only when the baker taps
 * "Found it". The database applies the same rules (migration 0021); these copies serve the screens
 * and practice mode.
 */

/** After this many "Can't find it" answers on one order, the form closes: WhatsApp the baker. */
export const MAX_REPORT_MISSES = 2;
/** Reports one order may have in all, fixes included. */
export const MAX_REPORTS_PER_ORDER = 5;
/** The longest payer name kept. */
export const MAX_PAYER_NAME = 60;

const PAYABLE_STATUSES = new Set<OrderStatus>(['confirmed', 'preparing', 'ready']);

/** Drops spaces and dashes people type or paste: "4021 3345 9012" becomes "402133459012". */
export function normalizeUpiReference(input: string): string {
  return input.replace(/[\s-]/g, '');
}

/** Exactly 12 digits, and not one digit repeated (000000000000 is never a real reference). */
export function isValidUpiReference(reference: string): boolean {
  return /^\d{12}$/.test(reference) && !/^(\d)\1{11}$/.test(reference);
}

/** "4021 3345 9012", easier to read against a bank app. */
export function groupUpiReference(reference: string): string {
  return reference.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** "•••• 9012": the customer's own page shows only the last four digits. */
export function maskUpiReference(reference: string): string {
  return `•••• ${reference.slice(-4)}`;
}

type PaymentFields = Pick<Order, 'totalPaise' | 'depositPaise' | 'paidPaise' | 'paymentStatus'>;

/**
 * What the customer pays next, by the same rule as the UPI link: the advance first when one is
 * set, then the balance, otherwise the whole total.
 */
export function nextPaymentFor(order: PaymentFields): { stage: PaymentReportStage; amountPaise: number } {
  if (order.paymentStatus === 'unpaid' && order.depositPaise > 0) {
    return { stage: 'deposit', amountPaise: order.depositPaise };
  }
  if (order.paymentStatus === 'deposit_paid') {
    return { stage: 'balance', amountPaise: Math.max(0, order.totalPaise - order.paidPaise) };
  }
  return { stage: 'full', amountPaise: order.totalPaise };
}

export type ReportBlock = 'not_payable' | 'reports_closed' | 'too_many_reports';

/** Why the customer can't report a payment on this order now, or null when they can. */
export function reportBlockFor(
  order: PaymentFields & Pick<Order, 'status' | 'paymentReportCount' | 'paymentReportMisses'>,
): ReportBlock | null {
  if (!PAYABLE_STATUSES.has(order.status) || order.paymentStatus === 'paid') return 'not_payable';
  if (nextPaymentFor(order).amountPaise <= 0) return 'not_payable';
  if ((order.paymentReportMisses ?? 0) >= MAX_REPORT_MISSES) return 'reports_closed';
  if ((order.paymentReportCount ?? 0) >= MAX_REPORTS_PER_ORDER) return 'too_many_reports';
  return null;
}

/** Where a confirmed report leaves the order. Never lowers a payment already recorded. */
export function paymentAfterFound(
  order: Pick<Order, 'paymentStatus' | 'paidPaise' | 'depositPaise' | 'totalPaise'>,
  stage: PaymentReportStage,
): Pick<Order, 'paymentStatus' | 'paidPaise'> {
  const rank = { unpaid: 0, deposit_paid: 1, paid: 2 } as const;
  const target = stage === 'deposit' ? 1 : 2;
  if (target <= rank[order.paymentStatus]) {
    return { paymentStatus: order.paymentStatus, paidPaise: order.paidPaise };
  }
  return target === 2
    ? { paymentStatus: 'paid', paidPaise: order.totalPaise }
    : { paymentStatus: 'deposit_paid', paidPaise: Math.max(order.paidPaise, order.depositPaise) };
}

/** What the customer sees when a report is refused, by the reason the server gives. */
export const REPORT_ERROR_MESSAGES: Record<string, string> = {
  bad_reference: 'Please type the 12-digit UPI reference from your payment app.',
  bad_payer_name: 'Please keep the name under 60 letters.',
  order_not_found: "We couldn't find this order. Open the link from your order message.",
  not_payable: 'This order has nothing to pay right now.',
  reports_closed: "The baker couldn't find your earlier payments. Please message them on WhatsApp.",
  too_many_reports: 'This order has had too many payment reports. Please message the baker on WhatsApp.',
  reference_used: 'This reference is already used on another order. Please check the number in your payment app.',
};

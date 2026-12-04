import type { Enquiry, Order, OrderStatus } from '@/lib/types';

export interface ProofMetrics {
  confirmedCount: number;
  pendingNewCount: number;
  bookedPaise: number;
  collectedPaise: number;
  enquiryCount: number;
  wonEnquiryCount: number;
  conversionPct: number;
}

const CONFIRMED_STATUSES = new Set<OrderStatus>(['confirmed', 'preparing', 'ready', 'handed']);

/**
 * Computes owner proof-of-value metrics strictly from confirmed/non-cancelled
 * orders and enquiry conversion counts.
 */
export function computeProofMetrics(orders: Order[], enquiries: Enquiry[]): ProofMetrics {
  let confirmedCount = 0;
  let pendingNewCount = 0;
  let bookedPaise = 0;
  let collectedPaise = 0;

  for (const order of orders) {
    if (order.status === 'new') {
      pendingNewCount += 1;
    }
    if (CONFIRMED_STATUSES.has(order.status)) {
      confirmedCount += 1;
      bookedPaise += order.totalPaise;
    }
    if (order.status !== 'cancelled') {
      collectedPaise += order.paidPaise;
    }
  }

  const enquiryCount = enquiries.length;
  const wonEnquiryCount = enquiries.filter((e) => e.status === 'won').length;
  const conversionPct = enquiryCount === 0 ? 0 : Math.round((wonEnquiryCount / enquiryCount) * 100);

  return {
    confirmedCount,
    pendingNewCount,
    bookedPaise,
    collectedPaise,
    enquiryCount,
    wonEnquiryCount,
    conversionPct,
  };
}

/** Shared money guards for demo and live `updateOrderPayment` (audit S7). */
export function assertPaidPaise(paidPaise: number): void {
  if (!Number.isInteger(paidPaise) || paidPaise < 0) {
    throw new Error('Paid amount must be a non-negative integer in paise');
  }
}

export function assertPaidWithinTotal(paidPaise: number, totalPaise: number): void {
  if (paidPaise > totalPaise) {
    throw new Error('Paid amount cannot be more than the order total');
  }
}

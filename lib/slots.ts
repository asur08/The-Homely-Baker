import type { Order, ShopConfig } from '@/lib/types';

export interface SlotAvailability {
  id: string;
  label: string;
  remaining: number;
  full: boolean;
}

export const DEFAULT_SLOT_CAPACITY = 10;

/**
 * Computes remaining order capacity per fulfilment slot for a given `YYYY-MM-DD` date,
 * ignoring cancelled orders and enquiry-converted orders with `slotId === null`.
 */
export function getSlotAvailability(
  config: ShopConfig,
  orders: Order[],
  date: string,
): SlotAvailability[] {
  return slotsFromCounts(config, countBookedBySlot(orders, date));
}

/** Non-cancelled orders per slot on `date` (orders without a slot are skipped). */
export function countBookedBySlot(orders: Order[], date: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const order of orders) {
    if (order.fulfilDate !== date) continue;
    if (order.status === 'cancelled' || order.slotId === null) continue;
    counts[order.slotId] = (counts[order.slotId] ?? 0) + 1;
  }
  return counts;
}

/** Remaining places per configured slot, from booked counts (e.g. `get_slot_availability`). */
export function slotsFromCounts(config: ShopConfig, bookedBySlot: Record<string, number>): SlotAvailability[] {
  return config.slots.map((slot) => {
    const capacity = slot.capacity ?? DEFAULT_SLOT_CAPACITY;
    const used = bookedBySlot[slot.id] ?? 0;
    const remaining = Math.max(0, capacity - used);
    return {
      id: slot.id,
      label: slot.label,
      remaining,
      full: remaining === 0,
    };
  });
}

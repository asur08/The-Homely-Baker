import type { CreateOrderInput } from '@/lib/repo/types';
import type { Order, TrayLine } from '@/lib/types';

export interface BuildSiteOrderParams {
  id: string;
  shopSlug: string;
  code: string;
  accessToken: string;
  input: CreateOrderInput;
  /** Canonical, server-priced lines and totals (never the client's). */
  totals: { lines: TrayLine[]; subtotalPaise: number; deliveryPaise: number; totalPaise: number };
  /** ISO timestamp used for createdAt and statusChangedAt. */
  now: string;
}

/**
 * Builds a new storefront order: status 'new', unpaid, no deposit, source 'site'.
 * Only customer fields come from `input`; money comes from `totals`.
 */
export function buildSiteOrder({ id, shopSlug, code, accessToken, input, totals, now }: BuildSiteOrderParams): Order {
  return {
    id,
    shopSlug,
    code,
    accessToken,
    status: 'new',
    paymentStatus: 'unpaid',
    paidPaise: 0,
    depositPaise: 0,
    customerName: input.customerName,
    whatsapp: input.whatsapp,
    instagram: input.instagram,
    note: input.note,
    method: input.method,
    zone: input.zone,
    address: input.address,
    landmark: input.landmark,
    fulfilDate: input.fulfilDate,
    slotId: input.slotId ?? null,
    lines: totals.lines,
    subtotalPaise: totals.subtotalPaise,
    deliveryPaise: totals.deliveryPaise,
    totalPaise: totals.totalPaise,
    source: 'site',
    createdAt: now,
    statusChangedAt: now,
  };
}

import { advanceFor } from '@/lib/advance';
import type { ConvertEnquiryOverrides, CreateOrderInput } from '@/lib/repo/types';
import type { Enquiry, Order, TrayLine } from '@/lib/types';

export interface BuildSiteOrderParams {
  id: string;
  shopSlug: string;
  code: string;
  accessToken: string;
  input: CreateOrderInput;
  /** Canonical, server-priced lines and totals (never the client's). */
  totals: {
    lines: TrayLine[];
    subtotalPaise: number;
    deliveryPaise: number;
    totalPaise: number;
    deliveryFeePending?: boolean;
    distanceKm?: number;
  };
  /** km between the pin and the typed pincode's middle point, when they disagree (lib/server/pincodes.ts). */
  pincodeOffKm?: number;
  /** ISO timestamp used for createdAt and statusChangedAt. */
  now: string;
  /** The cancellation policy wording the customer agreed to, if the shop has one. */
  policyText?: string;
  /** The shop's advance, asked for by UPI once the baker confirms. */
  advancePercent?: number;
}

/**
 * Builds a new storefront order: status 'new', unpaid, source 'site'. The deposit is the shop's
 * advance on the server-priced total, paid by UPI once the baker confirms.
 * Only customer fields come from `input`; money comes from `totals`.
 */
export function buildSiteOrder({ id, shopSlug, code, accessToken, input, totals, now, policyText, advancePercent, pincodeOffKm }: BuildSiteOrderParams): Order {
  const delivery = input.method === 'delivery';
  return {
    id,
    shopSlug,
    code,
    accessToken,
    status: 'new',
    paymentStatus: 'unpaid',
    paidPaise: 0,
    depositPaise: advanceFor({ advancePercent }, totals.totalPaise).advancePaise,
    customerName: input.customerName,
    whatsapp: input.whatsapp,
    instagram: input.instagram,
    note: input.note,
    method: input.method,
    zone: input.zone,
    address: input.address,
    landmark: input.landmark,
    ...(delivery && input.pin ? { deliveryPin: input.pin } : {}),
    ...(delivery && input.pincode ? { pincode: input.pincode } : {}),
    ...(delivery && totals.distanceKm !== undefined ? { distanceKm: totals.distanceKm } : {}),
    ...(delivery && totals.deliveryFeePending ? { deliveryFeePending: true } : {}),
    ...(delivery && pincodeOffKm !== undefined ? { pincodeOffKm } : {}),
    fulfilDate: input.fulfilDate,
    slotId: input.slotId ?? null,
    lines: totals.lines,
    subtotalPaise: totals.subtotalPaise,
    deliveryPaise: totals.deliveryPaise,
    totalPaise: totals.totalPaise,
    source: 'site',
    ...(policyText ? { policyText } : {}),
    ...(input.reminder ? { reminder: input.reminder } : {}),
    createdAt: now,
    statusChangedAt: now,
  };
}

export interface BuildEnquiryOrderParams {
  id: string;
  code: string;
  accessToken: string;
  /** A quoted enquiry; its shopSlug becomes the order's. */
  enquiry: Enquiry;
  overrides?: ConvertEnquiryOverrides;
  /** From calculateEnquiryTotalPaise for the final method and the enquiry's pin. */
  totals: { subtotalPaise: number; deliveryPaise: number; totalPaise: number };
  now: string;
}

/** Builds the confirmed, unpaid order a quoted enquiry turns into (source 'enquiry', no lines). */
export function buildEnquiryOrder({ id, code, accessToken, enquiry, overrides, totals, now }: BuildEnquiryOrderParams): Order {
  return {
    id,
    shopSlug: enquiry.shopSlug,
    code,
    accessToken,
    status: 'confirmed',
    paymentStatus: 'unpaid',
    paidPaise: 0,
    depositPaise: enquiry.depositPaise ?? 0,
    customerName: enquiry.customerName,
    whatsapp: enquiry.whatsapp,
    note: overrides?.note ?? enquiry.notes,
    method: overrides?.method ?? enquiry.method,
    zone: overrides?.zone ?? enquiry.zone,
    address: overrides?.address ?? enquiry.address,
    landmark: overrides?.landmark ?? enquiry.landmark,
    ...((overrides?.method ?? enquiry.method) === 'delivery'
      ? {
          ...(enquiry.deliveryPin ? { deliveryPin: enquiry.deliveryPin } : {}),
          ...(enquiry.pincode ? { pincode: enquiry.pincode } : {}),
          ...(enquiry.distanceKm !== undefined ? { distanceKm: enquiry.distanceKm } : {}),
          ...(enquiry.pincodeOffKm !== undefined ? { pincodeOffKm: enquiry.pincodeOffKm } : {}),
        }
      : {}),
    fulfilDate: overrides?.fulfilDate ?? enquiry.neededDate,
    slotId: overrides?.slotId ?? null,
    lines: [],
    subtotalPaise: totals.subtotalPaise,
    deliveryPaise: totals.deliveryPaise,
    totalPaise: totals.totalPaise,
    source: 'enquiry',
    createdAt: now,
    confirmedAt: now,
    statusChangedAt: now,
  };
}

import { ApiError } from '@/lib/api-error';
import { takeHumanCheckHeaders } from '@/lib/human-check-token';
import { assertPaidPaise, assertPaidWithinTotal } from '@/lib/repo/payment-checks';
import { orderFromRow, type OrderRow } from '@/lib/repo/supabase-mappers';
import { unwrap, unwrapAll, type LiveContext } from '@/lib/repo/supabase-shop';
import type { DayAvailability, OrderRepository } from '@/lib/repo/types';
import type { Order } from '@/lib/types';

type OrderMethods = Pick<
  OrderRepository,
  | 'listOrders'
  | 'getAvailability'
  | 'getOrderByCode'
  | 'createOrder'
  | 'updateOrderStatus'
  | 'updateOrderPayment'
  | 'setOrderDeliveryFee'
  | 'reportPayment'
  | 'confirmPaymentReport'
  | 'dismissPaymentReport'
>;

/** POSTs to one of our own API routes; a non-2xx answer throws the server's message. */
export async function postToApi<T>(path: string, body: unknown, key: 'order' | 'enquiry'): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...takeHumanCheckHeaders() },
    body: JSON.stringify(body),
  });
  const parsed: unknown = await response.json().catch(() => null);
  const data = (typeof parsed === 'object' && parsed !== null ? parsed : {}) as Record<string, unknown>;
  if (!response.ok) {
    if (typeof data.message === 'string') throw new ApiError(data.message, response.status);
    if (data.code === 'unknown_shop') throw new ApiError("This shop isn't taking online orders right now.", response.status);
    throw new ApiError(`Request failed (${response.status})`, response.status);
  }
  const value = data[key];
  if (typeof value !== 'object' || value === null) {
    throw new ApiError(`Unexpected reply from the server (no ${key}). Please try again.`, 502);
  }
  return value as T;
}

/** A report the customer replaced, or another phone already answered, reads plainly. */
function reportGone(e: unknown): unknown {
  if (e instanceof Error && e.message.includes('report_gone')) {
    return new Error('This payment report changed. The board has the latest one.');
  }
  return e;
}

/** Orders. Customers create through the API route and read with their token; staff work under RLS. */
export function createOrderMethods({ client, lookup, notify }: LiveContext): OrderMethods {
  /** Runs one of the column-safe order functions (migration 0005) and returns the saved order. */
  async function rpcOrder(
    slug: string,
    fn:
      | 'set_order_status'
      | 'set_order_payment'
      | 'set_order_delivery_fee'
      | 'confirm_payment_report'
      | 'dismiss_payment_report',
    args: Record<string, unknown>,
  ) {
    const saved = unwrap(fn, await client.rpc(fn, args));
    if (!saved) throw new Error(`Order not found: ${String(args.p_order_id)}`);
    notify(slug);
    return orderFromRow(saved as OrderRow, slug);
  }

  return {
    async listOrders(slug) {
      const shopId = await lookup.id(slug);
      const rows = await unwrapAll('listOrders', (from, to) =>
        client
          .from('orders')
          .select('*')
          .eq('shop_id', shopId)
          .order('created_at', { ascending: false })
          .order('id')
          .range(from, to),
      );
      return (rows as OrderRow[]).map((row) => orderFromRow(row, slug));
    },

    async getAvailability(slug, date) {
      // Counts only (migration 0006): customers cannot read orders themselves.
      const data = unwrap('getAvailability', await client.rpc('get_slot_availability', { p_slug: slug, p_date: date }));
      const value = (data ?? {}) as Partial<DayAvailability>;
      return { bookedBySlot: value.bookedBySlot ?? {}, soldOutProductIds: value.soldOutProductIds ?? [] };
    },

    async getOrderByCode(slug, code, accessToken) {
      const target = code.trim().toUpperCase();
      if (!target) return null;
      if (accessToken !== undefined) {
        if (!accessToken) return null;
        const data = unwrap(
          'getOrderByCode',
          await client.rpc('get_order_for_customer', { p_slug: slug, p_code: target, p_token: accessToken }),
        );
        return data ? orderFromRow(data as OrderRow, slug) : null;
      }
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'getOrderByCode',
        await client.from('orders').select('*').eq('shop_id', shopId).eq('code', target).maybeSingle(),
      );
      return row ? orderFromRow(row as OrderRow, slug) : null;
    },

    async createOrder(slug, input) {
      const order = await postToApi<Order>(`/api/shops/${encodeURIComponent(slug)}/orders`, input, 'order');
      notify(slug);
      return order;
    },

    async updateOrderStatus(slug, orderId, status) {
      // RLS limits the row to staff of its shop.
      return rpcOrder(slug, 'set_order_status', {
        p_order_id: orderId,
        p_status: status,
        p_at: new Date().toISOString(),
      });
    },

    async setOrderDeliveryFee(slug, orderId, deliveryPaise) {
      // RLS limits the row to staff of its shop; the function checks the order may still change.
      return rpcOrder(slug, 'set_order_delivery_fee', {
        p_order_id: orderId,
        p_delivery_paise: deliveryPaise,
      });
    },

    async reportPayment(slug, code, accessToken, input) {
      // Through our API route: it checks rate limits and alerts the baker (lib/server/payment-report.ts).
      return postToApi<Order>(
        `/api/shops/${encodeURIComponent(slug)}/payment-reports`,
        { code, token: accessToken, reference: input.reference, payerName: input.payerName },
        'order',
      );
    },

    async confirmPaymentReport(slug, orderId, reportId) {
      try {
        return await rpcOrder(slug, 'confirm_payment_report', { p_order_id: orderId, p_report_id: reportId });
      } catch (e) {
        throw reportGone(e);
      }
    },

    async dismissPaymentReport(slug, orderId, reportId) {
      try {
        return await rpcOrder(slug, 'dismiss_payment_report', { p_order_id: orderId, p_report_id: reportId });
      } catch (e) {
        throw reportGone(e);
      }
    },

    async updateOrderPayment(slug, orderId, paymentStatus, paidPaise) {
      assertPaidPaise(paidPaise);
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'getOrder',
        await client.from('orders').select('*').eq('shop_id', shopId).eq('id', orderId).maybeSingle(),
      ) as OrderRow | null;
      if (!row) throw new Error(`Order not found: ${orderId}`);
      assertPaidWithinTotal(paidPaise, row.total_paise);
      return rpcOrder(slug, 'set_order_payment', {
        p_order_id: orderId,
        p_payment_status: paymentStatus,
        p_paid_paise: paidPaise,
      });
    },
  };
}

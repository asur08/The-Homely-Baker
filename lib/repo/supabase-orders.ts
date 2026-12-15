import { assertPaidPaise, assertPaidWithinTotal } from '@/lib/repo/payment-checks';
import { orderFromRow, type OrderRow } from '@/lib/repo/supabase-mappers';
import { unwrap, type LiveContext } from '@/lib/repo/supabase-shop';
import type { OrderRepository } from '@/lib/repo/types';
import type { Order } from '@/lib/types';

type OrderMethods = Pick<
  OrderRepository,
  'listOrders' | 'getOrderByCode' | 'createOrder' | 'updateOrderStatus' | 'updateOrderPayment'
>;

/** POSTs to one of our own API routes; a non-2xx answer throws the server's message. */
export async function postToApi<T>(path: string, body: unknown, key: 'order' | 'enquiry'): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const parsed: unknown = await response.json().catch(() => null);
  const data = (typeof parsed === 'object' && parsed !== null ? parsed : {}) as Record<string, unknown>;
  if (!response.ok) {
    if (typeof data.message === 'string') throw new Error(data.message);
    if (data.code === 'unknown_shop') throw new Error("This shop isn't taking online orders right now.");
    throw new Error(`Request failed (${response.status})`);
  }
  const value = data[key];
  if (typeof value !== 'object' || value === null) {
    throw new Error(`Unexpected reply from the server (no ${key}). Please try again.`);
  }
  return value as T;
}

/** Orders. Customers create through the API route and read with their token; staff work under RLS. */
export function createOrderMethods({ client, lookup, notify }: LiveContext): OrderMethods {
  /** Runs one of the column-safe order functions (0005) and returns the saved order. */
  async function callOrderRpc(slug: string, name: string, args: Record<string, unknown>): Promise<Order> {
    const { data, error } = await client.rpc(name, args);
    if (error) {
      if (error.message.includes('paid_exceeds_total')) throw new Error('Paid amount cannot be more than the order total');
      if (error.message.includes('order_not_found')) throw new Error(`Order not found: ${String(args.p_order_id)}`);
      throw new Error(`${name} failed: ${error.message}`);
    }
    if (!data) throw new Error(`Order not found: ${String(args.p_order_id)}`);
    notify(slug);
    return orderFromRow(data as OrderRow, slug);
  }

  return {
    async listOrders(slug) {
      const shopId = await lookup.id(slug);
      const rows = unwrap(
        'listOrders',
        await client.from('orders').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }),
      );
      return ((rows ?? []) as OrderRow[]).map((row) => orderFromRow(row, slug));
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
      await lookup.id(slug);
      return callOrderRpc(slug, 'set_order_status', {
        p_order_id: orderId,
        p_status: status,
        p_at: new Date().toISOString(),
      });
    },

    async updateOrderPayment(slug, orderId, paymentStatus, paidPaise) {
      assertPaidPaise(paidPaise);
      // A quick check for a clear message; set_order_payment enforces it again under a row lock.
      const shopId = await lookup.id(slug);
      const row = unwrap(
        'getOrder',
        await client.from('orders').select('*').eq('shop_id', shopId).eq('id', orderId).maybeSingle(),
      ) as { total_paise: number } | null;
      if (!row) throw new Error(`Order not found: ${orderId}`);
      assertPaidWithinTotal(paidPaise, row.total_paise);
      return callOrderRpc(slug, 'set_order_payment', {
        p_order_id: orderId,
        p_payment_status: paymentStatus,
        p_paid_paise: paidPaise,
      });
    },
  };
}

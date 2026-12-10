import { assertPaidPaise, assertPaidWithinTotal } from '@/lib/repo/payment-checks';
import { orderFromRow, orderToRow, type OrderRow } from '@/lib/repo/supabase-mappers';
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
  async function updateOrder(slug: string, orderId: string, updater: (order: Order, now: string) => Order) {
    const shopId = await lookup.id(slug);
    const row = unwrap(
      'getOrder',
      await client.from('orders').select('*').eq('shop_id', shopId).eq('id', orderId).maybeSingle(),
    );
    if (!row) throw new Error(`Order not found: ${orderId}`);
    const next = updater(orderFromRow(row as OrderRow, slug), new Date().toISOString());
    // id, code and access_token never change after creation.
    const { id: _id, code: _code, access_token: _token, ...changes } = orderToRow(next);
    void [_id, _code, _token];
    const saved = unwrap(
      'updateOrder',
      await client.from('orders').update(changes).eq('shop_id', shopId).eq('id', orderId).select('*').single(),
    );
    notify(slug);
    return orderFromRow(saved as OrderRow, slug);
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
      return updateOrder(slug, orderId, (order, now) => ({
        ...order,
        status,
        confirmedAt: status === 'confirmed' && !order.confirmedAt ? now : order.confirmedAt,
        statusChangedAt: now,
      }));
    },

    async updateOrderPayment(slug, orderId, paymentStatus, paidPaise) {
      assertPaidPaise(paidPaise);
      return updateOrder(slug, orderId, (order) => {
        assertPaidWithinTotal(paidPaise, order.totalPaise);
        return { ...order, paymentStatus, paidPaise };
      });
    },
  };
}

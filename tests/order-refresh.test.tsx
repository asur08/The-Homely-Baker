// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ORDER_REFRESH_MS, OrderStatusClient } from '@/components/order/OrderStatusClient';
import { getOrderRepository } from '@/lib/repo';
import { createSupabaseOrderRepository } from '@/lib/repo/supabase';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const line = { type: 'simple' as const, productId: 'wheat-cinnamon-rolls-4', qty: 1, pricePaise: 38000 };

async function placeOrder() {
  return getOrderRepository().createOrder('eroor-demo', {
    customerName: 'Asha',
    whatsapp: '919000000002',
    method: 'pickup',
    fulfilDate: '2026-12-20',
    slotId: config.slots[0].id,
    lines: [line],
  });
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('customer order page refresh', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    setVisibility('visible');
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('re-reads the order every 30 seconds while visible, and when the tab comes back', async () => {
    expect(ORDER_REFRESH_MS).toBe(30_000);
    const order = await placeOrder();
    const spy = vi.spyOn(getOrderRepository(), 'getOrderByCode');
    render(<OrderStatusClient shop={config} products={products} code={order.code} accessToken={order.accessToken} />);
    await screen.findByText(order.code);
    await act(async () => undefined);
    const first = spy.mock.calls.length;

    act(() => vi.advanceTimersByTime(ORDER_REFRESH_MS));
    expect(spy.mock.calls.length).toBe(first + 1);

    act(() => setVisibility('hidden'));
    act(() => vi.advanceTimersByTime(ORDER_REFRESH_MS));
    expect(spy.mock.calls.length).toBe(first + 1);

    act(() => setVisibility('visible'));
    expect(spy.mock.calls.length).toBe(first + 2);
  });

  it('keeps showing the order when a re-check fails (weak signal)', async () => {
    const order = await placeOrder();
    render(<OrderStatusClient shop={config} products={products} code={order.code} accessToken={order.accessToken} />);
    await screen.findByText(order.code);
    await act(async () => undefined);
    vi.spyOn(getOrderRepository(), 'getOrderByCode').mockRejectedValue(new Error('offline'));
    await act(async () => {
      vi.advanceTimersByTime(ORDER_REFRESH_MS);
    });
    await act(async () => undefined);
    expect(screen.queryByText(/not found/i)).toBeNull();
    expect(screen.getByText(order.code)).toBeTruthy();
  });

  it('says "not found" when the very first load fails', async () => {
    vi.spyOn(getOrderRepository(), 'getOrderByCode').mockRejectedValue(new Error('offline'));
    render(<OrderStatusClient shop={config} products={products} code="ED-ZZZZ" accessToken="x" />);
    expect(await screen.findByText(/not found/i)).toBeTruthy();
  });

  it('stops refreshing once the order is handed over', async () => {
    const order = await placeOrder();
    await getOrderRepository().updateOrderStatus('eroor-demo', order.id, 'handed');
    const spy = vi.spyOn(getOrderRepository(), 'getOrderByCode');
    render(<OrderStatusClient shop={config} products={products} code={order.code} accessToken={order.accessToken} />);
    await screen.findByText(order.code);
    // No refresh timer is left running once a finished order has loaded.
    await act(async () => undefined);
    expect(vi.getTimerCount()).toBe(0);
    const first = spy.mock.calls.length;
    act(() => setVisibility('visible'));
    expect(spy.mock.calls.length).toBe(first);
  });
});

describe('live realtime is for signed-in staff only', () => {
  function liveClient(session: unknown) {
    const channel = vi.fn(() => {
      const ch = { on: () => ch, subscribe: () => ch };
      return ch;
    });
    const client = {
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'shop-1' }, error: null }) }) }),
      }),
      auth: { getSession: async () => ({ data: { session }, error: null }) },
      channel,
      removeChannel: vi.fn(),
    } as unknown as SupabaseClient;
    return { client, channel };
  }

  it('a customer (no session) opens no realtime channel', async () => {
    const { client, channel } = liveClient(null);
    const off = createSupabaseOrderRepository(client).subscribe('eroor-demo', () => undefined);
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));
    expect(channel).not.toHaveBeenCalled();
    off();
  });

  it('a signed-in baker gets a realtime channel', async () => {
    const { client, channel } = liveClient({ user: { id: 'u1' } });
    const off = createSupabaseOrderRepository(client).subscribe('eroor-demo', () => undefined);
    await waitFor(() => expect(channel).toHaveBeenCalledTimes(1));
    off();
  });
});

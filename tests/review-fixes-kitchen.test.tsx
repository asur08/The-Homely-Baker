// @vitest-environment jsdom
// Fixes from the 23 Dec 2026 code review: the kitchen says when it can't load, and a baker's own
// tap reloads the board once, not twice.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SupabaseClient } from '@supabase/supabase-js';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { getOrderRepository } from '@/lib/repo';
import { CHANGE_BURST_MS, createSupabaseOrderRepository, OWN_ECHO_MS } from '@/lib/repo/supabase';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('kitchen when loading fails', () => {
  it('shows a "couldn’t load" message with a Try again button instead of an empty board', async () => {
    const repo = getOrderRepository();
    const list = vi.spyOn(repo, 'listOrders').mockRejectedValueOnce(new Error('offline'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<KitchenShell shop={config} products={products} />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/couldn't load your orders/i);

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByText(/couldn't load your orders/i)).toBeNull());
    expect(list.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});

describe('live kitchen reloads', () => {
  type Handler = (payload: { eventType: string }) => void;

  function liveClient() {
    const handlers: Handler[] = [];
    const ch = {
      on: (_kind: string, _filter: unknown, handler: Handler) => {
        handlers.push(handler);
        return ch;
      },
      subscribe: () => ch,
    };
    const rpcRow = { id: 'o1', shop_id: 'shop-1', code: 'ED-1', status: 'confirmed', lines: [], details: {} };
    const client = {
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'shop-1' }, error: null }) }) }),
      }),
      rpc: async () => ({ data: rpcRow, error: null }),
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } }, error: null }) },
      channel: () => ch,
      removeChannel: vi.fn(),
    } as unknown as SupabaseClient;
    return { client, handlers };
  }

  async function subscribed() {
    const { client, handlers } = liveClient();
    const repo = createSupabaseOrderRepository(client);
    const reloads = vi.fn();
    const off = repo.subscribe('eroor-demo', reloads);
    await waitFor(() => expect(handlers).toHaveLength(2));
    return { repo, handlers, reloads, off };
  }

  it('the baker’s own tap reloads once; its Realtime echo is skipped', async () => {
    const { repo, handlers, reloads, off } = await subscribed();
    vi.useFakeTimers();
    await repo.updateOrderStatus('eroor-demo', 'o1', 'confirmed');
    expect(reloads).toHaveBeenCalledTimes(1);
    handlers[0]({ eventType: 'UPDATE' });
    vi.advanceTimersByTime(CHANGE_BURST_MS + 10);
    expect(reloads).toHaveBeenCalledTimes(1);
    off();
  });

  it('a customer’s new order still reloads, even right after the baker’s own tap', async () => {
    const { repo, handlers, reloads, off } = await subscribed();
    vi.useFakeTimers();
    await repo.updateOrderStatus('eroor-demo', 'o1', 'confirmed');
    handlers[0]({ eventType: 'INSERT' });
    vi.advanceTimersByTime(CHANGE_BURST_MS + 10);
    expect(reloads).toHaveBeenCalledTimes(2);
    off();
  });

  it('a change from another phone reloads, and a burst of changes reloads once', async () => {
    const { handlers, reloads, off } = await subscribed();
    vi.useFakeTimers();
    vi.advanceTimersByTime(OWN_ECHO_MS + 10);
    handlers[0]({ eventType: 'UPDATE' });
    handlers[1]({ eventType: 'UPDATE' });
    handlers[0]({ eventType: 'INSERT' });
    vi.advanceTimersByTime(CHANGE_BURST_MS + 10);
    expect(reloads).toHaveBeenCalledTimes(1);
    off();
  });
});

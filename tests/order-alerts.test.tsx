// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { alertText, newOrders } from '@/lib/order-alerts';
import { useOrderAlerts } from '@/components/kitchen/useOrderAlerts';
import { AlertsToggle } from '@/components/kitchen/AlertsToggle';
import { GET as manifestRoute } from '@/app/s/[slug]/kitchen/manifest.webmanifest/route';
import { generateMetadata } from '@/app/s/[slug]/kitchen/page';
import type { Order } from '@/lib/types';

const order = (id: string, over: Partial<Order> = {}): Order =>
  ({
    id,
    shopSlug: 'eroor-demo',
    code: `ED-${id}`,
    accessToken: 'x',
    status: 'new',
    paymentStatus: 'unpaid',
    paidPaise: 0,
    depositPaise: 0,
    customerName: 'Asha',
    whatsapp: '919000000002',
    method: 'pickup',
    fulfilDate: '2026-12-20',
    slotId: 'morning',
    lines: [],
    subtotalPaise: 65000,
    deliveryPaise: 0,
    totalPaise: 65000,
    source: 'site',
    createdAt: '2026-12-10T00:00:00Z',
    statusChangedAt: '2026-12-10T00:00:00Z',
    ...over,
  }) as Order;

class FakeNotification {
  static permission: NotificationPermission = 'default';
  static requestPermission = vi.fn(async () => {
    FakeNotification.permission = 'granted';
    return 'granted' as NotificationPermission;
  });
  static shown: { title: string; body?: string }[] = [];
  constructor(title: string, opts?: { body?: string }) {
    FakeNotification.shown.push({ title, body: opts?.body });
  }
}

const oscillatorStarts = vi.fn();
class FakeAudioContext {
  state = 'running';
  currentTime = 0;
  destination = {};
  resume = vi.fn(async () => undefined);
  createOscillator() {
    return { type: '', frequency: { setValueAtTime: () => undefined }, connect: () => undefined, start: oscillatorStarts, stop: () => undefined };
  }
  createGain() {
    return { gain: { setValueAtTime: () => undefined, exponentialRampToValueAtTime: () => undefined }, connect: () => undefined };
  }
}

beforeEach(() => {
  FakeNotification.permission = 'default';
  FakeNotification.shown = [];
  oscillatorStarts.mockClear();
  vi.stubGlobal('Notification', FakeNotification);
  vi.stubGlobal('AudioContext', FakeAudioContext);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('order alerts', () => {
  it('newOrders ignores the first load and finds orders not seen before', () => {
    expect(newOrders(null, [order('1')])).toEqual([]);
    expect(newOrders(new Set(['1']), [order('1'), order('2')]).map((o) => o.id)).toEqual(['2']);
    // Orders the baker made from an enquiry are not "new" customer orders.
    expect(newOrders(new Set(['1']), [order('3', { source: 'enquiry' })])).toEqual([]);
  });

  it('alertText reads like a notification', () => {
    expect(alertText(order('1', { code: 'AB-1234' }))).toBe('New order AB-1234 · ₹650');
  });

  it('chimes and notifies for a new order after the first load', () => {
    FakeNotification.permission = 'granted';
    const { rerender } = renderHook(({ list, chime }) => useOrderAlerts(list, { chime, shopName: 'Demo Bakes' }), {
      initialProps: { list: [order('1')], chime: true },
    });
    expect(oscillatorStarts).not.toHaveBeenCalled();
    rerender({ list: [order('1'), order('2', { code: 'AB-1234' })], chime: true });
    expect(oscillatorStarts).toHaveBeenCalled();
    expect(FakeNotification.shown).toEqual([{ title: 'Demo Bakes', body: 'New order AB-1234 · ₹650' }]);
  });

  it('does not alert for orders that arrive with the first real load', () => {
    FakeNotification.permission = 'granted';
    const { rerender } = renderHook(
      ({ list, ready }) => useOrderAlerts(list, { chime: true, shopName: 'Demo Bakes', ready }),
      { initialProps: { list: [] as Order[], ready: false } },
    );
    rerender({ list: [order('1'), order('2')], ready: true });
    expect(oscillatorStarts).not.toHaveBeenCalled();
    expect(FakeNotification.shown).toEqual([]);
  });

  it('stays quiet when the chime is off and no permission was given', () => {
    const { rerender } = renderHook(({ list }) => useOrderAlerts(list, { chime: false, shopName: 'Demo Bakes' }), {
      initialProps: { list: [order('1')] },
    });
    rerender({ list: [order('1'), order('2')] });
    expect(oscillatorStarts).not.toHaveBeenCalled();
    expect(FakeNotification.shown).toEqual([]);
  });

  it('the toggle asks for permission once tapped', async () => {
    render(<AlertsToggle />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Turn on order alerts' })));
    expect(FakeNotification.requestPermission).toHaveBeenCalled();
    expect(screen.getByText('Order alerts on')).toBeTruthy();
  });

  it('kitchen manifest opens that kitchen as an app', async () => {
    const res = await manifestRoute(new Request('http://localhost/s/eroor-demo/kitchen/manifest.webmanifest'), {
      params: Promise.resolve({ slug: 'eroor-demo' }),
    });
    const body = await res.json();
    expect(body.start_url).toBe('/s/eroor-demo/kitchen');
    expect(body.display).toBe('standalone');
    expect(body.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512']);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'eroor-demo' }) });
    expect(meta.manifest).toBe('/s/eroor-demo/kitchen/manifest.webmanifest');
    expect(meta.robots).toEqual({ index: false, follow: false });
  });
});

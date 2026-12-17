// @vitest-environment jsdom
// The kitchen in the landing page's warm look: a hello with the day's numbers, a step track on
// every order, new orders that ring, and one "Taking orders" switch on the page.
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { KitchenHello, daySummary, greetingFor } from '@/components/kitchen/KitchenHello';
import { OrderSteps } from '@/components/kitchen/OrderSteps';
import { KitchenBoardView } from '@/components/kitchen/KitchenBoardView';
import type { Enquiry, Order } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

afterEach(cleanup);

const order = (over: Partial<Order>): Order =>
  ({
    id: over.id ?? 'o1',
    code: 'ED-1',
    status: 'new',
    fulfilDate: '2026-12-17',
    slotId: null,
    method: 'pickup',
    customerName: 'Test Customer',
    whatsapp: '9000000001',
    lines: [],
    totalPaise: 50000,
    paidPaise: 0,
    depositPaise: 0,
    paymentStatus: 'unpaid',
    source: 'site',
    createdAt: '2026-12-17T03:00:00.000Z',
    ...over,
  }) as Order;

describe('kitchen hello', () => {
  it('greets by the hour in Kochi, not the server clock', () => {
    expect(greetingFor(new Date('2026-12-17T02:00:00Z'))).toBe('Good morning'); // 7:30 IST
    expect(greetingFor(new Date('2026-12-17T08:00:00Z'))).toBe('Good afternoon'); // 13:30 IST
    expect(greetingFor(new Date('2026-12-17T13:00:00Z'))).toBe('Good evening'); // 18:30 IST
  });

  it('counts orders to confirm, bakes due today and cake requests to price', () => {
    const orders = [
      order({ id: 'a', status: 'new' }),
      order({ id: 'b', status: 'preparing' }),
      order({ id: 'c', status: 'handed' }),
      order({ id: 'd', status: 'confirmed', fulfilDate: '2026-12-18' }),
    ];
    const enquiries = [{ status: 'new' }, { status: 'quoted' }] as Enquiry[];
    expect(daySummary(orders, enquiries, '2026-12-17')).toEqual({ toConfirm: 1, dueToday: 2, toQuote: 1 });
    render(<KitchenHello shopName="Shop" orders={orders} enquiries={enquiries} today="2026-12-17" />);
    expect(screen.getByText('1 new order to confirm')).toBeTruthy();
    expect(screen.getByText('2 bakes due today')).toBeTruthy();
    expect(screen.getByText('1 cake request to price')).toBeTruthy();
  });
});

describe('order steps', () => {
  it('says which of the five steps an order is on, and hides for cancelled orders', () => {
    const { rerender } = render(<OrderSteps status="preparing" />);
    expect(screen.getByText('Step 3 of 5: Baking')).toBeTruthy();
    rerender(<OrderSteps status="cancelled" />);
    expect(screen.queryByTestId('order-steps')).toBeNull();
  });
});

describe('new orders on the board', () => {
  it('rings only for orders made after the board opened', () => {
    const noop = async () => {};
    render(
      <KitchenBoardView
        shop={config}
        products={products}
        orders={[
          order({ id: 'old', createdAt: '2020-01-01T00:00:00.000Z' }),
          order({ id: 'fresh', code: 'ED-2', createdAt: new Date(Date.now() + 60_000).toISOString() }),
        ]}
        dayFilter="all"
        onDayFilterChange={() => {}}
        onUpdateStatus={noop}
        onUpdatePayment={noop}
      />,
    );
    const cards = document.querySelectorAll('article[data-kitchen-order]');
    expect(cards[0].className).not.toContain('k-arrive');
    expect(cards[1].className).toContain('k-arrive');
  });
});

describe('kitchen shell', () => {
  it('wears the warm kitchen look and has exactly one Taking orders switch', () => {
    const { container } = render(<KitchenShell shop={config} products={products} />);
    expect(container.firstElementChild?.hasAttribute('data-kitchen')).toBe(true);
    expect(screen.getAllByRole('switch', { name: 'Taking orders' })).toHaveLength(1);
    const aside = container.querySelector('aside') as HTMLElement;
    expect(within(aside).getByRole('button', { name: /Taking orders/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps its warm colours in one stylesheet, scoped to the kitchen', () => {
    const css = readFileSync('app/s/[slug]/kitchen/kitchen.css', 'utf8');
    expect(css).toMatch(/\[data-kitchen\] \{[^}]*--c-ink: #3b2218/);
    expect(css).toContain('prefers-reduced-motion: no-preference');
    expect(readFileSync('app/s/[slug]/kitchen/page.tsx', 'utf8')).toContain("import './kitchen.css'");
  });
});

// @vitest-environment jsdom
// End of Stage D check (roadmap): the Customers tab shows a repeat customer and an upcoming
// birthday, the Money tab's totals match a hand count, the Insights tab works, the checkout
// saves a "remind me next year" birthday, and the menu tags best sellers (only them).
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { MenuClient } from '@/components/menu/MenuClient';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { getOrderRepository } from '@/lib/repo';
import { ordersKey, writeStorage } from '@/lib/repo/demo-storage';
import { getTrayApi } from '@/lib/tray-store';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { makeOrder } from './fixtures/stage-d-orders';

vi.mock('next/navigation', () => ({ notFound: vi.fn(), usePathname: () => '/s/eroor-demo/menu' }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const active = products.filter((p) => p.active);
const rolls = active.find((p) => p.id === 'wheat-cinnamon-rolls-4')!;
const today = toIstDateString(new Date());
const thisMonth = today.slice(0, 7);
const lastYear = `${Number(today.slice(0, 4)) - 1}${addDaysToDateString(today, 5).slice(4)}`;
const line = (qty: number) => [{ type: 'simple' as const, productId: rolls.id, name: rolls.name, qty, pricePaise: rolls.pricePaise * qty }];

function seedOrders() {
  writeStorage(ordersKey('eroor-demo'), [
    makeOrder({
      shopSlug: 'eroor-demo',
      customerName: 'Anu Joseph',
      whatsapp: '9847012345',
      fulfilDate: today,
      createdAt: new Date().toISOString(),
      lines: line(2),
      paidPaise: rolls.pricePaise * 2,
    }),
    makeOrder({
      shopSlug: 'eroor-demo',
      customerName: 'Anu Joseph',
      whatsapp: '9847012345',
      fulfilDate: lastYear,
      createdAt: `${lastYear}T05:00:00.000Z`,
      lines: line(1),
    }),
    makeOrder({
      shopSlug: 'eroor-demo',
      customerName: 'Ravi Menon',
      whatsapp: '9000000001',
      fulfilDate: lastYear,
      createdAt: `${lastYear}T06:00:00.000Z`,
      lines: line(1),
      reminder: { kind: 'birthday', personName: 'Diya', date: lastYear, consent: true },
    }),
    makeOrder({
      shopSlug: 'eroor-demo',
      customerName: 'Meera',
      whatsapp: '9000000002',
      fulfilDate: today,
      status: 'confirmed',
      source: 'enquiry',
      lines: [],
      totalPaise: 200000,
      subtotalPaise: 200000,
      depositPaise: 100000,
      paidPaise: 0,
      createdAt: new Date().toISOString(),
    }),
  ]);
}

const openTab = async (name: string) => {
  await waitFor(() => expect(screen.getAllByText(config.name).length).toBeGreaterThan(0));
  // Customers, Money and Insights sit under the "Business" group.
  fireEvent.click(screen.getByRole('tab', { name: 'Business' }));
  fireEvent.click(screen.getByRole('button', { name }));
};

describe('Stage D smoke', () => {
  beforeEach(() => {
    window.localStorage.clear();
    getTrayApi('eroor-demo').clearTray();
  });
  afterEach(() => cleanup());

  it('Customers tab: a repeat customer and an upcoming birthday with a ready WhatsApp message', async () => {
    seedOrders();
    render(<KitchenShell shop={config} products={active} />);
    await openTab('Customers');
    const view = await screen.findByTestId('customers-view');

    const occasion = await within(view).findByTestId('upcoming-occasion');
    expect(occasion.textContent).toContain('Diya’s birthday');
    const send = within(occasion).getByRole('link', { name: /Send reminder/i });
    expect(send.getAttribute('href')).toContain('https://wa.me/919000000001?text=');

    const rows = within(view).getAllByTestId('customer-row');
    const anu = rows.find((r) => r.textContent?.includes('Anu Joseph'))!;
    expect(anu.textContent).toContain('2 orders');
    expect(anu.textContent).toContain('Regular');
    fireEvent.click(within(view).getByRole('button', { name: 'Repeat customers' }));
    expect(within(view).getAllByTestId('customer-row')).toHaveLength(1);
  });

  it('Money tab: totals match a hand count, expenses change the profit', async () => {
    seedOrders();
    render(<KitchenShell shop={config} products={active} />);
    await openTab('Money');
    const view = await screen.findByTestId('money-view');

    const paid = rolls.pricePaise * 2; // only Anu's order this month is paid
    await waitFor(() => expect(within(view).getByTestId('money-orders').textContent).toBe('2'));
    expect(within(view).getByTestId('money-collected').textContent).toBe(`₹${(paid / 100).toLocaleString('en-IN')}`);
    expect(within(view).getAllByTestId('deposit-owed')).toHaveLength(1);
    expect(within(view).getByTestId('deposit-owed').textContent).toContain('Meera');

    fireEvent.change(within(view).getByLabelText('What for'), { target: { value: 'Flour' } });
    fireEvent.change(within(view).getByLabelText('Amount in rupees'), { target: { value: '100' } });
    fireEvent.click(within(view).getByRole('button', { name: 'Add expense' }));
    await waitFor(() => expect(within(view).getAllByTestId('expense-row')).toHaveLength(1));
    expect(within(view).getByTestId('money-profit').textContent).toBe(`₹${((paid - 10000) / 100).toLocaleString('en-IN')}`);
    expect(thisMonth).toBe(today.slice(0, 7));
  });

  it('Insights tab: best sellers, repeat customers and margins from a typed-in cost', async () => {
    seedOrders();
    render(<KitchenShell shop={config} products={active} />);
    await openTab('Insights');
    const view = await screen.findByTestId('insights-view');
    fireEvent.click(within(view).getByRole('button', { name: 'All time' }));
    await waitFor(() => expect(within(view).getByText('Best sellers')).toBeTruthy());
    expect(within(view).getByTestId('insights-repeat').textContent).toBe('33%');

    fireEvent.change(within(view).getByLabelText(new RegExp(rolls.name.replace(/[()]/g, '\\$&'))), { target: { value: '150' } });
    const costRow = within(view).getByLabelText(new RegExp(rolls.name.replace(/[()]/g, '\\$&'))).closest('li')!;
    fireEvent.click(within(costRow as HTMLElement).getByRole('button', { name: 'Save' }));
    const margin = await within(view).findByTestId('margin-row');
    expect(margin.textContent).toContain(rolls.name);
    expect(margin.textContent).toContain('₹150');
  });

  it('checkout saves a "remind me next year" birthday, and needs the consent tick', async () => {
    getTrayApi('eroor-demo').addSimple(rolls);
    render(<MenuClient shop={config} products={active} />);
    const tray = screen.getByTestId('tray-panel');
    await waitFor(() =>
      expect((within(tray).getByRole('button', { name: 'Check out' }) as HTMLButtonElement).disabled).toBe(false),
    );
    fireEvent.click(within(tray).getByRole('button', { name: 'Check out' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Continue/i }));
    await waitFor(() => expect(dialog.textContent).toContain('Step 2 of 3'));

    fireEvent.change(within(dialog).getByLabelText(/Your name/i), { target: { value: 'Kavya Das' } });
    fireEvent.change(within(dialog).getByLabelText(/WhatsApp number/i), { target: { value: '9847012345' } });
    fireEvent.click(within(dialog).getByLabelText(/Remind me next year/i));
    fireEvent.change(within(dialog).getByLabelText(/Whose birthday/i), { target: { value: 'Diya' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Review order/i }));
    expect((await within(dialog).findByRole('alert')).textContent).toMatch(/Tick the box/);

    fireEvent.click(within(dialog).getByLabelText(/may send me one WhatsApp message/i));
    fireEvent.click(within(dialog).getByRole('button', { name: /Review order/i }));
    await waitFor(() => expect(dialog.textContent).toContain('Step 3 of 3'));
    fireEvent.click(within(dialog).getByRole('button', { name: /Place order/i }));

    await waitFor(async () => {
      const [order] = await getOrderRepository().listOrders('eroor-demo');
      expect(order?.reminder).toMatchObject({ kind: 'birthday', personName: 'Diya', consent: true });
      expect(order?.reminder?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  it('menu tags only the best sellers', async () => {
    writeStorage(ordersKey('eroor-demo'), [makeOrder({ createdAt: new Date().toISOString(), lines: line(3) })]);
    render(<MenuClient shop={config} products={active} />);
    const badge = await screen.findByTestId('bestseller-badge');
    expect(badge.closest('article')?.getAttribute('data-menu-card')).toBe(rolls.id);
    expect(screen.getAllByTestId('bestseller-badge')).toHaveLength(1);
  });
});

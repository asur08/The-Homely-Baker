// @vitest-environment jsdom
// Design audit F4: kitchen text was 11–12 px, each order had 5–6 equal buttons, and 11 tabs.
import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Order } from '@/lib/types';
import { OrderCardActions, nextStepFor } from '@/components/kitchen/OrderCardActions';
import { KITCHEN_GROUPS } from '@/components/kitchen/KitchenTabs';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

afterEach(cleanup);

const ORDER: Order = {
  id: '1',
  shopSlug: config.slug,
  code: 'ED-4F88',
  accessToken: 'tok123',
  status: 'new',
  paymentStatus: 'unpaid',
  paidPaise: 0,
  depositPaise: 20000,
  customerName: 'Sample customer',
  whatsapp: '9000000001',
  method: 'pickup',
  fulfilDate: '2026-12-10',
  slotId: null,
  lines: [],
  subtotalPaise: 65000,
  deliveryPaise: 0,
  totalPaise: 65000,
  source: 'site',
  createdAt: '2026-12-09T04:30:00.000Z',
  statusChangedAt: '2026-12-09T04:30:00.000Z',
};

const noop = async () => {};

describe('F4 kitchen board', () => {
  it('names the next step for each status, saying picked up or delivered at the end', () => {
    expect(nextStepFor({ status: 'new', method: 'pickup' })?.label).toBe('Confirm order');
    expect(nextStepFor({ status: 'confirmed', method: 'pickup' })?.label).toBe('Start preparing');
    expect(nextStepFor({ status: 'preparing', method: 'pickup' })?.label).toBe('Mark ready');
    expect(nextStepFor({ status: 'ready', method: 'pickup' })?.label).toBe('Mark picked up');
    expect(nextStepFor({ status: 'ready', method: 'delivery' })?.label).toBe('Mark delivered');
    expect(nextStepFor({ status: 'handed', method: 'pickup' })).toBeNull();
  });

  it('shows one main button per order, WhatsApp next to it, and the rest under More', () => {
    const { container } = render(
      <OrderCardActions shop={config} order={ORDER} onUpdateStatus={noop} onUpdatePayment={noop} />,
    );
    const main = container.querySelectorAll('[data-main-action]');
    expect(main).toHaveLength(1);
    expect(main[0].textContent).toBe('Confirm order');
    expect(screen.getByRole('link', { name: /WhatsApp/ }).closest('details')).toBeNull();
    for (const name of ['Mark Deposit Paid', 'Mark Paid', 'Cancel']) {
      expect(screen.getByRole('button', { name }).closest('details'), name).not.toBeNull();
    }
    expect(screen.getByRole('link', { name: /Order page/ }).closest('details')).not.toBeNull();
  });

  it('makes Mark Paid the main button once an unpaid order is handed over', () => {
    const { container } = render(
      <OrderCardActions shop={config} order={{ ...ORDER, status: 'handed' }} onUpdateStatus={noop} onUpdatePayment={noop} />,
    );
    expect(container.querySelector('[data-main-action]')?.textContent).toBe('Mark Paid');
    expect(screen.getAllByRole('button', { name: 'Mark Paid' })).toHaveLength(1);
  });

  it('groups the eleven views under three tabs, keeping counts on Board and Enquiries', () => {
    expect(KITCHEN_GROUPS.map((g) => g.label)).toEqual(['Today', 'Business', 'Shop']);
    expect(KITCHEN_GROUPS.flatMap((g) => g.tabs)).toHaveLength(11);
    render(<KitchenShell shop={config} products={products} />);
    expect(screen.getByRole('tablist', { name: 'Kitchen sections' }).querySelectorAll('[role=tab]')).toHaveLength(3);
    expect(screen.getByRole('button', { name: /^Board \(\d+\)$/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Enquiries \(\d+\)$/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Shop' }));
    expect(screen.getByRole('button', { name: 'Settings' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('has a page heading on desktop too', () => {
    render(<KitchenShell shop={config} products={products} />);
    // One h1 in the desktop sidebar, one in the phone header; CSS shows one at a time.
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(2);
  });

  it('uses no text smaller than 12 px, and 12 px only on badges', () => {
    for (const file of readdirSync('components/kitchen').filter((f) => f.endsWith('.tsx'))) {
      const src = readFileSync(`components/kitchen/${file}`, 'utf8');
      expect(src, file).not.toMatch(/text-\[(9|10|11)px\]/);
      for (const cls of src.match(/className=("[^"]*"|\{`[^`]*`\})/g) ?? []) {
        // 12 px is kept for badges, group headings and tiny chart labels.
        const allowed = /rounded|uppercase|mb-0\.5 text-xs font-bold|truncate text-center/;
        if (/\btext-xs\b/.test(cls)) expect(cls, `${file}: ${cls}`).toMatch(allowed);
      }
    }
  });
});

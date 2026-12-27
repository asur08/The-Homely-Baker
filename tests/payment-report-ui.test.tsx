// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrderStatusClient } from '@/components/order/OrderStatusClient';
import { countPaymentsToCheck, PaymentReportCheck } from '@/components/kitchen/PaymentReportCheck';
import { getOrderRepository } from '@/lib/repo';
import type { Order } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const SLUG = 'eroor-demo';
const line = { type: 'simple' as const, productId: 'wheat-cinnamon-rolls-4', qty: 1, pricePaise: 38000 };

async function confirmedOrder(): Promise<Order> {
  const repo = getOrderRepository();
  const order = await repo.createOrder(SLUG, {
    customerName: 'Asha',
    whatsapp: '919000000002',
    method: 'pickup',
    fulfilDate: '2026-12-30',
    slotId: config.slots[0].id,
    lines: [line],
  });
  return repo.updateOrderStatus(SLUG, order.id, 'confirmed');
}

const renderOrderPage = (order: Order) =>
  render(<OrderStatusClient shop={config} products={products} code={order.code} accessToken={order.accessToken} />);

async function reportOnPage(reference: string, payer = '') {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: /I've paid, tell the baker/ }));
  await user.type(screen.getByLabelText(/UPI reference/), reference);
  if (payer) await user.type(screen.getByLabelText(/Name on the account/), payer);
  await user.click(screen.getByRole('button', { name: 'Send to the baker' }));
  return user;
}

describe('"I\'ve paid" on the customer\'s order page', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  it('has no button before the baker confirms the order', async () => {
    const repo = getOrderRepository();
    const order = await repo.createOrder(SLUG, {
      customerName: 'Asha',
      whatsapp: '919000000002',
      method: 'pickup',
      fulfilDate: '2026-12-30',
      slotId: config.slots[0].id,
      lines: [line],
    });
    renderOrderPage(order);
    await screen.findByText(order.code);
    expect(screen.queryByRole('button', { name: /I've paid/ })).toBeNull();
  });

  it('sends the reference, hides the pay button and shows only the last 4 digits', async () => {
    const order = await confirmedOrder();
    renderOrderPage(order);
    expect(await screen.findByRole('link', { name: /Pay deposit via UPI/ })).toBeTruthy();
    await reportOnPage('4021 3345 9012', 'Asha K');

    const note = await screen.findByTestId('payment-report-waiting');
    expect(note.textContent).toContain('•••• 9012');
    expect(note.textContent).not.toContain('402133459012');
    expect(screen.queryByRole('link', { name: /Pay deposit via UPI/ })).toBeNull();
    // Still unpaid: the reference is only the customer's word.
    const saved = await getOrderRepository().getOrderByCode(SLUG, order.code);
    expect(saved?.paymentStatus).toBe('unpaid');
    expect(saved?.paymentReport).toMatchObject({ reference: '402133459012', payerName: 'Asha K', state: 'waiting' });
  });

  it('checks the reference before sending', async () => {
    const order = await confirmedOrder();
    renderOrderPage(order);
    await reportOnPage('12345');
    expect((await screen.findByRole('alert')).textContent).toMatch(/12-digit UPI reference/);
    expect((await getOrderRepository().getOrderByCode(SLUG, order.code))?.paymentReport).toBeUndefined();
  });

  it('lets the customer fix the reference while it waits', async () => {
    const order = await confirmedOrder();
    renderOrderPage(order);
    const user = await reportOnPage('402133459012');
    await user.click(await screen.findByRole('button', { name: 'Fix the reference' }));
    const input = screen.getByLabelText(/UPI reference/) as HTMLInputElement;
    expect(input.value).toBe('402133459012');
    await user.clear(input);
    await user.type(input, '402133459013');
    await user.click(screen.getByRole('button', { name: 'Send to the baker' }));
    await waitFor(async () =>
      expect((await getOrderRepository().getOrderByCode(SLUG, order.code))?.paymentReport?.reference).toBe('402133459013'),
    );
  });

  it('tells the customer when the baker can\'t find it, then closes after two misses', async () => {
    const repo = getOrderRepository();
    let order = await confirmedOrder();
    order = await repo.reportPayment(SLUG, order.code, order.accessToken, { reference: '402133459012' });
    order = await repo.dismissPaymentReport(SLUG, order.id, order.paymentReport!.id);
    const page = renderOrderPage(order);
    expect((await screen.findByTestId('payment-report-not-found')).textContent).toMatch(/couldn't find this payment/);
    expect(screen.getByRole('button', { name: /I've paid, tell the baker/ })).toBeTruthy();
    page.unmount();

    order = await repo.reportPayment(SLUG, order.code, order.accessToken, { reference: '402133459014' });
    order = await repo.dismissPaymentReport(SLUG, order.id, order.paymentReport!.id);
    renderOrderPage(order);
    expect((await screen.findByTestId('payment-report-closed')).textContent).toMatch(/message them on WhatsApp/);
    expect(screen.queryByRole('button', { name: /I've paid/ })).toBeNull();
  });
});

describe('the baker\'s check in the kitchen', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  it('shows the full reference and records the advance on "Found it"', async () => {
    const repo = getOrderRepository();
    let order = await confirmedOrder();
    order = await repo.reportPayment(SLUG, order.code, order.accessToken, { reference: '4021 3345 9012', payerName: 'Asha K' });
    expect(countPaymentsToCheck([order])).toBe(1);
    render(<PaymentReportCheck slug={SLUG} order={order} />);
    const card = screen.getByTestId('payment-report-check');
    expect(card.textContent).toContain('4021 3345 9012');
    expect(card.textContent).toContain('Name: Asha K');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Found it, mark paid' }));
    await waitFor(async () => {
      const saved = await repo.getOrderByCode(SLUG, order.code);
      // The demo shop takes a 50% advance first.
      expect(saved?.paymentStatus).toBe('deposit_paid');
      expect(saved?.paidPaise).toBe(order.depositPaise);
      expect(saved?.paymentReport).toBeUndefined();
    });
  });

  it('"Can\'t find it" marks nothing paid', async () => {
    const repo = getOrderRepository();
    let order = await confirmedOrder();
    order = await repo.reportPayment(SLUG, order.code, order.accessToken, { reference: '402133459012' });
    render(<PaymentReportCheck slug={SLUG} order={order} />);
    await userEvent.setup().click(screen.getByRole('button', { name: "Can't find it" }));
    await waitFor(async () => {
      const saved = await repo.getOrderByCode(SLUG, order.code);
      expect(saved?.paymentStatus).toBe('unpaid');
      expect(saved?.paymentReport?.state).toBe('not_found');
      expect(saved?.paymentReportMisses).toBe(1);
    });
  });

  it('practice mode also refuses one reference on two orders', async () => {
    const repo = getOrderRepository();
    const one = await confirmedOrder();
    const two = await confirmedOrder();
    await repo.reportPayment(SLUG, one.code, one.accessToken, { reference: '402133459012' });
    await expect(repo.reportPayment(SLUG, two.code, two.accessToken, { reference: '402133459012' })).rejects.toThrow(
      /already used on another order/,
    );
    await expect(repo.reportPayment(SLUG, two.code, 'wrong-token', { reference: '402133459013' })).rejects.toThrow(
      /couldn't find this order/,
    );
  });
});

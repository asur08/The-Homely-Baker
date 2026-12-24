// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ApiError } from '@/lib/api-error';
import { getOrderRepository } from '@/lib/repo';
import { getTrayApi } from '@/lib/tray-store';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { MenuClient } from '@/components/menu/MenuClient';
import { DataExportCard } from '@/components/kitchen/DataExportCard';

vi.mock('next/navigation', () => ({ notFound: vi.fn(), usePathname: () => '/s/eroor-demo/menu' }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const rolls = products.find((p) => p.id === 'wheat-cinnamon-rolls-4')!;

async function reachReviewStep() {
  getTrayApi('eroor-demo').setSimpleQty(rolls.id, 2, rolls.pricePaise);
  render(<MenuClient shop={config} products={products.filter((p) => p.active)} />);
  const tray = screen.getByTestId('tray-panel');
  await waitFor(() => expect((within(tray).getByRole('button', { name: 'Check out' }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(within(tray).getByRole('button', { name: 'Check out' }));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: /Continue/i }));
  await waitFor(() => expect(dialog.textContent).toContain('Step 2 of 3'));
  fireEvent.change(within(dialog).getByLabelText(/Your name/i), { target: { value: 'Ananya Nair' } });
  fireEvent.change(within(dialog).getByLabelText(/WhatsApp number/i), { target: { value: '9876543210' } });
  fireEvent.click(within(dialog).getByRole('button', { name: /Review order/i }));
  await waitFor(() => expect(dialog.textContent).toContain('Step 3 of 3'));
  return dialog;
}

describe('checkout when our order system is down', () => {
  beforeEach(() => {
    window.localStorage.clear();
    getTrayApi('eroor-demo').clearTray();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('offers to send the order on WhatsApp instead, and keeps the tray', async () => {
    vi.spyOn(getOrderRepository(), 'createOrder').mockRejectedValue(new TypeError('Failed to fetch'));
    const dialog = await reachReviewStep();
    fireEvent.click(within(dialog).getByRole('button', { name: /Place order/i }));
    const link = await within(dialog).findByRole('link', { name: /Send order on WhatsApp/i });
    const text = decodeURIComponent(link.getAttribute('href')!.split('text=')[1]);
    expect(link.getAttribute('href')).toContain('https://wa.me/919000000001?text=');
    expect(text).toContain('Ananya Nair (9876543210)');
    expect(text).toContain('2x');
    expect(getTrayApi('eroor-demo').lines).toHaveLength(1);
  });

  it('shows the normal message for a problem the customer can fix', async () => {
    vi.spyOn(getOrderRepository(), 'createOrder').mockRejectedValue(new ApiError('That time slot just filled up.', 422));
    const dialog = await reachReviewStep();
    fireEvent.click(within(dialog).getByRole('button', { name: /Place order/i }));
    await waitFor(() => expect(dialog.textContent).toContain('That time slot just filled up.'));
    expect(within(dialog).queryByRole('link', { name: /Send order on WhatsApp/i })).toBeNull();
  });
});

describe('Download my data card', () => {
  afterEach(cleanup);
  const data = { shop: config, products, orders: [], enquiries: [], feedback: [], offers: [], expenses: [], productCosts: {} };

  it('waits for the data, then downloads a file', () => {
    const { rerender } = render(<DataExportCard data={data} ready={false} />);
    expect((screen.getByRole('button', { name: /Orders/ }) as HTMLButtonElement).disabled).toBe(true);
    rerender(<DataExportCard data={data} ready />);
    const createUrl = vi.fn(() => 'blob:x');
    Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: /Everything/ }));
    expect(createUrl).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
  });
});

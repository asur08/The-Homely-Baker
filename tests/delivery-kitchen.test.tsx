// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { OrderCard } from '@/components/kitchen/OrderCard';
import { getOrderRepository } from '@/lib/repo';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import type { Order } from '@/lib/types';
import { MID_PIN } from './fixtures/delivery-pins';

// The kitchen card for a delivery: distance, the customer's pin in Maps, a pin/pincode warning,
// and the fee box. Confirming waits while the fee is waiting.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const ORDER: Order = {
  id: 'o-1',
  shopSlug: 'eroor-demo',
  code: 'ED-DLV1',
  accessToken: 't',
  status: 'new',
  paymentStatus: 'unpaid',
  paidPaise: 0,
  depositPaise: 38000,
  customerName: 'Meera',
  whatsapp: '9876543210',
  method: 'delivery',
  address: '14 Palm Grove Lane',
  pincode: '682306',
  deliveryPin: MID_PIN,
  distanceKm: 4.7,
  deliveryFeePending: true,
  pincodeOffKm: 12.4,
  fulfilDate: '2027-01-05',
  slotId: null,
  lines: [],
  subtotalPaise: 76000,
  deliveryPaise: 0,
  totalPaise: 76000,
  source: 'site',
  createdAt: '2027-01-01T00:00:00.000Z',
  statusChangedAt: '2027-01-01T00:00:00.000Z',
};

const noop = async () => {};

describe('kitchen delivery details', () => {
  it('shows the distance, the Maps link and a pin/pincode warning, and holds Confirm until the fee is set', () => {
    render(<OrderCard shop={config} products={products} order={ORDER} onUpdateStatus={noop} onUpdatePayment={noop} />);
    expect(screen.getByText(/Delivery · 4\.7 km — 14 Palm Grove Lane, 682306/)).toBeTruthy();
    const maps = screen.getByRole('link', { name: /customer's pin in Maps/i });
    expect(maps.getAttribute('href')).toContain('query=9.990500,76.330500');
    expect(screen.getByTestId('pincode-mismatch').textContent).toMatch(/12\.4 km from pincode 682306/);
    expect(screen.getByTestId('fee-pending')).toBeTruthy();
    const main = screen.getByRole('button', { name: 'Set the delivery fee first' }) as HTMLButtonElement;
    expect(main.disabled).toBe(true);
  });

  it('sends the typed fee to the repository', async () => {
    const spy = vi.spyOn(getOrderRepository(), 'setOrderDeliveryFee').mockResolvedValue({ ...ORDER, deliveryPaise: 9000 });
    render(<OrderCard shop={config} products={products} order={ORDER} onUpdateStatus={noop} onUpdatePayment={noop} />);
    fireEvent.change(screen.getByLabelText('Delivery fee (₹)'), { target: { value: '90' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set fee' }));
    await waitFor(() => expect(spy).toHaveBeenCalledWith('eroor-demo', 'o-1', 9000));
  });

  it('has no fee box once the order is confirmed and the fee is set', () => {
    const confirmed = { ...ORDER, status: 'confirmed' as const, deliveryFeePending: undefined, deliveryPaise: 7000 };
    render(<OrderCard shop={config} products={products} order={confirmed} onUpdateStatus={noop} onUpdatePayment={noop} />);
    expect(screen.queryByLabelText('Delivery fee (₹)')).toBeNull();
    expect(screen.getByRole('button', { name: 'Start preparing' })).toBeTruthy();
  });
});

describe('checkout: address outside the delivery range', () => {
  it('says how far it is and offers a WhatsApp message to the baker', async () => {
    const { DeliveryQuoteLine } = await import('@/components/checkout/DeliveryFields');
    const { FAR_PIN } = await import('./fixtures/delivery-pins');
    render(<DeliveryQuoteLine shop={config} subtotalPaise={100000} pin={FAR_PIN} />);
    expect(screen.getByTestId('delivery-outside').textContent).toMatch(/delivers within 10 km/);
    const link = screen.getByTestId('delivery-outside-message') as HTMLAnchorElement;
    expect(link.textContent).toMatch(/Message the baker/);
    expect(link.href).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(decodeURIComponent(link.href)).toMatch(/Could you deliver there/);
  });
});

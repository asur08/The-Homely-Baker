// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import {
  buildWhatsAppCustomerOrderUrl,
  buildWhatsAppOrderUrl,
  buildWhatsAppQuoteUrl,
} from '@/lib/whatsapp';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import type { Enquiry, Order } from '@/lib/types';
import { OrderCardActions } from '@/components/kitchen/OrderCardActions';
import { EnquiryCard } from '@/components/kitchen/EnquiryCard';
import { OrderStatusClient } from '@/components/order/OrderStatusClient';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('@/lib/repo', () => ({
  getOrderRepository: () => ({
    getOrderByCode: async () => null,
    getFeedbackForOrder: async () => null,
    subscribe: () => () => {},
  }),
  isPracticeMode: () => process.env.NEXT_PUBLIC_DATA_MODE !== 'live',
}));

const ORIGIN = 'https://cakes.example.com';
const TRACK = `Track & pay: ${ORIGIN}/s/eroor-demo/order/ED-4F88?k=tok123`;

const ORDER: Order = {
  id: '1',
  shopSlug: config.slug,
  code: 'ED-4F88',
  accessToken: 'tok123',
  status: 'confirmed',
  paymentStatus: 'unpaid',
  paidPaise: 0,
  depositPaise: 0,
  customerName: 'Meera',
  whatsapp: '9876543210',
  method: 'pickup',
  fulfilDate: '2026-12-10',
  slotId: null,
  lines: [],
  subtotalPaise: 65000,
  deliveryPaise: 0,
  totalPaise: 65000,
  source: 'enquiry',
  createdAt: '2026-12-09T04:30:00.000Z',
  statusChangedAt: '2026-12-09T04:30:00.000Z',
};

const ENQUIRY: Enquiry = {
  id: 'enq-1',
  shopSlug: config.slug,
  status: 'won',
  orderId: ORDER.id,
  occasion: 'Birthday',
  neededDate: '2026-12-15',
  weightKg: 2,
  flavour: 'Belgian Chocolate',
  eggless: false,
  notes: '',
  photoUrls: [],
  method: 'pickup',
  customerName: 'Meera',
  whatsapp: '9876543210',
  quotePaise: 320000,
  createdAt: '2026-12-09T04:30:00.000Z',
};

const decoded = (url: string | null) => decodeURIComponent(url ?? '');

describe('Track & pay link in WhatsApp messages', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it('order message to the shop carries the secret order link', () => {
    expect(decoded(buildWhatsAppOrderUrl(config, ORDER, products, ORIGIN))).toContain(TRACK);
  });

  it('quote message carries the link only once the order exists', () => {
    const withOrder = decoded(buildWhatsAppQuoteUrl(config, ENQUIRY, { order: ORDER, origin: ORIGIN }));
    expect(withOrder).toContain('Order code: ED-4F88');
    expect(withOrder).toContain(TRACK);
    expect(decoded(buildWhatsAppQuoteUrl(config, ENQUIRY))).not.toContain('Track & pay');
  });

  it('customer message goes to the customer with the link', () => {
    const url = buildWhatsAppCustomerOrderUrl(config, ORDER, ORIGIN);
    expect(url).toContain('https://wa.me/919876543210?text=');
    expect(decoded(url)).toContain(TRACK);
  });

  it('kitchen order card WhatsApp button sends the customer their link', () => {
    render(
      <OrderCardActions shop={config} order={ORDER} onUpdateStatus={vi.fn()} onUpdatePayment={vi.fn()} />,
    );
    const href = screen.getByRole('link', { name: /WhatsApp/i }).getAttribute('href');
    expect(href).toContain('https://wa.me/919876543210?text=');
    expect(decoded(href)).toContain(`Track & pay: ${window.location.origin}/s/eroor-demo/order/ED-4F88?k=tok123`);
  });

  it('converted enquiry offers to send the quote with the order link', () => {
    render(
      <EnquiryCard shop={config} enquiry={ENQUIRY} linkedOrder={ORDER} onSaveQuote={vi.fn()} onConvert={vi.fn()} />,
    );
    const href = screen.getByRole('link', { name: /WhatsApp/i }).getAttribute('href');
    expect(decoded(href)).toContain(`Track & pay: ${window.location.origin}/s/eroor-demo/order/ED-4F88?k=tok123`);
  });
});

describe('order not found copy', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it('is mode-neutral in live mode', async () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'live');
    render(<OrderStatusClient shop={config} products={products} code="ED-4F88" accessToken="nope" />);
    await waitFor(() => expect(screen.getByText('Order ED-4F88 not found')).toBeTruthy());
    expect(
      screen.getByText(
        "We couldn't find this order. Open the link from your order message, or ask the baker on WhatsApp.",
      ),
    ).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/demo mode|this browser/i);
  });

  it('keeps the browser-storage hint in demo mode', async () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'demo');
    render(<OrderStatusClient shop={config} products={products} code="ED-4F88" accessToken="nope" />);
    await waitFor(() => expect(screen.getByText('Order ED-4F88 not found')).toBeTruthy());
    expect(document.body.textContent).toMatch(/demo mode/i);
  });
});

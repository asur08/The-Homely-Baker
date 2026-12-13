// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';
import type { Order } from '@/lib/types';
import { OrderGiftAnimation } from '@/components/checkout/OrderGiftAnimation';
import { SuccessView } from '@/components/checkout/SuccessView';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} className={rest.className as string}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const SAMPLE_ORDER: Order = {
  id: 'ord-1',
  shopSlug: eroorConfig.slug,
  code: 'ED-9012',
  accessToken: 'tok-123',
  status: 'new',
  paymentStatus: 'unpaid',
  paidPaise: 0,
  depositPaise: 37000,
  customerName: 'Ananya Nair',
  whatsapp: '9847000001',
  method: 'pickup',
  fulfilDate: '2026-12-15',
  slotId: eroorConfig.slots[0]?.id ?? 'morning',
  lines: [
    {
      type: 'simple',
      productId: eroorProducts[0].id,
      name: eroorProducts[0].name,
      qty: 1,
      pricePaise: eroorProducts[0].pricePaise,
    },
    {
      type: 'simple',
      productId: eroorProducts[1].id,
      name: eroorProducts[1].name,
      qty: 1,
      pricePaise: eroorProducts[1].pricePaise,
    },
  ],
  subtotalPaise: eroorProducts[0].pricePaise + eroorProducts[1].pricePaise,
  deliveryPaise: 0,
  totalPaise: eroorProducts[0].pricePaise + eroorProducts[1].pricePaise,
  source: 'site',
  createdAt: '2026-12-13T12:00:00Z',
  statusChangedAt: '2026-12-13T12:00:00Z',
};

describe('OrderGiftAnimation and SuccessView', () => {
  it('renders decorative gift box stage with shop monogram and up to 4 treat tokens', () => {
    const { container } = render(
      <OrderGiftAnimation shop={eroorConfig} products={eroorProducts} order={SAMPLE_ORDER} />,
    );
    const stage = container.querySelector('[data-testid="order-gift-stage"]');
    expect(stage?.getAttribute('aria-hidden')).toBe('true');
    expect(stage?.textContent).toContain(eroorConfig.monogram);
    expect(container.querySelectorAll('[data-gift-treat]').length).toBe(2);
  });

  it('falls back to orderPrefix when shop monogram is absent and settles immediately on reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));
    const noMonogramShop = { ...eroorConfig, monogram: undefined };
    const { container } = render(
      <OrderGiftAnimation shop={noMonogramShop} products={eroorProducts} order={SAMPLE_ORDER} />,
    );
    const stage = container.querySelector('[data-testid="order-gift-stage"]');
    expect(stage?.getAttribute('data-settled')).toBe('true');
    expect(stage?.textContent).toContain(eroorConfig.orderPrefix);
  });

  it('keeps Confirm on WhatsApp and Track & Pay via UPI immediately clickable in SuccessView', () => {
    render(
      <SuccessView shop={eroorConfig} products={eroorProducts} order={SAMPLE_ORDER} onClose={() => {}} />,
    );
    expect(screen.getByText('ED-9012')).toBeTruthy();
    const waLink = screen.getByRole('link', { name: /Confirm on WhatsApp/i });
    const upiLink = screen.getByRole('link', { name: /Track & Pay via UPI/i });
    expect(waLink.getAttribute('href')).toContain('wa.me');
    expect(upiLink.getAttribute('href')).toContain('/s/eroor-demo/order/ED-9012');
  });
});

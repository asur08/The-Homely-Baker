// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';
import type { Order } from '@/lib/types';
import { OrderGiftAnimation } from '@/components/checkout/OrderGiftAnimation';
import { SuccessView } from '@/components/checkout/SuccessView';
import { gsap } from '@/lib/anim/gsap';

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
    const treats = Array.from(container.querySelectorAll('[data-gift-treat]'));
    expect(treats.length).toBe(2);
    for (const treat of treats) {
      expect(treat.getAttribute('transform')).toBeNull();
      expect(treat.parentElement?.getAttribute('transform')).toContain('translate(');
    }
    const bow = container.querySelector('[data-gift-bow]');
    const seal = container.querySelector('[data-gift-seal]');
    expect(bow?.getAttribute('transform')).toBeNull();
    expect(bow?.parentElement?.getAttribute('transform')).toContain('translate(');
    expect(seal?.getAttribute('transform')).toBeNull();
    expect(seal?.parentElement?.getAttribute('transform')).toContain('translate(');
  });

  it('falls back to orderPrefix when shop monogram is absent and skips GSAP immediately on reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));
    const setSpy = vi.spyOn(gsap, 'set');
    const tlSpy = vi.spyOn(gsap, 'timeline');
    const noMonogramShop = { ...eroorConfig, monogram: undefined };
    const { container } = render(
      <OrderGiftAnimation shop={noMonogramShop} products={eroorProducts} order={SAMPLE_ORDER} />,
    );
    const stage = container.querySelector('[data-testid="order-gift-stage"]');
    expect(stage?.getAttribute('data-settled')).toBe('true');
    expect(stage?.textContent).toContain(eroorConfig.orderPrefix);
    expect(setSpy).not.toHaveBeenCalled();
    expect(tlSpy).not.toHaveBeenCalled();
    setSpy.mockRestore();
    tlSpy.mockRestore();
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

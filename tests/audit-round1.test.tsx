// @vitest-environment jsdom
// UX audit, round 1 ("make it honest"): one payment story, the right veg mark, no made-up ratings.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { advanceFor } from '@/lib/advance';
import { dietMark } from '@/lib/diet';
import { buildSiteOrder } from '@/lib/build-order';
import { config as eroor } from '@/tenants/eroor-demo/config';
import { config as candy } from '@/tenants/candy-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { ProductCard } from '@/components/menu/ProductCard';
import { StepReview } from '@/components/checkout/StepReview';
import { EMPTY_REMINDER } from '@/components/checkout/ReminderFields';
import type { Product } from '@/lib/types';

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

const byId = (id: string) => products.find((p) => p.id === id)!;

describe('C1: one payment story, with the advance shown', () => {
  it('works out the advance in whole rupees and the balance', () => {
    expect(advanceFor({ advancePercent: 50 }, 130000)).toEqual({ advancePaise: 65000, balancePaise: 65000 });
    // ₹333.50 rounds up to ₹334, so the balance never has paise in it.
    expect(advanceFor({ advancePercent: 50 }, 66700)).toEqual({ advancePaise: 33400, balancePaise: 33300 });
  });

  it('asks for the full amount after confirming when the shop takes no advance', () => {
    expect(advanceFor({}, 52000)).toEqual({ advancePaise: 0, balancePaise: 52000 });
    expect(advanceFor({ advancePercent: 100 }, 52000)).toEqual({ advancePaise: 52000, balancePaise: 0 });
  });

  it('stores the advance on a new website order, so the UPI link asks for it once confirmed', () => {
    const order = buildSiteOrder({
      id: '1',
      shopSlug: 'eroor-demo',
      code: 'ED-1',
      accessToken: 't',
      advancePercent: 50,
      input: {
        customerName: 'Meera',
        whatsapp: '9876543210',
        method: 'pickup',
        fulfilDate: '2026-12-20',
        slotId: null,
        lines: [],
      },
      totals: { lines: [], subtotalPaise: 130000, deliveryPaise: 0, totalPaise: 130000 },
      now: '2026-12-11T00:00:00.000Z',
    });
    expect(order.depositPaise).toBe(65000);
    expect(order.paymentStatus).toBe('unpaid');
  });

  it('shows the advance and balance at review, and says when the UPI link comes', () => {
    const roll = byId('wheat-cinnamon-rolls-4');
    render(
      <StepReview
        shop={{ ...eroor, advancePercent: 50 }}
        products={products}
        lines={[{ type: 'simple', productId: roll.id, qty: 2, pricePaise: roll.pricePaise * 2 }]}
        how={{ method: 'pickup', pincode: '', address: '', landmark: '', fulfilDate: '2026-12-20', slotId: 'morning' }}
        who={{ customerName: 'Meera', whatsapp: '9876543210', instagram: '', note: '', reminder: EMPTY_REMINDER }}
        dateLabel="Sun 20 Dec"
        slotLabel="Morning"
        takingOrders
        submitting={false}
        submitError={null}
        onBack={() => {}}
        onPlaceOrder={() => {}}
      />,
    );
    const pay = screen.getByTestId('advance-note');
    expect(pay.textContent).toMatch(/Advance\s*₹380/);
    expect(pay.textContent).toMatch(/balance\s*₹380 at pickup/i);
    expect(pay.textContent).toMatch(/UPI link/);
    expect(document.body.textContent).not.toMatch(/No online payment/);
  });

  it('gives both demo shops an advance', () => {
    expect(eroor.advancePercent).toBeGreaterThan(0);
    expect(candy.advancePercent).toBeGreaterThan(0);
  });

  it('never tells bakers the advance is paid while placing the order', async () => {
    const { default: PlatformPage } = await import('@/app/(platform)/page');
    render(<PlatformPage />);
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/Paid by UPI/);
    expect(text).toMatch(/pay the advance by UPI once you confirm/i);
  });
});

describe('C2: food with egg carries the brown non-veg mark', () => {
  it('works the mark out from the ingredients, whatever the veg box says', () => {
    expect(dietMark(byId('macaron-pistachio-rose'))).toBe('non-veg');
    expect(dietMark(byId('cardamom-tea-loaf'))).toBe('non-veg');
    expect(dietMark(byId('mini-speculoos-cheesecake'))).toBe('veg');
    expect(dietMark({ ...byId('mini-speculoos-cheesecake'), veg: false } as Product)).toBe('non-veg');
  });

  function card(product: Product) {
    return render(
      <ProductCard
        shopSlug="eroor-demo"
        product={product}
        simpleQty={0}
        onAddSimple={() => {}}
        onSetSimpleQty={() => {}}
        onOpenOptions={() => {}}
        onAddToBox={() => {}}
      />,
    );
  }

  it('shows a brown triangle and "Contains egg" on a macaron, never "Veg"', () => {
    card(byId('macaron-pistachio-rose'));
    const mark = screen.getByTestId('diet-mark');
    expect(mark.getAttribute('data-diet')).toBe('non-veg');
    expect(screen.getByText('Contains egg')).toBeTruthy();
    expect(screen.queryByText('Veg')).toBeNull();
  });

  it('shows a green circle and "Eggless" on an eggless cheesecake', () => {
    card(byId('mini-speculoos-cheesecake'));
    expect(screen.getByTestId('diet-mark').getAttribute('data-diet')).toBe('veg');
    expect(screen.getByText('Eggless')).toBeTruthy();
  });
});

describe('C6: no ratings until real orders exist', () => {
  it('ships the demo shops without a star rating', () => {
    expect(eroor.googleRating).toBeUndefined();
    expect(candy.googleRating).toBeUndefined();
  });
});

describe('C1: bakers set their advance when they sign up', () => {
  it('carries the advance into the new shop', async () => {
    const { buildShopFromSignup } = await import('@/lib/shop-builder');
    const { validSignup } = await import('./fixtures/signup-input');
    const built = buildShopFromSignup({ ...validSignup, advancePercent: 40 });
    expect(built.config.advancePercent).toBe(40);
  });

  it('starts the sign-up form at a 50% advance', async () => {
    const { initialWizardState } = await import('@/components/signup/wizard-state');
    expect(initialWizardState().advancePercent).toBe(50);
  });
});

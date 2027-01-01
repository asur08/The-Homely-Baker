// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { OrderRejection, validateOrderRequest } from '@/lib/order-validation';
import { handleCreateOrder, type OrderDeps } from '@/lib/server/create-order';
import { CheckoutInputSchema } from '@/lib/schemas';
import type { CreateOrderInput } from '@/lib/repo/types';
import type { Order, ShopConfig, TrayLine } from '@/lib/types';
import { EMPTY_REMINDER } from '@/components/checkout/ReminderFields';
import { StepReview } from '@/components/checkout/StepReview';
import { OrderStatusClient } from '@/components/order/OrderStatusClient';
import { buildSiteOrder } from '@/lib/build-order';
import { buildDemoOrderInput } from '@/components/kitchen/kitchen-demo';
import { config as baseConfig } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const NOW = new Date('2026-12-15T04:30:00Z'); // Tuesday 10:00 IST
const POLICY = 'Cancel at least 24 hours before pickup for a full refund.';
const config: ShopConfig = { ...baseConfig, policies: { cancellation: POLICY } };
const rolls: TrayLine = { type: 'simple', productId: 'wheat-cinnamon-rolls-4', qty: 2, pricePaise: 76000 };

const input = (over: Partial<CreateOrderInput> = {}): CreateOrderInput => ({
  customerName: 'Asha',
  whatsapp: '919000000002',
  method: 'pickup',
  fulfilDate: '2026-12-16',
  slotId: 'afternoon',
  lines: [rolls],
  ...over,
});

const ctx = (shop: ShopConfig = config) => ({
  config: shop,
  products,
  settings: { shopSlug: 'eroor-demo', takingOrders: true },
  existingOrders: [],
  now: NOW,
});

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    return e instanceof OrderRejection ? e.code : 'other';
  }
  return undefined;
}

afterEach(cleanup);

describe('cancellation policy agreement', () => {
  it('schema keeps policyAccepted', () => {
    const parsed = CheckoutInputSchema.parse({ ...input({ whatsapp: '9000000002' }), policyAccepted: true });
    expect(parsed.policyAccepted).toBe(true);
  });

  it('rejects an order without agreement when the shop has a policy', () => {
    expect(codeOf(() => validateOrderRequest(ctx(), input()))).toBe('policy_not_accepted');
    expect(codeOf(() => validateOrderRequest(ctx(), input({ policyAccepted: false })))).toBe('policy_not_accepted');
    expect(codeOf(() => validateOrderRequest(ctx(), input({ policyAccepted: true })))).toBeUndefined();
  });

  it('does not need agreement when the shop has no policy', () => {
    expect(codeOf(() => validateOrderRequest(ctx(baseConfig), input()))).toBeUndefined();
  });

  it('server returns 422 without agreement and stores the agreed wording with it', async () => {
    const placeOrder = vi.fn<OrderDeps['placeOrder']>(async () => undefined);
    const deps: OrderDeps = {
      getShop: async () => ({ id: 'shop-1', config, products }),
      isShopLive: async () => true,
      getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true }),
      listOrdersForDate: async () => [],
      listSoldOut: async () => [],
      placeOrder,
      supabaseUrl: 'https://test.supabase.co',
      now: () => NOW,
    };
    const body = { ...input({ whatsapp: '9000000002' }) };
    const refused = await handleCreateOrder(deps, 'eroor-demo', body);
    expect(refused.status).toBe(422);
    expect(refused.body).toEqual({
      code: 'policy_not_accepted',
      message: 'Please agree to the cancellation policy.',
    });

    const ok = await handleCreateOrder(deps, 'eroor-demo', { ...body, policyAccepted: true });
    expect(ok.status).toBe(201);
    const order = (ok.body as { order: Order }).order;
    expect(order.policyText).toBe(POLICY);
    expect('policyAccepted' in order).toBe(false);
  });

  it('review step needs the tick before Place order works', () => {
    const onPlaceOrder = vi.fn();
    function Harness() {
      const [accepted, setAccepted] = React.useState(false);
      return (
        <StepReview
          shop={config}
          products={products}
          lines={[rolls]}
          how={{ method: 'pickup', pincode: '', address: '', landmark: '', fulfilDate: '2026-12-16', slotId: 'afternoon' }}
          who={{ customerName: 'Asha', whatsapp: '9000000002', instagram: '', note: '', reminder: EMPTY_REMINDER }}
          dateLabel="Wed 16 Dec"
          slotLabel="Afternoon"
          takingOrders
          submitting={false}
          submitError={null}
          policyAccepted={accepted}
          onPolicyChange={setAccepted}
          onBack={() => undefined}
          onPlaceOrder={onPlaceOrder}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByText(POLICY)).toBeTruthy();
    const place = screen.getByRole('button', { name: 'Place order' }) as HTMLButtonElement;
    expect(place.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: 'I agree to this cancellation policy' }));
    expect(place.disabled).toBe(false);
  });

  it('order page shows the policy the customer agreed to', async () => {
    const order = buildSiteOrder({
      id: 'order-policy-1',
      shopSlug: 'eroor-demo',
      code: 'ED-4242',
      accessToken: 'a'.repeat(32),
      input: input(),
      totals: { lines: [rolls], subtotalPaise: 76000, deliveryPaise: 0, totalPaise: 76000 },
      now: NOW.toISOString(),
      policyText: POLICY,
    });
    window.localStorage.setItem('orders:eroor-demo', JSON.stringify([order]));
    render(<OrderStatusClient shop={config} products={products} code="ED-4242" accessToken={'a'.repeat(32)} />);
    await waitFor(() => expect(screen.getByText('Cancellation policy you agreed to')).toBeTruthy());
    expect(screen.getByText(POLICY)).toBeTruthy();
  });

  it('the kitchen sample order agrees to the policy, so it is not refused', () => {
    const sample = buildDemoOrderInput(config, products, '2026-12-16');
    expect(sample.policyAccepted).toBe(true);
    expect(buildDemoOrderInput(baseConfig, products, '2026-12-16').policyAccepted).toBeUndefined();
  });
});

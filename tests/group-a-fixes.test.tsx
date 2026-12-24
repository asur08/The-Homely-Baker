// @vitest-environment jsdom
// Group A of the improvement plan (Dec 23): baker emails, honest checkout wording, veg default, region, error pages.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { useState } from 'react';
import {
  bakerEmailSenderFromEnv,
  emailBaker,
  newEnquiryEmail,
  newOrderEmail,
} from '@/lib/server/baker-email';
import { handleCreateOrder, type OrderDeps } from '@/lib/server/create-order';
import { handleCreateEnquiry, type EnquiryDeps } from '@/lib/server/create-enquiry';
import { SimpleProductFields, emptyProductDraft, type ProductDraft } from '@/components/signup/SimpleProductFields';
import { dietMark } from '@/lib/diet';
import type { Enquiry, Order } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

const NOW = new Date('2026-12-15T04:30:00Z'); // Tuesday 10:00 IST

const order: Order = {
  id: 'o1',
  shopSlug: 'eroor-demo',
  code: 'ED-ABCD',
  accessToken: 'secret-token-0000000000000000000',
  status: 'new',
  paymentStatus: 'unpaid',
  paidPaise: 0,
  depositPaise: 0,
  customerName: 'Asha',
  whatsapp: '9000000002',
  method: 'pickup',
  fulfilDate: '2026-12-16',
  slotId: 'afternoon',
  lines: [{ type: 'simple', productId: 'wheat-cinnamon-rolls-4', qty: 2, pricePaise: 76000 }],
  subtotalPaise: 76000,
  deliveryPaise: 0,
  totalPaise: 76000,
  source: 'site',
  createdAt: NOW.toISOString(),
  statusChangedAt: NOW.toISOString(),
};

const enquiry: Enquiry = {
  id: 'e1',
  shopSlug: 'eroor-demo',
  status: 'new',
  occasion: 'Birthday',
  neededDate: '2026-12-24',
  weightKg: 1.5,
  flavour: 'Chocolate truffle',
  eggless: true,
  notes: 'Happy Birthday Ammu',
  photoUrls: [],
  method: 'pickup',
  customerName: 'Priya',
  whatsapp: '9000000003',
  createdAt: NOW.toISOString(),
};

afterEach(() => vi.restoreAllMocks());

describe('A2: email to the baker on new orders and enquiries', () => {
  it('is off until Resend and a sender address are set', () => {
    expect(bakerEmailSenderFromEnv({})).toBeNull();
    expect(bakerEmailSenderFromEnv({ RESEND_API_KEY: 'k' })).toBeNull();
    expect(bakerEmailSenderFromEnv({ RESEND_API_KEY: 'k', BAKER_EMAIL_FROM: 'Orders <orders@example.test>' })).not.toBeNull();
    // Reuses the FSSAI reminder sender when no separate one is set.
    expect(bakerEmailSenderFromEnv({ RESEND_API_KEY: 'k', FSSAI_REMINDER_FROM: 'a@example.test' })).not.toBeNull();
  });

  it('posts a plain-text email to Resend', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => new Response('{}', { status: 200 }));
    const send = bakerEmailSenderFromEnv({ RESEND_API_KEY: 'k', BAKER_EMAIL_FROM: 'orders@example.test' }, fetchFn)!;
    await send(['baker@example.test'], { subject: 's', text: 't' });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(JSON.parse(String(init?.body))).toEqual({ from: 'orders@example.test', to: ['baker@example.test'], subject: 's', text: 't' });
  });

  it('writes the order with its code, total, date and kitchen link', () => {
    const email = newOrderEmail(config, order, products, 'https://www.example.test/');
    expect(email.subject).toContain('ED-ABCD');
    expect(email.subject).toContain('₹760');
    expect(email.text).toContain('Asha');
    expect(email.text).toContain('https://www.example.test/s/eroor-demo/kitchen');
  });

  it('writes the enquiry with what the customer asked for', () => {
    const email = newEnquiryEmail(config, enquiry, 'https://www.example.test');
    expect(email.subject).toContain('Priya');
    expect(email.text).toContain('Chocolate truffle · eggless');
    expect(email.text).toContain('Happy Birthday Ammu');
    expect(email.text).toContain('/s/eroor-demo/kitchen');
  });

  it('never throws when there is no owner or the service fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const failing = vi.fn(async () => {
      throw new Error('down');
    });
    expect(await emailBaker(failing, async () => ['a@example.test'], { subject: 's', text: 't' }, 'x')).toBe(false);
    const ok = vi.fn(async () => undefined);
    expect(await emailBaker(ok, async () => [], { subject: 's', text: 't' }, 'x')).toBe(false);
    expect(ok).not.toHaveBeenCalled();
    expect(await emailBaker(ok, async () => ['a@example.test'], { subject: 's', text: 't' }, 'x')).toBe(true);
  });

  it('is asked for once the order is saved, and a failure never breaks the order', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const emailOrder = vi.fn<NonNullable<OrderDeps['emailBakerOrder']>>(() => {
      throw new Error('boom');
    });
    const deps: OrderDeps = {
      getShop: async () => ({ id: 'shop-1', config, products }),
      isShopLive: async () => true,
      getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true }),
      listOrdersForDate: async () => [],
      listSoldOut: async () => [],
      placeOrder: async () => undefined,
      supabaseUrl: 'https://test.supabase.co',
      now: () => NOW,
      emailBakerOrder: emailOrder,
    };
    const res = await handleCreateOrder(deps, 'eroor-demo', {
      customerName: 'Asha',
      whatsapp: '9000000002',
      method: 'pickup',
      fulfilDate: '2026-12-16',
      slotId: 'afternoon',
      lines: [{ type: 'simple', productId: 'wheat-cinnamon-rolls-4', qty: 2, pricePaise: 76000 }],
    });
    expect(res.status).toBe(201);
    expect(emailOrder).toHaveBeenCalledTimes(1);
  });

  it('is asked for once an enquiry is saved', async () => {
    const emailEnquiry = vi.fn<NonNullable<EnquiryDeps['emailBakerEnquiry']>>();
    const deps: EnquiryDeps = {
      getShop: async () => ({ id: 'shop-1', config, products }),
      isShopLive: async () => true,
      getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true }),
      insertEnquiry: async () => undefined,
      supabaseUrl: 'https://test.supabase.co',
      now: () => NOW,
      emailBakerEnquiry: emailEnquiry,
    };
    const res = await handleCreateEnquiry(deps, 'eroor-demo', {
      occasion: 'Birthday',
      neededDate: '2027-01-20',
      weightKg: 1.5,
      flavour: 'Chocolate truffle',
      eggless: true,
      notes: '',
      photoUrls: [],
      method: 'pickup',
      customerName: 'Priya',
      whatsapp: '9000000003',
    });
    expect(res.status).toBe(201);
    expect(emailEnquiry).toHaveBeenCalledTimes(1);
  });
});

describe('A3: checkout says honestly who sends the UPI link', () => {
  it('no longer promises an automatic WhatsApp message', () => {
    const source = readFileSync('components/checkout/StepWho.tsx', 'utf8');
    expect(source).not.toContain('We send order confirmation');
    expect(source).toContain('The baker confirms your order and sends the UPI payment link');
  });
});

describe('A4: egg and meat are asked plainly, and new items start veg', () => {
  it('starts a new item with no meat or fish', () => {
    expect(emptyProductDraft().veg).toBe(true);
  });

  function Harness() {
    const [value, setValue] = useState<ProductDraft>({ ...emptyProductDraft(), name: 'Bun' });
    return <SimpleProductFields value={value} onChange={setValue} categories={[{ id: 'cakes', label: 'Cakes' }]} />;
  }

  it('shows the green mark for an eggless item with no meat, and the brown one with egg', () => {
    render(<Harness />);
    expect(screen.getByTestId('diet-preview').textContent).toContain('brown non-veg mark');
    fireEvent.click(screen.getByLabelText('No, eggless'));
    expect(screen.getByTestId('diet-preview').textContent).toContain('green veg mark');
    expect(dietMark({ veg: true, eggless: true })).toBe('veg');
  });
});

describe('A5 and A7: server region and error pages', () => {
  it('runs the server in Sydney, next to the database', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as { regions?: string[] };
    expect(vercel.regions).toEqual(['syd1']);
  });

  it('has its own not-found and error pages', () => {
    expect(readFileSync('app/not-found.tsx', 'utf8')).toContain('We couldn’t find that page');
    expect(readFileSync('app/error.tsx', 'utf8')).toContain('Something went wrong');
    expect(readFileSync('app/global-error.tsx', 'utf8')).toContain('<html');
  });
});

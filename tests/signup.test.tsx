// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { handleSignup, handleSlugCheck, SignupConflict, type SignupDeps } from '@/lib/server/signup';
import { SignupWizard } from '@/components/signup/SignupWizard';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: push }) }));

afterEach(() => {
  cleanup();
  push.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const body = {
  shopName: 'Amma Cakes',
  slug: "Amma's Cakes",
  whatsapp: '098470 12345',
  upiId: 'demo.baker@upi',
  fssai: '00000000000000',
  area: 'Demo Nagar',
  themePreset: 'candy',
  customLeadDays: 1,
  closedDays: [],
  sameDayCutoff: '12:00',
  slots: [{ label: 'Evening', capacity: 4 }],
  deliveryZones: [],
  products: [
    { name: 'Plum Cake', pricePaise: 65000, category: 'cakes', shape: 'round', bg: '#F4D9C6', eggless: false, veg: true, orderStyle: 'simple' },
  ],
};

function deps(overrides: Partial<SignupDeps> = {}): SignupDeps & { createShop: ReturnType<typeof vi.fn> } {
  return {
    isSlugTaken: vi.fn(async () => false),
    createShop: vi.fn(async () => ({ shopId: 'shop-1' })),
    ...overrides,
  } as SignupDeps & { createShop: ReturnType<typeof vi.fn> };
}

describe('handleSignup', () => {
  it('signup creates the shop for the signed-in user', async () => {
    const d = deps();
    const res = await handleSignup(d, 'user-1', body);
    expect(res).toEqual({ status: 201, body: { slug: 'ammas-cakes' } });
    expect(d.createShop).toHaveBeenCalledTimes(1);
    const [userId, built] = d.createShop.mock.calls[0];
    expect(userId).toBe('user-1');
    expect(built.config.slug).toBe('ammas-cakes');
  });

  it('signup needs login', async () => {
    const d = deps();
    expect(await handleSignup(d, null, body)).toEqual({ status: 401, body: { code: 'login_required' } });
    expect(d.createShop).not.toHaveBeenCalled();
  });

  it('signup reports a bad field in plain words', async () => {
    const res = await handleSignup(deps(), 'user-1', { ...body, fssai: '123' });
    expect(res).toEqual({ status: 400, body: { code: 'bad_request', message: 'An FSSAI number has 14 digits' } });
  });

  it('signup rejects a taken slug with 409', async () => {
    const d = deps({ createShop: vi.fn(async () => Promise.reject(new SignupConflict('slug_taken'))) });
    const res = await handleSignup(d, 'user-1', body);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'slug_taken' });
  });

  it('signup rejects a second shop with 409 already_has_shop', async () => {
    const d = deps({ createShop: vi.fn(async () => Promise.reject(new SignupConflict('already_has_shop'))) });
    const res = await handleSignup(d, 'user-1', body);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'already_has_shop' });
  });
});

describe('handleSlugCheck', () => {
  it('slug check normalises and reports reserved names', async () => {
    const res = await handleSlugCheck(deps(), 'Admin');
    expect(res).toEqual({ status: 200, body: { slug: 'admin', available: false, problem: 'reserved' } });
  });
  it('reports a taken slug', async () => {
    const res = await handleSlugCheck(deps({ isSlugTaken: vi.fn(async () => true) }), 'ok-shop');
    expect(res).toEqual({ status: 200, body: { slug: 'ok-shop', available: false, problem: null } });
  });
});

function fakeFetch() {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url.startsWith('/api/signup/slug')) {
      const slug = new URL(url, 'http://x').searchParams.get('slug') ?? '';
      return new Response(JSON.stringify({ slug, available: true, problem: null }), { status: 200 });
    }
    return new Response(JSON.stringify({ slug: 'ammas-cakes' }), { status: 201 });
  });
  vi.stubGlobal('fetch', fn);
  return { fn, calls };
}

const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const next = () => fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

describe('SignupWizard', () => {
  it('walks through five screens, shows ₹650 on review and posts once', async () => {
    const { calls } = fakeFetch();
    render(<SignupWizard />);

    const nextButton = screen.getByRole('button', { name: /^next$/i }) as HTMLButtonElement;
    expect(nextButton.disabled).toBe(true);
    type(/shop name/i, "Amma's Cakes");
    await waitFor(() => expect(screen.getByText(/is free/i)).toBeTruthy(), { timeout: 2000 });
    expect((screen.getByLabelText(/shop link/i) as HTMLInputElement).value).toBe('ammas-cakes');
    expect(nextButton.disabled).toBe(false);
    next();

    type(/whatsapp number/i, '98470 12345');
    type(/upi id/i, 'demo.baker@upi');
    type(/area/i, 'Demo Nagar');
    next();

    type(/fssai number/i, '00000000000000');
    expect(screen.getByText(/foscos\.fssai\.gov\.in/)).toBeTruthy();
    next();

    // Rules screen starts with valid defaults.
    next();

    type(/item name/i, 'Plum Cake');
    type(/price/i, '650');
    next();

    expect(screen.getByText('₹650')).toBeTruthy();
    const finish = screen.getByRole('button', { name: /finish/i });
    await act(async () => {
      fireEvent.click(finish);
      fireEvent.click(finish);
    });
    await waitFor(() => expect(push).toHaveBeenCalledWith('/s/ammas-cakes/kitchen?welcome=1'));
    const posts = calls.filter((c) => c.url === '/api/signup');
    expect(posts).toHaveLength(1);
    const sent = JSON.parse(String(posts[0].init?.body));
    expect(sent.products[0]).toMatchObject({ name: 'Plum Cake', pricePaise: 65000 });
    expect(sent.slug).toBe('ammas-cakes');
  });

  it('keeps Next disabled on a bad price', async () => {
    fakeFetch();
    render(<SignupWizard initialStep={4} />);
    type(/item name/i, 'Plum Cake');
    type(/price/i, '650.50');
    expect(screen.getByText('Use whole rupees, like 650')).toBeTruthy();
    expect((screen.getByRole('button', { name: /^next$/i }) as HTMLButtonElement).disabled).toBe(true);
  });
});

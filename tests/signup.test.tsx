// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { handleSignup, handleSlugCheck, SignupConflict, type SignupDeps } from '@/lib/server/signup';
import { buildShopFromSignup } from '@/lib/shop-builder';
import { SignupWizard } from '@/components/signup/SignupWizard';
import { initialWizardState, sampleWizardState, stepProblem, toSignupInput } from '@/components/signup/wizard-state';
import { validSignup } from './fixtures/signup-input';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: push, refresh: vi.fn() }) }));

// Sign-up keeps answers in localStorage; start every test from an empty browser.
beforeEach(() => window.localStorage.clear());
afterEach(() => {
  window.localStorage.clear();
  cleanup();
  push.mockReset();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function fakeDeps(taken: string[] = [], conflict?: 'slug_taken' | 'already_has_shop') {
  const createShop = vi.fn<SignupDeps['createShop']>(async () => {
    if (conflict) throw new SignupConflict(conflict);
    return { shopId: 'shop-1' };
  });
  const deps: SignupDeps = { isSlugTaken: async (slug) => taken.includes(slug), createShop };
  return { deps, createShop };
}

describe('handleSignup', () => {
  it('creates the shop for the signed-in user', async () => {
    const { deps, createShop } = fakeDeps();
    const res = await handleSignup(deps, 'user-1', { ...validSignup, slug: "Amma's Cakes" });
    expect(res).toEqual({ status: 201, body: { slug: 'ammas-cakes' } });
    expect(createShop).toHaveBeenCalledTimes(1);
    expect(createShop.mock.calls[0][0]).toBe('user-1');
    expect(createShop.mock.calls[0][1].config.slug).toBe('ammas-cakes');
  });
  it('needs login', async () => {
    const { deps, createShop } = fakeDeps();
    expect(await handleSignup(deps, null, validSignup)).toEqual({ status: 401, body: { code: 'login_required' } });
    expect(createShop).not.toHaveBeenCalled();
  });
  it('rejects a taken slug with 409', async () => {
    const { deps, createShop } = fakeDeps(['ammas-cakes']);
    const res = await handleSignup(deps, 'user-1', validSignup);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'slug_taken' });
    expect(createShop).not.toHaveBeenCalled();
  });
  it('maps a race on the slug to 409', async () => {
    const { deps } = fakeDeps([], 'slug_taken');
    expect((await handleSignup(deps, 'user-1', validSignup)).body).toMatchObject({ code: 'slug_taken' });
  });
  it('rejects a second shop with 409 already_has_shop', async () => {
    const { deps } = fakeDeps([], 'already_has_shop');
    const res = await handleSignup(deps, 'user-1', validSignup);
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'already_has_shop' });
  });
  it('rejects a reserved or bad link name with 400', async () => {
    const { deps } = fakeDeps();
    expect(await handleSignup(deps, 'user-1', { ...validSignup, slug: 'admin' })).toMatchObject({
      status: 400,
      body: { code: 'bad_request', message: 'That name is reserved. Try another.' },
    });
  });
  it('rejects invalid details with a plain message', async () => {
    const { deps } = fakeDeps();
    expect(await handleSignup(deps, 'user-1', { ...validSignup, fssai: '123' })).toEqual({
      status: 400,
      body: { code: 'bad_request', message: 'An FSSAI number has 14 digits and starts with 1 or 2' },
    });
  });
});

describe('handleSlugCheck', () => {
  it('normalises and reports reserved names', async () => {
    const { deps } = fakeDeps();
    expect(await handleSlugCheck(deps, 'Admin')).toEqual({
      status: 200,
      body: { slug: 'admin', available: false, problem: 'reserved' },
    });
  });
  it('reports taken and free names', async () => {
    const { deps } = fakeDeps(['taken-shop']);
    expect((await handleSlugCheck(deps, 'Taken Shop')).body).toEqual({ slug: 'taken-shop', available: false, problem: 'taken' });
    expect((await handleSlugCheck(deps, 'free-shop')).body).toEqual({ slug: 'free-shop', available: true, problem: null });
  });
});

function stubFetch() {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.startsWith('/api/signup/slug')) {
      const slug = new URL(url, 'http://x').searchParams.get('slug') ?? '';
      return new Response(JSON.stringify({ slug, available: true, problem: null }));
    }
    if (url === '/api/signup' && init?.method === 'POST') {
      const body = JSON.parse(String(init.body));
      return new Response(JSON.stringify({ slug: body.slug }), { status: 201 });
    }
    if (url.endsWith('/fssai') && init?.method === 'POST') {
      // The check service matched the number at once.
      const body = JSON.parse(String(init.body));
      const check = { fssaiNumber: body.fssaiNumber, status: 'approved', hasCertificate: false, nameOnRecord: 'Amma', checkedAt: '2026-12-23T06:00:00Z', submittedAt: '2026-12-23T06:00:00Z' };
      return new Response(JSON.stringify({ check }));
    }
    return new Response('{}', { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const next = () => fireEvent.click(screen.getByRole('button', { name: 'Next' }));

describe('SignupWizard', () => {
  it('walks six screens, shows the price and finishes once', async () => {
    const fetchMock = stubFetch();
    render(<SignupWizard />);

    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
    type(/shop name/i, 'Amma Cakes');
    expect((screen.getByLabelText(/your link/i) as HTMLInputElement).value).toBe('amma-cakes');
    await waitFor(() => expect(screen.getByText(/is free/i)).toBeTruthy(), { timeout: 2000 });
    await waitFor(() => expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(false));
    next();

    type(/whatsapp number/i, '98470 12345');
    type(/upi id/i, 'placeholder.baker@upi');
    next();

    type(/fssai number/i, '21234567890123');
    // A typed number needs the baker's OK for the record check.
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: /may check this number/i }));
    next();

    // Rules come with sensible defaults.
    type(/your area/i, 'Kakkanad');
    next();

    type(/item name/i, 'Plum Cake');
    type(/price/i, '650');
    next();

    // Choose a look: Verbena Linen is picked to start with.
    expect((screen.getByRole('radio', { name: /Verbena Linen/ }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: /Porcelain Bleu/ }));
    next();

    const steps = within(screen.getByTestId('signup-steps'));
    expect(steps.getByText('₹650')).toBeTruthy();
    expect(steps.getByText('Porcelain Bleu')).toBeTruthy();
    const finish = screen.getByRole('button', { name: 'Finish' });
    await act(async () => {
      fireEvent.click(finish);
      fireEvent.click(finish);
    });
    // The shop is made: the celebration shows the link and the way into the kitchen.
    await waitFor(() => expect(screen.getByText('Your shop is live!')).toBeTruthy());
    expect(screen.getByRole('link', { name: 'Go to my kitchen' }).getAttribute('href')).toBe('/s/amma-cakes/kitchen?welcome=1');
    expect(screen.getByRole('link', { name: /open my shop/i }).getAttribute('href')).toBe('/s/amma-cakes');
    expect(screen.getByRole('link', { name: /share on whatsapp/i }).getAttribute('href')).toMatch(/^https:\/\/wa\.me\/\?text=.*amma-cakes/);
    const posts = fetchMock.mock.calls.filter(([url]) => url === '/api/signup');
    expect(posts).toHaveLength(1);
    const body = JSON.parse(String(posts[0][1]?.body));
    expect(body).toMatchObject({ shopName: 'Amma Cakes', slug: 'amma-cakes', themePreset: 'porcelain', products: [{ name: 'Plum Cake', pricePaise: 65000 }] });
    // The number went for the record check once the shop existed, with the baker's consent.
    const checks = fetchMock.mock.calls.filter(([url]) => url === '/api/shops/amma-cakes/fssai');
    expect(checks).toHaveLength(1);
    expect(JSON.parse(String(checks[0][1]?.body))).toEqual({ fssaiNumber: '21234567890123', consent: true });
  });

  it('lets a baker skip FSSAI: the shop is set up, but with no link to share until it is checked', async () => {
    const fetchMock = stubFetch();
    render(<SignupWizard />);
    type(/shop name/i, 'Amma Cakes');
    await waitFor(() => expect(screen.getByText(/is free/i)).toBeTruthy(), { timeout: 2000 });
    await waitFor(() => expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(false));
    next();
    type(/whatsapp number/i, '98470 12345');
    type(/upi id/i, 'placeholder.baker@upi');
    next();

    fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }));
    type(/your area/i, 'Kakkanad');
    next();
    type(/item name/i, 'Plum Cake');
    type(/price/i, '650');
    next();
    next();

    expect(within(screen.getByTestId('signup-steps')).getByText(/Not added yet/)).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    });
    await waitFor(() => expect(screen.getByText('Your shop is set up!')).toBeTruthy());
    expect(screen.getByTestId('not-live-yet').textContent).toMatch(/Only you can see it/);
    expect(screen.getByRole('link', { name: /preview my shop/i }).getAttribute('href')).toBe('/s/amma-cakes');
    expect(screen.queryByRole('link', { name: /share on whatsapp/i })).toBeNull();
    expect(screen.queryByText('Your shop is live!')).toBeNull();
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/fssai'))).toBe(false);
    const body = JSON.parse(String(fetchMock.mock.calls.find(([url]) => url === '/api/signup')?.[1]?.body));
    expect(body.fssai).toBe('');
  });

  it('a trailing space in the shop name does not leave the link stuck on checking', async () => {
    stubFetch();
    render(<SignupWizard />);
    type(/shop name/i, 'Amma Cakes');
    await waitFor(() => expect(screen.getByText(/is free/i)).toBeTruthy(), { timeout: 2000 });
    type(/shop name/i, 'Amma Cakes ');
    expect(screen.getByText(/is free/i)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('keeps Next disabled for a reserved link', async () => {
    stubFetch();
    render(<SignupWizard />);
    type(/shop name/i, 'My Shop');
    type(/your link/i, 'admin');
    expect(screen.getByText('That name is reserved. Try another.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('defaults operating hours in wizard state, validates them on RulesStep, and submits them', async () => {
    const defaults = initialWizardState();
    expect(defaults).toMatchObject({
      openTime: '10:00',
      closeTime: '21:00',
      sameDayCutoff: '18:00',
    });

    const readyStep3 = { ...defaults, area: 'Kakkanad' };
    expect(stepProblem(3, readyStep3)).toBeNull();
    expect(stepProblem(3, { ...readyStep3, openTime: '21:00', closeTime: '10:00' })).toMatch(/closing time/i);
    expect(stepProblem(3, { ...readyStep3, closeTime: '19:00', sameDayCutoff: '20:00' })).toMatch(/cut-off/i);
    expect(
      toSignupInput({
        ...sampleWizardState(),
        openTime: '21:00',
        closeTime: '10:00',
      }),
    ).toEqual({
      error: expect.stringMatching(/closing time/i),
    });

    const built = buildShopFromSignup({
      ...validSignup,
      openTime: '10:00',
      closeTime: '21:00',
      sameDayCutoff: '18:00',
      closedDays: [1],
      products: [{ ...validSignup.products[0], allowInBox: true }],
    });
    expect(built.config.openTime).toBe('10:00');
    expect(built.config.closeTime).toBe('21:00');
    expect(built.config.hours).toBe('Tue–Sun, 10:00 AM – 9:00 PM (Mon closed)');
    expect(built.products[0].allowInBox).toBe(true);

    const fetchMock = stubFetch();
    render(<SignupWizard />);
    type(/shop name/i, 'Amma Cakes');
    await waitFor(() => expect(screen.getByText(/is free/i)).toBeTruthy(), { timeout: 2000 });
    next();
    type(/whatsapp number/i, '98470 12345');
    type(/upi id/i, 'placeholder.baker@upi');
    next();
    type(/fssai number/i, '21234567890123');
    fireEvent.click(screen.getByRole('checkbox', { name: /may check this number/i }));
    next();

    // Screen 4: RulesStep
    type(/your area/i, 'Kakkanad');
    expect(
      screen.getByText(
        'Pickups and deliveries run until closing time. Orders placed after the cut-off schedule for tomorrow or later.',
      ),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Opens at'), { target: { value: '09:30' } });
    fireEvent.change(screen.getByLabelText('Closes at'), { target: { value: '20:30' } });
    fireEvent.change(screen.getByLabelText('Same-day order cut-off'), { target: { value: '17:30' } });
    next();

    type(/item name/i, 'Plum Cake');
    type(/price/i, '650');
    next();
    next();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    });
    await waitFor(() => expect(screen.getByText('Your shop is live!')).toBeTruthy());
    const post = fetchMock.mock.calls.find(([url]) => url === '/api/signup');
    const body = JSON.parse(String(post?.[1]?.body));
    expect(body).toMatchObject({
      openTime: '09:30',
      closeTime: '20:30',
      sameDayCutoff: '17:30',
    });
  });
});

// @vitest-environment jsdom
// The order-book landing page (17 Dec 2026): one promise, a working link claim, the real order page,
// the kitchen board, the twelve designs, and sign-up filled in from the claim.
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { THEME_IDS } from '@/lib/themes';
import { initialWizardState, withClaimedShop } from '@/components/signup/wizard-state';

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt, sizes: _s, ...rest }: { src: { src: string } | string; alt: string; sizes?: string }) => (
    <img src={typeof src === 'string' ? src : src.src} alt={alt} {...rest} />
  ),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

async function renderPage() {
  const { default: PlatformPage } = await import('@/app/(platform)/page');
  return render(<PlatformPage />);
}

describe('order-book landing page', () => {
  it('leads with one promise for home bakers and a link claim that opens sign-up', async () => {
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('The order book for home bakers.');
    const forms = document.querySelectorAll('form[action="/signup"]');
    expect(forms.length).toBe(2);
    for (const form of forms) {
      expect(form.getAttribute('method')).toBe('get');
      expect(form.querySelector('input[name="shop"]')).toBeTruthy();
    }
    for (const link of screen.getAllByRole('link', { name: 'Start free' })) expect(link.getAttribute('href')).toBe('/signup');
  });

  it('prints the typed shop name on the slip and shows the link it gets', async () => {
    await renderPage();
    const [input] = screen.getAllByLabelText('Your shop’s name');
    fireEvent.change(input, { target: { value: "Amma's Kitchen" } });
    const slip = screen.getByRole('figure', { name: /new order slip for Amma's Kitchen/ });
    expect(within(slip).getByText("Amma's Kitchen")).toBeTruthy();
    expect(within(slip).getByText(/Chocolate truffle cake, 1 kg · eggless/)).toBeTruthy();
    expect(within(slip).getByText('₹1,650 · advance ₹825')).toBeTruthy();
    expect(screen.getAllByText(/ammas-kitchen\.thehomelybaker\.com/).length).toBeGreaterThan(0);
  });

  it('explains a link name it cannot use', async () => {
    await renderPage();
    const [input] = screen.getAllByLabelText('Your shop’s name');
    fireEvent.change(input, { target: { value: 'ab' } });
    expect(screen.getByText('Use at least 3 letters or numbers.')).toBeTruthy();
  });

  it('shows the real order page on a phone and the sample link only in demo mode', async () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'demo');
    await renderPage();
    expect(screen.getByRole('img', { name: /order page on a phone/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'See a sample order page' }).getAttribute('href')).toBe(
      '/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake',
    );
    cleanup();
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'live');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://localhost');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test');
    await renderPage();
    expect(screen.queryByRole('link', { name: 'See a sample order page' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Open the sample order page' })).toBeNull();
  });

  it('draws the kitchen board and all twelve shop designs from the real design list', async () => {
    await renderPage();
    expect(screen.getByRole('img', { name: /kitchen board/ }).textContent).toMatch(/Today.*Tomorrow.*Sunday/);
    const designs = document.querySelectorAll('#designs li');
    expect(designs.length).toBe(THEME_IDS.length);
    expect(screen.getByRole('link', { name: 'See every design up close' }).getAttribute('href')).toBe('/themes');
  });

  it('keeps the three steps in order and the questions open in place', async () => {
    await renderPage();
    const steps = screen.getByRole('heading', { name: 'Open your order book in three steps.' }).parentElement!.querySelector('ol')!;
    expect(steps.querySelectorAll('li').length).toBe(3);
    expect(document.querySelectorAll('details').length).toBe(5);
  });

  it('speaks to every home baker, never claims a paid advance, and shows no prices', async () => {
    const { container } = await renderPage();
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/Kerala/);
    expect(text).not.toMatch(/Paid by UPI/);
    expect(text).not.toMatch(/₹\s?(499|999)\b/);
  });

  it('formats money through formatInr and keeps every movement behind the reduced-motion preference', () => {
    expect(readFileSync('components/orderbook/OrderSlip.tsx', 'utf8')).toContain('formatInr(SAMPLE_ORDER.totalPaise)');
    const css = readFileSync('app/(platform)/order-book.css', 'utf8');
    const [still, moving] = css.split('@media (prefers-reduced-motion: no-preference)');
    expect(moving).toMatch(/animation: ob-rise/);
    expect(still).not.toMatch(/animation:/);
  });
});

describe('sign-up after claiming a link', () => {
  it('fills in the shop name and its link, and leaves an empty claim alone', () => {
    const state = withClaimedShop(initialWizardState(), "  Amma's Kitchen ");
    expect(state.shopName).toBe("Amma's Kitchen");
    expect(state.slug).toBe('ammas-kitchen');
    expect(state.slugStatus).toBe('checking');
    expect(withClaimedShop(initialWizardState(), '')).toEqual(initialWizardState());
    expect(withClaimedShop(initialWizardState(), undefined)).toEqual(initialWizardState());
  });

  it('keeps the claimed name when the sign-up page sends the baker to log in first', () => {
    const page = readFileSync('app/(platform)/signup/page.tsx', 'utf8');
    expect(page).toContain('`/signup?shop=${encodeURIComponent(claimedShop)}`');
    expect(page).toContain('<LiveGoogleButton next={nextHref} />');
  });
});

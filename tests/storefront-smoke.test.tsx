// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { resolveThemeTokens } from '@/lib/themes';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { copy as eroorCopy } from '@/tenants/eroor-demo/copy';
import { middleware } from '@/middleware';
import ShopLayout from '@/app/s/[slug]/layout';
import ShopSiteLayout from '@/app/s/[slug]/(site)/layout';
import StorefrontPage from '@/app/s/[slug]/(site)/page';
import { DealsAndApps } from '@/components/site/DealsAndApps';

const mockNotFound = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});

vi.mock('next/navigation', () => ({
  notFound: () => mockNotFound(),
  usePathname: () => '/s/eroor-demo',
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe('Storefront & multi-shop routing (eroor-demo)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockNotFound.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('redirects ?shop=<slug> to /s/<slug> and leaves /s/[slug] untouched in middleware', async () => {
    const queryReq = new NextRequest('https://example.com/?shop=eroor-demo');
    const queryRes = await middleware(queryReq);
    expect(queryRes.status).toBe(307);
    expect(queryRes.headers.get('location')).toBe('https://example.com/s/eroor-demo');

    // Sign-up keeps the shop name typed on the landing page instead of jumping to a shop.
    const claimRes = await middleware(new NextRequest('https://example.com/signup?shop=amma-cakes'));
    expect(claimRes.headers.get('location')).toBeNull();

    const directReq = new NextRequest('https://example.com/s/eroor-demo/menu');
    const directRes = await middleware(directReq);
    expect(directRes.headers.get('location')).toBeNull();
  });

  it('injects theme CSS custom properties and calls notFound() for unknown slugs', async () => {
    await expect(
      ShopLayout({
        params: Promise.resolve({ slug: 'missing-shop' }),
        children: <div>child</div>,
      }),
    ).rejects.toThrow('NEXT_NOT_FOUND');

    const layoutTree = await ShopLayout({
      params: Promise.resolve({ slug: 'eroor-demo' }),
      children: <div data-testid="inner-child">Hello</div>,
    });
    const { container } = render(layoutTree);
    const wrapper = container.querySelector('[data-shop-slug="eroor-demo"]') as HTMLElement | null;
    expect(wrapper).not.toBeNull();

    const tokens = resolveThemeTokens(eroorConfig);
    expect(wrapper?.style.getPropertyValue('--c-primary')).toBe(tokens.primary);
    expect(wrapper?.style.getPropertyValue('--c-ink')).toBe(tokens.ink);
    expect(wrapper?.style.getPropertyValue('--c-cream')).toBe(tokens.cream);
    expect(wrapper?.style.getPropertyValue('--c-butter')).toBe(tokens.butter);
    expect(wrapper?.style.getPropertyValue('--c-accent')).toBe(tokens.accent);
    expect(wrapper?.style.getPropertyValue('--c-success')).toBe(tokens.success);
  });

  it('renders config-driven branding, occasion links, ShapePlaceholders, and FSSAI footer', async () => {
    const pageTree = await StorefrontPage({
      params: Promise.resolve({ slug: 'eroor-demo' }),
    });
    const siteTree = await ShopSiteLayout({
      params: Promise.resolve({ slug: 'eroor-demo' }),
      children: pageTree,
    });
    const fullTree = await ShopLayout({
      params: Promise.resolve({ slug: 'eroor-demo' }),
      children: siteTree,
    });

    const { container } = render(fullTree);

    expect(screen.getAllByText(eroorConfig.name).length).toBeGreaterThanOrEqual(1);
    expect(container.textContent).toContain(eroorConfig.fssai);

    const customLinks = Array.from(container.querySelectorAll('a')).filter(
      (a) => a.getAttribute('href') === '/s/eroor-demo/custom',
    );
    expect(customLinks.length).toBeGreaterThanOrEqual(1);

    for (const occasion of eroorConfig.occasions) {
      const occasionLink = container.querySelector(
        `a[href="/s/eroor-demo/menu?occasion=${occasion.id}"]`,
      );
      expect(occasionLink).not.toBeNull();
    }

    const cutoutImgs = container.querySelectorAll('img[src*="/tenants/eroor-demo/images/"]');
    expect(cutoutImgs.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Pick your box size')).toBeTruthy();
    expect(screen.getByText('From a tap on your phone to a box at your door.')).toBeTruthy();
  });

  it('renders candy-demo tenant with candy theme and placeholder demo details', async () => {
    const pageTree = await StorefrontPage({
      params: Promise.resolve({ slug: 'candy-demo' }),
    });
    const siteTree = await ShopSiteLayout({
      params: Promise.resolve({ slug: 'candy-demo' }),
      children: pageTree,
    });
    const fullTree = await ShopLayout({
      params: Promise.resolve({ slug: 'candy-demo' }),
      children: siteTree,
    });

    const { container } = render(fullTree);
    const wrapper = container.querySelector('[data-shop-slug="candy-demo"]') as HTMLElement | null;
    expect(wrapper?.style.getPropertyValue('--c-primary')).toBe('#F4DCE2');
    expect(wrapper?.style.getPropertyValue('--c-cream')).toBe('#FAF3E8');
    expect(wrapper?.style.getPropertyValue('--c-ink')).toBe('#3B2118');
    expect(container.querySelectorAll('img[src*="/tenants/candy-demo/"]').length).toBe(0);
    expect(container.textContent).toContain('Demo Plot 7, Near Eroor South Junction');
  });

  it('shows the paused banner when shop takingOrders setting is false', async () => {
    window.localStorage.setItem(
      'settings:eroor-demo',
      JSON.stringify({ shopSlug: 'eroor-demo', takingOrders: false }),
    );

    const siteTree = await ShopSiteLayout({
      params: Promise.resolve({ slug: 'eroor-demo' }),
      children: <div>Storefront body</div>,
    });

    render(siteTree);

    await waitFor(() => {
      expect(screen.getByText(eroorCopy.pausedBanner)).toBeTruthy();
    });
  });

  it('renders DealsAndApps area badge dynamically from shop.area without hard-coded Kochi', () => {
    const customShop = { ...eroorConfig, area: 'Thrissur', deals: [] };
    const { container } = render(<DealsAndApps shop={customShop} copy={eroorCopy} />);

    expect(screen.getByText('Thrissur pickup & scheduled delivery')).toBeTruthy();
    expect(container.textContent).not.toContain('Kochi');
  });
});

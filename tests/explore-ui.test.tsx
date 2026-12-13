// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { buildMarketplaceSummary } from '@/lib/marketplace';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { copy as eroorCopy } from '@/tenants/eroor-demo/copy';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';
import { LandingNav } from '@/components/landing/LandingNav';
import { FinalCta } from '@/components/landing/FinalCta';
import { Footer } from '@/components/site/Footer';
import { ExploreClient } from '@/components/explore/ExploreClient';
import { BRAND_NAME } from '@/lib/brand';

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
});

const morningIst = new Date('2026-12-15T04:00:00Z'); // Tue 09:30 IST
const eroorShop = buildMarketplaceSummary({
  config: eroorConfig,
  products: eroorProducts,
  takingOrders: true,
  now: morningIst,
})!;

const kakkanadShop = buildMarketplaceSummary({
  config: {
    ...eroorConfig,
    id: 'shop-kakkanad',
    slug: 'kakkanad-hearth',
    name: 'Kakkanad Hearth Studio',
    monogram: 'KH',
    area: 'Kakkanad',
    closedDays: [2], // closed Tuesday -> not open today
    occasions: [{ id: 'birthday', label: 'Birthday' }],
  },
  products: eroorProducts.filter((p) => p.eggless && p.orderStyle !== 'enquiry'),
  takingOrders: true,
  now: morningIst,
})!;

describe('ExploreClient', () => {
  it('renders baker cards with starting prices, dish previews, and storefront links', () => {
    render(<ExploreClient shops={[eroorShop, kakkanadShop]} />);

    expect(screen.getByText(eroorShop.name)).toBeTruthy();
    expect(screen.getByText(kakkanadShop.name)).toBeTruthy();
    expect(screen.getByText('From ₹130')).toBeTruthy();
    expect(screen.getByText('Earliest slot: Today')).toBeTruthy();

    const menuLinks = screen.getAllByRole('link', { name: /view menu/i });
    expect(menuLinks.some((el) => el.getAttribute('href') === '/s/eroor-demo/menu')).toBe(true);
    const customLinks = screen.getAllByRole('link', { name: /custom cake/i });
    expect(customLinks.some((el) => el.getAttribute('href') === '/s/eroor-demo/custom')).toBe(true);
  });

  it('filters by locality, quick rail, search query, and resets empty state', () => {
    render(<ExploreClient shops={[eroorShop, kakkanadShop]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Kakkanad' }));
    expect(screen.queryByText(eroorShop.name)).toBeNull();
    expect(screen.getByText(kakkanadShop.name)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'All Kochi' }));
    expect(screen.getByText(eroorShop.name)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /open today/i }));
    expect(screen.getByText(eroorShop.name)).toBeTruthy();
    expect(screen.queryByText(kakkanadShop.name)).toBeNull();

    fireEvent.change(screen.getByPlaceholderText(/search cakes, flavours, or bakers/i), {
      target: { value: 'nonexistent-pastry-xyz' },
    });
    expect(screen.getByText(/no kitchens match these filters/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(screen.getByText(eroorShop.name)).toBeTruthy();
    expect(screen.getByText(kakkanadShop.name)).toBeTruthy();
  });
});

describe('cross-discovery navigation links', () => {
  it('links to /explore from LandingNav, FinalCta, and storefront Footer', () => {
    render(
      <>
        <LandingNav />
        <FinalCta />
        <Footer shop={eroorConfig} copy={eroorCopy} />
      </>,
    );

    const findLinks = screen.getAllByRole('link', { name: /find a baker/i });
    expect(findLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of findLinks) expect(link.getAttribute('href')).toBe('/explore');

    const footerDiscover = screen.getByRole('link', { name: new RegExp(`discover more bakers on ${BRAND_NAME}`, 'i') });
    expect(footerDiscover.getAttribute('href')).toBe('/explore');
  });
});

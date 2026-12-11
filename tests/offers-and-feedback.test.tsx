// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { buildGoogleReviewUrl, filterHeroActiveOffers, getInstagramUrl } from '@/lib/google-reviews';
import { getOrderRepository } from '@/lib/repo';
import { OrderFeedbackInputSchema, ShopOfferInputSchema } from '@/lib/schemas';
import { config as candyConfig } from '@/tenants/candy-demo/config';
import { products as candyProducts } from '@/tenants/candy-demo/products';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { OrderStatusClient } from '@/components/order/OrderStatusClient';
import { HeroOffersMarquee } from '@/components/site/HeroOffersMarquee';

vi.mock('next/navigation', () => ({
  usePathname: () => '/s/candy-demo',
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

describe('Admin Offers Studio, Hero Marquee, and Google Review Feedback Bridge', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('validates offer/feedback schemas and builds Google Place ID & Instagram URLs', () => {
    expect(
      ShopOfferInputSchema.safeParse({
        title: 'Fresh Batch Cinnamon Rolls till 4 PM',
        badge: 'fresh-batch',
        ctaLabel: 'Order',
        targetPath: 'menu',
        active: true,
        showInHero: true,
      }).success,
    ).toBe(true);

    expect(
      ShopOfferInputSchema.safeParse({
        title: 'External URL blocked',
        badge: 'promo',
        ctaLabel: 'Go',
        targetPath: 'https://evil.example.com',
        active: true,
        showInHero: true,
      }).success,
    ).toBe(false);

    expect(
      OrderFeedbackInputSchema.safeParse({
        orderId: 'o-1',
        orderCode: 'CD-1001',
        customerName: 'Meera',
        rating: 6,
        tags: [],
        comment: 'Great!',
      }).success,
    ).toBe(false);

    expect(
      buildGoogleReviewUrl({ ...candyConfig, googlePlaceId: 'ChIJ_EROOR_TEST_123' }),
    ).toBe('https://search.google.com/local/writereview?placeid=ChIJ_EROOR_TEST_123');
    expect(buildGoogleReviewUrl(candyConfig)).toBe(candyConfig.googleReviewUrl);
    expect(getInstagramUrl(candyConfig)).toBe('https://www.instagram.com/candycrumb.demo/');
  });

  it('creates/toggles offers in KitchenShell and reflects changes live in HeroOffersMarquee', async () => {
    const { rerender } = render(
      <>
        <HeroOffersMarquee shop={candyConfig} />
        <KitchenShell shop={candyConfig} products={candyProducts} />
      </>,
    );

    // Seeded default offer renders in HeroOffersMarquee immediately
    expect(screen.getAllByText(/Warm Blueberry Cinnamon Rolls fresh out till 4 PM/i).length).toBeGreaterThanOrEqual(1);

    // Open Offers tab in KitchenShell (under "Shop") and publish a brand-new offer
    fireEvent.click(screen.getByRole('tab', { name: 'Shop' }));
    fireEvent.click(screen.getByRole('button', { name: /Offers/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Marquee Headline/i)).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText(/Marquee Headline/i), {
      target: { value: 'Free Espresso with Box of 6 in Eroor' },
    });
    fireEvent.change(screen.getByLabelText(/Optional Promo Tag/i), {
      target: { value: 'FREECOFFEE' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Publish Offer/i }));

    await waitFor(() => {
      const marquee = screen.getByTestId('hero-offers-marquee');
      expect(marquee.textContent).toContain('Free Espresso with Box of 6 in Eroor');
      expect(marquee.textContent).toContain('FREECOFFEE');
    });

    // Pause newly created offer -> removed from HeroOffersMarquee cleanly
    fireEvent.click(
      screen.getByRole('button', { name: /Pause Free Espresso with Box of 6 in Eroor/i }),
    );
    await waitFor(() => {
      const marquee = screen.getByTestId('hero-offers-marquee');
      expect(marquee.textContent).not.toContain('Free Espresso with Box of 6 in Eroor');
    });

    // Expired offers filter cleanly
    const activeFiltered = filterHeroActiveOffers(
      [
        {
          id: 'exp-1',
          shopSlug: candyConfig.slug,
          title: 'Yesterday batch',
          badge: 'limited',
          ctaLabel: 'Go',
          targetPath: 'menu',
          active: true,
          showInHero: true,
          expiresAt: '2026-12-04',
          createdAt: '2026-12-03T10:00:00Z',
        },
      ],
      '2026-12-05',
    );
    expect(activeFiltered).toHaveLength(0);

    rerender(<HeroOffersMarquee shop={candyConfig} />);
  });

  it('captures post-purchase feedback, hands off to Google Review, and surfaces ratings in Kitchen Feedback tab', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextSpy },
      configurable: true,
    });

    const repo = getOrderRepository();
    const order = await repo.createOrder(candyConfig.slug, {
      customerName: 'Divya Menon',
      whatsapp: '9847001122',
      method: 'pickup',
      fulfilDate: '2026-12-10',
      slotId: candyConfig.slots[0].id,
      lines: [
        {
          type: 'simple',
          productId: 'blueberry-cinnamon-roll',
          qty: 1,
          pricePaise: 36000,
        },
      ],
    });

    render(<OrderStatusClient shop={candyConfig} products={candyProducts} code={order.code} />);

    // Option A: expandable early prompt available on /order/[code]
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Rate this order/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Rate this order/i }));

    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fresh & warm' }));
    fireEvent.change(screen.getByLabelText(/A quick note for the kitchen/i), {
      target: { value: 'Blueberry cinnamon rolls were heavenly!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send feedback/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Copy note & post on Google/i })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Copy note & post on Google/i }));
    // Opened inside the tap itself, so phone pop-up blockers allow it.
    expect(openSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(writeTextSpy).toHaveBeenCalledWith('Blueberry cinnamon rolls were heavenly!');
      expect(openSpy).toHaveBeenCalledWith(
        candyConfig.googleReviewUrl,
        '_blank',
        'noopener,noreferrer',
      );
    });

    // Verify feedback appears inside KitchenShell Feedback tab
    cleanup();
    render(<KitchenShell shop={candyConfig} products={candyProducts} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Business' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Feedback \(1\)/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Feedback/i }));

    const feedbackView = await screen.findByTestId('feedback-list-view');
    expect(within(feedbackView).getByText('Divya Menon')).toBeTruthy();
    expect(within(feedbackView).getByText(/Blueberry cinnamon rolls were heavenly!/i)).toBeTruthy();
    expect(within(feedbackView).getByText('Opened Google')).toBeTruthy();
  });
});

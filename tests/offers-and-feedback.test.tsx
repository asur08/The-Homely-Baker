// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { buildGoogleReviewUrl, filterHeroActiveOffers, getInstagramUrl } from '@/lib/google-reviews';
import { getOrderRepository } from '@/lib/repo';
import { OrderFeedbackInputSchema, ShopOfferInputSchema } from '@/lib/schemas';
import { config as beurreConfig } from '@/tenants/beurre-de-vanille/config';
import { products as beurreProducts } from '@/tenants/beurre-de-vanille/products';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { OrderStatusClient } from '@/components/order/OrderStatusClient';
import { HeroOffersMarquee } from '@/components/site/HeroOffersMarquee';

vi.mock('next/navigation', () => ({
  usePathname: () => '/s/beurre-de-vanille',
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
        orderCode: 'BV-1001',
        customerName: 'Meera',
        rating: 6,
        tags: [],
        comment: 'Great!',
      }).success,
    ).toBe(false);

    expect(
      buildGoogleReviewUrl({ ...beurreConfig, googlePlaceId: 'ChIJ_EROOR_TEST_123' }),
    ).toBe('https://search.google.com/local/writereview?placeid=ChIJ_EROOR_TEST_123');
    expect(buildGoogleReviewUrl(beurreConfig)).toBe(beurreConfig.googleReviewUrl);
    expect(getInstagramUrl(beurreConfig)).toBe('https://www.instagram.com/beurredevanille/?hl=en');
  });

  it('creates/toggles offers in KitchenShell and reflects changes live in HeroOffersMarquee', async () => {
    const { rerender } = render(
      <>
        <HeroOffersMarquee shop={beurreConfig} />
        <KitchenShell shop={beurreConfig} products={beurreProducts} />
      </>,
    );

    // Seeded default offer renders in HeroOffersMarquee immediately
    expect(screen.getAllByText(/Warm Blueberry Cinnamon Rolls fresh out till 4 PM/i).length).toBeGreaterThanOrEqual(1);

    // Open Offers tab in KitchenShell and publish a brand-new offer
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
          shopSlug: beurreConfig.slug,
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

    rerender(<HeroOffersMarquee shop={beurreConfig} />);
  });

  it('captures post-purchase feedback, hands off to Google Review, and surfaces ratings in Kitchen Feedback tab', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextSpy },
      configurable: true,
    });

    const repo = getOrderRepository();
    const order = await repo.createOrder(beurreConfig.slug, {
      customerName: 'Divya Menon',
      whatsapp: '9847001122',
      method: 'pickup',
      fulfilDate: '2026-12-10',
      slotId: beurreConfig.slots[0].id,
      lines: [
        {
          type: 'simple',
          productId: 'blueberry-cinnamon-roll',
          qty: 1,
          pricePaise: 36000,
        },
      ],
    });

    render(<OrderStatusClient shop={beurreConfig} products={beurreProducts} code={order.code} />);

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
    await waitFor(() => {
      expect(writeTextSpy).toHaveBeenCalledWith('Blueberry cinnamon rolls were heavenly!');
      expect(openSpy).toHaveBeenCalledWith(
        beurreConfig.googleReviewUrl,
        '_blank',
        'noopener,noreferrer',
      );
    });

    // Verify feedback appears inside KitchenShell Feedback tab
    cleanup();
    render(<KitchenShell shop={beurreConfig} products={beurreProducts} />);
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

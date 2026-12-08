// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PRELOADER_TIMING, shouldShowPreloader } from '@/components/site/Preloader';
import { HeroOffersMarquee } from '@/components/site/HeroOffersMarquee';
import { Hero } from '@/components/site/Hero';
import { SprinkleBurst } from '@/components/ui/SprinkleBurst';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { OrderProgress } from '@/components/order/OrderProgress';
import { config } from '@/tenants/your-bakery/config';
import { copy } from '@/tenants/your-bakery/copy';
import { products } from '@/tenants/your-bakery/products';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/s/your-bakery',
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('motion polish', () => {
  it('shows the preloader only on the shop home page, and keeps it short', () => {
    expect(shouldShowPreloader('/s/your-bakery', 'your-bakery')).toBe(true);
    expect(shouldShowPreloader('/s/your-bakery/', 'your-bakery')).toBe(true);
    expect(shouldShowPreloader('/s/your-bakery/menu', 'your-bakery')).toBe(false);
    expect(shouldShowPreloader('/s/your-bakery/order/YB-ABCD', 'your-bakery')).toBe(false);
    expect(shouldShowPreloader(null, 'your-bakery')).toBe(false);
    expect(PRELOADER_TIMING.maxMs).toBeLessThanOrEqual(1200);
    expect(PRELOADER_TIMING.minMs).toBeLessThan(PRELOADER_TIMING.maxMs);
  });

  it('draws warm sprinkles in the hero instead of grey specks', () => {
    const { container } = render(
      <Hero shop={config} copy={copy} featuredProducts={products.slice(0, 3)} />,
    );
    const sprinkles = container.querySelectorAll('[data-hero-sprinkle]');
    expect(sprinkles.length).toBeGreaterThanOrEqual(5);
    sprinkles.forEach((el) => expect(el.className).not.toMatch(/bg-ink\/2/));
  });

  it('repeats offers an even number of times so the marquee loops without a jump', () => {
    render(<HeroOffersMarquee shop={config} />);
    const marquee = screen.getByTestId('hero-offers-marquee');
    const activeHeroOffers = (config.defaultOffers ?? []).filter((o) => o.active && o.showInHero);
    const pills = marquee.querySelectorAll('a');
    expect(pills.length % (activeHeroOffers.length * 2)).toBe(0);
    expect(marquee.querySelector('.animate-marquee-slow')).toBeTruthy();
  });

  it('renders a decorative sprinkle burst', () => {
    render(<SprinkleBurst />);
    const burst = screen.getByTestId('sprinkle-burst');
    expect(burst.getAttribute('aria-hidden')).toBe('true');
    expect(burst.children.length).toBeGreaterThanOrEqual(12);
  });

  it('fades product photos in once they finish loading', () => {
    render(
      <ProductVisual
        name="Pistachio Macaron"
        shape="round"
        bg="#DFEAD8"
        image="/tenants/your-bakery/images/pistachio-macaron.webp"
      />,
    );
    const img = screen.getByAltText('Pistachio Macaron');
    expect(img.className).toContain('opacity-0');
    fireEvent.load(img);
    expect(img.className).toContain('opacity-100');
  });

  it('fills the order progress bar up to the current step', async () => {
    const { rerender } = render(<OrderProgress status="confirmed" />);
    await waitFor(() =>
      expect(screen.getByTestId('order-progress-fill').style.width).toBe('25%'),
    );
    rerender(<OrderProgress status="handed" />);
    await waitFor(() =>
      expect(screen.getByTestId('order-progress-fill').style.width).toBe('100%'),
    );
    expect(screen.getByText('Handed over')).toBeTruthy();
  });
});

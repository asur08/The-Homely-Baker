// @vitest-environment jsdom
// Fixes from the full-app error check (2026-12-10).
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { MenuFilters } from '@/components/menu/MenuFilters';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const createOrder = vi.fn();
vi.mock('@/lib/repo', () => {
  const repo = {
    listOrders: async () => [],
    listEnquiries: async () => [],
    listOffers: async () => [],
    listFeedback: async () => [],
    getSettings: async () => ({ shopSlug: 'eroor-demo', takingOrders: true, chime: true }),
    createOrder: (...args: unknown[]) => createOrder(...args),
    subscribe: () => () => {},
  };
  const empty = { listExpenses: async () => [], listProductCosts: async () => ({}) };
  return {
    getOrderRepository: () => repo,
    getShopAdminRepository: async () => ({ editable: true }),
    getBusinessRepository: async () => empty,
    isPracticeMode: () => process.env.NEXT_PUBLIC_DATA_MODE !== 'live',
    isLiveMode: () => process.env.NEXT_PUBLIC_DATA_MODE === 'live',
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('kitchen practice buttons', () => {
  it('are hidden for a real (live) shop, so a baker never adds fake orders to their books', async () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'live');
    render(<KitchenShell shop={config} products={products} />);
    await waitFor(() => expect(screen.getAllByText(config.name).length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: /Simulate order/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Simulate enquiry/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Quick demo order/i })).toBeNull();
    expect(screen.queryByText(/Simulate/i)).toBeNull();
  });

  it('stay in the demo so visitors can try the kitchen', async () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'demo');
    render(<KitchenShell shop={config} products={products} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /Simulate order/i })).toBeTruthy());
  });
});

describe('menu filters', () => {
  it('are a group of toggle buttons that say which one is on (no half-built tab list)', () => {
    render(
      <MenuFilters
        categories={[{ id: 'cakes', label: 'Cakes' }]}
        occasions={[]}
        activeCategory="cakes"
        activeOccasion="all"
        egglessOnly={false}
        vegOnly={false}
        sameDayOnly={false}
        onCategoryChange={() => {}}
        onOccasionChange={() => {}}
        onToggleEggless={() => {}}
        onToggleVeg={() => {}}
        onToggleSameDay={() => {}}
      />,
    );
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByRole('group', { name: 'Menu categories' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cakes' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('false');
  });
});

describe('item-coloured panels on dark designs', () => {
  it('no design bakers can pick is dark (Noir Velvet retired 30 Dec 2026)', async () => {
    const { THEME_DESIGNS, THEME_IDS, isDarkDesign } = await import('@/lib/themes');
    expect(THEME_IDS.filter((id) => isDarkDesign(THEME_DESIGNS[id]))).toEqual([]);
  });

  it('dark designs blend item colours into the page so light text stays readable', async () => {
    const { THEME_DESIGNS, productPanelBackground, themeStyle } = await import('@/lib/themes');
    const tint = (id: 'velvet' | 'maison') =>
      (themeStyle(THEME_DESIGNS[id]) as Record<string, string>)['--product-tint'];
    expect(tint('velvet')).toBe('14%');
    expect(tint('maison')).toBe('100%');
    expect(productPanelBackground('#DDE6D5')).toBe(
      'color-mix(in oklab, #DDE6D5 var(--product-tint, 100%), var(--c-cream))',
    );
  });
});

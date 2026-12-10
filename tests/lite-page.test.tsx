// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { isLightPlan } from '@/lib/shop-plan';
import { shopFromRow } from '@/lib/repo/supabase-mappers';
import { DEMO_TENANTS } from '@/lib/repo/demo-shop';
import ShopSiteLayout from '@/app/s/[slug]/(site)/layout';
import StorefrontPage from '@/app/s/[slug]/(site)/page';
import { config } from '@/tenants/eroor-demo/config';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  usePathname: () => '/s/eroor-demo',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const original = DEMO_TENANTS['eroor-demo'].config;
afterEach(() => {
  cleanup();
  DEMO_TENANTS['eroor-demo'].config = original;
});

async function renderStorefront() {
  const params = Promise.resolve({ slug: 'eroor-demo' });
  const page = await StorefrontPage({ params });
  const tree = await ShopSiteLayout({ params, children: page });
  return render(tree);
}

describe('plan', () => {
  it('free and baker shops are light; pro and unset are not', () => {
    expect(isLightPlan({ ...config, plan: 'free' })).toBe(true);
    expect(isLightPlan({ ...config, plan: 'baker' })).toBe(true);
    expect(isLightPlan({ ...config, plan: 'pro' })).toBe(false);
    expect(isLightPlan(config)).toBe(false);
  });

  it('the plan column wins over anything staff wrote into config', () => {
    expect(shopFromRow({ id: 'x', slug: 'eroor-demo', plan: 'free', config: { ...config, plan: 'pro' } }).plan).toBe('free');
    expect(shopFromRow({ id: 'x', slug: 'eroor-demo', config: { ...config, plan: 'pro' } }).plan).toBeUndefined();
  });
});

describe('light order page', () => {
  it('a free shop gets the light shell with the menu on the first screen', async () => {
    DEMO_TENANTS['eroor-demo'].config = { ...original, plan: 'free' };
    const { container } = await renderStorefront();
    expect(container.querySelector('[data-testid="lite-home"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="product-grid"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="lite-shell"]')).not.toBeNull();
    expect(screen.queryByText('Pick your box size')).toBeNull();
  });

  it('a pro shop keeps the full storefront', async () => {
    const { container } = await renderStorefront();
    expect(container.querySelector('[data-testid="lite-home"]')).toBeNull();
    expect(container.querySelector('[data-testid="lite-shell"]')).toBeNull();
    expect(screen.getByText('Pick your box size')).toBeTruthy();
  });
});

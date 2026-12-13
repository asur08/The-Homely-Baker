// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ShopSiteLayout from '@/app/s/[slug]/(site)/layout';
import ShopHomePage from '@/app/s/[slug]/(site)/page';
import { resolveHostRoute } from '@/lib/host-routing';
import { DEMO_TENANTS } from '@/lib/repo/demo-shop';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  usePathname: () => '/s/eroor-demo',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const tenant = DEMO_TENANTS['eroor-demo'];
const original = tenant.config;

afterEach(() => {
  cleanup();
  tenant.config = original;
});

describe('Stage B smoke', () => {
  it('a light shop shows its menu first in English with no language toggle', async () => {
    tenant.config = { ...original, plan: 'free' };
    const params = Promise.resolve({ slug: 'eroor-demo' });
    const page = await ShopHomePage({ params });
    render(await ShopSiteLayout({ params, children: page }));
    expect(screen.getByTestId('lite-home')).toBeTruthy();
    expect(screen.getAllByText('Check out').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'മലയാളം' })).toBeNull();
  });

  it('a personal link is served from the shop pages', () => {
    expect(
      resolveHostRoute({ host: 'eroor-demo.example.com', pathname: '/menu', search: '', rootDomain: 'example.com' }),
    ).toEqual({ kind: 'rewrite', pathname: '/s/eroor-demo/menu' });
  });
});

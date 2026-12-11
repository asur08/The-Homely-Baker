// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import PlatformPage from '@/app/(platform)/page';
import KitchenPage from '@/app/s/[slug]/kitchen/page';

const redirect = vi.fn();
vi.mock('next/navigation', () => ({
  redirect: (to: string) => redirect(to),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(() => cleanup());

describe('Stage A smoke', () => {
  it('the landing page links to sign-up and baker login', () => {
    render(<PlatformPage />);
    expect(screen.getAllByRole('link', { name: 'Start free' })[0].getAttribute('href')).toBe('/signup');
    // One login label everywhere (header and footer).
    for (const link of screen.getAllByRole('link', { name: 'Log in' })) expect(link.getAttribute('href')).toBe('/login');
  });

  it('the demo kitchen opens without login', async () => {
    const element = await KitchenPage({ params: Promise.resolve({ slug: 'eroor-demo' }) });
    expect(element).toBeTruthy();
    expect(redirect).not.toHaveBeenCalled();
  });
});

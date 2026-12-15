// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import PlatformPage from '@/app/(platform)/page';
import KitchenPage from '@/app/s/[slug]/kitchen/page';
import { KitchenShell } from '@/components/kitchen/KitchenShell';

const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});

vi.mock('next/navigation', () => ({
  redirect: (url: string) => redirect(url),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
}));

afterEach(() => {
  cleanup();
  redirect.mockClear();
});

describe('Stage A smoke', () => {
  it('the platform page links to sign-up and baker login', () => {
    render(<PlatformPage />);
    expect(screen.getByRole('link', { name: /start free/i }).getAttribute('href')).toBe('/signup');
    expect(screen.getByRole('link', { name: /baker login/i }).getAttribute('href')).toBe('/login');
  });

  it('the kitchen opens without login in demo mode', async () => {
    expect(process.env.NEXT_PUBLIC_DATA_MODE ?? 'demo').toBe('demo');
    const page = await KitchenPage({
      params: Promise.resolve({ slug: 'candy-demo' }),
      searchParams: Promise.resolve({}),
    });
    expect(redirect).not.toHaveBeenCalled();
    expect((page as React.ReactElement).type).toBe(KitchenShell);
  });
});

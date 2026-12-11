// @vitest-environment jsdom
// Landing page revamp: the name lives in one place, prices stay placeholders, demo-only links.
import React from 'react';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { BRAND_NAME, DOMAIN_PLACEHOLDER, brandDomain, sampleOrderLink } from '@/lib/brand';

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe('one place for the name and web address', () => {
  it('keeps the name a placeholder until it is final', () => {
    expect(BRAND_NAME).toBe('{PLATFORM}');
  });

  it('never types the name in pages or components', () => {
    const offenders = [...sourceFiles('app'), ...sourceFiles('components')].filter((file) =>
      readFileSync(file, 'utf8').includes('{PLATFORM}'),
    );
    expect(offenders).toEqual([]);
  });

  it('uses the real domain once it is set, and a placeholder before', () => {
    vi.stubEnv('NEXT_PUBLIC_ROOT_DOMAIN', '');
    expect(brandDomain()).toBe(DOMAIN_PLACEHOLDER);
    expect(sampleOrderLink()).toBe(`yourshop.${DOMAIN_PLACEHOLDER}`);
    vi.stubEnv('NEXT_PUBLIC_ROOT_DOMAIN', ' Example.IN ');
    expect(sampleOrderLink('ammas')).toBe('ammas.example.in');
  });
});

describe('landing page', () => {
  async function renderPage() {
    const { default: PlatformPage } = await import('@/app/(platform)/page');
    return render(<PlatformPage />);
  }

  it('leads with the promise and one main action', async () => {
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/out of the chat and into one link/);
    const starts = screen.getAllByRole('link', { name: 'Start free' });
    expect(starts.length).toBeGreaterThanOrEqual(3);
    for (const link of starts) expect(link.getAttribute('href')).toBe('/signup');
    expect(screen.getByRole('img', { name: /order link yourshop\./ })).toBeTruthy();
  });

  it('shows unconfirmed prices and limits as marked placeholders, never made-up numbers', async () => {
    const { container } = await renderPage();
    const pricing = container.querySelector('#pricing') as HTMLElement;
    const placeholders = Array.from(pricing.querySelectorAll('[data-placeholder]')).map((el) => el.textContent);
    expect(placeholders).toEqual(['[Up to 20 orders a month]', '[Price coming soon]', '[Price coming soon]']);
    const rupees = pricing.textContent!.match(/₹\s?[\d,]+/g) ?? [];
    expect(rupees).toEqual(['₹0']);
    expect(within(pricing).getByText(/No commission on any order/)).toBeTruthy();
  });

  it('links to the sample shop only in demo mode', async () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'demo');
    await renderPage();
    expect(screen.getByRole('link', { name: 'See a sample order page' }).getAttribute('href')).toBe('/s/eroor-demo/menu?category=cakes&product=signature-celebration-cake');
    cleanup();
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'live');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://localhost');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test');
    await renderPage();
    expect(screen.queryByRole('link', { name: 'See a sample order page' })).toBeNull();
    expect(screen.getByRole('link', { name: 'See the shop designs' }).getAttribute('href')).toBe('/themes');
    expect(screen.getByRole('link', { name: 'See all ten designs' }).getAttribute('href')).toBe('/themes');
  });

  it('lets a baker pick a design jar, which bounces in its own motion feel', async () => {
    await renderPage();
    const candy = screen.getByRole('button', { name: 'Candy, Playful' });
    expect(candy.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(candy);
    expect(candy.getAttribute('aria-pressed')).toBe('true');
    expect(candy.style.getPropertyValue('--motion-press')).toBe('0.94');
    expect(candy.querySelector('.motion-pop-soft')).not.toBeNull();
    expect(screen.getByText(/Pink and plum/)).toBeTruthy();
  });

  it('replays the hero chat on request', async () => {
    await renderPage();
    const before = screen.getByTestId('hero-chat');
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    expect(screen.getByTestId('hero-chat')).not.toBe(before);
  });
});

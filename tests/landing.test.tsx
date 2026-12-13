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
  it('uses The Homely Baker brand name and default domain', () => {
    expect(BRAND_NAME).toBe('The Homely Baker');
    expect(DOMAIN_PLACEHOLDER).toBe('thehomelybaker.com');
  });

  it('leaves no unreplaced {PLATFORM} or {DOMAIN} placeholders in pages or components', () => {
    const offenders = [...sourceFiles('app'), ...sourceFiles('components')].filter((file) => {
      const content = readFileSync(file, 'utf8');
      return content.includes('{PLATFORM}') || content.includes('{DOMAIN}');
    });
    expect(offenders).toEqual([]);
  });

  it('uses the real domain when set, and thehomelybaker.com by default', () => {
    vi.stubEnv('NEXT_PUBLIC_ROOT_DOMAIN', '');
    expect(brandDomain()).toBe('thehomelybaker.com');
    expect(sampleOrderLink()).toBe('yourshop.thehomelybaker.com');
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

  it('shows clear pricing tiers without bracket placeholders or commission claims', async () => {
    const { container } = await renderPage();
    const pricing = container.querySelector('#pricing') as HTMLElement;
    expect(pricing.querySelectorAll('[data-placeholder]').length).toBe(0);
    expect(pricing.textContent).not.toMatch(/\[.*coming soon\]/i);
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
    expect(screen.getByRole('link', { name: 'See all seven designs' }).getAttribute('href')).toBe('/themes');
  });

  it('lets a baker pick a design specimen, which pops in its own motion feel', async () => {
    await renderPage();
    const candy = screen.getByRole('button', { name: 'Candy Crumb, Playful' });
    expect(candy.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(candy);
    expect(candy.getAttribute('aria-pressed')).toBe('true');
    expect(candy.style.getPropertyValue('--motion-press')).toBe('0.93');
    expect(candy.querySelector('.motion-pop')).not.toBeNull();
    expect(screen.getByText(/Blush rosewater/)).toBeTruthy();
  });

  it('replays the hero chat on request', async () => {
    await renderPage();
    const before = screen.getByTestId('hero-chat');
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    expect(screen.getByTestId('hero-chat')).not.toBe(before);
  });
});

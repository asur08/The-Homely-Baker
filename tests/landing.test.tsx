// @vitest-environment jsdom
// Landing page revamp: the name lives in one place, plan prices come from lib/platform-plans, demo-only links.
import React from 'react';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { BRAND_NAME, DOMAIN_PLACEHOLDER, brandDomain, sampleOrderLink, siteUrl } from '@/lib/brand';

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

  it('gives the site address from NEXT_PUBLIC_SITE_URL, and www.thehomelybaker.com by default', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    expect(siteUrl()).toBe('https://www.thehomelybaker.com');
    const { default: sitemap } = await import('@/app/sitemap');
    expect((await sitemap())[0].url).toBe('https://www.thehomelybaker.com/');
    const { default: robots } = await import('@/app/robots');
    expect(robots().sitemap).toBe('https://www.thehomelybaker.com/sitemap.xml');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://preview.example/');
    expect(siteUrl()).toBe('https://preview.example');
  });
});

describe('landing page', () => {
  async function renderPage() {
    const { default: PlatformPage } = await import('@/app/(platform)/page');
    return render(<PlatformPage />);
  }

  // The pricing section is hidden during the free launch, so the plan tests render it on its own.
  async function renderPricing() {
    const { Pricing } = await import('@/components/landing/Pricing');
    return render(<Pricing />);
  }

  it('leads with the promise and one main action', async () => {
    await renderPage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fresh from home ovens, into one link');
    const starts = screen.getAllByRole('link', { name: 'Start free' });
    expect(starts.length).toBeGreaterThanOrEqual(2);
    for (const link of starts) expect(link.getAttribute('href')).toBe('/signup');
    expect(screen.getByRole('img', { name: /new order pops up/ })).toBeTruthy();
    // The closing card claims a link: a GET form to sign-up with the shop's name.
    const claim = screen.getByRole('button', { name: /Claim my link/ }).closest('form')!;
    expect(claim.getAttribute('action')).toBe('/signup');
    expect(claim.getAttribute('method')).toBe('get');
    expect(claim.querySelector('input[name="shop"]')).toBeTruthy();
  });

  it('shows clear pricing tiers without bracket placeholders or commission claims', async () => {
    const { container } = await renderPricing();
    const pricing = container.querySelector('#pricing') as HTMLElement;
    expect(pricing.querySelectorAll('[data-placeholder]').length).toBe(0);
    expect(pricing.textContent).not.toMatch(/\[.*coming soon\]/i);
    const rupees = pricing.textContent!.match(/₹\s?[\d,]+/g) ?? [];
    expect(rupees).toEqual(['₹0', '₹499', '₹999']);
    expect(within(pricing).getByText(/No commission on any order/)).toBeTruthy();
  });

  it('names the three plans and says GST is included in the paid prices', async () => {
    const { container } = await renderPricing();
    const pricing = container.querySelector('#pricing') as HTMLElement;
    const names = within(pricing)
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(names).toEqual(['Free', 'Home Baker', 'Pro Baker']);
    expect(within(pricing).getAllByText(/GST included/).length).toBe(2);
    expect(within(pricing).getByText('Your own badge')).toBeTruthy();
    expect(within(pricing).getByText('Monthly menu ideas')).toBeTruthy();
    expect(pricing.textContent).not.toMatch(/Early access|free in beta/);
  });

  it('switches the paid plans to yearly prices and shows the saving', async () => {
    const { container } = await renderPricing();
    const pricing = container.querySelector('#pricing') as HTMLElement;
    const toggle = within(pricing).getByRole('switch', { name: /yearly/i });
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    const rupees = pricing.textContent!.match(/₹\s?[\d,]+/g) ?? [];
    expect(rupees).toEqual(['₹0', '₹4,999', '₹417', '₹989', '₹9,999', '₹833', '₹1,989']);
    expect(within(pricing).getAllByText(/GST included/).length).toBe(2);
    fireEvent.click(toggle);
    expect(pricing.textContent!.match(/₹\s?[\d,]+/g)).toEqual(['₹0', '₹499', '₹999']);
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
    expect(screen.getByRole('link', { name: 'See all twelve designs' }).getAttribute('href')).toBe('/themes');
  });

  it('lets a baker pick a design from the tray of macarons', async () => {
    await renderPage();
    const rose = screen.getByRole('button', { name: 'Damask Rose, Playful' });
    expect(rose.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(rose);
    expect(rose.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(/Blush parchment/)).toBeTruthy();
    expect(screen.getByText('Fun and playful')).toBeTruthy();
  });

  it('drops small labels that only repeat the section title', async () => {
    const { container } = await renderPage();
    for (const label of ['how it works', 'what your customers see', 'pick your look', 'your side of the counter', 'questions bakers ask']) {
      expect(container.textContent).not.toContain(label);
    }
    expect(container.textContent).toContain('sound familiar?');
  });

  it('makes the hero "Start free" the biggest button on the page', async () => {
    await renderPage();
    const [heroStart] = screen.getAllByRole('link', { name: 'Start free' }).filter((l) => l.closest('section'));
    expect(heroStart.className).toContain('bk-big');
  });

  it('shades the cupcake mascots instead of flat fills', () => {
    const cupcake = readFileSync('components/landing/Decor.tsx', 'utf8');
    // A darker frosting tone for the shadow side and white shines for highlights.
    expect(cupcake).toContain('#DD7C95');
    expect(cupcake).toMatch(/fill="#fff"/);
  });

  it('speaks to every home baker, not only ones in one state', async () => {
    const { container } = await renderPage();
    expect(container.textContent).not.toMatch(/Kerala/);
    expect(readFileSync('app/layout.tsx', 'utf8')).not.toMatch(/Kerala home bakers/);
  });

  it('shows the hero as a chat about one order that ends in a neat order card, with no app branding', async () => {
    await renderPage();
    const art = screen.getByRole('img', { name: /new order pops up/ });
    expect(art.textContent).toContain('Did you see the name I sent for the cake?');
    expect(art.textContent).toContain('Message buried');
    expect(art.textContent).toContain('Happy Birthday Ammu');
    expect(art.textContent).toContain('paid by UPI');
    expect(art.textContent).not.toMatch(/WhatsApp/);
    const hero = readFileSync('components/landing/HeroChat.tsx', 'utf8');
    expect(hero).not.toMatch(/WhatsApp/i);
    expect(hero).toContain('formatInr(');
  });

  it('keeps "Fresh from home ovens," together on its own line', () => {
    const hero = readFileSync('components/landing/Hero.tsx', 'utf8');
    expect(hero).toMatch(/<span className="block \[text-wrap:balance\]">\s*<SliceWord text="Fresh from home ovens,"/);
  });
});

describe('landing page motion', () => {
  const css = readFileSync('app/globals.css', 'utf8');
  const landing = css.slice(css.indexOf('Landing page: the warm bakery look'));

  it('bounces buttons on hover but adds nothing when they are pressed', () => {
    expect(landing).toMatch(/\[data-landing\] :is\(\.btn-main, \.btn-quiet\):active \{\s*transform: none;/);
    expect(landing).toMatch(/:is\(\.btn-main, \.btn-quiet\):hover \{\s*translate: 0 -4px;\s*rotate: -1\.5deg;/);
    expect(landing).not.toMatch(/:active[^{]*\{[^}]*(scale|translate|rotate)\s*:/);
  });

  it('keeps every movement behind the reduced-motion preference', () => {
    const reduce = landing.slice(landing.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduce).toMatch(/animation: none !important/);
    expect(reduce).toMatch(/\.bk-sprinkle \{\s*display: none;/);
    const before = landing.slice(0, landing.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
    // Every animation that runs is declared inside a no-preference block.
    for (const block of before.split('@media (prefers-reduced-motion: no-preference)').slice(0, 1)) {
      expect(block).not.toMatch(/animation:\s*bk-/);
    }
  });
});

// @vitest-environment jsdom
// Free launch till 31 March 2027: no plan prices anywhere on the landing page, one switch to bring them back.
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { FREE_LAUNCH_NOTE, PLATFORM_PLANS, SHOW_PLAN_PRICES } from '@/lib/platform-plans';

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(() => cleanup());

async function renderPage() {
  const { default: PlatformPage } = await import('@/app/(platform)/page');
  return render(<PlatformPage />);
}

describe('free launch', () => {
  it('keeps plan prices switched off and the plans themselves in place for April', () => {
    expect(SHOW_PLAN_PRICES).toBe(false);
    expect(PLATFORM_PLANS.map((p) => p.name)).toEqual(['Free', 'Home Baker', 'Pro Baker']);
  });

  it('shows no pricing section and no plan names or plan prices on the landing page', async () => {
    const { container } = await renderPage();
    expect(container.querySelector('#pricing')).toBeNull();
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/Home Baker|Pro Baker|GST included/);
    expect(text).not.toMatch(/₹\s?(499|999|4,999|9,999)\b/);
  });

  it('has no Pricing link in the top bar, on wide screens or in the phone menu', async () => {
    await renderPage();
    expect(screen.queryByRole('link', { name: 'Pricing' })).toBeNull();
    screen.getByRole('button', { name: 'Open navigation menu' }).click();
    expect(await screen.findByRole('navigation', { name: 'Mobile navigation' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Pricing' })).toBeNull();
    for (const link of screen.getAllByRole('link')) expect(link.getAttribute('href')).not.toContain('#pricing');
  });

  it('tells bakers it is free till 31 March 2027, under the hero buttons', async () => {
    expect(FREE_LAUNCH_NOTE).toBe('Free for every baker till 31 March 2027');
    await renderPage();
    expect(screen.getByText(/Free for every baker till 31 March 2027 · 0% commission · No app download/)).toBeTruthy();
  });

  it('brings everything back from one switch: the section, the nav link and the mint wave all read SHOW_PLAN_PRICES', () => {
    expect(readFileSync('app/(platform)/page.tsx', 'utf8')).toContain('{SHOW_PLAN_PRICES && <Pricing />}');
    expect(readFileSync('components/landing/WarmNav.tsx', 'utf8')).toMatch(/SHOW_PLAN_PRICES \? \[\{ href: '\/#pricing'/);
    expect(readFileSync('components/landing/BakerSide.tsx', 'utf8')).toContain(`<Wave from="pistachio" to={SHOW_PLAN_PRICES ? 'mint' : 'cream'} />`);
  });
});

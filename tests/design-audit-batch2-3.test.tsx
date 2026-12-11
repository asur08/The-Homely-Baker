// @vitest-environment jsdom
// Design audit Batches 2 and 3 (F6, F7, F9–F18; F8 waits for the owner).
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { formatDayDate } from '@/lib/format';
import { en, fillIn, ml } from '@/lib/i18n/dictionary';
import { Footer } from '@/components/site/Footer';
import { config as eroor } from '@/tenants/eroor-demo/config';
import { config as candy } from '@/tenants/candy-demo/config';
import { copy } from '@/tenants/eroor-demo/copy';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('F6 friendly dates', () => {
  it('shows an ISO day as "Fri 11 Dec"', () => {
    expect(formatDayDate('2026-12-11')).toBe('Fri 11 Dec');
    expect(formatDayDate('2026-12-14')).toBe('Mon 14 Dec');
  });

  it('keeps the same calendar day whatever the time of day in India', () => {
    // A date string has no time: it must not slip a day either side of IST midnight.
    expect(formatDayDate('2027-01-01')).toBe('Fri 1 Jan');
    expect(formatDayDate('2026-02-28')).toBe('Sat 28 Feb');
  });

  it('leaves anything that is not a date alone', () => {
    expect(formatDayDate('')).toBe('');
    expect(formatDayDate('soon')).toBe('soon');
  });

  it('is used on the kitchen order card and the custom cake form', () => {
    expect(readFileSync('components/kitchen/OrderCard.tsx', 'utf8')).toContain('formatDayDate(order.fulfilDate)');
    expect(readFileSync('components/custom/EnquiryForm.tsx', 'utf8')).toContain('formatDayDate(minDate)');
  });
});

describe('F7 one main and one quiet button on the landing page', () => {
  it('uses only btn-main and btn-quiet for the calls to action', () => {
    for (const file of ['Hero', 'FinalCta', 'Pricing', 'DesignShelf', 'LandingNav']) {
      const src = readFileSync(`components/landing/${file}.tsx`, 'utf8');
      expect(src, file).not.toContain('btn-sticker');
      expect(src, file).toMatch(/btn-(main|quiet)/);
    }
    const pricing = readFileSync('components/landing/Pricing.tsx', 'utf8');
    expect(pricing).toContain("plan.highlight ? 'btn-main' : 'btn-quiet'");
  });
});

describe('F9 delivery-app links come after the menu', () => {
  it('puts deals after signatures in both demo shops', () => {
    for (const shop of [eroor, candy]) {
      const order = shop.sections ?? [];
      expect(order.indexOf('deals'), shop.slug).toBeGreaterThan(order.indexOf('signatures'));
    }
  });

  it('renders the home sections in the order the shop lists them', () => {
    const page = readFileSync('app/s/[slug]/(site)/page.tsx', 'utf8');
    expect(page).toContain('for (const name of sections)');
  });
});

describe('F11 carousel dots', () => {
  it('give each dot a 44 px button', () => {
    const src = readFileSync('components/site/SignatureCarousel.tsx', 'utf8');
    expect(src).toContain('inline-flex h-11 w-11 items-center justify-center');
  });
});

describe('F12 Malayalam in the box builder and filters', () => {
  it('fills a name into a message', () => {
    expect(fillIn(en.fillBoxWith, { name: 'Plum Cake' })).toBe('Fill box with Plum Cake');
    expect(fillIn(ml.pickMore, { n: 3 })).toContain('3');
  });

  it('has no hard-coded English left in the box builder', () => {
    const src = readFileSync('components/menu/BoxBuilder.tsx', 'utf8');
    for (const text of ["Chef&apos;s mix", 'Fill box with ${', 'Add one ${', 'Pick ${remaining} more', 'Tap a treat']) {
      expect(src, text).not.toContain(text);
    }
  });
});

describe('F13 delivery minimum note', () => {
  it('uses the warning colour only when delivery is picked', () => {
    const src = readFileSync('components/checkout/StepHow.tsx', 'utf8');
    expect(src).toContain("values.method === 'delivery' ? 'font-medium text-accent' : 'text-ink/75'");
  });
});

describe('F14 kitchen link in the shop footer', () => {
  it('is hidden from customers of a real shop', () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'live');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
    render(<Footer shop={eroor} copy={copy} />);
    expect(screen.queryByRole('link', { name: 'Kitchen board' })).toBeNull();
  });

  it('stays in the demo', () => {
    vi.stubEnv('NEXT_PUBLIC_DATA_MODE', 'demo');
    render(<Footer shop={eroor} copy={copy} />);
    expect(screen.getByRole('link', { name: 'Kitchen board' })).toBeTruthy();
  });
});

describe('F15 designs page text contrast', () => {
  it('uses steel, not faded ink, for group blurbs', () => {
    const src = readFileSync('app/(platform)/themes/page.tsx', 'utf8');
    expect(src).not.toMatch(/text-ink\/7\d/);
  });
});

describe('Batch 3 motion polish and docs (F16–F18)', () => {
  const css = readFileSync('app/globals.css', 'utf8');

  it('F16: reduce motion keeps short fades but no movement', () => {
    const reduce = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduce).toContain('transition-property: opacity, color, background-color, border-color !important');
    expect(reduce).toContain('transition-duration: 120ms !important');
  });

  it('F17: headings start half visible and finish rising early', () => {
    expect(css).toMatch(/@keyframes motion-reveal \{\s*from \{\s*opacity: 0\.5;/);
    expect(css).toContain('animation-range: entry 0% entry 30%');
  });

  it('F18: AGENTS.md no longer says GSAP and Lenis are banned', () => {
    const agents = readFileSync('AGENTS.md', 'utf8');
    expect(agents).not.toContain('no GSAP, Lenis');
    expect(readFileSync('README.md', 'utf8')).toContain('TODO (owner)');
  });
});

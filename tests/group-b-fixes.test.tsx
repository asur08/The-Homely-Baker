// @vitest-environment jsdom
// Group B of the improvement plan (Dec 24): shop pages and checkout polish.
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ExploreClient } from '@/components/explore/ExploreClient';
import { Footer } from '@/components/site/Footer';
import { buildExploreMetadata } from '@/lib/marketplace';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { copy as eroorCopy } from '@/tenants/eroor-demo/copy';

vi.mock('next/link', () => ({
  default: ({ href, children, prefetch: _p, ...rest }: { href: string; children: React.ReactNode; prefetch?: boolean }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(() => cleanup());

const read = (path: string) => readFileSync(path, 'utf8');

describe('B1: picture previews when a link is shared', () => {
  it('has a preview image for every shop and for the main site', () => {
    expect(read('app/s/[slug]/opengraph-image.tsx')).toContain('ImageResponse');
    expect(read('app/(platform)/opengraph-image.tsx')).toContain('One order link for home bakers');
    expect(read('app/s/[slug]/layout.tsx')).toContain('openGraph');
  });
});

describe('B2: the light shop home has one page title', () => {
  it('leaves out the second "Menu & pre-order" title block', () => {
    expect(read('components/site/LiteHome.tsx')).toContain('hidePageHeading');
    expect(read('components/menu/MenuClient.tsx')).toContain('hidePageHeading ? (');
  });
});

describe('B3: the FSSAI number is labelled in the shop footer', () => {
  it('says what the number is', () => {
    render(<Footer shop={eroorConfig} copy={eroorCopy} />);
    expect(screen.getByText(`FSSAI licence no. ${eroorConfig.fssai}`)).toBeTruthy();
  });
});

describe('B4: no "Delivery min ₹0", and the basket count reads right', () => {
  it('only mentions a delivery minimum when there is one', () => {
    const tray = read('components/menu/TrayPanel.tsx');
    expect(tray).toContain('shop.deliveryZones.length > 0 && shop.minDeliveryOrderPaise > 0');
    expect(read('components/site/Header.tsx')).toContain("trayCount === 1 ? 'item' : 'items'");
  });
});

describe('B5 and B8: decoration and motion', () => {
  it('keeps drifting petals faint over the words', () => {
    expect(read('components/themes/art/theme-art.css')).toContain('mask-image: linear-gradient(to right');
  });
  it('starts page content mostly visible instead of hidden', () => {
    expect(read('app/globals.css')).toMatch(/@keyframes bk-in \{\s*from \{ opacity: 0\.6/);
  });
});

describe('B6: the kitchen note hint fits pickup or delivery', () => {
  it('mentions a gate code only for delivery', () => {
    const who = read('components/checkout/StepWho.tsx');
    expect(who).toContain("method === 'delivery' ? 'Allergies, gate code, or gift ribbon note'");
    expect(read('components/checkout/CheckoutModal.tsx')).toContain('method={effectiveHow.method}');
  });
});

describe('B7: Find a baker before the first baker is listed', () => {
  it('says the first bakers are joining instead of blaming the filters', () => {
    render(<ExploreClient shops={[]} />);
    expect(screen.getByText('The first home bakers are joining')).toBeTruthy();
    expect(screen.queryByText('No kitchens match these filters yet')).toBeNull();
  });
  it('no longer says Kochi twice in the page title', () => {
    expect(buildExploreMetadata({}).title).toBe('Home Bakers across Kochi — The Homely Baker');
  });
});

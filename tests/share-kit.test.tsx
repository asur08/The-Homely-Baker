// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { instagramBioText, quickReplies, shopLink } from '@/lib/share-kit';
import { ShareKitView } from '@/components/kitchen/ShareKitView';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { products } from '@/tenants/eroor-demo/products';
import { config } from '@/tenants/eroor-demo/config';

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock('qrcode', () => ({ default: { toDataURL: vi.fn(async () => 'data:image/png;base64,QR') } }));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('share kit', () => {
  it('shopLink uses the personal link when a root domain is set', () => {
    expect(shopLink('amma', { siteUrl: 'https://thehomelybaker.com', rootDomain: null })).toBe(
      'https://thehomelybaker.com/s/amma',
    );
    expect(shopLink('amma', { siteUrl: 'https://x.example/', rootDomain: 'thehomelybaker.com' })).toBe(
      'https://amma.thehomelybaker.com',
    );
  });

  it('builds the Instagram bio line and quick replies', () => {
    const link = 'https://amma.thehomelybaker.com';
    expect(instagramBioText(link)).toBe(`Order cakes 👉 ${link}`);
    const withoutReview = quickReplies({ ...config, googlePlaceId: undefined, googleReviewUrl: undefined }, link);
    expect(withoutReview.map((r) => r.label)).toEqual(['Menu & order link', 'Pre-orders open']);
    expect(withoutReview[0].text).toBe(`Here's my menu & order link 👉 ${link}`);
    const withReview = quickReplies({ ...config, googlePlaceId: 'PLACE' }, link);
    expect(withReview.at(-1)?.label).toBe('Ask for a review');
    expect(withReview.at(-1)?.text).toContain('https://search.google.com/local/writereview?placeid=PLACE');
  });

  it('shows the link, copies it and prints the QR card', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://thehomelybaker.com');
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    render(<ShareKitView shop={config} />);
    const link = `https://thehomelybaker.com/s/${config.slug}`;
    expect(screen.getAllByText(link).length).toBeGreaterThan(0);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy shop link' })));
    expect(writeText).toHaveBeenCalledWith(link);
    await waitFor(() => expect(screen.getByRole('img', { name: `QR code for ${link}` })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Print QR card' }));
    expect(print).toHaveBeenCalled();
  });

  it('the kitchen has a Share tab', async () => {
    render(<KitchenShell shop={config} products={products} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Shop' }));
    fireEvent.click(screen.getAllByRole('button', { name: /Share/ })[0]);
    expect(await screen.findByRole('button', { name: 'Copy shop link' })).toBeTruthy();
  });
});

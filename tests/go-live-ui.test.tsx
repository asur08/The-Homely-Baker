// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GoLiveBanner } from '@/components/kitchen/GoLiveBanner';
import { ShareKitView } from '@/components/kitchen/ShareKitView';
import { ShopNotOpenYet } from '@/components/site/ShopNotOpenYet';
import { OwnerPreviewBanner } from '@/components/site/OwnerPreviewBanner';
import { config } from '@/tenants/eroor-demo/config';

afterEach(cleanup);

describe('kitchen: going live', () => {
  it('asks a baker who skipped FSSAI to add it, and the button opens the FSSAI card', () => {
    const open = vi.fn();
    render(<GoLiveBanner view={{ loaded: true, state: { stage: 'no_number', live: false }, check: null }} onOpenFssai={open} />);
    expect(screen.getByTestId('go-live-banner').textContent).toMatch(/Add your FSSAI number to go live/);
    fireEvent.click(screen.getByRole('button', { name: 'Add FSSAI number' }));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('says nothing once live, or before the check has loaded', () => {
    const { container } = render(
      <>
        <GoLiveBanner view={{ loaded: true, state: { stage: 'live', live: true }, check: null }} onOpenFssai={() => {}} />
        <GoLiveBanner view={{ loaded: false, state: { stage: 'live', live: true }, check: null }} onOpenFssai={() => {}} />
      </>,
    );
    expect(container.textContent).toBe('');
  });

  it('keeps the Share tab locked until the shop is live', () => {
    const open = vi.fn();
    render(<ShareKitView shop={config} live={false} onOpenFssai={open} />);
    expect(screen.getByTestId('share-locked').textContent).toMatch(/unlocks when you go live/);
    expect(screen.queryByRole('button', { name: 'Copy shop link' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Go to FSSAI number' }));
    expect(open).toHaveBeenCalled();
    cleanup();
    render(<ShareKitView shop={config} live />);
    expect(screen.getByRole('button', { name: 'Copy shop link' })).toBeTruthy();
  });
});

describe('shop page before going live', () => {
  it('shows customers no menu or way to order', () => {
    render(<ShopNotOpenYet shopName="Amma Cakes" />);
    expect(screen.getByRole('heading', { name: 'Amma Cakes' })).toBeTruthy();
    expect(screen.getByTestId('shop-not-open').textContent).toMatch(/isn.t taking online orders yet/);
  });

  it('tells the baker their preview is private', () => {
    render(<OwnerPreviewBanner slug="amma-cakes" />);
    expect(screen.getByTestId('owner-preview-banner').textContent).toMatch(/Only you can see your shop/);
    expect(screen.getByRole('link', { name: 'Go to my kitchen' }).getAttribute('href')).toBe('/s/amma-cakes/kitchen');
  });
});

// @vitest-environment jsdom
import React from 'react';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DEMO_TENANTS } from '@/lib/repo/demo-shop';
import ShopSiteLayout from '@/app/s/[slug]/(site)/layout';
import StorefrontPage from '@/app/s/[slug]/(site)/page';
import { ShopConfigSchema } from '@/lib/schemas';
import { formFromShop, shopFromForm } from '@/components/kitchen/settings-form';
import { MotionPicker } from '@/components/kitchen/MotionPicker';
import {
  PHOTO_STRIP_MIN,
  accentWordIndex,
  isRealPhoto,
  orderSteps,
  shopFacts,
  shopMotion,
  shopPhotos,
  welcomePlan,
} from '@/lib/shop-welcome';
import type { Product, ShopConfig } from '@/lib/types';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  usePathname: () => '/s/eroor-demo',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const tenant = DEMO_TENANTS['eroor-demo'];
const originalConfig = tenant.config;
const originalProducts = tenant.products;
afterEach(() => {
  cleanup();
  tenant.config = originalConfig;
  tenant.products = originalProducts;
});

const noPhotos = () => originalProducts.map((p) => ({ ...p, image: undefined }));

async function renderShop(config: Partial<ShopConfig>, products?: Product[]) {
  tenant.config = { ...originalConfig, plan: 'free', ...config };
  if (products) tenant.products = products;
  const params = Promise.resolve({ slug: 'eroor-demo' });
  const page = await StorefrontPage({ params });
  const tree = await ShopSiteLayout({ params, children: page });
  return render(tree);
}

describe('smart welcome: what each shop gets', () => {
  it('counts only the baker’s own photos, never drawings, and no photo twice', () => {
    expect(isRealPhoto('/demo-art/cake-x.svg')).toBe(false);
    expect(isRealPhoto('https://x.supabase.co/p/a.jpg')).toBe(true);
    const [a, b] = originalProducts;
    const photos = shopPhotos([
      { ...a, image: '/demo-art/cake.svg' },
      { ...b, image: 'https://x/p.jpg' },
      { ...a, id: 'dup', image: 'https://x/p.jpg' },
      { ...a, id: 'off', active: false, image: 'https://x/q.jpg' },
    ]);
    expect(photos.map((p) => p.src)).toEqual(['https://x/p.jpg']);
  });

  it('switches the photo stack on at 3 photos and the moving strip at 4', () => {
    const withPhotos = (n: number) => originalProducts.map((p, i) => ({ ...p, image: i < n ? `https://x/${i}.jpg` : undefined }));
    expect(welcomePlan(originalConfig, withPhotos(2))).toMatchObject({ showPhotoStack: false, showPhotoStrip: false });
    expect(welcomePlan(originalConfig, withPhotos(3))).toMatchObject({ showPhotoStack: true, showPhotoStrip: false });
    expect(welcomePlan(originalConfig, withPhotos(PHOTO_STRIP_MIN))).toMatchObject({ showPhotoStack: true, showPhotoStrip: true });
  });

  it('slants the last real word of a longer name, and none of a one-word name', () => {
    expect(accentWordIndex('Chocoholic Rhapsody')).toBe(1);
    expect(accentWordIndex('The Crinkle Girl by Farah')).toBe(4);
    expect(accentWordIndex('Cakes & Co')).toBe(-1);
    expect(accentWordIndex('Cakeo')).toBe(-1);
  });

  it('lists what the shop bakes, where and when, from its own menu', () => {
    const facts = shopFacts(originalConfig, originalProducts);
    expect(facts.map((f) => f.label)).toEqual(['We bake', 'Kitchen', 'Open']);
    expect(facts[1]?.value).toBe(originalConfig.area);
  });

  it('tells the order steps the way the app runs them, with delivery only for shops that deliver', () => {
    const pickupOnly = orderSteps({ ...originalConfig, deliveryZones: [], deliveryBands: [], deliveryFeeByBaker: false });
    expect(pickupOnly.map((s) => s.label)).toEqual(['Choose', 'Book', 'Confirm', 'Pay & collect']);
    expect(pickupOnly[2]?.title).toContain(originalConfig.name);
    const delivers = orderSteps({ ...originalConfig, deliveryFeeByBaker: true });
    expect(delivers[3]?.title).toContain('delivered');
  });

  it('is Lively unless the baker chose Calm', () => {
    expect(shopMotion({})).toBe('lively');
    expect(shopMotion({ motion: 'calm' })).toBe('calm');
    expect(ShopConfigSchema.safeParse({ ...originalConfig, motion: 'wild' }).success).toBe(false);
    expect(ShopConfigSchema.parse({ ...originalConfig, motion: 'calm' }).motion).toBe('calm');
  });
});

describe('smart welcome on the shop page', () => {
  it('a shop with 4+ photos gets the big name, photo stack and moving strip, with the menu still there', async () => {
    const { container } = await renderShop({});
    const home = container.querySelector('[data-testid="lite-home"]');
    expect(home?.getAttribute('data-motion')).toBe('lively');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(originalConfig.name);
    expect(container.querySelector('[data-testid="photo-stack"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="photo-strip"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="product-grid"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="order-steps"]')).not.toBeNull();
    // The menu comes before the band and the steps.
    const html = container.innerHTML;
    expect(html.indexOf('product-grid')).toBeLessThan(html.indexOf('order-steps'));
  });

  it('a shop without photos keeps its top picture and gets no photo strip', async () => {
    const { container } = await renderShop({}, noPhotos());
    expect(container.querySelector('[data-testid="photo-strip"]')).toBeNull();
    expect(container.querySelector('[data-testid="photo-stack"]')).toBeNull();
    expect(container.querySelector('[data-testid="shop-hero-phone"]')).not.toBeNull();
  });

  it('a Calm shop says so on the page, so nothing moves', async () => {
    const { container } = await renderShop({ motion: 'calm' });
    expect(container.querySelector('[data-testid="lite-home"]')?.getAttribute('data-motion')).toBe('calm');
  });

  it('shows the celebration band only when there is a custom form or a real WhatsApp', async () => {
    const { container } = await renderShop({});
    expect(container.querySelector('[data-testid="celebration-band"]')).not.toBeNull();
    cleanup();
    const bare = await renderShop({ occasions: [], whatsapp: '' });
    expect(bare.container.querySelector('[data-testid="celebration-band"]')).toBeNull();
  });

  it('keeps every movement behind the Lively switch and the visitor’s less-motion setting', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    const smart = css.slice(css.indexOf('Smart shop home'));
    const lively = smart.slice(smart.indexOf('@media (prefers-reduced-motion: no-preference)'));
    const before = smart.slice(0, smart.indexOf('@media (prefers-reduced-motion: no-preference)'));
    expect(before).not.toMatch(/animation:/);
    for (const line of lively.split('\n').filter((l) => /animation:\s*sm-/.test(l))) {
      expect(line).toContain("[data-motion='lively']");
    }
  });
});

describe('Calm or Lively in kitchen Settings', () => {
  it('reads and saves the choice, with no database change (it lives in the shop config)', () => {
    const form = formFromShop(originalConfig, 'Paused', false);
    expect(form.motion).toBe('lively');
    const saved = shopFromForm(originalConfig, { ...form, motion: 'calm' });
    expect('config' in saved && saved.config.motion).toBe('calm');
  });

  it('offers both choices', () => {
    const onChange = vi.fn();
    render(<MotionPicker value="lively" onChange={onChange} />);
    fireEvent.click(screen.getByRole('radio', { name: /Calm/ }));
    expect(onChange).toHaveBeenCalledWith('calm');
  });
});

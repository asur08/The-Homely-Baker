// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { formatInr } from '@/lib/format';
import { ShopConfigSchema } from '@/lib/schemas';
import { buildShopFromSignup } from '@/lib/shop-builder';
import { createDemoShopRepository, DEMO_TENANTS } from '@/lib/repo/demo-shop';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { SettingsView } from '@/components/kitchen/SettingsView';
import {
  buildExploreMetadata,
  buildMarketplaceSummary,
  filterMarketplaceShops,
  normalizeLocality,
} from '@/lib/marketplace';
import { config as eroorConfig } from '@/tenants/eroor-demo/config';
import { copy as eroorCopy } from '@/tenants/eroor-demo/copy';
import { products as eroorProducts } from '@/tenants/eroor-demo/products';
import { validSignup } from './fixtures/signup-input';

afterEach(() => {
  cleanup();
});

describe('ShopConfig marketplace fields and defaults', () => {
  it('accepts optional listedInDirectory, specialties, and locality on ShopConfigSchema', () => {
    const parsed = ShopConfigSchema.parse({
      ...eroorConfig,
      listedInDirectory: false,
      locality: 'eroor-tripunithura',
      specialties: ['Macarons', 'Celebration cakes'],
    });
    expect(parsed.listedInDirectory).toBe(false);
    expect(parsed.locality).toBe('eroor-tripunithura');
    expect(parsed.specialties).toEqual(['Macarons', 'Celebration cakes']);
  });

  it('opts newly signed-up shops into the directory by default', () => {
    const built = buildShopFromSignup({ ...validSignup, slug: 'amma-cakes', area: 'Kakkanad' });
    expect(built.config.listedInDirectory).toBe(true);
    expect(built.config.locality).toBe('kakkanad');
  });
});

describe('SettingsView directory visibility toggle', () => {
  it('lets the baker opt out of /explore in Kitchen Settings', async () => {
    const repo: ShopAdminRepository = {
      editable: true,
      listAllProducts: vi.fn(async () => eroorProducts),
      saveProduct: vi.fn(async (_s, p) => p),
      setProductActive: vi.fn(async () => {}),
      setSoldOut: vi.fn(async () => {}),
      updateShopConfig: vi.fn(async (_s, c) => c),
      updateShopCopy: vi.fn(async (_s, c) => c),
      setChime: vi.fn(async () => {}),
    };
    render(<SettingsView shop={eroorConfig} copy={eroorCopy} chime repo={repo} />);

    const toggle = screen.getByRole('checkbox', { name: /show my shop on the kochi explore page/i }) as HTMLInputElement;
    expect(toggle.checked).toBe(true);
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));

    await waitFor(() => expect(repo.updateShopConfig).toHaveBeenCalledTimes(1));
    expect(vi.mocked(repo.updateShopConfig).mock.calls[0][1].listedInDirectory).toBe(false);
  });
});

describe('marketplace directory helpers', () => {
  it('normalizes Kochi localities from area strings', () => {
    expect(normalizeLocality('Eroor, Tripunithura').id).toBe('eroor-tripunithura');
    expect(normalizeLocality('Eroor South, Thrippunithura').id).toBe('eroor-tripunithura');
    expect(normalizeLocality('Kakkanad').id).toBe('kakkanad');
    expect(normalizeLocality('Panampilly Nagar').id).toBe('panampilly-nagar');
  });

  it('excludes shops with listedInDirectory: false and formats integer-paise starting price', () => {
    const hidden = buildMarketplaceSummary({
      config: { ...eroorConfig, listedInDirectory: false },
      products: eroorProducts,
      takingOrders: true,
      now: new Date('2026-12-15T04:00:00Z'), // 09:30 IST Tuesday (before 11:00 cutoff, not closed Mon)
    });
    expect(hidden).toBeNull();

    const summary = buildMarketplaceSummary({
      config: eroorConfig,
      products: eroorProducts,
      takingOrders: true,
      now: new Date('2026-12-15T04:00:00Z'),
    });
    expect(summary).not.toBeNull();
    expect(summary!.startingPricePaise).toBe(13000);
    expect(formatInr(summary!.startingPricePaise!)).toBe('₹130');
    expect(summary!.openToday).toBe(true);
    expect(summary!.earliestSlotLabel).toBe('Earliest slot: Today');
    expect(summary!.featuredProducts).toHaveLength(3);
  });

  it('filters by locality, occasion, eggless, open today, custom cakes, and search query', () => {
    const morningIst = new Date('2026-12-15T04:00:00Z'); // Tue 09:30 IST
    const eroor = buildMarketplaceSummary({
      config: eroorConfig,
      products: eroorProducts,
      takingOrders: true,
      now: morningIst,
    })!;
    const kakkanadEggless = buildMarketplaceSummary({
      config: {
        ...eroorConfig,
        id: 'shop-kakkanad',
        slug: 'kakkanad-bakes',
        name: 'Kakkanad Oven',
        area: 'Kakkanad',
        closedDays: [2], // Closed Tuesday -> not open today
        occasions: [{ id: 'birthday', label: 'Birthday' }],
      },
      products: eroorProducts.filter((p) => p.eggless && p.orderStyle !== 'enquiry'),
      takingOrders: true,
      now: morningIst,
    })!;

    expect(kakkanadEggless.isEgglessKitchen).toBe(true);
    expect(kakkanadEggless.openToday).toBe(false);

    const all = [eroor, kakkanadEggless];
    expect(filterMarketplaceShops(all, { locality: 'kakkanad' }).map((s) => s.slug)).toEqual(['kakkanad-bakes']);
    expect(filterMarketplaceShops(all, { occasion: 'birthday' })).toHaveLength(2);
    expect(filterMarketplaceShops(all, { customCakesOnly: true }).map((s) => s.slug)).toEqual(['eroor-demo']);
    expect(filterMarketplaceShops(all, { openTodayOnly: true }).map((s) => s.slug)).toEqual(['eroor-demo']);
    expect(filterMarketplaceShops(all, { egglessOnly: true, strictEggless: true }).map((s) => s.slug)).toEqual([
      'kakkanad-bakes',
    ]);
    expect(filterMarketplaceShops(all, { query: 'pistachio' }).map((s) => s.slug)).toEqual(['eroor-demo']);
  });

  it('builds dynamic SEO metadata for /explore queries', () => {
    const meta = buildExploreMetadata({ area: 'eroor-tripunithura', occasion: 'birthday', eggless: '1' });
    expect(meta.title).toContain('Eggless');
    expect(meta.title).toContain('Birthday');
    expect(meta.title).toContain('Eroor / Tripunithura');
  });
});

describe('DemoShopRepository.listMarketplaceShops', () => {
  it('lists active listed demo shops and omits unlisted shops', async () => {
    const repo = createDemoShopRepository({
      ...DEMO_TENANTS,
      'hidden-demo': {
        ...DEMO_TENANTS['eroor-demo'],
        config: { ...DEMO_TENANTS['eroor-demo'].config, id: 'hidden', slug: 'hidden-demo', listedInDirectory: false },
      },
    });
    const shops = await repo.listMarketplaceShops();
    expect(shops.map((s) => s.slug)).toEqual(['candy-demo', 'eroor-demo']);
  });
});

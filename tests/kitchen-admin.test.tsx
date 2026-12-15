// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MenuView } from '@/components/kitchen/MenuView';
import { SettingsView } from '@/components/kitchen/SettingsView';
import { KitchenShell } from '@/components/kitchen/KitchenShell';
import { createDemoAdminRepository } from '@/lib/repo/demo-admin';
import { DEMO_TENANTS } from '@/lib/repo/demo-shop';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { POLICY_PRESETS } from '@/lib/schemas';
import type { Product } from '@/lib/types';

const { config: shop, copy, products } = DEMO_TENANTS['candy-demo'];
const simple = products.find((p) => p.orderStyle === 'simple')!;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function fakeAdmin(list: Product[] = products) {
  return {
    editable: true,
    listAllProducts: vi.fn(async () => list),
    saveProduct: vi.fn(async (_slug: string, p: Product) => p),
    setProductActive: vi.fn(async () => undefined),
    setSoldOut: vi.fn(async () => undefined),
    updateShopConfig: vi.fn(async (_slug: string, c) => c),
    updateShopCopy: vi.fn(async (_slug: string, c) => c),
    setChime: vi.fn(async () => undefined),
  } satisfies ShopAdminRepository;
}

const noSoldOut = async () => ({});
const row = (name: string) => screen.getByRole('listitem', { name });

describe('MenuView', () => {
  it('adding an item saves a valid product', async () => {
    const admin = fakeAdmin();
    render(<MenuView shop={shop} admin={admin} listSoldOut={noSoldOut} />);
    await screen.findByRole('listitem', { name: simple.name });
    fireEvent.click(screen.getByRole('button', { name: /add item/i }));
    fireEvent.change(screen.getByLabelText(/item name/i), { target: { value: 'Plum Cake' } });
    fireEvent.change(screen.getByLabelText(/price/i), { target: { value: '650' } });
    fireEvent.click(screen.getByRole('button', { name: /save item/i }));
    await waitFor(() => expect(admin.saveProduct).toHaveBeenCalledTimes(1));
    const [slug, saved] = admin.saveProduct.mock.calls[0];
    expect(slug).toBe(shop.slug);
    expect(saved).toMatchObject({ id: 'plum-cake', pricePaise: 65000, orderStyle: 'simple', active: true });
    expect(await screen.findByRole('listitem', { name: 'Plum Cake' })).toBeTruthy();
  });

  it("sold out today toggles today's IST date", async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-15T20:00:00Z')); // 16 Dec, 01:30 IST
    const admin = fakeAdmin();
    render(<MenuView shop={shop} admin={admin} listSoldOut={noSoldOut} />);
    await screen.findByRole('listitem', { name: simple.name });
    fireEvent.click(within(row(simple.name)).getByRole('switch', { name: /sold out today/i }));
    await waitFor(() => expect(admin.setSoldOut).toHaveBeenCalledWith(shop.slug, '2026-12-16', [simple.id]));
  });

  it('hiding an item calls setProductActive(false)', async () => {
    const admin = fakeAdmin();
    render(<MenuView shop={shop} admin={admin} listSoldOut={noSoldOut} />);
    await screen.findByRole('listitem', { name: simple.name });
    fireEvent.click(within(row(simple.name)).getByRole('button', { name: /^hide$/i }));
    await waitFor(() => expect(admin.setProductActive).toHaveBeenCalledWith(shop.slug, simple.id, false));
    expect(await within(row(simple.name)).findByText('Hidden')).toBeTruthy();
  });

  it('shows option groups read-only for option items', async () => {
    const withOptions = products.find((p) => p.orderStyle === 'options' && p.options?.length);
    if (!withOptions) return;
    render(<MenuView shop={shop} admin={fakeAdmin()} listSoldOut={noSoldOut} />);
    await screen.findByRole('listitem', { name: withOptions.name });
    fireEvent.click(within(row(withOptions.name)).getByRole('button', { name: /^edit$/i }));
    expect(screen.getByText(/ask us to change options/i)).toBeTruthy();
    expect(screen.queryByLabelText(/how customers order it/i)).toBeNull();
  });
});

describe('SettingsView', () => {
  it('settings saves a picked policy preset', async () => {
    const admin = fakeAdmin();
    render(<SettingsView shop={shop} copy={copy} admin={admin} chime />);
    fireEvent.click(screen.getByLabelText(POLICY_PRESETS[1]));
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
    await waitFor(() => expect(admin.updateShopConfig).toHaveBeenCalledTimes(1));
    const [slug, saved] = admin.updateShopConfig.mock.calls[0];
    expect(slug).toBe(shop.slug);
    expect(saved.policies?.cancellation).toBe(POLICY_PRESETS[1]);
    expect(saved.slots.map((s: { id: string }) => s.id)).toEqual(shop.slots.map((s) => s.id));
  });

  it('invalid settings show the error and do not save', async () => {
    const admin = fakeAdmin();
    render(<SettingsView shop={shop} copy={copy} admin={admin} chime />);
    fireEvent.change(screen.getByLabelText('Slot 1 orders'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
    expect(await screen.findByText('Each slot needs room for at least 1 order')).toBeTruthy();
    expect(admin.updateShopConfig).not.toHaveBeenCalled();
  });

  it('chime switch saves at once', async () => {
    const admin = fakeAdmin();
    render(<SettingsView shop={shop} copy={copy} admin={admin} chime />);
    fireEvent.click(screen.getByRole('switch', { name: /sound for new orders/i }));
    await waitFor(() => expect(admin.setChime).toHaveBeenCalledWith(shop.slug, false));
  });
});

describe('demo mode', () => {
  it('demo mode shows read-only tabs', async () => {
    const admin = createDemoAdminRepository();
    render(
      <>
        <MenuView shop={shop} admin={admin} listSoldOut={noSoldOut} />
        <SettingsView shop={shop} copy={copy} admin={admin} chime />
      </>,
    );
    expect(screen.getAllByText('Editing needs live mode.')).toHaveLength(2);
    await screen.findByRole('listitem', { name: simple.name });
    expect((screen.getByRole('button', { name: /add item/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(row(simple.name)).getByRole('switch', { name: /sold out today/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /^save$/i }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('log out', () => {
  it('a live kitchen offers Log out on desktop and on phones', () => {
    render(<KitchenShell shop={shop} products={products} canLogOut />);
    expect(screen.getAllByRole('button', { name: /log out/i })).toHaveLength(2);
  });

  it('the demo kitchen has no Log out', () => {
    render(<KitchenShell shop={shop} products={products} />);
    expect(screen.queryByRole('button', { name: /log out/i })).toBeNull();
  });
});

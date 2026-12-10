// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { createDemoAdminRepository } from '@/lib/repo/demo-admin';
import { POLICY_PRESETS } from '@/lib/schemas';
import { MenuView } from '@/components/kitchen/MenuView';
import { SettingsView } from '@/components/kitchen/SettingsView';
import { config } from '@/tenants/eroor-demo/config';
import { copy } from '@/tenants/eroor-demo/copy';
import { products } from '@/tenants/eroor-demo/products';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function fakeAdmin(): ShopAdminRepository & { [K in keyof ShopAdminRepository]: ShopAdminRepository[K] } {
  return {
    editable: true,
    listAllProducts: vi.fn(async () => products),
    saveProduct: vi.fn(async (_slug, p) => p),
    setProductActive: vi.fn(async () => {}),
    setSoldOut: vi.fn(async () => {}),
    updateShopConfig: vi.fn(async (_slug, c) => c),
    updateShopCopy: vi.fn(async (_slug, c) => c),
    setChime: vi.fn(async () => {}),
  };
}

const simple = products.find((p) => p.orderStyle === 'simple')!;
const rowOf = async (name: string) => (await screen.findByText(name)).closest('li') as HTMLElement;

describe('MenuView', () => {
  it('adding an item saves a valid product', async () => {
    const repo = fakeAdmin();
    render(<MenuView shop={config} repo={repo} soldOutToday={[]} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add item' }));
    fireEvent.change(screen.getByLabelText(/item name/i), { target: { value: 'Plum Cake' } });
    fireEvent.change(screen.getByLabelText(/price/i), { target: { value: '650' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save item' }));
    await waitFor(() => expect(repo.saveProduct).toHaveBeenCalledTimes(1));
    const [slug, saved] = vi.mocked(repo.saveProduct).mock.calls[0];
    expect(slug).toBe(config.slug);
    expect(saved).toMatchObject({ id: 'plum-cake', pricePaise: 65000, orderStyle: 'simple', active: true });
  });

  it("sold out today toggles today's IST date", async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-15T20:00:00Z'));
    const repo = fakeAdmin();
    render(<MenuView shop={config} repo={repo} soldOutToday={[]} />);
    const row = await rowOf(simple.name);
    fireEvent.click(within(row).getByRole('switch', { name: /sold out today/i }));
    await waitFor(() => expect(repo.setSoldOut).toHaveBeenCalledWith(config.slug, '2026-12-16', [simple.id]));
  });

  it('hiding an item calls setProductActive(false)', async () => {
    const repo = fakeAdmin();
    render(<MenuView shop={config} repo={repo} soldOutToday={[]} />);
    const row = await rowOf(simple.name);
    fireEvent.click(within(row).getByRole('button', { name: 'Hide' }));
    await waitFor(() => expect(repo.setProductActive).toHaveBeenCalledWith(config.slug, simple.id, false));
  });

  it('shows option groups read-only for options products', async () => {
    const repo = fakeAdmin();
    const optioned = products.find((p) => p.orderStyle === 'options')!;
    render(<MenuView shop={config} repo={repo} soldOutToday={[]} />);
    const row = await rowOf(optioned.name);
    fireEvent.click(within(row).getByRole('button', { name: 'Edit' }));
    expect(screen.getByText(/ask us to change options/i)).toBeTruthy();
    expect(screen.queryByLabelText(/picture shape/i)).toBeNull();
  });
});

describe('SettingsView', () => {
  it('settings saves a picked policy preset', async () => {
    const repo = fakeAdmin();
    render(<SettingsView shop={config} copy={copy} chime repo={repo} />);
    fireEvent.click(screen.getByLabelText(POLICY_PRESETS[1]));
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    await waitFor(() => expect(repo.updateShopConfig).toHaveBeenCalledTimes(1));
    const [, saved] = vi.mocked(repo.updateShopConfig).mock.calls[0];
    expect(saved.policies?.cancellation).toBe(POLICY_PRESETS[1]);
    expect(saved.slots.map((s) => s.id)).toEqual(config.slots.map((s) => s.id));
  });

  it('settings saves a picked shop design', async () => {
    const repo = fakeAdmin();
    render(<SettingsView shop={config} copy={copy} chime repo={repo} />);
    fireEvent.click(screen.getByRole('radio', { name: /Ganache/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    await waitFor(() => expect(repo.updateShopConfig).toHaveBeenCalledTimes(1));
    expect(vi.mocked(repo.updateShopConfig).mock.calls[0][1].themePreset).toBe('ganache');
  });

  it('invalid settings show the error and do not save', async () => {
    const repo = fakeAdmin();
    render(<SettingsView shop={config} copy={copy} chime repo={repo} />);
    fireEvent.change(screen.getByLabelText('Orders in slot 1'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(repo.updateShopConfig).not.toHaveBeenCalled();
  });
});

describe('demo mode', () => {
  it('demo mode shows read-only tabs', async () => {
    const repo = createDemoAdminRepository();
    render(<MenuView shop={config} repo={repo} soldOutToday={[]} />);
    expect(await screen.findAllByText('Editing needs live mode.')).toHaveLength(1);
    expect((screen.getByRole('button', { name: 'Add item' }) as HTMLButtonElement).disabled).toBe(true);
    cleanup();
    render(<SettingsView shop={config} copy={copy} chime repo={repo} />);
    expect(screen.getByText('Editing needs live mode.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Save settings' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

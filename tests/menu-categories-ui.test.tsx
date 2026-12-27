// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { CategoriesEditor } from '@/components/kitchen/CategoriesEditor';
import { MenuView } from '@/components/kitchen/MenuView';
import { ProductEditor } from '@/components/kitchen/ProductEditor';
import { MenuClient } from '@/components/menu/MenuClient';
import type { CategoryDef, ShopConfig } from '@/lib/types';
import { config } from '@/tenants/eroor-demo/config';
import { products } from '@/tenants/eroor-demo/products';

vi.mock('next/navigation', () => ({ notFound: () => {}, usePathname: () => '/s/eroor-demo/menu' }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode; [k: string]: unknown }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

// eroor-demo: boxes (4 items), bakes (2), cakes (1), custom (1).
const ids = (list: CategoryDef[]) => list.map((c) => c.id);

function fakeAdmin(): ShopAdminRepository {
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

const renderEditor = (onSave = vi.fn(async () => true), categories = config.categories) => {
  render(<CategoriesEditor categories={categories} products={products} disabled={false} onSave={onSave} />);
  return onSave;
};

describe('CategoriesEditor', () => {
  it('renames, reorders and adds, then saves the new list in order', async () => {
    const onSave = renderEditor();
    fireEvent.change(screen.getByLabelText('Name of category 3'), { target: { value: 'Christmas plum cakes' } });
    fireEvent.click(screen.getByRole('button', { name: 'Move Christmas plum cakes up' }));
    fireEvent.change(screen.getByLabelText('New category name'), { target: { value: 'Jar cakes' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save categories' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const [list, moves] = onSave.mock.calls[0] as unknown as [CategoryDef[], Record<string, string>];
    expect(ids(list)).toEqual(['boxes', 'cakes', 'bakes', 'custom', 'jar-cakes']);
    expect(list[1].label).toBe('Christmas plum cakes');
    expect(moves).toEqual({});
  });

  it('asks where items go before deleting a category that has some', async () => {
    const onSave = renderEditor();
    const row = screen.getByLabelText('Name of category 2').closest('li')!;
    expect(within(row).getByText('2 items')).toBeTruthy();
    fireEvent.click(within(row).getByRole('button', { name: 'Delete' }));
    const panel = screen.getByRole('group', { name: 'Delete Rolls & Loaves' });
    fireEvent.change(within(panel).getByLabelText('Move its items to'), { target: { value: 'cakes' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Move items and delete' }));
    // Cakes now holds its own item plus the two moved ones.
    expect(screen.getByLabelText('Name of category 2').closest('li')!.textContent).toContain('3 items');
    fireEvent.click(screen.getByRole('button', { name: 'Save categories' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    const [list, moves] = onSave.mock.calls[0] as unknown as [CategoryDef[], Record<string, string>];
    expect(ids(list)).toEqual(['boxes', 'cakes', 'custom']);
    expect(moves).toEqual({ bakes: 'cakes' });
  });

  it('deletes an empty category straight away and keeps at least one', async () => {
    const onSave = renderEditor(undefined, [...config.categories, { id: 'empty', label: 'Empty' }]);
    fireEvent.click(screen.getByLabelText('Name of category 5').closest('li')!.querySelector('button:last-of-type')!);
    expect(screen.queryByDisplayValue('Empty')).toBeNull();
    cleanup();
    renderEditor(onSave, [{ id: 'cakes', label: 'Cakes' }]);
    expect((screen.getByRole('button', { name: 'Delete' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('stops at 12 categories and refuses repeats or blank names', async () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, label: `Cat ${i}` }));
    const onSave = renderEditor(undefined, twelve);
    expect((screen.getByRole('button', { name: 'Add' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/most categories allowed/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Name of category 2'), { target: { value: 'cat 0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save categories' }));
    expect(screen.getByRole('alert').textContent).toMatch(/two categories called/);
    fireEvent.change(screen.getByLabelText('Name of category 2'), { target: { value: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save categories' }));
    expect(screen.getByRole('alert').textContent).toBe('Give each category a name');
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe('MenuView categories', () => {
  it('moves items first, then saves the list, then tells the kitchen', async () => {
    const repo = fakeAdmin();
    const onShopChange = vi.fn();
    render(<MenuView shop={config} repo={repo} soldOutToday={[]} onShopChange={onShopChange} />);
    const row = (await screen.findByDisplayValue('Rolls & Loaves')).closest('li')!;
    await waitFor(() => expect(within(row).getByText('2 items')).toBeTruthy());
    fireEvent.click(within(row).getByRole('button', { name: 'Delete' }));
    fireEvent.change(screen.getByLabelText('Move its items to'), { target: { value: 'custom' } });
    fireEvent.click(screen.getByRole('button', { name: 'Move items and delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save categories' }));
    await waitFor(() => expect(onShopChange).toHaveBeenCalledTimes(1));
    const moved = vi.mocked(repo.saveProduct).mock.calls.map(([, p]) => p);
    expect(moved.map((p) => p.category)).toEqual(['custom', 'custom']);
    expect(moved.map((p) => p.id).sort()).toEqual(products.filter((p) => p.category === 'bakes').map((p) => p.id).sort());
    const [, savedConfig] = vi.mocked(repo.updateShopConfig).mock.calls[0];
    expect(ids(savedConfig.categories)).toEqual(['boxes', 'cakes', 'custom']);
    expect(vi.mocked(repo.saveProduct).mock.invocationCallOrder[1]).toBeLessThan(vi.mocked(repo.updateShopConfig).mock.invocationCallOrder[0]);
  });

  it('shows each item with its category name', async () => {
    render(<MenuView shop={config} repo={fakeAdmin()} soldOutToday={[]} />);
    const cake = products.find((p) => p.category === 'cakes')!;
    const row = (await screen.findByText(cake.name)).closest('li')!;
    expect(row.textContent).toContain('Celebration Cakes');
  });
});

describe('ProductEditor categories', () => {
  const base = { takenIds: new Set<string>(), nextSort: 9, disabled: false, onCancel: () => {} };

  it("starts a new item in the baker's first category", async () => {
    const shop: ShopConfig = { ...config, categories: [{ id: 'jar-cakes', label: 'Jar cakes' }, ...config.categories] };
    const onSave = vi.fn(async () => true);
    render(<ProductEditor shop={shop} onSave={onSave} {...base} />);
    expect((screen.getByLabelText('Category') as HTMLSelectElement).value).toBe('jar-cakes');
  });

  it('adds a new category from inside the item and picks it', async () => {
    let shop: ShopConfig = config;
    const onAddCategory = vi.fn(async (label: string) => {
      shop = { ...shop, categories: [...shop.categories, { id: 'brownies', label }] };
      rerender(<ProductEditor shop={shop} onSave={vi.fn(async () => true)} onAddCategory={onAddCategory} {...base} />);
      return { id: 'brownies' };
    });
    const { rerender } = render(<ProductEditor shop={shop} onSave={vi.fn(async () => true)} onAddCategory={onAddCategory} {...base} />);
    fireEvent.click(screen.getByRole('button', { name: '+ New category' }));
    fireEvent.change(screen.getByLabelText('New category name'), { target: { value: 'Brownies' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add category' }));
    await waitFor(() => expect((screen.getByLabelText('Category') as HTMLSelectElement).value).toBe('brownies'));
    expect(onAddCategory).toHaveBeenCalledWith('Brownies');
  });

  it('shows the error when a category cannot be added', async () => {
    render(<ProductEditor shop={config} onSave={vi.fn(async () => true)} onAddCategory={async () => ({ error: 'You can have up to 12 categories' })} {...base} />);
    fireEvent.click(screen.getByRole('button', { name: '+ New category' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add category' }));
    expect((await screen.findByRole('alert')).textContent).toBe('You can have up to 12 categories');
  });
});

describe('storefront category tabs', () => {
  it("shows the baker's categories in order and hides empty ones", () => {
    const shop: ShopConfig = {
      ...config,
      categories: [{ id: 'cakes', label: 'Celebration Cakes' }, { id: 'nothing-yet', label: 'Nothing yet' }, ...config.categories.filter((c) => c.id !== 'cakes')],
    };
    render(<MenuClient shop={shop} products={products.filter((p) => p.active)} />);
    const tabs = within(screen.getByRole('group', { name: 'Menu categories' })).getAllByRole('button').map((b) => b.textContent);
    expect(tabs).toEqual(['All', 'Celebration Cakes', 'Macarons & Mini Cheesecakes', 'Rolls & Loaves', 'Custom Cakes']);
  });
});

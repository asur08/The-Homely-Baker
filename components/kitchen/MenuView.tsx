'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatInr } from '@/lib/format';
import { toIstDateString } from '@/lib/lead-time';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import { DEMO_EDIT_MESSAGE } from '@/lib/repo/demo-admin';
import { addCategory, resolveMove } from '@/lib/menu-categories';
import type { CategoryDef, Product, ShopConfig } from '@/lib/types';
import { CategoriesEditor } from '@/components/kitchen/CategoriesEditor';
import { ProductEditor } from '@/components/kitchen/ProductEditor';
import { ProductVisual } from '@/components/ui/ProductVisual';
import { pushToast } from '@/components/ui/ToastStack';

interface MenuViewProps {
  shop: ShopConfig;
  repo: ShopAdminRepository;
  /** Product ids already marked sold out for today (IST). */
  soldOutToday: string[];
  /** Called with the saved shop after categories change, so the rest of the kitchen sees them. */
  onShopChange?: (shop: ShopConfig) => void;
}

const pill = 'rounded-full border border-ink/20 px-3 py-1 text-sm font-semibold disabled:opacity-40';

/** The kitchen Menu tab: every item, with price, Hide/Show, "Sold out today" and an editor. */
export function MenuView({ shop, repo, soldOutToday, onShopChange }: MenuViewProps) {
  const [items, setItems] = useState<Product[]>([]);
  const [soldOut, setSoldOut] = useState<string[]>(soldOutToday);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const readOnly = !repo.editable;

  const load = useCallback(async () => setItems(await repo.listAllProducts(shop.slug)), [repo, shop.slug]);
  useEffect(() => {
    void load().catch(() => pushToast("Couldn't load the menu", 'accent'));
  }, [load]);

  const takenIds = useMemo(() => new Set(items.map((p) => p.id)), [items]);
  const nextSort = items.reduce((max, p) => Math.max(max, p.sort), -1) + 1;

  const attempt = async (fn: () => Promise<unknown>, done?: string) => {
    try {
      await fn();
      if (done) pushToast(done, 'success');
      return true;
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Action failed', 'accent');
      return false;
    }
  };

  const toggleSoldOut = (id: string) => {
    const next = soldOut.includes(id) ? soldOut.filter((x) => x !== id) : [...soldOut, id];
    void attempt(async () => {
      await repo.setSoldOut(shop.slug, toIstDateString(new Date()), next);
      setSoldOut(next);
    });
  };

  const setActive = (p: Product, active: boolean) =>
    void attempt(async () => {
      await repo.setProductActive(shop.slug, p.id, active);
      setItems((list) => list.map((x) => (x.id === p.id ? { ...x, active } : x)));
    });

  const save = (product: Product) =>
    attempt(async () => {
      await repo.saveProduct(shop.slug, product);
      setEditing(null);
      await load();
    }, `${product.name} saved`);

  // Items in a deleted category move first; if that stops halfway the old category is still there.
  const saveCategories = (categories: CategoryDef[], moves: Record<string, string>) =>
    attempt(async () => {
      for (const p of items) {
        const to = resolveMove(p.category, moves);
        if (to !== p.category) await repo.saveProduct(shop.slug, { ...p, category: to });
      }
      onShopChange?.(await repo.updateShopConfig(shop.slug, { ...shop, categories }));
      await load();
    }, 'Categories saved');

  const addCategoryFromEditor = async (label: string): Promise<{ id: string } | { error: string }> => {
    const r = addCategory(shop.categories, label, items.map((p) => p.category));
    if ('error' in r) return r;
    try {
      onShopChange?.(await repo.updateShopConfig(shop.slug, { ...shop, categories: r.list }));
      return { id: r.list[r.list.length - 1].id };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Couldn't add the category. Try again." };
    }
  };

  const categoryLabel = (id: string) => shop.categories.find((c) => c.id === id)?.label;

  return (
    <section className="space-y-4">
      {readOnly && <p className="rounded-xl bg-butter/60 p-3 text-sm">{DEMO_EDIT_MESSAGE}</p>}
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-semibold">Menu</h2>
        <button type="button" className={pill} disabled={readOnly} onClick={() => setEditing('new')}>
          Add item
        </button>
      </div>
      <CategoriesEditor
        key={JSON.stringify(shop.categories)}
        categories={shop.categories}
        products={items}
        disabled={readOnly}
        onSave={saveCategories}
      />
      {editing && (
        <ProductEditor
          key={editing === 'new' ? 'new' : editing.id}
          shop={shop}
          product={editing === 'new' ? undefined : editing}
          takenIds={takenIds}
          nextSort={nextSort}
          disabled={readOnly}
          onSave={save}
          onCancel={() => setEditing(null)}
          onAddCategory={readOnly ? undefined : addCategoryFromEditor}
        />
      )}
      <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-cream">
        {items.map((p) => {
          const isSoldOut = soldOut.includes(p.id);
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  aria-hidden="true"
                  style={{ backgroundColor: p.bg }}
                  className="h-12 w-12 flex-none overflow-hidden rounded-[14px] p-0.5 shadow-[inset_0_0_0_1.5px_rgba(59,34,24,0.12)]"
                >
                  <ProductVisual name={p.name} shape={p.shape} bg="transparent" image={p.image} withShadow={false} className="h-full w-full p-0" />
                </div>
                <div className="min-w-0">
                <p className="font-semibold">
                  {p.name}
                  {!p.active && <span className="ml-2 rounded-full bg-ink/10 px-2 py-0.5 text-xs">Hidden</span>}
                </p>
                <p className="text-sm text-ink/70">
                  {formatInr(p.pricePaise)}
                  {categoryLabel(p.category) && ` · ${categoryLabel(p.category)}`}
                </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={isSoldOut}
                  aria-label={`Sold out today: ${p.name}`}
                  disabled={readOnly}
                  onClick={() => toggleSoldOut(p.id)}
                  className={`${pill} ${isSoldOut ? 'bg-accent/15 text-accent-ink' : ''}`}
                >
                  {isSoldOut ? 'Sold out today' : 'Available today'}
                </button>
                <button type="button" className={pill} disabled={readOnly} onClick={() => setActive(p, !p.active)}>
                  {p.active ? 'Hide' : 'Show'}
                </button>
                <button type="button" className={pill} onClick={() => setEditing(p)}>
                  Edit
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

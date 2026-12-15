'use client';

import { useCallback, useEffect, useState } from 'react';
import { ProductEditor } from '@/components/kitchen/ProductEditor';
import { formatInr } from '@/lib/format';
import { toIstDateString } from '@/lib/lead-time';
import { getShopRepository } from '@/lib/repo';
import type { ShopAdminRepository } from '@/lib/repo/admin-types';
import type { Product, ShopConfig } from '@/lib/types';

type ListSoldOut = (slug: string, fromDay: string, toDay: string) => Promise<Record<string, string[]>>;

interface MenuViewProps {
  shop: ShopConfig;
  admin: ShopAdminRepository;
  /** Defaults to the shop repository; tests pass their own. */
  listSoldOut?: ListSoldOut;
}

const defaultListSoldOut: ListSoldOut = (slug, from, to) => getShopRepository().listSoldOut(slug, from, to);
const small = 'rounded-full border border-ink/20 px-3 py-1 text-xs font-semibold disabled:opacity-50';

/** Every item on the menu, with "sold out today", hide/show and edit. */
export function MenuView({ shop, admin, listSoldOut = defaultListSoldOut }: MenuViewProps) {
  const [items, setItems] = useState<Product[]>([]);
  const [soldOut, setSoldOut] = useState<string[]>([]);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = toIstDateString(new Date());
  const locked = !admin.editable;

  useEffect(() => {
    let live = true;
    Promise.all([admin.listAllProducts(shop.slug), listSoldOut(shop.slug, today, today)])
      .then(([list, byDay]) => {
        if (!live) return;
        setItems([...list].sort((a, b) => a.sort - b.sort));
        setSoldOut(byDay[today] ?? []);
      })
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : 'Could not load the menu.'));
    return () => {
      live = false;
    };
  }, [admin, listSoldOut, shop.slug, today]);

  const run = useCallback(async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That did not save. Try again.');
    }
  }, []);

  const toggleSoldOut = (id: string) =>
    run(async () => {
      const next = soldOut.includes(id) ? soldOut.filter((x) => x !== id) : [...soldOut, id];
      await admin.setSoldOut(shop.slug, today, next);
      setSoldOut(next);
    });

  const toggleActive = (p: Product) =>
    run(async () => {
      await admin.setProductActive(shop.slug, p.id, !p.active);
      setItems((list) => list.map((x) => (x.id === p.id ? { ...x, active: !p.active } : x)));
    });

  async function save(product: Product) {
    const saved = await admin.saveProduct(shop.slug, product);
    setItems((list) => (list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [...list, saved]));
    setEditing(null);
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">Menu</h2>
        <button type="button" className={small} disabled={locked || editing !== null} onClick={() => setEditing('new')}>
          Add item
        </button>
      </div>
      {locked && <p className="rounded-xl bg-butter/60 px-3 py-2 text-sm">Editing needs live mode.</p>}
      {error && <p role="alert" className="text-sm font-medium text-accent">{error}</p>}
      {editing && (
        <ProductEditor
          product={editing === 'new' ? null : editing}
          takenIds={new Set(items.map((p) => p.id))}
          nextSort={items.reduce((max, p) => Math.max(max, p.sort + 1), 0)}
          leadDays={shop.customLeadDays}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}
      <ul className="space-y-2">
        {items.map((p) => {
          const out = soldOut.includes(p.id);
          return (
            <li key={p.id} aria-label={p.name} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/10 bg-cream px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{p.name}</p>
                <p className="text-xs text-ink/80">
                  {formatInr(p.pricePaise)}
                  {!p.active && <span className="ml-2 rounded-full bg-ink/10 px-2 py-0.5 font-semibold">Hidden</span>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={out}
                  aria-label="Sold out today"
                  disabled={locked}
                  onClick={() => void toggleSoldOut(p.id)}
                  className={`${small} ${out ? 'bg-accent text-cream' : ''}`}
                >
                  {out ? 'Sold out today' : 'Available today'}
                </button>
                <button type="button" className={small} disabled={locked} onClick={() => void toggleActive(p)}>
                  {p.active ? 'Hide' : 'Show'}
                </button>
                <button type="button" className={small} disabled={locked || editing !== null} onClick={() => setEditing(p)}>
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

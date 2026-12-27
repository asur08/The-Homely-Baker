'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  addCategory,
  categoriesError,
  itemCounts,
  MAX_CATEGORIES,
  MAX_CATEGORY_LABEL,
  moveCategory,
} from '@/lib/menu-categories';
import type { CategoryDef, Product } from '@/lib/types';

interface CategoriesEditorProps {
  categories: CategoryDef[];
  /** Every item, hidden ones included, so deleting a category never strands one. */
  products: Product[];
  disabled: boolean;
  /** Saves the new list; moves maps a deleted category's id to where its items go. */
  onSave: (categories: CategoryDef[], moves: Record<string, string>) => Promise<boolean>;
}

const field = 'min-w-0 flex-1 rounded-xl border border-ink/20 bg-white px-3 py-2 text-base disabled:opacity-60';
const pill = 'inline-flex min-h-11 items-center justify-center rounded-full border border-ink/20 px-3 text-sm font-semibold disabled:opacity-40';

/** Kitchen Menu tab: add, rename, reorder and delete the categories customers see as tabs. */
export function CategoriesEditor({ categories, products, disabled, onSave }: CategoriesEditorProps) {
  const [draft, setDraft] = useState<CategoryDef[]>(categories);
  const [moves, setMoves] = useState<Record<string, string>>({});
  const [newLabel, setNewLabel] = useState('');
  const [deleting, setDeleting] = useState<{ id: string; to: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const counts = useMemo(() => itemCounts(products, moves), [products, moves]);
  const changed = JSON.stringify(draft) !== JSON.stringify(categories);
  // Ids items still point at, so a new category never takes over a deleted one's items.
  const usedIds = useMemo(() => products.map((p) => p.category), [products]);

  const rename = (id: string, label: string) => setDraft((list) => list.map((c) => (c.id === id ? { ...c, label } : c)));

  const add = () => {
    const r = addCategory(draft, newLabel, usedIds);
    if ('error' in r) return setError(r.error);
    setDraft(r.list);
    setNewLabel('');
    setError(null);
  };

  const remove = (id: string, to?: string) => {
    if (draft.length <= 1) return setError('Keep at least one category');
    if (to) setMoves((m) => ({ ...m, [id]: to }));
    setDraft((list) => list.filter((c) => c.id !== id));
    setDeleting(null);
    setError(null);
  };

  const askRemove = (c: CategoryDef) => {
    if ((counts.get(c.id) ?? 0) === 0) return remove(c.id);
    const to = draft.find((x) => x.id !== c.id)?.id;
    if (!to) return setError('Keep at least one category');
    setDeleting({ id: c.id, to });
  };

  async function save() {
    const list = draft.map((c) => ({ ...c, label: c.label.trim() }));
    const problem = categoriesError(list);
    if (problem) return setError(problem);
    setSaving(true);
    setError(null);
    const ok = await onSave(list, moves);
    setSaving(false);
    if (ok) setMoves({});
  }

  const reset = () => {
    setDraft(categories);
    setMoves({});
    setDeleting(null);
    setError(null);
  };

  const deletingCat = deleting && draft.find((c) => c.id === deleting.id);

  return (
    <section aria-labelledby="menu-categories-heading" className="space-y-3 rounded-2xl border border-ink/10 bg-cream p-4">
      <div>
        <h3 id="menu-categories-heading" className="font-heading text-base font-semibold">
          Categories
        </h3>
        <p className="text-sm text-ink/70">
          Customers see these as tabs on your menu, in this order. A category with nothing on show stays hidden.
        </p>
      </div>
      <ol className="space-y-2">
        {draft.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-center gap-2">
            <input
              aria-label={`Name of category ${i + 1}`}
              className={field}
              maxLength={MAX_CATEGORY_LABEL}
              value={c.label}
              disabled={disabled}
              onChange={(e) => rename(c.id, e.target.value)}
            />
            <span className="w-20 shrink-0 text-sm text-ink/70">{counts.get(c.id) ?? 0} items</span>
            <button type="button" className={pill} aria-label={`Move ${c.label} up`} disabled={disabled || i === 0} onClick={() => setDraft((l) => moveCategory(l, c.id, -1))}>
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={pill}
              aria-label={`Move ${c.label} down`}
              disabled={disabled || i === draft.length - 1}
              onClick={() => setDraft((l) => moveCategory(l, c.id, 1))}
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className={pill} disabled={disabled || draft.length <= 1} onClick={() => askRemove(c)}>
              Delete
            </button>
          </li>
        ))}
      </ol>
      {deleting && deletingCat && (
        <div role="group" aria-label={`Delete ${deletingCat.label}`} className="space-y-2 rounded-xl bg-butter/60 p-3 text-sm">
          <p>
            {deletingCat.label} has {counts.get(deleting.id)} items. Where should they go?
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Move its items to"
              className={field}
              value={deleting.to}
              onChange={(e) => setDeleting({ ...deleting, to: e.target.value })}
            >
              {draft
                .filter((c) => c.id !== deleting.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
            </select>
            <button type="button" className={pill} onClick={() => remove(deleting.id, deleting.to)}>
              Move items and delete
            </button>
            <button type="button" className="text-sm underline" onClick={() => setDeleting(null)}>
              Keep it
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label="New category name"
          placeholder="New category, like Jar cakes"
          className={field}
          maxLength={MAX_CATEGORY_LABEL}
          value={newLabel}
          disabled={disabled || draft.length >= MAX_CATEGORIES}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className={pill} disabled={disabled || draft.length >= MAX_CATEGORIES} onClick={add}>
          Add
        </button>
      </div>
      {draft.length >= MAX_CATEGORIES && <p className="text-sm text-ink/70">You have the most categories allowed ({MAX_CATEGORIES}).</p>}
      {error && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error}
        </p>
      )}
      {changed && (
        <div className="flex items-center gap-3">
          <button type="button" disabled={disabled || saving} onClick={() => void save()} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-cream disabled:opacity-40">
            Save categories
          </button>
          <button type="button" className="text-sm underline" onClick={reset}>
            Undo changes
          </button>
        </div>
      )}
    </section>
  );
}

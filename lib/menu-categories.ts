import { z } from 'zod';
import type { CategoryDef, Product } from '@/lib/types';

/** How many menu categories a baker can have, and how long each name can be. */
export const MAX_CATEGORIES = 12;
export const MAX_CATEGORY_LABEL = 40;

/** Category ids stay simple so they are safe in links (?category=...). Same rule as migration 0022. */
const CATEGORY_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;

/**
 * The rules for a baker's own categories, checked before every save (and again by the
 * database, migration 0022). The shop config schema stays lenient when reading a shop.
 */
export const CategoryListSchema = z
  .array(
    z.object({
      id: z.string().regex(CATEGORY_ID, 'Category id is not valid'),
      label: z
        .string()
        .trim()
        .min(1, 'Give each category a name')
        .max(MAX_CATEGORY_LABEL, `Keep category names under ${MAX_CATEGORY_LABEL} characters`),
    }),
  )
  .min(1, 'Keep at least one category')
  .max(MAX_CATEGORIES, `You can have up to ${MAX_CATEGORIES} categories`)
  .superRefine((list, ctx) => {
    const ids = new Set<string>();
    const labels = new Set<string>();
    for (const c of list) {
      if (ids.has(c.id)) ctx.addIssue({ code: 'custom', message: 'Two categories share an id' });
      const key = c.label.trim().toLowerCase();
      if (labels.has(key)) ctx.addIssue({ code: 'custom', message: `There are two categories called "${c.label.trim()}"` });
      ids.add(c.id);
      labels.add(key);
    }
  });

/** The first problem with a category list in plain words, or null when it can be saved. */
export function categoriesError(list: CategoryDef[]): string | null {
  const r = CategoryListSchema.safeParse(list);
  return r.success ? null : (r.error.issues[0]?.message ?? 'Check your categories');
}

/** "Brownies & Blondies" becomes "brownies-blondies"; a name with no a-z letters becomes "category". */
export function categoryIdFor(label: string, taken: Set<string>): string {
  const base =
    label
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30)
      .replace(/-+$/, '') || 'category';
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

type Edit = { list: CategoryDef[] } | { error: string };

/** Adds a category at the end, or says why it can't be added. */
export function addCategory(list: CategoryDef[], label: string, alsoTaken: Iterable<string> = []): Edit {
  const name = label.trim();
  if (!name) return { error: 'Type a name for the category' };
  if (list.length >= MAX_CATEGORIES) return { error: `You can have up to ${MAX_CATEGORIES} categories` };
  const id = categoryIdFor(name, new Set([...list.map((c) => c.id), ...alsoTaken]));
  const next = [...list, { id, label: name }];
  const error = categoriesError(next);
  return error ? { error } : { list: next };
}

/** Moves one category up (-1) or down (+1); at either end nothing changes. */
export function moveCategory(list: CategoryDef[], id: string, delta: -1 | 1): CategoryDef[] {
  const from = list.findIndex((c) => c.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** Where items in a deleted category end up, following any chain of moves (a → b, then b → c). */
export function resolveMove(categoryId: string, moves: Record<string, string>): string {
  let id = categoryId;
  const seen = new Set<string>();
  while (moves[id] && !seen.has(id)) {
    seen.add(id);
    id = moves[id];
  }
  return id;
}

/** How many items sit in each category once the pending moves are applied. */
export function itemCounts(products: Product[], moves: Record<string, string> = {}): Map<string, number> {
  const counts = new Map<string, number>();
  for (const p of products) {
    const id = resolveMove(p.category, moves);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/** The categories customers see, in the baker's order, leaving out those with no items on show. */
export function visibleCategories(categories: CategoryDef[], products: Product[]): CategoryDef[] {
  const used = new Set(products.filter((p) => p.active !== false).map((p) => p.category));
  return categories.filter((c) => used.has(c.id));
}

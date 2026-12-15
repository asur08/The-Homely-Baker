'use client';

import { useState } from 'react';
import { SimpleProductFields } from '@/components/signup/SimpleProductFields';
import { draftFromProduct, draftToSimpleInput, emptyProductDraft } from '@/lib/product-draft';
import { productFromSimpleInput, productIdFor } from '@/lib/shop-builder';
import type { Product } from '@/lib/types';

interface ProductEditorProps {
  /** null adds a new item. */
  product: Product | null;
  /** Ids already used in this shop, so a new item gets a fresh one. */
  takenIds: Set<string>;
  nextSort: number;
  leadDays: number;
  onSave: (product: Product) => Promise<void>;
  onCancel: () => void;
}

/** Add or edit one item. Option and box items keep their option groups; only basics change here. */
export function ProductEditor({ product, takenIds, nextSort, leadDays, onSave, onCancel }: ProductEditorProps) {
  const [draft, setDraft] = useState(() => (product ? draftFromProduct(product) : emptyProductDraft()));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const basicOnly = product !== null && (product.orderStyle === 'options' || product.orderStyle === 'box');

  async function save() {
    const check = draftToSimpleInput(draft);
    if ('error' in check) return setError(check.error);
    const input = check.input;
    let next: Product;
    if (!product) {
      next = productFromSimpleInput(input, productIdFor(input.name, takenIds), nextSort, leadDays);
    } else {
      const basics = { name: input.name, description: input.description, pricePaise: input.pricePaise };
      next = basicOnly
        ? { ...product, ...basics }
        : { ...product, ...basics, category: input.category, shape: input.shape, bg: input.bg, eggless: input.eggless, veg: input.veg, orderStyle: input.orderStyle };
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save. Try again.');
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-4">
      <h3 className="font-display text-lg font-semibold">{product ? `Edit ${product.name}` : 'New item'}</h3>
      <SimpleProductFields idPrefix="pe" value={draft} onChange={setDraft} basicOnly={basicOnly} />
      {basicOnly && product?.options?.length ? (
        <div className="rounded-xl bg-butter/50 p-3 text-sm">
          <p className="font-medium">Options</p>
          <ul className="list-disc pl-5">
            {product.options.map((g) => (
              <li key={g.id}>{g.label}</li>
            ))}
          </ul>
          <p className="mt-1 text-ink/80">Ask us to change options.</p>
        </div>
      ) : basicOnly ? (
        <p className="text-sm text-ink/80">Box contents can&apos;t be changed here. Ask us to change options.</p>
      ) : null}
      {error && <p role="alert" className="text-sm font-medium text-accent">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={saving} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream disabled:opacity-50">
          Save item
        </button>
        <button type="button" onClick={onCancel} className="rounded-full border border-ink/20 px-4 py-2 text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}

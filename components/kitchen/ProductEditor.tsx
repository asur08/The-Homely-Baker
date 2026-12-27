'use client';

import { useState, type FormEvent } from 'react';
import { productFromInput, productIdFor } from '@/lib/shop-builder';
import type { Product, ShopConfig } from '@/lib/types';
import { SimpleProductFields, draftToInput, emptyProductDraft, type ProductDraft } from '@/components/signup/SimpleProductFields';
import { ProductPhotoField } from '@/components/kitchen/ProductPhotoField';
import { NewCategoryField } from '@/components/kitchen/NewCategoryField';

interface ProductEditorProps {
  shop: ShopConfig;
  /** The item to edit, or undefined to add a new one. */
  product?: Product;
  takenIds: Set<string>;
  nextSort: number;
  disabled: boolean;
  onSave: (product: Product) => Promise<boolean>;
  onCancel: () => void;
  /** Adds a category to the shop from inside the editor; leave out to hide "+ New category". */
  onAddCategory?: (label: string) => Promise<{ id: string } | { error: string }>;
}

const draftOf = (p: Product): ProductDraft => ({
  name: p.name,
  description: p.description ?? '',
  priceText: String(p.pricePaise / 100),
  category: p.category,
  shape: p.shape,
  bg: p.bg,
  eggless: p.eggless,
  veg: p.veg,
  orderStyle: p.orderStyle === 'enquiry' ? 'enquiry' : 'simple',
  allowInBox: Boolean(p.allowInBox),
});

/** Add or edit one menu item. Items with option groups or boxes keep those parts as they are. */
export function ProductEditor({ shop, product, takenIds, nextSort, disabled, onSave, onCancel, onAddCategory }: ProductEditorProps) {
  const limited = product !== undefined && (product.orderStyle === 'options' || product.orderStyle === 'box');
  // A new item starts in the baker's first category, which may no longer be "cakes".
  const [draft, setDraft] = useState<ProductDraft>(() =>
    product ? draftOf(product) : { ...emptyProductDraft(), category: shop.categories[0]?.id ?? emptyProductDraft().category },
  );
  // An item whose category was removed elsewhere still shows, so the baker can pick a new one.
  const categories = shop.categories.some((c) => c.id === draft.category)
    ? shop.categories
    : [...shop.categories, { id: draft.category, label: 'No category yet' }];
  const [image, setImage] = useState<string | undefined>(product?.image);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = draftToInput(draft);
    if ('error' in r) return setError(r.error);
    const { input } = r;
    let next: Product;
    if (!product) {
      next = productFromInput(input, productIdFor(input.name, takenIds), nextSort, shop.customLeadDays * 24);
    } else if (limited) {
      next = { ...product, name: input.name, pricePaise: input.pricePaise, description: input.description };
      if (!input.description) delete next.description;
    } else {
      const { description: _old, allowInBox: _oldAllowInBox, ...rest } = product;
      next = {
        ...rest,
        ...(input.description ? { description: input.description, tagline: input.description } : {}),
        ...(input.orderStyle === 'simple' && input.allowInBox !== undefined ? { allowInBox: input.allowInBox } : {}),
        name: input.name,
        pricePaise: input.pricePaise,
        category: input.category,
        shape: input.shape,
        bg: input.bg,
        eggless: input.eggless,
        veg: input.veg,
        orderStyle: input.orderStyle,
      };
    }
    if (image) next = { ...next, image };
    else delete next.image;
    setSaving(true);
    setError(null);
    const ok = await onSave(next);
    setSaving(false);
    if (!ok) setError("Couldn't save. Check your connection and try again.");
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-ink/15 bg-butter/40 p-4">
      <h3 className="text-sm font-semibold">{product ? `Edit ${product.name}` : 'New item'}</h3>
      <SimpleProductFields
        value={draft}
        onChange={setDraft}
        categories={categories}
        limited={limited}
      />
      {!limited && onAddCategory && (
        <NewCategoryField disabled={disabled || saving} onAdd={onAddCategory} onAdded={(id) => setDraft((d) => ({ ...d, category: id }))} />
      )}
      <ProductPhotoField shopSlug={shop.slug} image={image} disabled={disabled || saving} onChange={setImage} />
      {limited && product?.options && (
        <div className="rounded-xl bg-cream p-3 text-sm">
          <p className="font-semibold">Options: {product.options.map((o) => o.label).join(', ')}</p>
          <p className="text-ink/70">Ask us to change options.</p>
        </div>
      )}
      {limited && product?.orderStyle === 'box' && <p className="text-sm text-ink/70">Box sizes stay as they are. Ask us to change options.</p>}
      {error && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button type="submit" disabled={disabled || saving} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-cream disabled:opacity-40">
          Save item
        </button>
        <button type="button" onClick={onCancel} className="text-sm underline">
          Cancel
        </button>
      </div>
    </form>
  );
}

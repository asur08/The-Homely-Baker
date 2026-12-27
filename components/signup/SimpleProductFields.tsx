'use client';

import { useId } from 'react';
import { rupeesToPaise } from '@/lib/money-input';
import type { SimpleProductInput } from '@/lib/schemas';
import { DietMark } from '@/components/ui/DietMark';
import { dietMark } from '@/lib/diet';

export interface ProductDraft {
  name: string;
  description: string;
  priceText: string;
  category: string;
  shape: SimpleProductInput['shape'];
  bg: string;
  eggless: boolean;
  veg: boolean;
  orderStyle: SimpleProductInput['orderStyle'];
  allowInBox: boolean;
}

export const emptyProductDraft = (): ProductDraft => ({
  name: '',
  description: '',
  priceText: '',
  category: 'cakes',
  shape: 'round',
  bg: '#F4DCE2',
  eggless: false,
  // Most home bakes have no meat or fish, so an item starts without it; egg is asked plainly.
  veg: true,
  orderStyle: 'simple',
  allowInBox: false,
});

/** "bun maska" becomes "Bun maska" when the whole name is typed in small letters; anything else stays. */
export function tidyItemName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed !== trimmed.toLowerCase()) return name;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** A typed item as SimpleProductInput, or the first plain-words problem. */
export function draftToInput(d: ProductDraft): { input: SimpleProductInput } | { error: string } {
  if (!d.name.trim()) return { error: 'Give the item a name' };
  const price = rupeesToPaise(d.priceText);
  if ('error' in price) return { error: price.error };
  const description = d.description.trim();
  return {
    input: {
      name: d.name.trim(),
      ...(description ? { description } : {}),
      pricePaise: price.paise,
      category: d.category,
      shape: d.shape,
      bg: d.bg.toUpperCase(),
      eggless: d.eggless,
      veg: d.veg,
      orderStyle: d.orderStyle,
      ...(d.orderStyle === 'simple' ? { allowInBox: d.allowInBox } : {}),
    },
  };
}

interface SimpleProductFieldsProps {
  value: ProductDraft;
  onChange: (next: ProductDraft) => void;
  categories: { id: string; label: string }[];
  /** Fields locked for products with option groups or boxes. */
  limited?: boolean;
}

const input = 'w-full rounded-xl border border-ink/20 bg-white px-3 py-2.5 text-base';
const label = 'block space-y-1 text-sm font-medium';

/** The fields for one simple menu item; used at sign-up and in the kitchen Menu tab. */
export function SimpleProductFields({ value, onChange, categories, limited = false }: SimpleProductFieldsProps) {
  const id = useId();
  const set = <K extends keyof ProductDraft>(key: K, v: ProductDraft[K]) => onChange({ ...value, [key]: v });
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={label}>
        <span>Item name</span>
        <input
          className={input}
          value={value.name}
          onChange={(e) => set('name', e.target.value)}
          onBlur={() => {
            const tidy = tidyItemName(value.name);
            if (tidy !== value.name) set('name', tidy);
          }}
        />
      </label>
      <label className={label}>
        <span>Price (₹)</span>
        <input className={input} inputMode="numeric" value={value.priceText} onChange={(e) => set('priceText', e.target.value)} />
      </label>
      <label className={`${label} sm:col-span-2`}>
        <span>Short description (optional)</span>
        <input className={input} value={value.description} onChange={(e) => set('description', e.target.value)} />
      </label>
      {!limited && (
        <>
          <label className={label}>
            <span>Category</span>
            <select className={input} value={value.category} onChange={(e) => set('category', e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            <span>How customers order it</span>
            <select
              className={input}
              value={value.orderStyle}
              onChange={(e) => set('orderStyle', e.target.value as ProductDraft['orderStyle'])}
            >
              <option value="simple">Add to basket at this price</option>
              <option value="enquiry">Ask for a quote (custom)</option>
            </select>
          </label>
          <label className={label}>
            <span>Picture shape</span>
            <select className={input} value={value.shape} onChange={(e) => set('shape', e.target.value as ProductDraft['shape'])}>
              <option value="round">Round</option>
              <option value="square">Square</option>
              <option value="tall">Tall</option>
              <option value="wide">Wide</option>
            </select>
          </label>
          <label className={label}>
            <span>Picture colour</span>
            <input type="color" className="h-11 w-full rounded-xl border border-ink/20" value={value.bg} onChange={(e) => set('bg', e.target.value)} />
          </label>
          <fieldset className="space-y-1 text-sm">
            <legend className="font-medium">Does it have egg?</legend>
            <div className="flex gap-5">
              <label className="inline-flex min-h-11 items-center gap-2">
                <input type="radio" name={`${id}-egg`} checked={!value.eggless} onChange={() => set('eggless', false)} />
                Yes, it has egg
              </label>
              <label className="inline-flex min-h-11 items-center gap-2">
                <input type="radio" name={`${id}-egg`} checked={value.eggless} onChange={() => set('eggless', true)} />
                No, eggless
              </label>
            </div>
          </fieldset>
          <fieldset className="space-y-1 text-sm">
            <legend className="font-medium">Does it have meat or fish?</legend>
            <div className="flex gap-5">
              <label className="inline-flex min-h-11 items-center gap-2">
                <input type="radio" name={`${id}-meat`} checked={!value.veg} onChange={() => set('veg', false)} />
                Yes
              </label>
              <label className="inline-flex min-h-11 items-center gap-2">
                <input type="radio" name={`${id}-meat`} checked={value.veg} onChange={() => set('veg', true)} />
                No
              </label>
            </div>
          </fieldset>
          {value.orderStyle === 'simple' && (
            <label className="inline-flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={value.allowInBox} onChange={(e) => set('allowInBox', e.target.checked)} />
              Allow in Build-Your-Own Box
            </label>
          )}
          <p className="flex items-center gap-2 text-sm text-steel sm:col-span-2" data-testid="diet-preview">
            <DietMark product={value} />
            {dietMark(value) === 'veg'
              ? 'Customers will see the green veg mark.'
              : 'Customers will see the brown non-veg mark. By law, anything with egg gets it, even with no meat.'}
          </p>
        </>
      )}
    </div>
  );
}

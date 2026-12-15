'use client';

import type { ProductDraft } from '@/lib/product-draft';

export const fieldClass = 'w-full rounded-xl border border-ink/20 bg-white px-3 py-2.5 text-base text-ink';
export const labelClass = 'block text-sm font-medium text-ink';

interface SimpleProductFieldsProps {
  value: ProductDraft;
  onChange: (next: ProductDraft) => void;
  /** Unique per form row, so labels point at the right inputs. */
  idPrefix: string;
  /** Shown under the price box. */
  priceError?: string | null;
  /** For option and box items only name, price and description can change. */
  basicOnly?: boolean;
}

/** Name, price, description and a few yes/no facts about one menu item. */
export function SimpleProductFields({ value, onChange, idPrefix, priceError, basicOnly }: SimpleProductFieldsProps) {
  const set = <K extends keyof ProductDraft>(key: K, v: ProductDraft[K]) => onChange({ ...value, [key]: v });
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor={id('name')} className={labelClass}>Item name</label>
        <input id={id('name')} className={fieldClass} value={value.name} maxLength={60} onChange={(e) => set('name', e.target.value)} />
      </div>
      <div>
        <label htmlFor={id('price')} className={labelClass}>Price in ₹ (whole rupees)</label>
        <input id={id('price')} className={fieldClass} value={value.price} inputMode="numeric" placeholder="650" onChange={(e) => set('price', e.target.value)} />
        {priceError && <p className="mt-1 text-sm text-accent">{priceError}</p>}
      </div>
      {!basicOnly && (
        <div>
          <label htmlFor={id('style')} className={labelClass}>How customers order it</label>
          <select id={id('style')} className={fieldClass} value={value.orderStyle} onChange={(e) => set('orderStyle', e.target.value as ProductDraft['orderStyle'])}>
            <option value="simple">Fixed price, add to tray</option>
            <option value="enquiry">Starting price, ask me for a quote</option>
          </select>
        </div>
      )}
      <div className="sm:col-span-2">
        <label htmlFor={id('desc')} className={labelClass}>Description (optional)</label>
        <textarea id={id('desc')} className={fieldClass} rows={2} maxLength={300} value={value.description} onChange={(e) => set('description', e.target.value)} />
      </div>
      {!basicOnly && (
        <>
          <div>
            <label htmlFor={id('cat')} className={labelClass}>Kind</label>
            <select id={id('cat')} className={fieldClass} value={value.category} onChange={(e) => set('category', e.target.value)}>
              <option value="cakes">Cake</option>
              <option value="bakes">Bake or treat</option>
            </select>
          </div>
          <div>
            <label htmlFor={id('shape')} className={labelClass}>Picture shape</label>
            <select id={id('shape')} className={fieldClass} value={value.shape} onChange={(e) => set('shape', e.target.value as ProductDraft['shape'])}>
              <option value="round">Round</option>
              <option value="square">Square</option>
              <option value="tall">Tall</option>
              <option value="wide">Wide</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={value.eggless} onChange={(e) => set('eggless', e.target.checked)} /> Eggless
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={value.veg} onChange={(e) => set('veg', e.target.checked)} /> Vegetarian
          </label>
        </>
      )}
    </div>
  );
}

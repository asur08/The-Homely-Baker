'use client';

import { useState } from 'react';
import { formatInr } from '@/lib/format';
import { rupeesToPaise } from '@/lib/money-input';
import type { Product } from '@/lib/types';

interface CostEditorProps {
  products: Product[];
  costs: Record<string, number>;
  onSave: (productId: string, costPaise: number | null) => Promise<boolean>;
}

/** Type what one of each item costs to make. Private to the kitchen. */
export function CostEditor({ products, costs, onSave }: CostEditorProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const items = products.filter((p) => p.active && p.orderStyle !== 'enquiry');

  const save = async (productId: string) => {
    const raw = (drafts[productId] ?? '').trim();
    let value: number | null = null;
    if (raw !== '') {
      const parsed = rupeesToPaise(raw);
      if ('error' in parsed) {
        setErrors((e) => ({ ...e, [productId]: parsed.error.replace('price', 'cost') }));
        return;
      }
      value = parsed.paise;
    }
    setErrors(({ [productId]: _gone, ...rest }) => {
      void _gone;
      return rest;
    });
    if (await onSave(productId, value)) {
      setDrafts(({ [productId]: _done, ...rest }) => {
        void _done;
        return rest;
      });
    }
  };

  return (
    <details className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-3">
      <summary className="cursor-pointer text-xs font-semibold text-ink">Type in what each item costs you to make</summary>
      <p className="mt-2 text-[11px] text-ink/75">
        Ingredients and packing for one of each, in whole rupees. Only you see this. Leave blank to remove.
      </p>
      <ul className="mt-2 divide-y divide-ink/10">
        {items.map((p) => {
          const id = `cost-${p.id}`;
          const current = costs[p.id];
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <label htmlFor={id} className="min-w-0 text-sm text-ink">
                {p.name} <span className="text-[11px] text-ink/75">· sells at {formatInr(p.pricePaise)}</span>
              </label>
              <span className="flex items-center gap-1.5">
                <input
                  id={id}
                  type="text"
                  inputMode="numeric"
                  value={drafts[p.id] ?? (current === undefined ? '' : String(current / 100))}
                  onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
                  placeholder="₹ cost"
                  className="w-20 rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-2 py-1 text-sm text-ink placeholder:text-ink/55 focus:border-ink focus:outline-none"
                />
                <button
                  type="button"
                  disabled={drafts[p.id] === undefined}
                  onClick={() => void save(p.id)}
                  className="rounded-full bg-ink px-3 py-1 text-[11px] font-bold text-cream disabled:opacity-40"
                >
                  Save
                </button>
              </span>
              {errors[p.id] && <p role="alert" className="w-full text-[11px] font-medium text-accent">{errors[p.id]}</p>}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

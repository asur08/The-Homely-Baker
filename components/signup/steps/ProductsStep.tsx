'use client';

import { SimpleProductFields } from '@/components/signup/SimpleProductFields';
import { draftToSimpleInput, emptyProductDraft } from '@/lib/product-draft';
import type { StepProps } from '@/components/signup/steps/types';

const small = 'rounded-full border border-ink/20 px-3 py-1 text-sm disabled:opacity-50';

/** Screen 5: up to 10 menu items. More can be added later from the kitchen. */
export function ProductsStep({ state, update }: StepProps) {
  return (
    <div className="space-y-6">
      {state.products.map((d, i) => {
        const check = draftToSimpleInput(d);
        const priceError = d.price.trim() && 'error' in check && /price|rupee|₹/i.test(check.error) ? check.error : null;
        return (
          <div key={i} className="space-y-2 rounded-2xl border border-ink/10 p-4">
            <SimpleProductFields
              idPrefix={`su-p${i}`}
              value={d}
              priceError={priceError}
              onChange={(next) => update({ products: state.products.map((p, j) => (j === i ? next : p)) })}
            />
            {state.products.length > 1 && (
              <button type="button" className={small} onClick={() => update({ products: state.products.filter((_, j) => j !== i) })}>
                Remove this item
              </button>
            )}
          </div>
        );
      })}
      <button type="button" className={small} disabled={state.products.length >= 10} onClick={() => update({ products: [...state.products, emptyProductDraft()] })}>
        Add another item
      </button>
    </div>
  );
}

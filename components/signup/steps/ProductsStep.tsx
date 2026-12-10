'use client';

import { SimpleProductFields, emptyProductDraft } from '@/components/signup/SimpleProductFields';
import { hintClass, type StepProps } from '@/components/signup/steps/ui';

const CATEGORIES = [
  { id: 'cakes', label: 'Cakes' },
  { id: 'bakes', label: 'Bakes & treats' },
];

/** Screen 5: the first 1–10 menu items. Photos are optional and come later. */
export function ProductsStep({ state, update }: StepProps) {
  return (
    <div className="space-y-4">
      <p className={hintClass}>Add a few items now. You can add more, change prices or hide items later in your kitchen.</p>
      {state.products.map((draft, i) => (
        <section key={i} className="space-y-3 rounded-2xl border border-ink/10 bg-butter/30 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Item {i + 1}</h3>
            {state.products.length > 1 && (
              <button
                type="button"
                className="text-sm underline"
                onClick={() => update({ products: state.products.filter((_, j) => j !== i) })}
              >
                Remove
              </button>
            )}
          </div>
          <SimpleProductFields
            value={draft}
            categories={CATEGORIES}
            onChange={(next) => update({ products: state.products.map((p, j) => (j === i ? next : p)) })}
          />
        </section>
      ))}
      {state.products.length < 10 && (
        <button
          type="button"
          className="text-sm font-semibold underline"
          onClick={() => update({ products: [...state.products, emptyProductDraft()] })}
        >
          Add another item
        </button>
      )}
    </div>
  );
}

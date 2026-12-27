'use client';

import { useState } from 'react';
import { MAX_CATEGORY_LABEL } from '@/lib/menu-categories';

interface NewCategoryFieldProps {
  disabled: boolean;
  /** Saves the new category and gives back its id, or an error in plain words. */
  onAdd: (label: string) => Promise<{ id: string } | { error: string }>;
  onAdded: (id: string) => void;
}

/** "+ New category" under the item editor's category picker, so a baker never has to leave the item. */
export function NewCategoryField({ disabled, onAdd, onAdded }: NewCategoryFieldProps) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button type="button" className="text-sm font-semibold underline disabled:opacity-40" disabled={disabled} onClick={() => setOpen(true)}>
        + New category
      </button>
    );
  }

  async function add() {
    setBusy(true);
    const r = await onAdd(label);
    setBusy(false);
    if ('error' in r) return setError(r.error);
    onAdded(r.id);
    setOpen(false);
    setLabel('');
    setError(null);
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label="New category name"
          className="min-w-0 flex-1 rounded-xl border border-ink/20 bg-white px-3 py-2 text-base"
          maxLength={MAX_CATEGORY_LABEL}
          value={label}
          autoFocus
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void add();
            }
          }}
        />
        <button type="button" className="rounded-full border border-ink/20 px-3 py-1.5 text-sm font-semibold disabled:opacity-40" disabled={busy} onClick={() => void add()}>
          Add category
        </button>
        <button type="button" className="text-sm underline" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

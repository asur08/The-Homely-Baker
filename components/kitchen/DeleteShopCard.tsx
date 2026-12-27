'use client';

import { useId, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { logOut } from '@/lib/push-client';

/**
 * "Delete my shop" (improvement plan C6): the owner types the shop's link name to confirm. The shop,
 * its menu, orders and photos are removed for good, so the card asks them to download their data first.
 */
export function DeleteShopCard({ slug }: { slug: string }) {
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === slug.toLowerCase();

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!matches) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/shops/${encodeURIComponent(slug)}/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmSlug: typed.trim() }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message ?? 'Could not delete the shop. Please try again.');
      }
      await logOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the shop. Please try again.');
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-[var(--radius-card)] border border-accent/30 bg-white p-4" aria-labelledby={`${inputId}-title`}>
      <h2 id={`${inputId}-title`} className="font-heading text-lg font-semibold">
        Delete my shop
      </h2>
      <p className="text-sm text-ink/75">
        This removes your shop page, menu, orders, customers and photos for good. Download your data above first if you want to keep a copy.
      </p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-accent/40 px-4 text-sm font-semibold text-accent"
        >
          <Trash2 className="h-4 w-4" /> Delete my shop
        </button>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="space-y-2">
          <label htmlFor={inputId} className="block text-sm font-medium">
            Type <strong>{slug}</strong> to confirm
          </label>
          <input
            id={inputId}
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="w-full rounded-xl border border-ink/20 bg-white px-3 py-2.5 text-base"
          />
          {error && (
            <p role="alert" className="text-sm font-medium text-accent">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!matches || busy}
              className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-white disabled:opacity-40"
            >
              {busy ? 'Deleting…' : 'Delete for good'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-full border border-ink/20 px-4 text-sm font-semibold">
              Keep my shop
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

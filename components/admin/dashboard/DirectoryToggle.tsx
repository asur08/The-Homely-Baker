'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const button =
  'inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full border border-bk-ink/20 bg-white px-4 text-sm font-bold disabled:opacity-50';

/**
 * The admin's "Find a baker" switch for one shop. Hiding only takes the shop out of the public
 * directory: its own link, orders and kitchen keep working. Practice mode shows the button
 * switched off, since there is no live shop to change.
 */
export function DirectoryToggle({
  shopId,
  shopName,
  hidden,
  practice,
}: {
  shopId: string;
  shopName: string;
  hidden: boolean;
  practice: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/admin/shops/${encodeURIComponent(shopId)}/directory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hidden: !hidden }),
      });
      if (!r.ok) throw new Error(String(r.status));
      router.refresh();
    } catch {
      setError('Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        className={button}
        onClick={toggle}
        disabled={busy || practice}
        aria-label={`${hidden ? 'Show' : 'Hide'} ${shopName} ${hidden ? 'in' : 'from'} Find a baker`}
      >
        {busy ? 'Saving…' : hidden ? 'Show again' : 'Hide'}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

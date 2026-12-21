'use client';

import { useState } from 'react';
import { Ban } from 'lucide-react';
import { normalizeIndianPhone } from '@/lib/phone';
import { useShopSafetyStore } from '@/lib/shop-safety-client';
import { pushToast } from '@/components/ui/ToastStack';

/**
 * "Block this number" on an order or enquiry: the shop stops taking online orders and enquiries
 * from it (for fake or abusive orders). Tapping again unblocks.
 */
export function BlockNumberButton({ phone }: { phone: string }) {
  const number = normalizeIndianPhone(phone);
  const blocked = useShopSafetyStore((s) => s.safety.blockedPhones.includes(number));
  const setBlocked = useShopSafetyStore((s) => s.setBlocked);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!blocked && !window.confirm(`Stop taking online orders from ${number}? You can unblock it here any time.`)) return;
    setBusy(true);
    try {
      await setBlocked(number, !blocked);
      pushToast(blocked ? `${number} can order again` : `${number} is blocked`, 'info');
    } catch (e) {
      pushToast(e instanceof Error ? e.message : 'Could not save that. Please try again.', 'accent');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={busy}
      aria-pressed={blocked}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink/70 hover:text-ink disabled:opacity-50"
    >
      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
      {blocked ? 'Blocked · Unblock' : 'Block this number'}
    </button>
  );
}

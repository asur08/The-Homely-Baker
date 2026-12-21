'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { changeNoticeText } from '@/lib/shop-safety';
import { useShopSafety } from '@/lib/shop-safety-client';

const dismissKey = (slug: string) => `safety-seen:${slug}`;

/**
 * Warns the baker when the UPI ID, UPI name or WhatsApp number changed this week. If someone
 * else got into the login, this is where the baker finds out before customers pay the wrong UPI.
 */
export function SafetyNotice({ slug }: { slug: string }) {
  const { safety, loaded } = useShopSafety(slug);
  const newest = safety.recentChanges[0];
  const [seenId, setSeenId] = useState<number | null>(null);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem(dismissKey(slug)) ?? '');
    setSeenId(Number.isFinite(saved) && saved > 0 ? saved : null);
  }, [slug]);

  const text = changeNoticeText(safety.recentChanges);
  if (!loaded || !newest || !text || seenId === newest.id) return null;

  return (
    <div role="alert" data-testid="safety-notice" className="rounded-2xl border border-[#8A2238]/25 bg-[#FDE2E7] p-4 text-sm text-[#5C1526] print:hidden">
      <p className="flex items-start gap-2 font-semibold">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {text}
      </p>
      <p className="mt-1 pl-6">
        If you didn&apos;t make this change, set it back in Settings now, then sign out of other devices in your Google
        account. Customers pay the UPI ID on your page.
      </p>
      <div className="mt-2 pl-6">
        <button
          type="button"
          className="min-h-11 rounded-full border border-[#5C1526]/30 px-4 font-semibold"
          onClick={() => {
            window.localStorage.setItem(dismissKey(slug), String(newest.id));
            setSeenId(newest.id);
          }}
        >
          It was me
        </button>
      </div>
    </div>
  );
}

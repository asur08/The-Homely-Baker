'use client';

import { useEffect, useState } from 'react';

/** Shown once after sign-up (?welcome=1): the shop link to share, with a copy button. */
export function WelcomeBanner({ slug }: { slug: string }) {
  const [link, setLink] = useState(`/s/${slug}`);
  const [copied, setCopied] = useState(false);
  useEffect(() => setLink(`${window.location.origin}/s/${slug}`), [slug]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-2 rounded-[var(--radius-card)] border border-success/30 bg-success/10 p-4 text-sm">
      <p className="font-semibold">Your shop is ready. Share this link with your customers:</p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="rounded bg-cream px-2 py-1">{link}</code>
        <button type="button" onClick={() => void copy()} className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-cream">
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
    </div>
  );
}

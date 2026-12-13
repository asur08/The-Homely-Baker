'use client';

import { useEffect, useState } from 'react';

/** Shown once after sign-up: the shop link to share, with a copy button. */
export function WelcomeBanner({ slug }: { slug: string }) {
  const [link, setLink] = useState(`/s/${slug}`);
  const [copied, setCopied] = useState(false);
  useEffect(() => setLink(`${window.location.origin}/s/${slug}`), [slug]);

  return (
    <div className="mx-auto mt-4 max-w-5xl rounded-2xl border border-success/30 bg-success/10 p-4 text-ink">
      <p className="font-semibold">Your bakery is live. Share this link to take your first order:</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <code className="rounded-lg bg-cream px-3 py-1.5 text-sm">{link}</code>
        <button
          type="button"
          className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-cream"
          onClick={() => {
            void navigator.clipboard?.writeText(link).then(() => setCopied(true));
          }}
        >
          {copied ? 'Link copied — ready to share' : 'Copy link'}
        </button>
      </div>
    </div>
  );
}

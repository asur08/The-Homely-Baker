'use client';

import { useEffect, useState } from 'react';
import { PartyPopper } from 'lucide-react';
import { Floating } from '@/components/kitchen/KitchenDecor';
import { Donut } from '@/components/landing/Bakes';
import { shopLink } from '@/lib/share-kit';

/** Shown once after sign-up: the shop link to share, with a copy button. */
export function WelcomeBanner({ slug }: { slug: string }) {
  const [link, setLink] = useState(`/s/${slug}`);
  const [copied, setCopied] = useState(false);
  // The personal link (amma.<root>) when it is switched on, else <site>/s/<slug>.
  useEffect(() => setLink(shopLink(slug)), [slug]);

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[#DFF0E7] p-5 pr-24 text-ink sm:p-6 sm:pr-32">
      <p className="flex items-center gap-2 font-bold text-[#1F5A3E]">
        <PartyPopper className="h-5 w-5 flex-none" aria-hidden="true" />
        Your bakery is live. Share this link to take your first order:
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="rounded-full bg-white px-4 py-2 text-sm">{link}</code>
        <button
          type="button"
          className="k-btn k-honey min-h-11 px-4 text-sm"
          onClick={() => {
            void navigator.clipboard?.writeText(link).then(() => setCopied(true));
          }}
        >
          {copied ? 'Link copied — ready to share' : 'Copy link'}
        </button>
      </div>
      <Floating className="absolute top-1/2 right-4 w-16 -translate-y-1/2 sm:w-24" tilt={-10}>
        <Donut className="h-full w-full" />
      </Floating>
    </div>
  );
}

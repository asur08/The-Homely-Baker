'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/**
 * Shown when a page breaks while loading. Keeps the visitor on the site with a way to try again,
 * instead of a blank screen. Kept plain so it still shows if the page's own design failed.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[page error]', error.digest ?? error.message);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-[560px] flex-col justify-center gap-4 px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">Something went wrong</h1>
      <p className="text-base leading-relaxed text-ink/80">
        This page didn’t load properly. Please try again. If it keeps happening, tell us on the report form
        and we’ll fix it.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-cream"
        >
          Try again
        </button>
        <Link href="/report" className="inline-flex min-h-11 items-center rounded-full border border-ink/25 px-6 py-2.5 text-sm font-semibold text-ink">
          Report a problem
        </Link>
      </div>
    </main>
  );
}

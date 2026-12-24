import type { Metadata } from 'next';
import Link from 'next/link';
import './(platform)/warm.css';
import { WarmPage } from '@/components/landing/WarmPage';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

/**
 * Shown for any address that leads nowhere, including a mistyped shop link, in the warm platform
 * frame instead of the bare Next.js page.
 */
export default function NotFound() {
  return (
    <div data-platform data-landing className="min-h-screen bg-bk-cream font-cosy text-bk-ink">
      <WarmPage
        note="oops, no cake here"
        title="We couldn’t find that page"
        band="butter"
        width="medium"
        intro={
          <p>
            If someone sent you a shop link, check the spelling. The shop may also have changed its name or
            stopped taking orders.
          </p>
        }
      >
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/explore" className="btn-main">
            Find a baker
          </Link>
          <Link href="/" className="btn-quiet">
            Go to the home page
          </Link>
        </div>
      </WarmPage>
    </div>
  );
}

import { Sparkles } from 'lucide-react';
import { siteUrl } from '@/lib/brand';
import { DEMO_FREE_UNTIL_SHORT, demoBannerText } from '@/lib/baker-demos';

/**
 * A slim bar fixed to the bottom of a sample storefront made for outreach (lib/baker-demos.ts), so
 * the food is the first thing on screen. One short line (two on a narrow phone) plus a Claim button; the full wording is
 * in the bar's label. The basket bar covers it while the visitor has items in the basket.
 */
export function DemoPreviewBanner({ shopName }: { shopName: string }) {
  return (
    <>
      <div aria-hidden="true" className="h-14" data-demo-banner-spacer="" />
      <div
        role="note"
        aria-label={demoBannerText(shopName)}
        data-testid="demo-preview-banner"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-cream/10 bg-ink/95 px-3 py-2 text-cream shadow-[var(--shadow-warm)] backdrop-blur"
      >
        <div className="mx-auto flex max-w-3xl items-center gap-2.5">
          <Sparkles className="h-4 w-4 flex-none" aria-hidden="true" />
          <p className="line-clamp-2 min-w-0 flex-1 text-[12px] leading-tight sm:text-[13px]">
            <span className="font-semibold">Preview:</span> sample shop for {shopName}. Free till {DEMO_FREE_UNTIL_SHORT},
            0% commission.
          </p>
          <a
            href={`${siteUrl()}/signup`}
            className="flex-none rounded-[var(--radius-button)] bg-cream px-3 py-1.5 text-[12px] font-semibold text-ink"
          >
            Claim it free
          </a>
        </div>
      </div>
    </>
  );
}

import { Sparkles } from 'lucide-react';
import { siteUrl } from '@/lib/brand';
import { demoBannerText } from '@/lib/baker-demos';

/**
 * A thin note on top of a sample storefront made for outreach (lib/baker-demos.ts). It says the
 * shop is a preview and how the baker can claim it. Kept small so the shop itself is what shows.
 */
export function DemoPreviewBanner({ shopName }: { shopName: string }) {
  return (
    <div
      role="note"
      data-testid="demo-preview-banner"
      className="bg-ink px-4 py-2 text-center text-[12px] leading-snug text-cream sm:text-[13px]"
    >
      <p className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
        <Sparkles className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
        <span>{demoBannerText(shopName)}</span>
        <a href={`${siteUrl()}/signup`} className="font-semibold underline underline-offset-2">
          Claim it
        </a>
      </p>
    </div>
  );
}

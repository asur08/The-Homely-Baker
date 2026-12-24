'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { prefersReducedMotion } from '@/lib/anim/reduced-motion';
import Link from 'next/link';
import { Check, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { sampleOrderLink } from '@/lib/brand';
import { DEMO_KITCHEN } from '@/lib/order-links';
import { LiveShopPreview } from '@/components/signup/LiveShopPreview';
import type { PreviewShop } from '@/components/signup/preview-draft';
import type { MadeShopStage } from '@/lib/go-live';
import './live-preview.css';

const COLOURS = ['pink', 'honey', 'pistachio', 'cherry', 'sky'];
const SPRINKLES = Array.from({ length: 18 }, (_, i) => ({
  angle: (360 / 18) * i,
  colour: COLOURS[i % COLOURS.length],
  far: 120 + (i % 3) * 45,
}));

/** Sugar sprinkles flying out from the middle once, when the shop is made. */
function Burst() {
  return (
    <span aria-hidden="true" className="lp-burst">
      {SPRINKLES.map((s) => (
        <i
          key={s.angle}
          style={
            {
              '--a': `${s.angle}deg`,
              '--far': `${s.far}px`,
              background: `var(--color-bk-${s.colour})`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

/** What a shop that is set up but not live yet still needs, in one or two sentences. */
export function notLiveYetText(stage: MadeShopStage): string {
  switch (stage) {
    case 'checking':
    case 'review':
      return 'We’re checking your FSSAI number now. As soon as it’s checked, usually within a day, your shop goes live with a link to share.';
    case 'rejected':
      return 'We couldn’t match your FSSAI number with FSSAI’s record. Open your kitchen to fix it, and your shop goes live once it’s checked.';
    case 'send_failed':
      return 'We couldn’t send your FSSAI number just now. Open your kitchen and send it from Settings to go live.';
    default:
      return 'Only you can see it for now. Add your FSSAI number in your kitchen to get your shop link and start taking orders.';
  }
}

/**
 * After the last step: the finished shop grows into view with a burst of sprinkles and the way into
 * the kitchen. A live shop (FSSAI number checked) also gets its link to copy or share on WhatsApp;
 * one that is not live yet gets a private preview and what is left to do. The demo saves nothing.
 */
export function ShopLiveCelebration({
  shop,
  demo,
  stage = 'live',
}: {
  shop: PreviewShop;
  demo: boolean;
  stage?: MadeShopStage;
}) {
  const live = stage === 'live' || stage === 'expiring';
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLElement>(null);
  // The last step's button sat low on the page: bring the finished shop into view.
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);
  const link = sampleOrderLink(shop.slug);
  const share = `https://wa.me/?text=${encodeURIComponent(`Order my home bakes here: https://${link}`)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`https://${link}`);
      setCopied(true);
    } catch {
      // Clipboard blocked: the link is on screen to copy by hand.
    }
  }

  return (
    <section
      ref={ref}
      role="status"
      aria-label={demo ? 'Demo finished' : live ? 'Your shop is live' : 'Your shop is set up'}
      className="lp-live relative mx-auto max-w-[980px] scroll-mt-28"
    >
      <div className="grid items-center gap-10 rounded-[36px] bg-white p-6 shadow-[0_22px_44px_-26px_rgba(59,34,24,0.45)] sm:p-10 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <p className="font-hand text-[30px] leading-none text-bk-terra">{demo ? 'demo finished' : 'all done!'}</p>
          <h2 className="bk-soft font-bake text-[clamp(2.2rem,5vw,3.2rem)] leading-[1.05] font-bold text-bk-ink">
            {demo ? 'This is a demo: nothing was saved.' : live ? 'Your shop is live!' : 'Your shop is set up!'}
          </h2>
          {demo ? (
            <p className="text-[17px] text-bk-cocoa">
              This is how your shop would look. See what your kitchen board would look like with a few sample orders.
            </p>
          ) : !live ? (
            <p data-testid="not-live-yet" className="text-[17px] text-bk-cocoa">
              {notLiveYetText(stage)}
            </p>
          ) : (
            <>
              <p className="text-[17px] text-bk-cocoa">
                Send this link to your customers. Every order lands in your kitchen.
              </p>
              <div className="flex flex-wrap items-center gap-2 rounded-full bg-bk-butter py-2 pr-2 pl-5">
                <span className="min-w-0 flex-1 truncate text-[17px] font-extrabold text-bk-ink">{link}</span>
                <button
                  type="button"
                  onClick={() => void copy()}
                  className="btn-quiet bk-small inline-flex items-center gap-1.5"
                >
                  {copied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </>
          )}
          <div className="flex flex-wrap gap-3">
            {demo ? (
              <Link href={DEMO_KITCHEN} className="btn-main">
                Open the demo kitchen
              </Link>
            ) : !live ? (
              <>
                <Link href={`/s/${shop.slug}/kitchen`} className="btn-main">
                  Go to my kitchen
                </Link>
                <Link href={`/s/${shop.slug}`} className="btn-quiet inline-flex items-center gap-2">
                  <ExternalLink className="h-5 w-5" aria-hidden="true" /> Preview my shop
                </Link>
              </>
            ) : (
              <>
                <Link href={`/s/${shop.slug}/kitchen?welcome=1`} className="btn-main">
                  Go to my kitchen
                </Link>
                <a href={share} target="_blank" rel="noreferrer" className="btn-quiet inline-flex items-center gap-2">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" /> Share on WhatsApp
                </a>
                <Link href={`/s/${shop.slug}`} className="btn-quiet inline-flex items-center gap-2">
                  <ExternalLink className="h-5 w-5" aria-hidden="true" /> Open my shop
                </Link>
              </>
            )}
          </div>
          {!demo && (
            <p className="text-[15px] text-bk-pine">
              Next: add photos of your bakes in your kitchen&rsquo;s Menu tab, so customers see the real thing.
            </p>
          )}
        </div>
        <div className="relative mx-auto w-full max-w-[340px]">
          <Burst />
          <div className="lp-phone lp-grow">
            <div className="lp-screen h-[520px]">
              <LiveShopPreview shop={shop} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

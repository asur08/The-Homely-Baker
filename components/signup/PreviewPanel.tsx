'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Eye, Pause, Play, X } from 'lucide-react';
import { Cookie, Croissant, Donut, Macaron } from '@/components/landing/Bakes';
import { useArtPause } from '@/components/themes/art/useArtPause';
import { LiveShopPreview } from '@/components/signup/LiveShopPreview';
import type { PreviewShop } from '@/components/signup/preview-draft';
import './live-preview.css';

const FLOATS = [
  { Bake: Donut, place: '-left-16 top-16 w-20', r: '-12deg', dur: '6s' },
  { Bake: Macaron, place: '-right-14 top-40 w-16', r: '10deg', dur: '5.2s' },
  { Bake: Croissant, place: '-left-20 bottom-28 w-24', r: '8deg', dur: '7s' },
  { Bake: Cookie, place: '-right-16 bottom-12 w-16', r: '-6deg', dur: '5.6s' },
];

function MotionButton({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  return (
    <button
      type="button"
      onClick={toggle}
      className="bk-chip inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-bold text-bk-ink shadow-sm"
    >
      {paused ? (
        <Play className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {paused ? 'Play motion' : 'Pause motion'}
    </button>
  );
}

/**
 * The live preview's frame. Wide screens: a drawn phone beside the form, with bakes floating round
 * it. Phones: a strip at the bottom says what just changed and opens the preview in a sheet.
 */
export function PreviewPanel({
  shop,
  change,
  changeId,
}: {
  shop: PreviewShop;
  change: string | null;
  changeId: number;
}) {
  const [paused, toggle] = useArtPause('signup-preview');
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <aside aria-label="Live preview of your shop" className="sticky top-24 hidden lg:block">
        <div className="relative mx-auto w-[360px]">
          {FLOATS.map(({ Bake, place, r, dur }) => (
            <div key={place} aria-hidden="true" className={`pointer-events-none absolute z-0 ${place}`}>
              <div className="bk-float" style={{ '--r': r, '--bk-dur': dur } as CSSProperties}>
                <Bake className="w-full" />
              </div>
            </div>
          ))}
          <div className="relative z-[1] mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full bg-bk-mint px-3 py-1.5 text-[13px] font-extrabold text-bk-pine">
              <span className="h-2 w-2 rounded-full bg-bk-pine" aria-hidden="true" /> Live preview
            </span>
            <MotionButton paused={paused} toggle={toggle} />
          </div>
          <div className="lp-phone relative z-[1]">
            <div className="lp-screen h-[min(620px,calc(100vh-220px))]" data-lenis-prevent>
              <LiveShopPreview shop={shop} />
            </div>
          </div>
          <p
            className="relative z-[1] mt-5 text-center font-hand text-[26px] leading-none text-bk-terra"
            aria-live="polite"
          >
            {change ?? 'your shop builds as you type'}
          </p>
        </div>
      </aside>

      <div className="fixed inset-x-3 bottom-3 z-40 lg:hidden">
        <button
          key={changeId}
          type="button"
          onClick={() => setOpen(true)}
          data-peek={change ? '' : undefined}
          className="lp-strip flex w-full items-center gap-3 rounded-full bg-white py-2 pr-2 pl-4 text-left"
        >
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-bk-pine" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-[15px] font-bold text-bk-ink" aria-live="polite">
            {change ?? `${shop.name}, live`}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-bk-terra px-3.5 py-2 text-[14px] font-extrabold text-white">
            <Eye className="h-4 w-4" aria-hidden="true" /> See my shop
          </span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Your shop, live">
          <button
            type="button"
            aria-label="Close preview"
            tabIndex={-1}
            className="lp-sheet-scrim absolute inset-0"
            onClick={() => setOpen(false)}
          />
          <div className="lp-sheet absolute inset-x-0 bottom-0 flex h-[90dvh] flex-col rounded-t-[32px] bg-bk-cream">
            <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
              <p className="font-bake text-xl font-bold text-bk-ink">Your shop, live</p>
              <div className="flex items-center gap-2">
                <MotionButton paused={paused} toggle={toggle} />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="grid h-10 w-10 place-items-center rounded-full bg-white text-bk-ink"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="mx-3 mb-3 flex-1 overflow-y-auto rounded-[26px] bg-white" data-lenis-prevent>
              <LiveShopPreview shop={shop} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

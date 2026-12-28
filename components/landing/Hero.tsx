import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { RevealWords, SliceWord } from '@/components/landing/CakeSlice';
import { HeroStage } from '@/components/landing/HeroStage';
import { CakeStory } from '@/components/landing/cake-story/CakeStory';
import { FREE_LAUNCH_NOTE, SHOW_PLAN_PRICES } from '@/lib/platform-plans';

const delay = (s: number) => ({ '--bk-delay': `${s}s` }) as CSSProperties;

/**
 * First screen: the promise with its piped-icing underline, two buttons, and a chocolate cake being made
 * as the page scrolls, beside the order ticket it is for, with little bakes floating around it (`CakeStory`).
 * On laptops the hero holds still (CSS sticky, under the header) while the cake is made; the track
 * around it only gets the extra scroll room once the story is actually playing.
 */
export function Hero({ sampleHref }: { sampleHref: string | null }) {
  return (
    <div data-hero-track className="bk-hero-track relative">
      <section className="relative z-[1] mx-auto flex max-w-[1200px] flex-wrap items-center gap-10 px-5 pt-6 pb-16 sm:px-6 lg:sticky lg:top-[72px] lg:pt-4 lg:pb-10">
        <div className="flex min-w-0 flex-[1_1_540px] flex-col gap-6">
          {/* Words come in one by one on load (`.bk-word`), so the headline itself has no slide-in. */}
          <h1 className="bk-soft-xl font-bake text-[clamp(2.5rem,4.2vw,3.75rem)] leading-[1.02] font-[750] tracking-[-0.02em] text-bk-ink">
            {/* Two deliberate lines on laptops so "home ovens" never splits from its sentence. */}
            <span className="block [text-wrap:balance]">
              <SliceWord text="Fresh from home ovens," after="from h" sprinkles reveal />
            </span>{' '}
            <span className="relative inline-block text-bk-terra italic">
              <RevealWords text="into one link" start={4} />
              <svg
                viewBox="0 0 440 30"
                aria-hidden="true"
                preserveAspectRatio="none"
                className="absolute -bottom-3.5 left-0 h-[22px] w-full overflow-visible"
              >
                <path
                  className="bk-pipe"
                  d="M4 18 C40 4 70 28 108 14 C146 2 176 28 216 14 C256 2 286 28 326 14 C366 2 396 26 436 12"
                  fill="none"
                  stroke="var(--color-bk-pink)"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p
            className="bk-in mt-1.5 max-w-[520px] text-lg leading-[1.7] text-bk-cocoa sm:text-[19px]"
            style={delay(0.5)}
          >
            Customers pick a date and choose the cake. You get every order on one board, with the date, flavour and
            message already filled in, and they pay the advance by UPI once you confirm.
          </p>

          <div className="bk-in mt-2 flex flex-wrap items-center gap-4" style={delay(0.6)}>
            <Link href="/signup" className="btn-main bk-big">
              <span>Start free</span>
              <ArrowRight className="h-[22px] w-[22px]" aria-hidden="true" />
            </Link>
            <Link href={sampleHref ?? '/themes'} className="btn-quiet">
              {sampleHref ? 'See a sample order page' : 'See the shop designs'}
            </Link>
          </div>

          <p className="bk-in text-[15px] font-bold text-bk-umber" style={delay(0.7)}>
            {FREE_LAUNCH_NOTE && !SHOW_PLAN_PRICES ? FREE_LAUNCH_NOTE : 'Free to start'} · 0% commission · No app
            download
          </p>
        </div>

        <div className="bk-in min-w-0 flex-[1_1_380px]" style={delay(0.2)}>
          <HeroStage>
            <CakeStory />
          </HeroStage>
        </div>
      </section>
    </div>
  );
}

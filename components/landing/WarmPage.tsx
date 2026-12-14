import type { CSSProperties, ReactNode } from 'react';
import { WarmNav } from '@/components/landing/WarmNav';
import { WarmFooter } from '@/components/landing/WarmFooter';
import { Eyebrow, Wave } from '@/components/landing/Decor';

type Band = 'blush' | 'butter' | 'mint';

const BAND_BG: Record<Band, string> = { blush: 'bg-bk-blush', butter: 'bg-bk-butter', mint: 'bg-bk-mint' };
const WIDTH = { narrow: 'max-w-[560px]', medium: 'max-w-[760px]', wide: 'max-w-[1200px]' } as const;

interface WarmPageProps {
  /** Small handwritten note above the title. Leave it out when it would only repeat the title. */
  note?: string;
  title: ReactNode;
  intro?: ReactNode;
  /** Shown beside the title on wide screens (e.g. a button). */
  aside?: ReactNode;
  band?: Band;
  width?: keyof typeof WIDTH;
  /** The chocolate "Start free" card above the footer. Off on sign-up, login and legal pages. */
  cta?: boolean;
  children: ReactNode;
}

/**
 * The frame every platform page shares with the landing page: the cake-slice header, a frosting
 * band with a wavy edge holding the title, the page body sliding in, and the warm footer.
 */
export function WarmPage({ note, title, intro, aside, band = 'blush', width = 'wide', cta = false, children }: WarmPageProps) {
  return (
    <>
      <WarmNav />
      <main>
        <header className={`relative z-[1] ${BAND_BG[band]} px-5 pt-12 pb-10 sm:px-6 sm:pt-16 sm:pb-12`}>
          <div className={`mx-auto flex flex-wrap items-end justify-between gap-6 ${WIDTH[width === 'narrow' ? 'medium' : width]}`}>
            <div className="bk-in min-w-0 max-w-2xl flex-[1_1_420px]">
              {note && <Eyebrow>{note}</Eyebrow>}
              <h1 className="bk-soft mt-2 font-bake text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.05] font-bold tracking-[-0.01em] text-bk-ink">
                {title}
              </h1>
              {intro && <div className="mt-4 text-[17px] leading-[1.7] text-bk-cocoa">{intro}</div>}
            </div>
            {aside && (
              <div className="bk-in shrink-0" style={{ '--bk-delay': '0.12s' } as CSSProperties}>
                {aside}
              </div>
            )}
          </div>
        </header>
        <Wave from={band} to="cream" />
        <div
          className={`bk-in mx-auto px-5 pt-8 pb-20 sm:px-6 ${WIDTH[width]}`}
          style={{ '--bk-delay': '0.18s' } as CSSProperties}
        >
          {children}
        </div>
      </main>
      <WarmFooter cta={cta} />
    </>
  );
}

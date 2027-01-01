import { Fragment } from 'react';
import { ArrowDown } from 'lucide-react';
import type { FssaiBadgeInfo } from '@/lib/fssai';
import type { WelcomePlan } from '@/lib/shop-welcome';
import type { ShopConfig, ShopCopy } from '@/lib/types';
import { ArtStage } from '@/components/themes/art/ArtStage';
import { Kicker } from '@/components/site/smart/Kicker';
import { TrustPill } from '@/components/site/smart/TrustPill';

interface SmartHeroProps {
  shop: ShopConfig;
  copy: ShopCopy;
  plan: WelcomePlan;
  fssaiBadge: FssaiBadgeInfo | null;
}

/**
 * Big welcome: the shop's name large, one word slanted in the design's accent colour, the FSSAI
 * check close by, and three short facts under a thin line. Beside it on wide screens: a stack of
 * the baker's own photos when there are enough, else the cover photo or drawn top picture.
 * On phones it stays short (name, tagline and the FSSAI check) so the menu starts on the first screen.
 */
export function SmartHero({ shop, copy, plan, fssaiBadge }: SmartHeroProps) {
  const words = shop.name.trim().split(/\s+/).filter(Boolean);
  const stack = plan.showPhotoStack ? plan.photos.slice(0, 3) : [];
  return (
    <section className="sm-hero relative" aria-labelledby="sm-shop-name">
      <div className="relative mx-auto grid max-w-6xl gap-6 px-4 pt-6 pb-5 sm:px-6 md:grid-cols-12 md:items-center md:gap-8 md:pt-14 md:pb-10">
        {stack.length === 0 && !shop.heroImage && <ArtStage variant="corner" />}
        <div className="md:col-span-7">
          <Kicker className="sm-rise">{shop.area}</Kicker>
          <h1 id="sm-shop-name" className={`sm-name mt-3 ${shop.name.trim().length > 16 ? 'sm-name-long' : ''}`}>
            {words.map((word, i) => (
              <Fragment key={`${word}-${i}`}>
                {/* The space sits outside the word: a space inside an inline-block word is dropped. */}
                {i > 0 && ' '}
                <span className="sm-word" style={{ ['--i' as string]: i + 1 }}>
                  {i === plan.accentWord ? <em>{word}</em> : word}
                </span>
              </Fragment>
            ))}
          </h1>
          <p className="sm-flourish sm-rise" style={{ ['--i' as string]: words.length + 1 }}>
            {shop.tagline}
          </p>
          <p
            className="sm-rise mt-4 hidden max-w-xl text-[15px] leading-relaxed text-ink/80 sm:block"
            style={{ ['--i' as string]: words.length + 2 }}
          >
            {copy.heroSubtitle}
          </p>
          <div className="sm-rise mt-4 flex flex-wrap items-center gap-3 sm:mt-6" style={{ ['--i' as string]: words.length + 3 }}>
            {/* Phones go straight to the menu below, so the button shows from tablet size up. */}
            <span className="hidden sm:block">
              <a href="#menu" className="sm-pill sm-pill-solid">
                See the menu
                <ArrowDown aria-hidden className="sm-pill-icon" />
              </a>
            </span>
            {fssaiBadge && <TrustPill badge={fssaiBadge} />}
          </div>
        </div>
        {stack.length > 0 ? (
          <div className="sm-stack hidden md:col-span-5 md:block" aria-hidden data-testid="photo-stack">
            {stack.map((photo, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={photo.src}
                src={photo.src}
                alt=""
                width={280}
                height={280}
                decoding="async"
                fetchPriority={i === 0 ? 'high' : undefined}
                className={`sm-stack-photo sm-stack-${i + 1}`}
              />
            ))}
          </div>
        ) : (
          shop.heroImage && (
            <div className="hidden md:col-span-5 md:block" data-testid="shop-hero">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={shop.heroImage}
                alt={`Bakes from ${shop.name}`}
                width={600}
                height={480}
                decoding="async"
                fetchPriority="high"
                className="sm-cover aspect-[5/4] w-full rounded-[var(--radius-card)] border border-ink/10 object-cover"
              />
            </div>
          )
        )}
      </div>
      {plan.facts.length > 0 && (
        <dl className="sm-facts mx-auto hidden max-w-6xl px-4 sm:grid sm:px-6">
          {plan.facts.map((fact, i) => (
            <div key={fact.label} className="sm-rise" style={{ ['--i' as string]: words.length + 4 + i }}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

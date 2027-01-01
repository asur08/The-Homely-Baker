import { ArrowRight, MessageCircle } from 'lucide-react';
import type { ShopConfig } from '@/lib/types';
import { toWhatsAppNumber } from '@/lib/phone';
import { Kicker } from '@/components/site/smart/Kicker';
import { Reveal } from '@/components/site/smart/Reveal';

/**
 * A dark band after the menu: "Ordering for a celebration?" with the custom cake form (when the
 * shop takes custom orders) and WhatsApp (when the shop has a real number). Hidden when neither.
 */
export function CelebrationBand({ shop }: { shop: ShopConfig }) {
  const customHref = shop.occasions.length > 0 ? `/s/${shop.slug}/custom` : null;
  const digits = shop.demo ? '' : toWhatsAppNumber(shop.whatsapp);
  const waHref =
    digits.length >= 10 ? `https://wa.me/${digits}?text=${encodeURIComponent(`Hi ${shop.name}, I'd like to order for a celebration.`)}` : null;
  if (!customHref && !waHref) return null;
  return (
    <section className="sm-band" aria-labelledby="sm-band-title" data-testid="celebration-band">
      <Reveal className="mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 sm:py-20">
        <Kicker className="justify-center">Birthdays, weddings &amp; more</Kicker>
        <h2 id="sm-band-title" className="sm-band-title mt-4">
          Ordering for a <em>celebration?</em>
        </h2>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {customHref && (
            <a href={customHref} className="sm-pill sm-pill-solid">
              Ask for a custom cake
              <ArrowRight aria-hidden className="sm-pill-icon" />
            </a>
          )}
          {waHref && (
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="sm-pill">
              <MessageCircle aria-hidden className="sm-pill-icon" />
              Chat on WhatsApp
            </a>
          )}
        </div>
      </Reveal>
    </section>
  );
}

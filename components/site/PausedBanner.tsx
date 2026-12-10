'use client';

import { useT } from '@/components/i18n/LanguageProvider';
import { useEffect, useState } from 'react';
import { MessageCircle, PauseCircle } from 'lucide-react';
import { toWhatsAppNumber } from '@/lib/phone';
import { getOrderRepository } from '@/lib/repo';

interface PausedBannerProps {
  slug: string;
  message: string;
  whatsapp: string;
  shopName: string;
}

/**
 * Client-only banner that reflects the shop's live `takingOrders` setting across tabs.
 */
export function PausedBanner({ slug, message, whatsapp, shopName }: PausedBannerProps) {
  const t = useT();
  const [takingOrders, setTakingOrders] = useState(true);

  useEffect(() => {
    let active = true;
    const repo = getOrderRepository();

    const sync = () => {
      repo
        .getSettings(slug)
        .then((settings) => {
          if (active) setTakingOrders(settings.takingOrders);
        })
        .catch(() => {
          if (active) setTakingOrders(true);
        });
    };

    sync();
    const unsubscribe = repo.subscribe(slug, sync);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [slug]);

  if (takingOrders) return null;

  const waHref = `https://wa.me/${toWhatsAppNumber(whatsapp)}?text=${encodeURIComponent(`Hi ${shopName}, checking when pre-orders reopen!`)}`;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-ink/15 bg-butter text-ink"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-6">
        <div className="flex items-start gap-2.5 sm:items-center">
          <PauseCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent sm:mt-0" />
          <p className="font-medium leading-snug">{message}</p>
        </div>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-ink/20 bg-cream px-3 py-1 text-xs font-semibold text-ink transition-colors hover:bg-primary"
        >
          <MessageCircle className="h-3.5 w-3.5 text-accent" />
          <span>{t('pingWhatsApp')}</span>
        </a>
      </div>
    </div>
  );
}

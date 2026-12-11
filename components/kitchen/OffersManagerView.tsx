'use client';

import { formatDayDate } from '@/lib/format';
import { useState } from 'react';
import { Eye, EyeOff, Plus, Sparkles, Tag, Trash2, Wand2 } from 'lucide-react';
import { filterHeroActiveOffers } from '@/lib/google-reviews';
import type { CreateOfferInput } from '@/lib/repo/types';
import { ShopOfferInputSchema } from '@/lib/schemas';
import type { OfferBadgeType, ShopConfig, ShopOffer } from '@/lib/types';

interface OffersManagerViewProps {
  shop: ShopConfig;
  offers: ShopOffer[];
  onSaveOffer: (input: CreateOfferInput) => Promise<ShopOffer | null>;
  onToggleOffer: (offerId: string, active: boolean) => Promise<void>;
  onDeleteOffer: (offerId: string) => Promise<void>;
}

const BADGE_OPTIONS: { id: OfferBadgeType; label: string }[] = [
  { id: 'fresh-batch', label: 'Fresh batch' },
  { id: 'combo', label: 'Combo' },
  { id: 'limited', label: 'Limited' },
  { id: 'festive', label: 'Festive' },
  { id: 'promo', label: 'Offer' },
];

const TARGET_DESTINATIONS = [
  { path: 'menu', label: 'Full menu' },
  { path: 'menu?box=treat-box&size=6', label: 'Assorted Box of 6 builder' },
  { path: 'menu?category=boxes', label: 'Macarons & Cheesecakes' },
  { path: 'custom', label: 'Custom celebration cakes' },
];

const QUICK_PRESETS: { label: string; preset: Omit<CreateOfferInput, 'active' | 'showInHero'> }[] = [
  {
    label: 'Warm Oven Batch',
    preset: {
      title: 'Fresh out of the oven · Cinnamon Rolls ready for pickup',
      badge: 'fresh-batch',
      ctaLabel: 'Hold now',
      targetPath: 'menu',
      promoCode: 'OVENWARM',
    },
  },
  {
    label: 'Afternoon Tea Deal',
    preset: {
      title: 'Tea-time Pair · Cinnamon Roll + Mini Cheesecake box',
      badge: 'combo',
      ctaLabel: 'Build box',
      targetPath: 'menu?box=treat-box&size=4',
      promoCode: 'TEATIME',
    },
  },
  {
    label: 'Weekend Hamper',
    preset: {
      title: 'Weekend Gifting · Ribbon Box of 12 assorted bakes',
      badge: 'festive',
      ctaLabel: 'Explore',
      targetPath: 'menu',
      promoCode: 'WEEKEND12',
    },
  },
];

const INPUT_CLASS =
  'w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none';

/**
 * Kitchen Offers Studio for creating, toggling, and live-previewing storefront Hero marquee announcements.
 */
export function OffersManagerView({
  shop,
  offers,
  onSaveOffer,
  onToggleOffer,
  onDeleteOffer,
}: OffersManagerViewProps) {
  const [title, setTitle] = useState('');
  const [badge, setBadge] = useState<OfferBadgeType>('fresh-batch');
  const [ctaLabel, setCtaLabel] = useState('Claim');
  const [targetPath, setTargetPath] = useState('menu');
  const [promoCode, setPromoCode] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [showInHero, setShowInHero] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const liveHeroOffers = filterHeroActiveOffers(offers);

  const applyPreset = (preset: Omit<CreateOfferInput, 'active' | 'showInHero'>) => {
    setTitle(preset.title.slice(0, 64));
    setBadge(preset.badge);
    setCtaLabel(preset.ctaLabel);
    setTargetPath(preset.targetPath);
    setPromoCode(preset.promoCode ?? '');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    const parsed = ShopOfferInputSchema.safeParse({
      title: title.trim(),
      badge,
      ctaLabel: ctaLabel.trim() || 'Order now',
      targetPath,
      promoCode: promoCode.trim() ? promoCode.trim().toUpperCase() : undefined,
      active: true,
      showInHero,
      expiresAt: expiresAt.trim() || undefined,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check the offer details.');
      return;
    }

    setSaving(true);
    try {
      const saved = await onSaveOffer(parsed.data);
      if (saved) {
        setTitle('');
        setPromoCode('');
        setExpiresAt('');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-testid="offers-manager-view" className="space-y-5">
      {/* Live Hero Marquee Preview */}
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-ink/15 bg-ink text-cream shadow-sm">
        <div className="flex items-center justify-between border-b border-cream/15 px-4 py-2 text-sm">
          <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Live Storefront Hero Marquee Preview ({liveHeroOffers.length} active)
          </span>
          <span className="text-cream/60">{shop.name}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          {liveHeroOffers.length === 0 ? (
            <p className="text-sm text-cream/65">
              No active hero offers right now — add or enable one below to show the marquee on your homepage.
            </p>
          ) : (
            liveHeroOffers.map((offer) => (
              <span
                key={offer.id}
                className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-cream/10 px-3 py-1 text-sm"
              >
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-ink uppercase">
                  {offer.badge.replace('-', ' ')}
                </span>
                <span className="font-medium">{offer.title}</span>
                {offer.promoCode && (
                  <span className="rounded border border-cream/25 px-1.5 py-0.5 font-mono text-xs font-bold">
                    {offer.promoCode}
                  </span>
                )}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Create Offer Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Publish a Hero Offer</h2>
            <p className="text-sm text-ink/70">
              Appears immediately in the storefront Hero marquee and links shoppers straight to the menu.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => applyPreset(item.preset)}
                className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-butter/60 px-2.5 py-1 text-xs font-semibold text-ink hover:bg-primary/50"
              >
                <Wand2 className="h-3 w-3 text-accent" />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="offer-title" className="mb-1 block text-sm font-semibold text-ink">
              Marquee Headline ({title.length}/64)
            </label>
            <input
              id="offer-title"
              type="text"
              maxLength={64}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fresh Cinnamon Rolls warm till 4 PM"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="offer-badge" className="mb-1 block text-sm font-semibold text-ink">
              Badge Style
            </label>
            <select
              id="offer-badge"
              value={badge}
              onChange={(e) => setBadge(e.target.value as OfferBadgeType)}
              className={INPUT_CLASS}
            >
              {BADGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="offer-destination" className="mb-1 block text-sm font-semibold text-ink">
              Tap Destination
            </label>
            <select
              id="offer-destination"
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              className={INPUT_CLASS}
            >
              {TARGET_DESTINATIONS.map((dest) => (
                <option key={dest.path} value={dest.path}>
                  {dest.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="offer-cta" className="mb-1 block text-sm font-semibold text-ink">
              Button Label
            </label>
            <input
              id="offer-cta"
              type="text"
              maxLength={24}
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="Claim"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="offer-promo" className="mb-1 block text-sm font-semibold text-ink">
              Optional Promo Tag
            </label>
            <input
              id="offer-promo"
              type="text"
              maxLength={18}
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="EROOR10"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="offer-expires" className="mb-1 block text-sm font-semibold text-ink">
              Expiry Date (Optional)
            </label>
            <input
              id="offer-expires"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex items-end pb-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={showInHero}
                onChange={(e) => setShowInHero(e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
              <span>Show in Hero marquee</span>
            </label>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm font-semibold text-accent">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-cream transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{saving ? 'Publishing…' : 'Publish Offer'}</span>
          </button>
        </div>
      </form>

      {/* Existing Offers List */}
      <div className="space-y-2.5">
        <h3 className="font-heading text-sm font-bold tracking-wider text-ink/70 uppercase">
          Configured Offers ({offers.length})
        </h3>
        {offers.length === 0 ? (
          <p className="rounded-[var(--radius-tile)] border border-dashed border-ink/20 bg-butter/30 p-5 text-center text-sm text-ink/70">
            No offers configured yet. Use a preset above or type your own headline.
          </p>
        ) : (
          offers.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-tile)] border border-ink/15 bg-cream px-4 py-3 shadow-xs"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-ink uppercase">
                    <Tag className="h-2.5 w-2.5" />
                    {offer.badge.replace('-', ' ')}
                  </span>
                  {offer.promoCode && (
                    <span className="rounded border border-ink/20 bg-butter px-1.5 py-0.5 font-mono text-xs font-bold text-ink">
                      {offer.promoCode}
                    </span>
                  )}
                  {offer.expiresAt && (
                    <span className="text-sm text-ink/75">Ends {formatDayDate(offer.expiresAt)}</span>
                  )}
                </div>
                <p className="text-sm font-semibold text-ink">{offer.title}</p>
                <p className="text-sm text-ink/75">
                  Links to <span className="font-mono">/{offer.targetPath}</span> · CTA &ldquo;{offer.ctaLabel}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onToggleOffer(offer.id, !offer.active)}
                  aria-label={offer.active ? `Pause ${offer.title}` : `Activate ${offer.title}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold transition-colors ${
                    offer.active
                      ? 'border-success/30 bg-success/15 text-success-ink'
                      : 'border-ink/20 bg-butter text-ink/70'
                  }`}
                >
                  {offer.active ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{offer.active ? 'Live' : 'Paused'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteOffer(offer.id)}
                  aria-label={`Delete ${offer.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink/15 text-ink/75 hover:border-accent hover:text-accent"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

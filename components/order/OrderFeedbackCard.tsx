'use client';

import { useState } from 'react';
import { CheckCircle2, ChevronDown, Copy, ExternalLink, HeartHandshake, Star } from 'lucide-react';
import { buildGoogleReviewUrl } from '@/lib/google-reviews';
import { getOrderRepository } from '@/lib/repo';
import { OrderFeedbackInputSchema } from '@/lib/schemas';
import type { Order, OrderFeedback, ShopConfig } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';

interface OrderFeedbackCardProps {
  shop: ShopConfig;
  order: Order;
  existingFeedback: OrderFeedback | null;
  /** The customer's order token (`?k=`); live mode needs it to save feedback. */
  accessToken?: string;
}

const EXPERIENCE_TAGS = [
  'Fresh & warm',
  'Loved the flavour',
  'Safe packaging',
  'On-time pickup',
  'Looks gorgeous',
];

/**
 * Post-purchase feedback form + equal-access 1-tap Google Business Profile review handoff on /order/[code].
 */
export function OrderFeedbackCard({ shop, order, existingFeedback, accessToken }: OrderFeedbackCardProps) {
  const isNaturallyReady = order.status === 'ready' || order.status === 'handed';
  const [expanded, setExpanded] = useState(isNaturallyReady || existingFeedback !== null);
  const [rating, setRating] = useState<number>(existingFeedback?.rating ?? 5);
  const [selectedTags, setSelectedTags] = useState<string[]>(existingFeedback?.tags ?? []);
  const [comment, setComment] = useState(existingFeedback?.comment ?? '');
  const [saved, setSaved] = useState<OrderFeedback | null>(existingFeedback);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (order.status === 'cancelled') return null;

  const googleUrl = buildGoogleReviewUrl(shop);
  const feedbackToDisplay = existingFeedback ?? saved;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 5 ? [...prev, tag] : prev,
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const parsed = OrderFeedbackInputSchema.safeParse({
      orderId: order.id,
      orderCode: order.code,
      customerName: order.customerName,
      rating,
      tags: selectedTags,
      comment: comment.trim(),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your feedback before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const entry = await getOrderRepository().submitFeedback(shop.slug, parsed.data, accessToken);
      setSaved(entry);
      pushToast('Thank you for sharing your feedback!', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyAndOpenGoogle = (entry: OrderFeedback) => {
    // Open the review page inside the tap itself: phones block windows opened after an await.
    if (typeof window !== 'undefined' && googleUrl) {
      window.open(googleUrl, '_blank', 'noopener,noreferrer');
    }

    const textToCopy = entry.comment.trim()
      ? entry.comment.trim()
      : entry.tags.length > 0
        ? `Ordered from ${shop.name} — ${entry.tags.join(', ')}.`
        : '';

    if (textToCopy && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(textToCopy)
        .then(() => pushToast('Copied — paste it into Google to support this bakery', 'success'))
        .catch(() => {
          // Clipboard optional in restricted contexts
        });
    }

    void getOrderRepository()
      .markFeedbackGoogleClicked(shop.slug, entry.id, accessToken)
      .catch(() => {
        // Only a count for the baker; the customer already has the review page.
      });
  };


  if (!expanded && !feedbackToDisplay) {
    return (
      <div className="rounded-[var(--radius-card)] border border-ink/15 bg-butter/40 p-4">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex w-full items-center justify-between gap-3 text-left text-xs font-semibold text-ink hover:text-accent"
        >
          <span className="inline-flex items-center gap-2">
            <HeartHandshake className="h-4 w-4 text-accent" />
            <span>Already picked up or received your bake? Rate this order</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0" />
        </button>
      </div>
    );
  }

  return (
    <section
      data-testid="order-feedback-card"
      className="space-y-4 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-5 shadow-[var(--shadow-warm)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-accent uppercase">
            How was your bake?
          </p>
          <h2 className="mt-0.5 font-display text-xl font-bold text-ink">
            Share feedback with {shop.name}
          </h2>
        </div>
        {feedbackToDisplay && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-[11px] font-semibold text-success-ink">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Thank you — sent
          </span>
        )}
      </div>

      {feedbackToDisplay ? (
        <div className="space-y-4">
          <div className="rounded-[var(--radius-tile)] border border-ink/10 bg-butter/45 p-4 text-xs">
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }, (_, idx) => (
                <Star
                  key={idx}
                  className={`h-4 w-4 ${
                    idx < feedbackToDisplay.rating ? 'fill-accent text-accent' : 'text-ink/25'
                  }`}
                />
              ))}
              <span className="ml-2 font-semibold text-ink">
                {feedbackToDisplay.rating} / 5 stars
              </span>
            </div>
            {feedbackToDisplay.tags.length > 0 && (
              <p className="mt-2 text-ink/80">{feedbackToDisplay.tags.join(' · ')}</p>
            )}
            {feedbackToDisplay.comment && (
              <p className="mt-1.5 italic text-ink/85">&ldquo;{feedbackToDisplay.comment}&rdquo;</p>
            )}
          </div>

          <div className="space-y-2.5 rounded-[var(--radius-tile)] border border-primary bg-primary/35 p-4">
            <p className="font-heading text-xs font-bold text-ink">
              Also share this on Google Business Profile?
            </p>
            <p className="text-[11px] leading-relaxed text-ink/75">
              Helping locals discover {shop.name} in {shop.area} takes one tap. We copy your note so
              you can paste it straight into Google&apos;s review box.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleCopyAndOpenGoogle(feedbackToDisplay)}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-cream transition-transform hover:-translate-y-0.5"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy note &amp; post on Google</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold text-ink">Your rating</p>
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`${value} star${value === 1 ? '' : 's'}`}
                  onClick={() => setRating(value)}
                  className="rounded-full p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      value <= rating ? 'fill-accent text-accent' : 'text-ink/25'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-ink">What stood out?</p>
            <div className="flex flex-wrap gap-1.5">
              {EXPERIENCE_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-ink bg-ink text-cream'
                        : 'border-ink/20 bg-butter/50 text-ink hover:bg-primary/50'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="order-feedback-note" className="mb-1 block text-xs font-semibold text-ink">
              A quick note for the kitchen (optional)
            </label>
            <textarea
              id="order-feedback-note"
              rows={3}
              maxLength={400}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Loved the malt biscuit cheesecake & warm cinnamon rolls..."
              className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3 py-2 text-xs text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-accent">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-cream transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Saving feedback…' : 'Send feedback'}
          </button>
        </form>
      )}
    </section>
  );
}

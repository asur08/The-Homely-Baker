'use client';

import Link from 'next/link';
import { ExternalLink, MessageSquareHeart, Star } from 'lucide-react';
import { buildGoogleReviewUrl } from '@/lib/google-reviews';
import { orderStatusPath } from '@/lib/order-links';
import type { Order, OrderFeedback, ShopConfig } from '@/lib/types';

interface FeedbackListViewProps {
  shop: ShopConfig;
  feedback: OrderFeedback[];
  /** Used to build order links that carry each order's secret token. */
  orders: Order[];
}

/**
 * Kitchen Feedback & Reviews dashboard aggregating customer star ratings, tags, and Google handoff metrics.
 */
export function FeedbackListView({ shop, feedback, orders }: FeedbackListViewProps) {
  const orderByCode = new Map(orders.map((o) => [o.code.toUpperCase(), o]));
  const avgRating =
    feedback.length > 0
      ? (feedback.reduce((sum, item) => sum + item.rating, 0) / feedback.length).toFixed(1)
      : null;
  const googleOpenedCount = feedback.filter((f) => f.googleClicked).length;
  const tagCounts = new Map<string, number>();
  for (const item of feedback) {
    for (const tag of item.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const topTags = Array.from(tagCounts.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <div data-testid="feedback-list-view" className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-4">
          <p className="text-[11px] font-semibold text-ink/75 uppercase">Direct Customer Rating</p>
          <p className="mt-1 flex items-center gap-1.5 font-display text-2xl font-bold text-ink">
            <Star className="h-5 w-5 fill-accent text-accent" />
            <span>{avgRating ?? '—'}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-ink/75">
            {feedback.length} {feedback.length === 1 ? 'submission' : 'submissions'} collected
          </p>
        </div>

        <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-primary/45 p-4">
          <p className="text-[11px] font-semibold text-ink/75 uppercase">Google Review Opens</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{googleOpenedCount}</p>
          <p className="mt-0.5 text-[11px] text-ink/75">1-tap Copy &amp; Post handoffs</p>
        </div>

        <div className="rounded-[var(--radius-tile)] border border-ink/15 bg-butter/50 p-4">
          <p className="text-[11px] font-semibold text-ink/75 uppercase">Google Business Profile</p>
          <a
            href={buildGoogleReviewUrl(shop)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline"
          >
            <span>Open direct review dialog</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <p className="mt-1 text-[10px] text-ink/75">
            {shop.googlePlaceId
              ? `Place ID linked`
              : 'Uses Place ID write-a-review link in Stage 2 (Maps link active in demo).'}
          </p>
        </div>
      </div>

      {topTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-[var(--radius-tile)] border border-ink/10 bg-cream px-4 py-3">
          <span className="mr-1 text-[11px] font-semibold text-ink/75">Top customer tags:</span>
          {topTags.map(([tag, count]) => (
            <span
              key={tag}
              className="rounded-full border border-ink/15 bg-butter px-2.5 py-0.5 text-[11px] font-semibold text-ink"
            >
              {tag} · {count}
            </span>
          ))}
        </div>
      )}

      {feedback.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-ink/20 bg-butter/30 p-6 text-center text-xs text-ink/70">
          <MessageSquareHeart className="mx-auto mb-2 h-5 w-5 text-accent" />
          <p>
            No customer feedback submitted yet. Open any order&apos;s tracking page (
            <span className="font-mono">/order/[code]</span>) to test the star rating &amp; Google
            review handoff.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {feedback.map((entry) => (
            <article
              key={entry.id}
              className="rounded-[var(--radius-tile)] border border-ink/15 bg-cream p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-ink">
                    {Array.from({ length: 5 }, (_, idx) => (
                      <Star
                        key={idx}
                        className={`h-3 w-3 ${
                          idx < entry.rating ? 'fill-accent text-accent' : 'text-ink/25'
                        }`}
                      />
                    ))}
                  </span>
                  <span className="font-heading text-sm font-semibold text-ink">
                    {entry.customerName}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px]">
                  {entry.googleClicked && (
                    <span className="rounded-full bg-success/15 px-2 py-0.5 font-semibold text-success-ink">
                      Opened Google
                    </span>
                  )}
                  <Link
                    href={orderStatusPath(shop.slug, {
                      code: entry.orderCode,
                      accessToken: orderByCode.get(entry.orderCode.toUpperCase())?.accessToken ?? '',
                    })}
                    className="font-mono font-semibold text-accent hover:underline"
                  >
                    {entry.orderCode}
                  </Link>
                </div>
              </div>

              {entry.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {entry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-ink/15 bg-butter/55 px-2 py-0.5 text-[10px] font-medium text-ink"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {entry.comment && (
                <p className="mt-2 text-xs leading-relaxed text-ink/85">
                  &ldquo;{entry.comment}&rdquo;
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

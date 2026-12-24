'use client';

import { useEffect } from 'react';
import { normalizeSlug, slugProblem, SLUG_PROBLEM_TEXT } from '@/lib/slug';
import { fieldClass, hintClass, labelClass, type StepProps } from '@/components/signup/steps/ui';
import { shopLink } from '@/lib/share-kit';

const CHECK_DELAY_MS = 400;

/** A new link name needs a fresh check; the same name (e.g. after a trailing space) keeps its result. */
function linkPatch(current: string, typed: string) {
  const slug = normalizeSlug(typed);
  return slug === current ? {} : { slug, slugStatus: 'checking' as const };
}

/** Screen 1: shop name and link name, with a live "is it free?" check. */
export function ShopStep({ state, update, demo = false }: StepProps) {
  const problem = state.slug ? slugProblem(state.slug) : null;

  useEffect(() => {
    if (!state.slug || slugProblem(state.slug)) return;
    // The demo has no shops to clash with, so every valid link is free.
    if (demo) return update({ slugStatus: 'free' });
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/signup/slug?slug=${encodeURIComponent(state.slug)}`);
        const body = (await res.json()) as { available?: boolean };
        if (!cancelled) update({ slugStatus: res.ok && body.available ? 'free' : res.ok ? 'taken' : 'error' });
      } catch {
        if (!cancelled) update({ slugStatus: 'error' });
      }
    }, CHECK_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // update is stable (setState wrapper); re-check only when the link name changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.slug]);

  return (
    <div className="space-y-4">
      <label className={labelClass}>
        <span>Shop name</span>
        <input
          className={fieldClass}
          value={state.shopName}
          onChange={(e) => {
            const shopName = e.target.value;
            if (state.slugEdited) return update({ shopName });
            update({ shopName, ...linkPatch(state.slug, shopName) });
          }}
        />
      </label>
      <label className={labelClass}>
        <span>Your link</span>
        <input
          className={fieldClass}
          value={state.slug}
          onChange={(e) => update({ slugEdited: true, ...linkPatch(state.slug, e.target.value) })}
        />
      </label>
      {state.slug && !problem && (
        <p className="text-sm font-semibold break-all" data-testid="full-shop-link">
          {shopLink(state.slug).replace(/^https?:\/\//, '')}
        </p>
      )}
      <p className={hintClass} aria-live="polite">
        {problem
          ? SLUG_PROBLEM_TEXT[problem]
          : !state.slug
            ? 'Customers will open your shop at this link.'
            : state.slugStatus === 'free'
              ? 'This link is free.'
              : state.slugStatus === 'taken'
                ? 'That link is taken. Try another.'
                : state.slugStatus === 'error'
                  ? "We couldn't check the link. Try again in a moment."
                  : 'Checking…'}
      </p>
    </div>
  );
}

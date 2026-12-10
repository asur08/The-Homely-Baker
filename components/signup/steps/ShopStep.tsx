'use client';

import { useEffect } from 'react';
import { normalizeSlug, slugProblem, SLUG_PROBLEM_TEXT } from '@/lib/slug';
import { fieldClass, hintClass, labelClass, type StepProps } from '@/components/signup/steps/ui';

const CHECK_DELAY_MS = 400;

/** Screen 1: shop name and link name, with a live "is it free?" check. */
export function ShopStep({ state, update }: StepProps) {
  const problem = state.slug ? slugProblem(state.slug) : null;

  useEffect(() => {
    if (!state.slug || slugProblem(state.slug)) return;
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
            update(state.slugEdited ? { shopName } : { shopName, slug: normalizeSlug(shopName), slugStatus: 'checking' });
          }}
        />
      </label>
      <label className={labelClass}>
        <span>Your link</span>
        <input
          className={fieldClass}
          value={state.slug}
          onChange={(e) => update({ slug: normalizeSlug(e.target.value), slugEdited: true, slugStatus: 'checking' })}
        />
      </label>
      <p className={hintClass} aria-live="polite">
        {problem
          ? SLUG_PROBLEM_TEXT[problem]
          : !state.slug
            ? 'Customers will open your shop at this link.'
            : state.slugStatus === 'free'
              ? `/s/${state.slug} is free.`
              : state.slugStatus === 'taken'
                ? 'That link is taken. Try another.'
                : state.slugStatus === 'error'
                  ? "We couldn't check the link. Try again in a moment."
                  : 'Checking…'}
      </p>
    </div>
  );
}

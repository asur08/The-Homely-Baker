'use client';

import { useEffect, useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { brandDomain } from '@/lib/brand';
import { normalizeSlug, slugProblem, SLUG_PROBLEM_TEXT } from '@/lib/slug';

type Availability = 'idle' | 'free' | 'taken';

/**
 * "Claim your link": type the shop's name, see the order link it gets, and open sign-up with the
 * name filled in. A plain GET form, so it works before the page's script loads. In live mode the
 * link name is checked as you type; elsewhere the sign-up's first screen checks it.
 */
export function ClaimLink({
  value,
  onChange,
  live,
  tone = 'blue',
}: {
  value: string;
  onChange: (name: string) => void;
  live: boolean;
  tone?: 'blue' | 'light';
}) {
  const id = useId();
  const slug = normalizeSlug(value);
  const problem = slug ? slugProblem(slug) : null;
  const [availability, setAvailability] = useState<Availability>('idle');

  useEffect(() => {
    setAvailability('idle');
    if (!live || !slug || problem) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/signup/slug?slug=${encodeURIComponent(slug)}`, { signal: controller.signal });
        const body = (await res.json().catch(() => ({}))) as { available?: boolean };
        if (res.ok) setAvailability(body.available ? 'free' : 'taken');
      } catch {
        /* A failed check says nothing; sign-up checks again. */
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [live, slug, problem]);

  const onBlue = tone === 'blue';
  const note = problem
    ? SLUG_PROBLEM_TEXT[problem]
    : availability === 'taken'
      ? 'Someone has that link already. Try another name.'
      : availability === 'free'
        ? 'That link is free.'
        : 'You can change it on the next screen.';

  return (
    <form action="/signup" method="get" className="w-full max-w-[34rem]">
      <label htmlFor={id} className={`mb-2 block text-[0.95rem] font-bold ${onBlue ? 'text-white' : 'text-[var(--ob-ink)]'}`}>
        Your shop’s name
      </label>
      <div className="ob-field flex flex-col gap-3 rounded-[12px] bg-white p-2 shadow-[0_18px_40px_-22px_rgb(16_26_51/0.55)] sm:flex-row sm:items-center">
        <input
          id={id}
          name="shop"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="organization"
          maxLength={60}
          placeholder="Amma’s Kitchen"
          aria-describedby={`${id}-link ${id}-note`}
          className="min-h-12 min-w-0 flex-1 rounded-[8px] border-0 bg-transparent px-3 text-[1.1rem] font-semibold text-[var(--ob-ink)] outline-none placeholder:font-medium placeholder:text-[#6b7590] focus-visible:outline-none"
        />
        <button type="submit" className="ob-btn">
          Claim my link
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <p id={`${id}-link`} className={`mt-3 truncate font-semibold ${onBlue ? 'text-white' : 'text-[var(--ob-blue)]'}`}>
        <span className="sr-only">Your order link: </span>
        {slug && !problem ? slug : 'yourshop'}.{brandDomain()}
      </p>
      <p id={`${id}-note`} aria-live="polite" className={`text-[0.9rem] ${onBlue ? 'text-[var(--ob-on-blue)]' : 'text-[var(--ob-muted)]'}`}>
        {note}
      </p>
    </form>
  );
}

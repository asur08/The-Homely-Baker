'use client';

import { useEffect, useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { brandDomain } from '@/lib/brand';
import { normalizeSlug, slugProblem, SLUG_PROBLEM_TEXT } from '@/lib/slug';

type Availability = 'idle' | 'free' | 'taken';

/**
 * "Claim your link" on the chocolate closing card: type the shop's name, watch the order link it
 * gets write itself, and open sign-up with the name filled in. A plain GET form, so it works
 * before the page's script loads. In live mode the link is checked as you type.
 */
export function ClaimLink({ live }: { live: boolean }) {
  const id = useId();
  const [value, setValue] = useState('');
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
        const body = (await res.json().catch(() => ({}))) as {
          available?: boolean;
        };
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

  const note = problem
    ? SLUG_PROBLEM_TEXT[problem]
    : availability === 'taken'
      ? 'Someone has that link already. Try another name.'
      : availability === 'free'
        ? 'That link is free. It’s yours if you want it.'
        : 'You can change it on the next screen.';

  return (
    <form action="/signup" method="get" className="w-full min-w-0 flex-[1_1_380px]">
      <label htmlFor={id} className="mb-2 block text-[15px] font-extrabold text-bk-sugar">
        Your shop&rsquo;s name
      </label>
      <div className="flex flex-col gap-2.5 rounded-[30px] bg-bk-cream p-2 sm:flex-row sm:items-center sm:rounded-full">
        <input
          id={id}
          name="shop"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="organization"
          maxLength={60}
          placeholder="Amma’s Kitchen"
          aria-describedby={`${id}-link ${id}-note`}
          className="min-h-12 min-w-0 flex-1 rounded-full border-0 bg-transparent px-4 text-[17px] font-bold text-bk-ink outline-none placeholder:font-semibold placeholder:text-bk-umber/70"
        />
        <button type="submit" className="btn-main bk-honey shrink-0">
          <span>Claim my link</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <p
        id={`${id}-link`}
        className="mt-3 flex flex-wrap items-baseline gap-x-1 px-2 text-[17px] font-bold"
        aria-live="polite"
      >
        <span
          key={slug}
          className={`bk-ink-in font-hand text-[26px] leading-none ${slug ? 'text-bk-honey' : 'text-bk-sugar/70'}`}
        >
          {slug || 'yourshop'}
        </span>
        <span className="text-bk-sugar">.{brandDomain()}</span>
      </p>
      <p
        id={`${id}-note`}
        className={`px-2 text-[14px] ${problem || availability === 'taken' ? 'text-bk-pink' : 'text-bk-sugar/80'}`}
      >
        {note}
      </p>
    </form>
  );
}

'use client';

import { Check } from 'lucide-react';

/**
 * The one-time code as a row of boxes that fill as the baker types, and turn green with a tick once
 * the code works. One real input sits over the boxes, so pasting and phone autofill still work.
 */
export function CodeBoxes({
  value,
  onChange,
  done = false,
  length = 6,
}: {
  value: string;
  onChange: (code: string) => void;
  done?: boolean;
  length?: number;
}) {
  const count = Math.max(length, value.length);
  return (
    <span className="group relative block w-fit">
      <input
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={8}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 8))}
        className="absolute inset-0 z-[1] h-full w-full cursor-text opacity-0"
      />
      <span aria-hidden="true" className="flex gap-1.5 sm:gap-2">
        {Array.from({ length: count }, (_, i) => {
          const digit = value[i];
          const current = i === Math.min(value.length, count - 1) && !done;
          return (
            <span
              key={i}
              data-filled={digit ? '' : undefined}
              className={`code-box grid h-12 w-10 place-items-center rounded-xl border-2 text-xl font-extrabold tabular-nums transition-colors duration-300 sm:h-14 sm:w-11 ${
                done
                  ? 'border-bk-pine bg-bk-mint text-bk-pine'
                  : digit
                    ? 'border-bk-ink bg-white text-bk-ink'
                    : 'border-bk-ink/20 bg-white text-bk-ink'
              } ${current ? 'group-focus-within:border-bk-terra group-focus-within:shadow-[0_0_0_4px_var(--color-bk-blush)]' : ''}`}
            >
              {digit ?? ''}
            </span>
          );
        })}
        {done && (
          <span className="code-tick grid h-12 w-12 place-items-center rounded-full bg-bk-pine text-white sm:h-14 sm:w-14">
            <Check className="h-6 w-6" aria-hidden="true" />
          </span>
        )}
      </span>
    </span>
  );
}

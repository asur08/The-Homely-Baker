'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface SegmentedTabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface SegmentedTabsProps<T extends string> {
  ariaLabel: string;
  options: SegmentedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Sliding-indicator segmented tab strip adapted from 21st.dev Segmented Tabs
 * with CSS compositor-friendly transitions and 44px touch targets.
 */
export function SegmentedTabs<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  className,
}: SegmentedTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<T, HTMLButtonElement>>(new Map());
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  const measure = () => {
    const container = containerRef.current;
    const activeEl = itemRefs.current.get(value);
    if (!container || !activeEl) {
      setIndicator(null);
      return;
    }
    setIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
    });
  };

  useLayoutEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.length]);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !containerRef.current) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(containerRef.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex max-w-full flex-wrap items-center gap-1 rounded-[var(--radius-tile)] border border-ink/12 bg-butter/55 p-1',
        className,
      )}
    >
      {indicator && indicator.width > 0 && (
        <span
          aria-hidden="true"
          style={{
            transform: `translateX(${indicator.left - 4}px)`,
            width: `${indicator.width}px`,
            transition: 'transform 220ms var(--ease-out), width 220ms var(--ease-out)',
          }}
          className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-[calc(var(--radius-tile)-2px)] border border-ink/12 bg-cream shadow-xs"
        />
      )}
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              if (el) itemRefs.current.set(opt.id, el);
              else itemRefs.current.delete(opt.id);
            }}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'relative z-10 inline-flex min-h-10 items-center gap-1.5 rounded-[calc(var(--radius-tile)-2px)] px-3.5 py-1.5 text-sm font-medium transition-colors duration-150',
              active ? 'font-semibold text-ink' : 'text-ink/70 hover:text-ink',
            )}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="font-mono text-xs tabular-nums opacity-70">{opt.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

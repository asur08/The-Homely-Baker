'use client';

import { useId } from 'react';

interface RotatingBadgeProps {
  monogram: string;
  city: string;
  since?: number;
  className?: string;
}

/**
 * Spinning circular SVG stamp badge with shop monogram at center.
 */
export function RotatingBadge({
  monogram,
  city,
  since,
  className = '',
}: RotatingBadgeProps) {
  const pathId = useId();
  const shortCity = city.split(',')[0]?.trim().toUpperCase() || 'KOCHI';
  const sinceLabel = since ? ` · SINCE ${since}` : '';
  const ringText = `BAKED TO ORDER · ${shortCity}${sinceLabel} · `;

  return (
    <div
      aria-hidden="true"
      className={`relative flex h-24 w-24 items-center justify-center rounded-full bg-primary text-ink shadow-[var(--shadow-warm)] sm:h-28 sm:w-28 ${className}`}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full animate-spin-slow">
        <defs>
          <path
            id={pathId}
            d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
          />
        </defs>
        <text
          fill="currentColor"
          fontSize="9.2"
          fontWeight="700"
          letterSpacing="1.6"
        >
          <textPath href={`#${pathId}`}>{ringText}</textPath>
        </text>
      </svg>
      <span className="font-display absolute text-lg font-bold tracking-tight text-ink sm:text-xl">
        {monogram}
      </span>
    </div>
  );
}

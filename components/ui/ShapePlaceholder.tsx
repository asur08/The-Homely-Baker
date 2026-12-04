import type { ProductShape } from '@/lib/types';

interface ShapePlaceholderProps {
  shape: ProductShape;
  bg: string;
  label?: string;
  className?: string;
}

function renderShapeSvg(shape: ProductShape) {
  switch (shape) {
    case 'round':
      return (
        <svg viewBox="0 0 120 96" className="h-20 w-24 text-ink" aria-hidden="true">
          <ellipse cx="60" cy="72" rx="34" ry="8" fill="currentColor" opacity="0.1" />
          <rect x="28" y="34" width="64" height="16" rx="8" fill="var(--c-cream)" stroke="currentColor" strokeWidth="2.2" />
          <rect x="25" y="49" width="70" height="8" rx="4" fill="var(--c-accent)" opacity="0.85" />
          <rect x="28" y="56" width="64" height="15" rx="7.5" fill="var(--c-cream)" stroke="currentColor" strokeWidth="2.2" />
          <path d="M40 39c8-2 24-2 36 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.35" fill="none" />
        </svg>
      );
    case 'square':
      return (
        <svg viewBox="0 0 120 96" className="h-20 w-24 text-ink" aria-hidden="true">
          <ellipse cx="60" cy="76" rx="30" ry="7" fill="currentColor" opacity="0.1" />
          <path d="M35 38h50l-6 34H41l-6-34Z" fill="var(--c-cream)" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M33 38c0-6 12-10 27-10s27 4 27 10H33Z" fill="var(--c-butter)" stroke="currentColor" strokeWidth="2.2" />
          <path d="M44 58h32" stroke="var(--c-accent)" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
          <circle cx="60" cy="24" r="4" fill="var(--c-accent)" />
        </svg>
      );
    case 'tall':
      return (
        <svg viewBox="0 0 120 96" className="h-20 w-24 text-ink" aria-hidden="true">
          <ellipse cx="60" cy="79" rx="36" ry="7" fill="currentColor" opacity="0.1" />
          <rect x="30" y="52" width="60" height="24" rx="5" fill="var(--c-cream)" stroke="currentColor" strokeWidth="2.2" />
          <rect x="40" y="32" width="40" height="20" rx="5" fill="var(--c-butter)" stroke="currentColor" strokeWidth="2.2" />
          <path d="M40 40c6 4 12-2 20 2s14-2 20 0" stroke="var(--c-accent)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <line x1="60" y1="21" x2="60" y2="32" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M60 13c3 3 3 6 0 8-3-2-3-5 0-8Z" fill="var(--c-accent)" />
        </svg>
      );
    case 'wide':
      return (
        <svg viewBox="0 0 120 96" className="h-20 w-24 text-ink" aria-hidden="true">
          <ellipse cx="60" cy="74" rx="40" ry="7" fill="currentColor" opacity="0.1" />
          <rect x="22" y="38" width="76" height="32" rx="14" fill="var(--c-cream)" stroke="currentColor" strokeWidth="2.2" />
          <path d="M36 46c4 7 4 12 0 17M53 45c4 8 4 13 0 19M70 45c4 8 4 13 0 19M86 47c3 6 3 11 0 15" stroke="var(--c-accent)" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.75" />
        </svg>
      );
  }
}

/**
 * Editorial SVG placeholder rendered on the product's configured background tint without external photos.
 */
export function ShapePlaceholder({ shape, bg, label, className = '' }: ShapePlaceholderProps) {
  return (
    <div
      data-testid="shape-placeholder"
      data-shape={shape}
      role="img"
      aria-label={label ? `${label} illustration` : `${shape} bakery illustration`}
      style={{ backgroundColor: bg }}
      className={`relative flex items-center justify-center overflow-hidden rounded-[var(--radius-tile)] border border-ink/10 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.65), transparent 55%)',
        }}
      />
      <div className="relative z-10 transition-transform duration-300 group-hover:scale-105">
        {renderShapeSvg(shape)}
      </div>
    </div>
  );
}

import type { ProductShape } from '@/lib/types';

interface ShapePlaceholderProps {
  shape: ProductShape;
  bg: string;
  label?: string;
  className?: string;
}

function renderEngravingSvg(shape: ProductShape) {
  switch (shape) {
    case 'round':
      return (
        <svg viewBox="0 0 120 96" className="h-20 w-24 text-ink" aria-hidden="true">
          <ellipse cx="60" cy="74" rx="34" ry="6" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.22" />
          <path
            d="M28 54c0-10 14-16 32-16s32 6 32 16v12c0 5-14 9-32 9s-32-4-32-9V54Z"
            fill="var(--c-cream)"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <ellipse cx="60" cy="54" rx="32" ry="9" fill="var(--c-butter)" stroke="currentColor" strokeWidth="1.4" />
          <path d="M28 59c10 5 21 7 32 7s22-2 32-7" fill="none" stroke="var(--c-accent)" strokeWidth="1.3" />
          <path
            d="M52 46c2-5 6-8 8-8s6 3 8 8"
            fill="none"
            stroke="var(--c-accent)"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="60" cy="44" r="2.2" fill="var(--c-accent)" />
        </svg>
      );
    case 'square':
      return (
        <svg viewBox="0 0 120 96" className="h-20 w-24 text-ink" aria-hidden="true">
          <ellipse cx="60" cy="76" rx="30" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.22" />
          <path
            d="M34 40h52l-6 31H40l-6-31Z"
            fill="var(--c-cream)"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M32 40c2-7 13-12 28-12s26 5 28 12H32Z"
            fill="var(--c-butter)"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path d="M44 50h32M46 58h28" stroke="var(--c-accent)" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
          <path d="M56 26c1.5-3.5 6.5-3.5 8 0" fill="none" stroke="var(--c-accent)" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'tall':
      return (
        <svg viewBox="0 0 120 96" className="h-20 w-24 text-ink" aria-hidden="true">
          <ellipse cx="60" cy="79" rx="34" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.22" />
          <path d="M31 53h58v20c0 3-13 5-29 5s-29-2-29-5V53Z" fill="var(--c-cream)" stroke="currentColor" strokeWidth="1.4" />
          <path d="M40 34h40v19c0 2-9 3.5-20 3.5S40 55 40 53V34Z" fill="var(--c-butter)" stroke="currentColor" strokeWidth="1.4" />
          <ellipse cx="60" cy="34" rx="20" ry="4.5" fill="var(--c-cream)" stroke="currentColor" strokeWidth="1.4" />
          <path d="M40 42c6 3 13-2 20 1.5s14-1.5 20 0" stroke="var(--c-accent)" strokeWidth="1.3" fill="none" />
          <path d="M55 28c1-4 4-6 5-10 1 4 4 6 5 10" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'wide':
      return (
        <svg viewBox="0 0 120 96" className="h-20 w-24 text-ink" aria-hidden="true">
          <ellipse cx="60" cy="74" rx="40" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.22" />
          <path
            d="M22 52c0-10 17-17 38-17s38 7 38 17v12c0 4-17 7-38 7s-38-3-38-7V52Z"
            fill="var(--c-cream)"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M36 42c3 5 3 10 0 14M52 40c3 6 3 11 0 16M68 40c3 6 3 11 0 16M84 42c3 5 3 10 0 14"
            stroke="var(--c-accent)"
            strokeWidth="1.3"
            strokeLinecap="round"
            fill="none"
            opacity="0.85"
          />
        </svg>
      );
  }
}

/**
 * Fine-line botanical/patisserie engraving rendered on the item's configured tint without external stock photos.
 */
export function ShapePlaceholder({ shape, bg, label, className = '' }: ShapePlaceholderProps) {
  return (
    <div
      data-testid="shape-placeholder"
      data-shape={shape}
      role="img"
      aria-label={label ? `${label} illustration` : `${shape} bakery illustration`}
      style={{ backgroundColor: bg }}
      className={`paper-grain relative flex items-center justify-center overflow-hidden rounded-[var(--radius-tile)] border border-ink/12 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-[calc(var(--radius-tile)-2px)] border border-ink/10"
      />
      <div className="relative z-10 transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-[1.03]">
        {renderEngravingSvg(shape)}
      </div>
    </div>
  );
}

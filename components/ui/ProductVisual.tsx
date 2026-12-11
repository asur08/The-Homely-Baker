'use client';

import type { ProductShape } from '@/lib/types';
import { ShapePlaceholder } from '@/components/ui/ShapePlaceholder';
import { markIfLoaded } from '@/lib/anim/photo-fade';

interface ProductVisualProps {
  productId?: string;
  name: string;
  shape: ProductShape;
  bg: string;
  image?: string;
  className?: string;
  imageClassName?: string;
  withShadow?: boolean;
  priority?: boolean;
}

/**
 * Displays a studio cut-out product image with soft ellipse shadow, falling back to ShapePlaceholder.
 * The photo fades in once it has loaded (see lib/anim/photo-fade.ts).
 */
export function ProductVisual({
  productId,
  name,
  shape,
  bg,
  image,
  className = 'h-40 w-full',
  imageClassName = 'h-full w-full object-contain',
  withShadow = true,
  priority = false,
}: ProductVisualProps) {
  if (!image) {
    return <ShapePlaceholder shape={shape} bg={bg} label={name} className={className} />;
  }

  return (
    <div
      data-product-visual={productId}
      style={{ backgroundColor: bg }}
      className={`relative flex items-center justify-center overflow-hidden rounded-[var(--radius-tile)] p-3 ${className}`}
    >
      {withShadow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 left-1/2 h-4 w-3/5 -translate-x-1/2 rounded-full bg-ink/20 blur-md"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={image}
        ref={markIfLoaded}
        data-fade=""
        suppressHydrationWarning
        src={image}
        alt={name}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={`relative z-10 drop-shadow-[0_12px_20px_rgba(36,51,44,0.16)] transition-transform duration-300 ${imageClassName}`}
      />
    </div>
  );
}

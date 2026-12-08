'use client';

import { useCallback, useState } from 'react';
import type { ProductShape } from '@/lib/types';
import { ShapePlaceholder } from '@/components/ui/ShapePlaceholder';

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
 * Displays a studio cut-out product image with soft ellipse shadow that fades in once loaded,
 * falling back to ShapePlaceholder.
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
  const [loaded, setLoaded] = useState(false);
  // A cached photo can finish loading before React attaches onLoad, so also check on mount.
  const imgRef = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalWidth > 0) setLoaded(true);
  }, []);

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
      {!loaded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 animate-pulse rounded-[var(--radius-tile)] bg-cream/35"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={image}
        alt={name}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`relative z-10 drop-shadow-[0_12px_20px_rgba(36,51,44,0.16)] transition-[opacity,translate,scale,transform] duration-500 ease-out ${
          loaded ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        } ${imageClassName}`}
      />
    </div>
  );
}

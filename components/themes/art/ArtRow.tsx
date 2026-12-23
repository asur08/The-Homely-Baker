'use client';

import type { CSSProperties } from 'react';
import { artFor } from '@/lib/theme-art';
import { useArtTheme } from '@/components/themes/art/ArtContext';
import { Motif } from '@/components/themes/art/Motif';

/**
 * The design's four drawings in a bobbing row, in the page flow. Phones and tablets show this above
 * the hero words instead of floating drawings, which have no free margin to sit in there.
 */
export function ArtRow({ className = '', hero = false }: { className?: string; hero?: boolean }) {
  const id = useArtTheme();
  if (!id) return null;
  const art = artFor(id);
  const order = [art.motifs[1], art.motifs[0], art.motifs[2], art.motifs[3]];
  return (
    <div
      className={`theme-art art-row ${className}`}
      data-art-line={art.line}
      data-art-energy={art.energy}
      data-testid="art-row"
      data-hero={hero ? '' : undefined}
      aria-hidden="true"
    >
      {order.map((name, i) => (
        <span key={`${name}-${i}`} className="art-row-item" data-big={i === 1 ? '' : undefined} style={{ '--i': i } as CSSProperties}>
          <span className="art-float">
            <Motif name={name} className="h-full w-full" />
          </span>
        </span>
      ))}
    </div>
  );
}

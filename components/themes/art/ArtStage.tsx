'use client';

import type { CSSProperties } from 'react';
import { artFor } from '@/lib/theme-art';
import type { ThemePresetName } from '@/lib/types';
import { useArtTheme } from '@/components/themes/art/ArtContext';
import { ArtParticles } from '@/components/themes/art/ArtParticles';
import { Motif } from '@/components/themes/art/Motif';

/** Where the four drawings sit round a hero: the big one top right, the rest in the side margins. */
const SPOTS = ['art-spot-0', 'art-spot-1', 'art-spot-2', 'art-spot-3'] as const;

/**
 * The drawn backdrop of a shop hero: a quiet pattern, drifting particles and the design's
 * drawings floating in the margins (never behind the words). Purely decorative.
 */
export function ArtStage({
  variant = 'hero',
  id: forced,
}: {
  variant?: 'hero' | 'band' | 'corner' | 'sample';
  /** Draw this design rather than the page's (the gallery and picker previews). */
  id?: ThemePresetName;
}) {
  const fromPage = useArtTheme();
  const id = forced ?? fromPage;
  if (!id) return null;
  const art = artFor(id);
  return (
    <div
      className="theme-art art-stage pointer-events-none absolute inset-0 overflow-hidden"
      data-art-line={art.line}
      data-art-energy={art.energy}
      data-art-variant={variant}
      data-testid="art-stage"
      aria-hidden="true"
    >
      <div className="art-pattern" data-p={art.pattern} />
      <ArtParticles kind={art.particles} count={variant === 'hero' ? 20 : variant === 'sample' ? 8 : 10} seed={id.length * 11} />
      {art.motifs.map((name, i) => (
        <div key={`${name}-${i}`} className={`art-spot ${SPOTS[i]}`} style={{ '--i': i } as CSSProperties}>
          <div className="art-float">
            {i === 0 && <span className="art-halo" />}
            <Motif name={name} className="h-full w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

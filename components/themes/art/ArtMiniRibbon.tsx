import { Fragment } from 'react';
import { artFor } from '@/lib/theme-art';
import type { ThemePresetName } from '@/lib/types';
import { Motif } from '@/components/themes/art/Motif';

/** A small ribbon of words and drawings for the design previews (gallery, sign-up, Settings). */
export function ArtMiniRibbon({ id, words }: { id: ThemePresetName; words: readonly string[] }) {
  const art = artFor(id);
  const run = (copy: number) => (
    <div className="art-ribbon-run">
      {words.map((word, i) => (
        <Fragment key={`${copy}-${i}`}>
          <span className="art-ribbon-word">{word}</span>
          <span className="art-ribbon-motif">
            <Motif name={art.motifs[i % art.motifs.length]} className="h-full w-full" />
          </span>
        </Fragment>
      ))}
    </div>
  );
  return (
    <div className="theme-art art-ribbon art-ribbon-mini" data-art-line={art.line} data-art-energy={art.energy} aria-hidden="true">
      <div className="art-ribbon-track">
        {run(0)}
        {run(1)}
      </div>
    </div>
  );
}

"use client";

import { Fragment } from "react";
import { Pause, Play } from "lucide-react";
import { artFor } from "@/lib/theme-art";
import { useArtTheme } from "@/components/themes/art/ArtContext";
import { Motif } from "@/components/themes/art/Motif";
import { useArtPause } from "@/components/themes/art/useArtPause";

/**
 * A moving band under the hero: the shop's own bakes by name, strung between the design's
 * drawings. Carries the page's "Pause motion" button (anything that moves for more than five
 * seconds must be stoppable).
 */
export function ArtRibbon({ slug, names }: { slug: string; names: string[] }) {
  const id = useArtTheme();
  const [paused, toggle] = useArtPause(slug);
  if (!id) return null;
  const art = artFor(id);
  const words = names.slice(0, 8);
  if (words.length === 0) return null;
  const run = (copy: number) => (
    <div className="art-ribbon-run" aria-hidden={copy > 0 ? true : undefined}>
      {words.map((word, i) => (
        <Fragment key={`${copy}-${i}`}>
          <span className="art-ribbon-word">{word}</span>
          <span className="art-ribbon-motif">
            <Motif
              name={art.motifs[i % art.motifs.length]}
              className="h-full w-full"
            />
          </span>
        </Fragment>
      ))}
    </div>
  );
  return (
    <div className="art-ribbon-wrap">
      <section
        className="theme-art art-ribbon"
        data-art-line={art.line}
        data-art-energy={art.energy}
        data-testid="art-ribbon"
        aria-label="Our bakes"
      >
        <div className="art-ribbon-track">
          {run(0)}
          {run(1)}
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-pressed={paused}
          className="art-ribbon-pause"
          aria-label={paused ? "Play motion" : "Pause motion"}
          title={paused ? "Play motion" : "Pause motion"}
        >
          {paused ? (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </section>
    </div>
  );
}

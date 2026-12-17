'use client';

import type { CSSProperties } from 'react';
import { artFor, type DividerKind } from '@/lib/theme-art';
import { useArtTheme } from '@/components/themes/art/ArtContext';
import { Motif } from '@/components/themes/art/Motif';

/** One repeat of each ornament, drawn in black and used as a mask (the colour comes from CSS). */
const UNITS: Record<DividerKind, { w: number; svg: string }> = {
  swag: {
    w: 80,
    svg: "<path d='M0 6 Q20 26 40 6 Q60 26 80 6' fill='none' stroke='#000' stroke-width='1.6'/><circle cx='40' cy='6' r='2.6'/><circle cx='0' cy='6' r='2.6'/><circle cx='80' cy='6' r='2.6'/><circle cx='20' cy='19' r='1.6'/><circle cx='60' cy='19' r='1.6'/>",
  },
  deco: {
    w: 48,
    svg: "<path d='M0 24 H48' stroke='#000' stroke-width='1.2'/><path d='M12 24 A12 12 0 0 1 36 24' fill='none' stroke='#000' stroke-width='1.4'/><path d='M24 24 L24 12 M24 24 L16 15 M24 24 L32 15 M24 24 L13 20 M24 24 L35 20' stroke='#000' stroke-width='1'/><path d='M0 4 H48' stroke='#000' stroke-width='0.8'/>",
  },
  scallop: {
    w: 32,
    svg: "<path d='M0 4 H32' stroke='#000' stroke-width='1'/><path d='M0 8 Q8 26 16 8 Q24 26 32 8' fill='none' stroke='#000' stroke-width='1.5'/><circle cx='8' cy='12' r='1.6'/><circle cx='24' cy='12' r='1.6'/>",
  },
  kolam: {
    w: 40,
    svg: "<circle cx='10' cy='8' r='1.6'/><circle cx='30' cy='8' r='1.6'/><circle cx='10' cy='20' r='1.6'/><circle cx='30' cy='20' r='1.6'/><circle cx='20' cy='14' r='1.6'/><path d='M20 2 Q36 2 36 14 Q36 26 20 26 Q4 26 4 14 Q4 2 20 2 Z' fill='none' stroke='#000' stroke-width='1.2'/><path d='M0 14 H4 M36 14 H40' stroke='#000' stroke-width='1.2'/>",
  },
  vine: {
    w: 90,
    svg: "<path d='M0 14 Q22 2 45 14 Q68 26 90 14' fill='none' stroke='#000' stroke-width='1.6'/><ellipse cx='22' cy='5' rx='7' ry='3' transform='rotate(-20 22 5)'/><ellipse cx='68' cy='23' rx='7' ry='3' transform='rotate(-20 68 23)'/><circle cx='45' cy='14' r='2.2'/>",
  },
  wave: {
    w: 60,
    svg: "<path d='M0 12 Q15 2 30 12 Q45 22 60 12' fill='none' stroke='#000' stroke-width='2'/><path d='M0 21 Q15 13 30 21 Q45 29 60 21' fill='none' stroke='#000' stroke-width='1' opacity='0.6'/>",
  },
  beans: {
    w: 36,
    svg: "<ellipse cx='18' cy='14' rx='9' ry='6' fill='none' stroke='#000' stroke-width='1.5' transform='rotate(-15 18 14)'/><path d='M10 16 Q18 10 26 12' fill='none' stroke='#000' stroke-width='1.2'/>",
  },
  lattice: {
    w: 24,
    svg: "<path d='M0 3 H24 M0 25 H24' stroke='#000' stroke-width='1'/><path d='M0 3 L24 25 M0 25 L24 3' stroke='#000' stroke-width='1.6'/>",
  },
  arches: {
    w: 40,
    svg: "<path d='M5 27 V15 A15 15 0 0 1 35 15 V27' fill='none' stroke='#000' stroke-width='1.8'/><circle cx='20' cy='9' r='2'/>",
  },
  brush: {
    w: 240,
    svg: "<path d='M0 15 C40 7 80 19 120 12 C160 5 200 18 240 13 L240 18 C200 24 160 12 120 19 C80 25 40 13 0 21 Z'/><circle cx='120' cy='6' r='1.6'/>",
  },
  drip: {
    w: 60,
    svg: "<path d='M0 0 H60 V8 Q54 8 54 12 Q54 24 50 24 Q46 24 46 12 Q46 8 40 8 H32 Q28 8 28 12 Q28 17 25 17 Q22 17 22 12 Q22 8 16 8 H0 Z'/>",
  },
  lace: {
    w: 28,
    svg: "<path fill-rule='evenodd' d='M0 3 H28 V6 Q28 23 14 23 Q0 23 0 6 Z M14 9 a3.5 3.5 0 1 0 0.01 0 Z M6 8 a1.6 1.6 0 1 0 0.01 0 Z M22 8 a1.6 1.6 0 1 0 0.01 0 Z'/>",
  },
};

export function dividerMask(kind: DividerKind): { image: string; width: number } {
  const unit = UNITS[kind];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${unit.w}' height='28' viewBox='0 0 ${unit.w} 28'>${unit.svg}</svg>`;
  return { image: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, width: unit.w };
}

/**
 * An ornamental rule between shop sections in the design's own pattern (swags, deco fans, waves,
 * drips...), drifting slowly, with the design's drawing as a medallion in the middle.
 */
export function ArtDivider() {
  const id = useArtTheme();
  if (!id) return null;
  const art = artFor(id);
  const mask = dividerMask(art.divider);
  const strip = {
    WebkitMaskImage: mask.image,
    maskImage: mask.image,
    WebkitMaskSize: `${mask.width}px 28px`,
    maskSize: `${mask.width}px 28px`,
    '--unit': `${mask.width}px`,
  } as CSSProperties;
  return (
    <div
      className="theme-art art-divider"
      data-art-line={art.line}
      data-art-energy={art.energy}
      data-kind={art.divider}
      data-testid="art-divider"
      aria-hidden="true"
    >
      <div className="art-rule">
        <div className="art-rule-strip" style={strip} />
      </div>
      <span className="art-medal">
        <Motif name={art.motifs[0]} className="h-full w-full" />
      </span>
      <div className="art-rule art-rule-flip">
        <div className="art-rule-strip" style={strip} />
      </div>
    </div>
  );
}

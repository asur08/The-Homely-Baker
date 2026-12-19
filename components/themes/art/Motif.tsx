import type { MotifName } from '@/lib/theme-art';
import { MOTIFS_A } from '@/components/themes/art/motifs-a';
import { MOTIFS_B } from '@/components/themes/art/motifs-b';
import { MOTIFS_C } from '@/components/themes/art/motifs-c';

const ALL = { ...MOTIFS_A, ...MOTIFS_B, ...MOTIFS_C } as Record<MotifName, React.ReactNode>;

/** Every drawing name that has a picture (tests check each design's motifs are drawn). */
export const DRAWN_MOTIFS = Object.keys(ALL) as MotifName[];

/**
 * One decorative drawing, painted in the surrounding design's colours. Must sit inside an element
 * with the `theme-art` class (see theme-art.css). Hidden from screen readers.
 */
export function Motif({ name, className = '' }: { name: MotifName; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      data-motif={name}
      className={`overflow-visible ${className}`}
    >
      {ALL[name]}
    </svg>
  );
}

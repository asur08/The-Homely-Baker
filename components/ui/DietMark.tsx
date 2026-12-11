import { dietMark } from '@/lib/diet';
import type { Product } from '@/lib/types';

// FSSAI colours: these marks are the law's, not the shop design's, so they never follow the theme.
const GREEN = '#1E8E3E';
const BROWN = '#7A4A1E';

/**
 * The FSSAI food mark: a green circle for vegetarian, a brown triangle for anything with egg.
 * Shape and colour both differ, so it never relies on colour alone; the words sit next to it.
 */
export function DietMark({ product, className = 'h-4 w-4' }: { product: Pick<Product, 'veg' | 'eggless'>; className?: string }) {
  const mark = dietMark(product);
  const colour = mark === 'veg' ? GREEN : BROWN;
  return (
    <svg
      data-testid="diet-mark"
      data-diet={mark}
      viewBox="0 0 16 16"
      role="img"
      aria-label={mark === 'veg' ? 'Vegetarian mark' : 'Non-vegetarian mark'}
      className={`shrink-0 ${className}`}
    >
      <rect x="1" y="1" width="14" height="14" rx="2" fill="#fff" stroke={colour} strokeWidth="1.6" />
      {mark === 'veg' ? <circle cx="8" cy="8" r="3.6" fill={colour} /> : <path d="M8 3.8 12.3 11.6H3.7Z" fill={colour} />}
    </svg>
  );
}

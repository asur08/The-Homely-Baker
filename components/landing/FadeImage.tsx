'use client';

import Image, { type ImageProps } from 'next/image';
import { markIfLoaded } from '@/lib/anim/photo-fade';

/** next/image that fades in once loaded, like the shop's cake photos (lib/anim/photo-fade.ts). */
export function FadeImage({ alt, ...props }: ImageProps) {
  return <Image {...props} alt={alt} ref={markIfLoaded} data-fade="" suppressHydrationWarning />;
}

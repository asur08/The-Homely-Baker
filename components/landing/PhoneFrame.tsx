import type { StaticImageData } from 'next/image';
import { FadeImage } from '@/components/landing/FadeImage';

/** Sleek obsidian bezel frame for real application screenshots. */
export function PhoneFrame({
  src,
  alt,
  className = '',
  sizes = '(min-width: 1024px) 280px, 46vw',
}: {
  src: StaticImageData;
  alt: string;
  className?: string;
  sizes?: string;
}) {
  return (
    <div
      className={`self-start overflow-hidden rounded-[22px] border border-brass/40 bg-[#221D1A] p-1.5 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.55)] ${className}`}
    >
      <FadeImage
        src={src}
        alt={alt}
        sizes={sizes}
        loading="eager"
        className="block h-auto w-full rounded-[16px]"
      />
    </div>
  );
}

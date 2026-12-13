import type { StaticImageData } from 'next/image';
import { FadeImage } from '@/components/landing/FadeImage';

/** A real app screenshot in a simple phone bezel. */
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
    <div className={`self-start overflow-hidden rounded-[30px] border-[6px] border-sign bg-sign ${className}`}>
      <FadeImage
        src={src}
        alt={alt}
        sizes={sizes}
        className="block h-auto w-full rounded-[24px]"
      />
    </div>
  );
}

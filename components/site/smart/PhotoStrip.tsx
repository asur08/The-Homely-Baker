import type { ShopPhoto } from '@/lib/shop-welcome';

/**
 * A row of the baker's own photos that slides across by itself, at uneven heights. CSS only; it
 * pauses under a finger or mouse, and stands still (a row you can swipe) for Calm shops and
 * visitors who ask for less motion. The row is drawn twice so the loop has no gap.
 */
export function PhotoStrip({ photos }: { photos: ShopPhoto[] }) {
  const row: ShopPhoto[] = [];
  while (row.length < 8) row.push(...photos);
  const track = (copy: boolean) => (
    <ul className="sm-strip-track" aria-hidden={copy || undefined} data-copy={copy || undefined}>
      {row.map((photo, i) => (
        <li key={`${photo.src}-${i}`} className={`sm-strip-item ${i % 2 === 1 ? 'sm-strip-low' : ''}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.src} alt={copy || i >= photos.length ? '' : photo.alt} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
  );
  return (
    <section className="sm-strip" aria-label="Photos from the kitchen" data-testid="photo-strip">
      <div className="sm-strip-rail" style={{ ['--sm-strip-seconds' as string]: `${row.length * 4}s` }}>
        {track(false)}
        {track(true)}
      </div>
    </section>
  );
}

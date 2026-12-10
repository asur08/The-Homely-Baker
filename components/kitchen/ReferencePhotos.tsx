interface ReferencePhotosProps {
  urls: string[];
  label: string;
}

/** Small thumbnails of customers' reference photos. Uploaded photos open full size in a new tab. */
export function ReferencePhotos({ urls, label }: ReferencePhotosProps) {
  if (urls.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2" data-testid="reference-photos">
      {urls.map((url, idx) => {
        const thumb = (
          /* eslint-disable-next-line @next/next/no-img-element -- photos come from our storage or this browser */
          <img
            src={url}
            alt={`${label} ${idx + 1}`}
            loading="lazy"
            className="h-14 w-14 rounded-[var(--radius-tile)] border border-ink/15 object-cover"
          />
        );
        return url.startsWith('https://') ? (
          <a key={`${idx}-${url.slice(-24)}`} href={url} target="_blank" rel="noopener noreferrer">
            {thumb}
          </a>
        ) : (
          <span key={`${idx}-${url.slice(0, 24)}`}>{thumb}</span>
        );
      })}
    </div>
  );
}

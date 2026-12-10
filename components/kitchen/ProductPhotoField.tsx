'use client';

import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { uploadPhoto } from '@/lib/photo-upload';

interface ProductPhotoFieldProps {
  shopSlug: string;
  image: string | undefined;
  disabled: boolean;
  onChange: (image: string | undefined) => void;
}

/** Optional menu photo. Without one, the item keeps its simple shape picture. */
export function ProductPhotoField({ shopSlug, image, disabled, onChange }: ProductPhotoFieldProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadPhoto(shopSlug, file, 'product'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not upload the photo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">Photo (optional)</p>
      <div className="flex flex-wrap items-center gap-3">
        {image && (
          /* eslint-disable-next-line @next/next/no-img-element -- the baker's own photo from our storage */
          <img src={image} alt="Menu item photo" className="h-16 w-16 rounded-xl border border-ink/15 object-cover" />
        )}
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/20 bg-cream px-4 py-2 text-xs font-semibold">
          <ImagePlus className="h-4 w-4 text-accent" />
          <span>{busy ? 'Uploading photo…' : image ? 'Change photo' : 'Add photo'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={disabled || busy}
            onChange={(e) => {
              void pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        {image && (
          <button type="button" className="text-xs underline" disabled={disabled || busy} onClick={() => onChange(undefined)}>
            Remove photo
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

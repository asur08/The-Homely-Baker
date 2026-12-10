'use client';

import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { uploadPhoto } from '@/lib/photo-upload';

interface PhotoUploadProps {
  shopSlug: string;
  photos: string[];
  maxPhotos?: number;
  onChange: (photos: string[]) => void;
}

/**
 * Multi-photo reference uploader (up to 3 images): shrinks each photo, then stores it
 * (our photo storage in live mode, browser storage in demo mode).
 */
export function PhotoUpload({ shopSlug, photos, maxPhotos = 3, onChange }: PhotoUploadProps) {
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = maxPhotos - photos.length;
    if (remaining <= 0) {
      setError(`You can attach up to ${maxPhotos} reference photos.`);
      return;
    }

    setUploading(true);
    setError(null);
    const next = [...photos];
    try {
      const slice = Array.from(files).slice(0, remaining);
      for (const file of slice) {
        next.push(await uploadPhoto(shopSlug, file, 'reference'));
      }
      if (files.length > remaining) {
        setError(`Only ${maxPhotos} photos max; extra files were skipped.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      // Keep the photos that made it, even if a later one failed.
      if (next.length > photos.length) onChange(next);
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink">
          Reference photos (optional, up to {maxPhotos})
        </span>
        <span className="text-[11px] text-ink/75">
          {photos.length}/{maxPhotos} attached
        </span>
      </div>

      {photos.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {photos.map((src, idx) => (
            <div
              key={`${idx}-${src.slice(0, 24)}`}
              className="relative h-20 w-20 overflow-hidden rounded-[var(--radius-tile)] border border-ink/15 bg-butter/40"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`Reference inspiration ${idx + 1}`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                aria-label={`Remove photo ${idx + 1}`}
                onClick={() => onChange(photos.filter((_, i) => i !== idx))}
                className="absolute top-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink/85 text-cream"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {photos.length < maxPhotos && (
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/20 bg-butter/60 px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-butter">
          <ImagePlus className="h-4 w-4 text-accent" />
          <span>{uploading ? 'Uploading photo…' : 'Add reference photo'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>
      )}

      {error && <p className="text-xs font-medium text-accent">{error}</p>}
    </div>
  );
}

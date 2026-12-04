'use client';

import { ImagePlus } from 'lucide-react';
import { formatInr } from '@/lib/format';
import type { OptionGroup } from '@/lib/types';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

interface OptionGroupFieldProps {
  group: OptionGroup;
  value: string | boolean | undefined;
  onChange: (value: string | boolean) => void;
  onError: (message: string | null) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

/**
 * Renders a single OptionGroup control (single choice, toggle, plaque text, or photo upload).
 */
export function OptionGroupField({ group, value, onChange, onError }: OptionGroupFieldProps) {
  const textValue = typeof value === 'string' ? value : '';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={`opt-${group.id}`} className="text-sm font-semibold text-ink">
          {group.label}
        </label>
        {group.type === 'text' && (
          <span className="text-xs text-ink/60">
            {textValue.length}/{group.maxLength}
          </span>
        )}
      </div>

      {group.type === 'single' && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {group.choices.map((choice) => {
            const selected = value === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(choice.id)}
                className={`flex items-center justify-between rounded-[var(--radius-tile)] border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                  selected
                    ? 'border-ink bg-primary/70 text-ink'
                    : 'border-ink/15 bg-cream text-ink/80 hover:bg-butter/50'
                }`}
              >
                <span>{choice.label}</span>
                <span className="font-semibold">
                  {choice.priceDeltaPaise === 0 ? 'Included' : `+${formatInr(choice.priceDeltaPaise)}`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {group.type === 'toggle' && (
        <label className="flex cursor-pointer items-center justify-between rounded-[var(--radius-tile)] border border-ink/15 bg-butter/35 px-3.5 py-2.5 text-xs font-medium text-ink">
          <span className="flex items-center gap-2.5">
            <input
              id={`opt-${group.id}`}
              type="checkbox"
              checked={Boolean(value)}
              onChange={(e) => onChange(e.target.checked)}
              className="h-4 w-4 accent-[var(--c-accent)]"
            />
            <span>{group.label}</span>
          </span>
          <span className="font-semibold">+{formatInr(group.priceDeltaPaise)}</span>
        </label>
      )}

      {group.type === 'text' && (
        <input
          id={`opt-${group.id}`}
          type="text"
          maxLength={group.maxLength}
          value={textValue}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Write a short celebration message"
          className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3.5 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-accent focus:outline-none"
        />
      )}

      {group.type === 'photo' && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/20 bg-butter/60 px-3.5 py-2 text-xs font-semibold text-ink hover:bg-butter">
            <ImagePlus className="h-3.5 w-3.5 text-accent" />
            <span>Upload reference photo</span>
            <input
              id={`opt-${group.id}`}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > MAX_PHOTO_BYTES) {
                  onError('Reference photo must be 2 MB or smaller');
                  return;
                }
                try {
                  const dataUrl = await readFileAsDataUrl(file);
                  onError(null);
                  onChange(dataUrl);
                } catch {
                  onError('Could not read the selected image');
                }
              }}
            />
          </label>
          {textValue && (
            <div className="flex items-center gap-2 text-xs text-success">
              <span>Photo attached</span>
              <button type="button" onClick={() => onChange('')} className="underline">
                Remove
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

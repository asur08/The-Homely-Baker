import { resizeImageToDataUrl } from '@/lib/image-resize';
import { PHOTO_LIMITS, PHOTO_TYPES, type PhotoKind } from '@/lib/photos';
import { isLiveMode } from '@/lib/repo';

/** Turns a data URL back into a Blob with its own type. */
export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;,]+)(;base64)?,([\s\S]*)$/.exec(dataUrl);
  if (!match) throw new Error('Could not read the selected image.');
  const [, type, base64, data] = match;
  const text = base64 ? atob(data) : decodeURIComponent(data);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return new Blob([bytes], { type });
}

interface UploadTicket {
  uploadUrl: string;
  publicUrl: string;
}

async function askForUploadLink(slug: string, kind: PhotoKind, blob: Blob): Promise<UploadTicket> {
  const response = await fetch(`/api/shops/${encodeURIComponent(slug)}/uploads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, contentType: blob.type, size: blob.size }),
  });
  const data = (await response.json().catch(() => null)) as { upload?: UploadTicket; message?: string } | null;
  if (!response.ok || !data?.upload) {
    throw new Error(data?.message ?? 'Could not upload the photo. Please try again.');
  }
  return data.upload;
}

/**
 * Shrinks a chosen photo and stores it. Live mode uploads it to our storage with a one-time
 * link and returns its public address; demo mode (no server) returns the shrunk data URL.
 */
export async function uploadPhoto(slug: string, file: File, kind: PhotoKind): Promise<string> {
  const dataUrl = await resizeImageToDataUrl(file, 1200);
  const blob = dataUrlToBlob(dataUrl);
  if (!(blob.type in PHOTO_TYPES)) throw new Error('Please choose a JPG, PNG or WebP photo.');
  if (blob.size > PHOTO_LIMITS.maxBytes) throw new Error('That photo is too big. Please choose a smaller one.');
  if (!isLiveMode()) return dataUrl;

  const { uploadUrl, publicUrl } = await askForUploadLink(slug, kind, blob);
  const form = new FormData();
  form.append('cacheControl', '31536000');
  form.append('', blob);
  const put = await fetch(uploadUrl, { method: 'PUT', headers: { 'x-upsert': 'false' }, body: form });
  if (!put.ok) throw new Error('Could not upload the photo. Please check your connection and try again.');
  return publicUrl;
}

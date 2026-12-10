// Photo rules shared by the browser and the server. Live mode keeps photos in the Supabase
// Storage bucket `photos` (migration 0009), one folder per shop:
//   shops/<shopId>/reference/<uuid>.jpg   customers' custom-cake and option reference photos
//   shops/<shopId>/product/<uuid>.jpg     the baker's own menu photos

export const PHOTO_BUCKET = 'photos';

export const PHOTO_LIMITS = {
  /** Largest photo after shrinking in the browser. The bucket refuses anything bigger too. */
  maxBytes: 2 * 1024 * 1024,
  maxPerEnquiry: 3,
} as const;

export const PHOTO_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

export type PhotoType = keyof typeof PHOTO_TYPES;
export type PhotoKind = 'reference' | 'product';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const FILE_PATTERN = new RegExp(`^(reference|product)/${UUID}\\.(jpg|png|webp)$`);

/** Public address prefix of the photos bucket, e.g. https://x.supabase.co/storage/v1/object/public/photos/ */
export function photoPublicBase(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${PHOTO_BUCKET}/`;
}

/** Storage path for a new photo of this shop. */
export function photoPath(shopId: string, kind: PhotoKind, id: string, type: PhotoType): string {
  return `shops/${shopId}/${kind}/${id}.${PHOTO_TYPES[type]}`;
}

/** True only for a link to a photo in our own bucket, inside this shop's folder. */
export function isOwnPhotoUrl(url: string, supabaseUrl: string, shopId: string): boolean {
  const prefix = `${photoPublicBase(supabaseUrl)}shops/${shopId}/`;
  if (!url.startsWith(prefix)) return false;
  return FILE_PATTERN.test(url.slice(prefix.length));
}

/** True for a value that is meant to be a photo (a link or an inline image). */
export function looksLikePhoto(value: string): boolean {
  return value.startsWith('data:image/') || /^https?:\/\//.test(value);
}

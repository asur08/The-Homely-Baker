import { isOwnPhotoUrl } from '@/lib/photos';
import type { HandlerResult } from '@/lib/server/handler-utils';
import type { Product, TrayLine } from '@/lib/types';

export const badPhoto = (): HandlerResult => ({
  status: 400,
  body: { code: 'bad_photo', message: 'That photo could not be used. Please remove it and attach it again.' },
});

/**
 * Every photo on an order must be a link into this shop's own storage folder. Inline images
 * (data: URLs) and links to anywhere else are refused, on photo options and any other choice.
 */
export function orderPhotosOk(lines: TrayLine[], products: Product[], supabaseUrl: string, shopId: string): boolean {
  for (const line of lines) {
    if (line.type !== 'options') continue;
    const photoGroups = new Set(
      (products.find((p) => p.id === line.productId)?.options ?? []).filter((g) => g.type === 'photo').map((g) => g.id),
    );
    for (const [groupId, value] of Object.entries(line.choices)) {
      if (typeof value !== 'string' || value === '') continue;
      if (photoGroups.has(groupId)) {
        if (!isOwnPhotoUrl(value, supabaseUrl, shopId)) return false;
      } else if (value.startsWith('data:')) {
        return false;
      }
    }
  }
  return true;
}

/** Every enquiry reference photo must be a link into this shop's own storage folder. */
export function enquiryPhotosOk(photoUrls: string[], supabaseUrl: string, shopId: string): boolean {
  return photoUrls.every((url) => isOwnPhotoUrl(url, supabaseUrl, shopId));
}

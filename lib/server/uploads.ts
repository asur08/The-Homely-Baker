import { z } from 'zod';
import { PHOTO_LIMITS, PHOTO_TYPES, photoPath, photoPublicBase, type PhotoType } from '@/lib/photos';
import { parseInput, unknownShop, type HandlerResult, type ShopBundle } from '@/lib/server/handler-utils';

export interface UploadDeps {
  getShop(slug: string): Promise<ShopBundle | null>;
  /** Asks Storage for a one-time upload link for this path in the photos bucket. */
  createSignedUpload(path: string): Promise<{ uploadUrl: string }>;
  /** The Supabase project address (NEXT_PUBLIC_SUPABASE_URL). */
  supabaseUrl: string;
  /** True when the signed-in user works at this shop. */
  isStaff(slug: string): Promise<boolean>;
}

const UploadRequestSchema = z.object({
  kind: z.enum(['reference', 'product']),
  contentType: z.enum(Object.keys(PHOTO_TYPES) as [PhotoType, ...PhotoType[]], {
    error: 'Please choose a JPG, PNG or WebP photo.',
  }),
  size: z
    .number()
    .int()
    .positive()
    .max(PHOTO_LIMITS.maxBytes, 'Photo must be 2 MB or smaller after shrinking.'),
});

/**
 * Hands the browser a one-time link to upload one photo straight to Storage. Customers may
 * upload reference photos; only the shop's own staff may upload menu photos.
 */
export async function handleCreateUpload(deps: UploadDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(UploadRequestSchema, body);
  if (!parsed.ok) return parsed.result;
  const { kind, contentType } = parsed.data;

  const shop = await deps.getShop(slug);
  if (!shop) return unknownShop();
  // Sample storefronts made for outreach keep nothing, so they take no photos either.
  if (shop.config.demo) {
    return { status: 409, body: { code: 'demo_shop', message: 'This is a sample shop, so photos are not saved.' } };
  }
  if (kind === 'product' && !(await deps.isStaff(slug))) {
    return { status: 403, body: { code: 'forbidden', message: 'Only the shop can add menu photos.' } };
  }

  const path = photoPath(shop.id, kind, globalThis.crypto.randomUUID(), contentType);
  const { uploadUrl } = await deps.createSignedUpload(path);
  return { status: 201, body: { upload: { uploadUrl, publicUrl: `${photoPublicBase(deps.supabaseUrl)}${path}` } } };
}

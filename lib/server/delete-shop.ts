import { z } from 'zod';
import { parseInput, type HandlerResult } from '@/lib/server/handler-utils';

/**
 * "Delete my shop" (improvement plan C6). Only the shop's owner can do it, and only by typing the
 * shop's link name. Deleting the shop row removes its menu, orders, enquiries and staff rows with it
 * (every table cascades), then the shop's photos and FSSAI certificate files are removed.
 */
export interface DeleteShopDeps {
  userId(): Promise<string | null>;
  /** The shop's id when the signed-in user is its owner, else null. */
  ownedShopId(slug: string, userId: string): Promise<string | null>;
  deleteShopRow(shopId: string): Promise<void>;
  /** Removes stored files under shops/<shopId>/. Errors are logged, not thrown. */
  removeFiles(shopId: string): Promise<void>;
}

const Schema = z.object({ confirmSlug: z.string().trim().min(1).max(100) });

export async function handleDeleteShop(deps: DeleteShopDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(Schema, body);
  if (!parsed.ok) return parsed.result;
  if (parsed.data.confirmSlug.toLowerCase() !== slug.toLowerCase()) {
    return { status: 400, body: { code: 'confirm_mismatch', message: 'Type your shop link name exactly to delete the shop.' } };
  }
  const userId = await deps.userId();
  const shopId = userId ? await deps.ownedShopId(slug, userId) : null;
  if (!userId || !shopId) {
    return { status: 403, body: { code: 'forbidden', message: 'Only the shop owner can delete the shop.' } };
  }
  await deps.deleteShopRow(shopId);
  try {
    await deps.removeFiles(shopId);
  } catch (e) {
    console.error('[delete-shop] files left behind:', e instanceof Error ? e.message : e);
  }
  return { status: 200, body: { ok: true } };
}

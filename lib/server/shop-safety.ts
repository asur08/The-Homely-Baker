import { z } from 'zod';
import { normalizeIndianPhone } from '@/lib/phone';
import { changeWindowStart, type ShopChange } from '@/lib/shop-safety';
import type { HandlerResult } from '@/lib/server/handler-utils';

export interface ShopSafetyDeps {
  getShopId(slug: string): Promise<string | null>;
  /** True when the signed-in user works at this shop. */
  isStaff(slug: string): Promise<boolean>;
  listBlocked(shopId: string): Promise<string[]>;
  /** Changes since `sinceIso`, newest first. */
  listChanges(shopId: string, sinceIso: string): Promise<ShopChange[]>;
  setBlocked(shopId: string, phone: string, blocked: boolean): Promise<void>;
  now(): Date;
}

const forbidden = (): HandlerResult => ({
  status: 403,
  body: { code: 'forbidden', message: 'Only the shop can see this.' },
});

/** The shop's id when the caller works there, or the answer to send instead. */
async function staffShopId(deps: ShopSafetyDeps, slug: string): Promise<string | HandlerResult> {
  if (!(await deps.isStaff(slug))) return forbidden();
  const shopId = await deps.getShopId(slug);
  return shopId ?? { status: 404, body: { code: 'unknown_shop' } };
}

/** GET: blocked numbers and this week's changes to payment and contact details (staff only). */
export async function handleSafetyStatus(deps: ShopSafetyDeps, slug: string): Promise<HandlerResult> {
  const shopId = await staffShopId(deps, slug);
  if (typeof shopId !== 'string') return shopId;
  const [blockedPhones, recentChanges] = await Promise.all([
    deps.listBlocked(shopId),
    deps.listChanges(shopId, changeWindowStart(deps.now())),
  ]);
  return { status: 200, body: { safety: { blockedPhones, recentChanges } } };
}

const BlockSchema = z.object({
  phone: z
    .string()
    .transform(normalizeIndianPhone)
    .pipe(z.string().regex(/^[6-9]\d{9}$/, 'That is not a 10-digit Indian mobile number.')),
  blocked: z.boolean(),
});

/** POST: block or unblock one customer number (staff only). */
export async function handleBlockNumber(deps: ShopSafetyDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = BlockSchema.safeParse(body);
  if (!parsed.success) {
    return { status: 400, body: { code: 'bad_request', message: parsed.error.issues[0]?.message ?? 'Invalid request' } };
  }
  const shopId = await staffShopId(deps, slug);
  if (typeof shopId !== 'string') return shopId;
  await deps.setBlocked(shopId, parsed.data.phone, parsed.data.blocked);
  return { status: 200, body: { phone: parsed.data.phone, blocked: parsed.data.blocked } };
}

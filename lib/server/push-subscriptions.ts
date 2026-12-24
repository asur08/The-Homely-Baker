import { z } from 'zod';
import { parseInput, type HandlerResult } from '@/lib/server/handler-utils';

/** Saving and removing a phone's alert subscription from the kitchen (staff only). */
export interface PushSubscriptionDeps {
  /** The signed-in user's id, or null. */
  userId(): Promise<string | null>;
  isStaff(slug: string): Promise<boolean>;
  shopId(slug: string): Promise<string | null>;
  save(row: { shopId: string; userId: string; endpoint: string; p256dh: string; auth: string }): Promise<void>;
  remove(userId: string, endpoint: string): Promise<void>;
}

const SubscriptionSchema = z.object({
  endpoint: z.string().url().startsWith('https://').max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

const RemoveSchema = z.object({ endpoint: z.string().url().max(1000) });

const forbidden = (): HandlerResult => ({
  status: 403,
  body: { code: 'forbidden', message: 'Only the shop can turn on its order alerts.' },
});

export async function handleSavePushSubscription(deps: PushSubscriptionDeps, slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(SubscriptionSchema, body);
  if (!parsed.ok) return parsed.result;
  const userId = await deps.userId();
  if (!userId || !(await deps.isStaff(slug))) return forbidden();
  const shopId = await deps.shopId(slug);
  if (!shopId) return forbidden();
  const { endpoint, keys } = parsed.data;
  await deps.save({ shopId, userId, endpoint, p256dh: keys.p256dh, auth: keys.auth });
  return { status: 201, body: { ok: true } };
}

export async function handleRemovePushSubscription(deps: PushSubscriptionDeps, _slug: string, body: unknown): Promise<HandlerResult> {
  const parsed = parseInput(RemoveSchema, body);
  if (!parsed.ok) return parsed.result;
  const userId = await deps.userId();
  if (!userId) return forbidden();
  await deps.remove(userId, parsed.data.endpoint);
  return { status: 200, body: { ok: true } };
}

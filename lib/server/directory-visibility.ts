import { z } from 'zod';
import { parseInput, type HandlerResult } from '@/lib/server/handler-utils';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VisibilitySchema = z.object({ hidden: z.boolean() }).strict();

export interface DirectoryVisibilityDeps {
  /** Saves the admin's choice; false when no shop has this id. */
  setHiddenByAdmin(shopId: string, hidden: boolean): Promise<boolean>;
}

/**
 * The platform admin hides a shop from "Find a baker", or shows it again. Only the directory
 * changes: the shop's own link, orders and kitchen keep working. Callers check the admin first
 * (runAdminRoute).
 */
export async function handleDirectoryVisibility(
  deps: DirectoryVisibilityDeps,
  shopId: string,
  body: unknown,
): Promise<HandlerResult> {
  if (!UUID_RE.test(shopId)) return { status: 404, body: { code: 'not_found' } };
  const parsed = parseInput(VisibilitySchema, body);
  if (!parsed.ok) return parsed.result;
  const saved = await deps.setHiddenByAdmin(shopId, parsed.data.hidden);
  if (!saved) return { status: 404, body: { code: 'not_found', message: 'This shop no longer exists.' } };
  return { status: 200, body: { ok: true, hidden: parsed.data.hidden } };
}

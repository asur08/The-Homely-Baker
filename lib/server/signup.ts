import { SignupInputSchema } from '@/lib/schemas';
import { buildShopFromSignup } from '@/lib/shop-builder';
import { normalizeSlug, slugProblem } from '@/lib/slug';
import type { HandlerResult } from '@/lib/server/handler-utils';

export type BuiltShop = ReturnType<typeof buildShopFromSignup>;

const CONFLICT_MESSAGES = {
  slug_taken: 'That shop link is already taken. Try another.',
  already_has_shop: 'You already have a shop. Log in to open your kitchen.',
} as const;

/** create_shop_for_owner refused: the link is taken or this user already owns a shop. */
export class SignupConflict extends Error {
  constructor(readonly code: keyof typeof CONFLICT_MESSAGES) {
    super(CONFLICT_MESSAGES[code]);
    this.name = 'SignupConflict';
  }
}

export interface SignupDeps {
  isSlugTaken(slug: string): Promise<boolean>;
  /** Throws SignupConflict on slug_taken / already_has_shop. */
  createShop(userId: string, built: BuiltShop): Promise<{ shopId: string }>;
}

/** Creates the signed-in baker's shop from the wizard's answers. */
export async function handleSignup(deps: SignupDeps, userId: string | null, body: unknown): Promise<HandlerResult> {
  if (!userId) return { status: 401, body: { code: 'login_required' } };

  const raw =
    typeof body === 'object' && body !== null && 'slug' in body && typeof body.slug === 'string'
      ? { ...body, slug: normalizeSlug(body.slug) }
      : body;
  const parsed = SignupInputSchema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Check your answers and try again.';
    return { status: 400, body: { code: 'bad_request', message } };
  }

  const built = buildShopFromSignup(parsed.data);
  try {
    await deps.createShop(userId, built);
  } catch (e) {
    if (e instanceof SignupConflict) return { status: 409, body: { code: e.code, message: e.message } };
    throw e;
  }
  return { status: 201, body: { slug: built.config.slug } };
}

/** Normalises a typed link name and says whether it can be used. */
export async function handleSlugCheck(deps: SignupDeps, raw: string | null): Promise<HandlerResult> {
  const slug = normalizeSlug(raw ?? '');
  const problem = slugProblem(slug);
  const available = problem === null && !(await deps.isSlugTaken(slug));
  return { status: 200, body: { slug, available, problem } };
}

/** Maps create_shop_for_owner's errors (P0001 slug_taken / already_has_shop) to SignupConflict. */
export function mapCreateShopError(error: { code?: string; message: string }): Error {
  if (error.message.includes('already_has_shop')) return new SignupConflict('already_has_shop');
  if (error.message.includes('slug_taken')) return new SignupConflict('slug_taken');
  return new Error(`create_shop_for_owner failed: ${error.message}`);
}

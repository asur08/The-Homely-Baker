import { SignupInputSchema } from '@/lib/schemas';
import { buildShopFromSignup } from '@/lib/shop-builder';
import { normalizeSlug, slugProblem, SLUG_PROBLEM_TEXT } from '@/lib/slug';
import { parseInput, type HandlerResult } from '@/lib/server/handler-utils';

export type SignupConflictCode = 'slug_taken' | 'already_has_shop' | 'name_taken';

const CONFLICT_TEXT: Record<SignupConflictCode, string> = {
  slug_taken: 'That link name was just taken. Please pick another.',
  already_has_shop: 'This login already has a shop. Log in to open your kitchen.',
  name_taken: 'Another shop already uses that name. Please add your area or your own name to it.',
};

/** The database refused the new shop: the link or shop name is taken, or the user already has a shop. */
export class SignupConflict extends Error {
  constructor(readonly code: SignupConflictCode) {
    super(code);
    this.name = 'SignupConflict';
  }
}

export interface SignupDeps {
  isSlugTaken(slug: string): Promise<boolean>;
  /** Runs create_shop_for_owner; throws SignupConflict for slug_taken / already_has_shop / name_taken. */
  createShop(userId: string, built: ReturnType<typeof buildShopFromSignup>): Promise<{ shopId: string }>;
}

const conflict = (code: SignupConflictCode): HandlerResult => ({
  status: 409,
  body: { code, message: CONFLICT_TEXT[code] },
});

/** Creates a shop for the signed-in baker from the five sign-up screens. */
export async function handleSignup(deps: SignupDeps, userId: string | null, body: unknown): Promise<HandlerResult> {
  if (!userId) return { status: 401, body: { code: 'login_required' } };

  const parsed = parseInput(SignupInputSchema, body);
  if (!parsed.ok) return parsed.result;
  const slug = normalizeSlug(parsed.data.slug);
  const problem = slugProblem(slug);
  if (problem) return { status: 400, body: { code: 'bad_request', message: SLUG_PROBLEM_TEXT[problem] } };
  if (await deps.isSlugTaken(slug)) return conflict('slug_taken');

  const built = buildShopFromSignup({ ...parsed.data, slug });
  try {
    await deps.createShop(userId, built);
  } catch (e) {
    if (e instanceof SignupConflict) return conflict(e.code);
    throw e;
  }
  return { status: 201, body: { slug } };
}

/** Normalises a typed link name and says whether it can be used. */
export async function handleSlugCheck(deps: SignupDeps, raw: string | null): Promise<HandlerResult> {
  const slug = normalizeSlug(raw ?? '');
  const problem = slugProblem(slug);
  if (problem) return { status: 200, body: { slug, available: false, problem } };
  const taken = await deps.isSlugTaken(slug);
  return { status: 200, body: { slug, available: !taken, problem: taken ? 'taken' : null } };
}

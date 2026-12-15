// The shop's link name: /s/<slug>. Lowercase letters, digits and single dashes, 3–30 characters.

export const RESERVED_SLUGS: readonly string[] = [
  'www', 'app', 'api', 'admin', 'login', 'signup', 'kitchen', 's', 'static', 'assets',
  'help', 'support', 'mail', 'candy-demo', 'eroor-demo',
];

const SLUG = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** "Amma's Cakes " → "ammas-cakes": apostrophes dropped, spaces/underscores to dashes, other symbols removed. */
export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Why a slug can't be used, or null when it is fine (it may still be taken by another shop). */
export function slugProblem(slug: string): 'too_short' | 'too_long' | 'reserved' | 'invalid' | null {
  if (slug.length < 3) return 'too_short';
  if (slug.length > 30) return 'too_long';
  if (!SLUG.test(slug)) return 'invalid';
  if (RESERVED_SLUGS.includes(slug)) return 'reserved';
  return null;
}

export const SLUG_PROBLEM_MESSAGES: Record<NonNullable<ReturnType<typeof slugProblem>>, string> = {
  too_short: 'Use at least 3 letters or numbers.',
  too_long: 'Keep it to 30 characters or fewer.',
  reserved: 'That name is reserved. Try another.',
  invalid: 'Use only letters, numbers and dashes.',
};

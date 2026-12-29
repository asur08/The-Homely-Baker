export const RESERVED_SLUGS: readonly string[] = [
  'www', 'app', 'api', 'admin', 'login', 'logout', 'signup', 'explore', 'kitchen', 's', 'static', 'assets',
  'help', 'support', 'mail', 'candy-demo', 'eroor-demo',
  // Names that could pass as the platform itself on <name>.<our domain> (phishing).
  'thehomelybaker', 'homelybaker', 'homely-baker', 'the-homely-baker', 'official', 'verify', 'verified',
  'pay', 'payment', 'payments', 'billing', 'account', 'accounts', 'auth', 'secure', 'security', 'team',
  'staff', 'root', 'status', 'dashboard', 'checkout', 'order', 'orders', 'cdn', 'privacy', 'terms', 'legal',
];

const SLUG_SHAPE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** Turns a typed shop link into a URL-safe name: "Amma's Cakes " → "ammas-cakes". */
export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** What is wrong with a link name, or null when it can be used (availability is checked separately). */
export function slugProblem(slug: string): 'too_short' | 'too_long' | 'reserved' | 'invalid' | null {
  if (slug.length < 3) return 'too_short';
  if (slug.length > 30) return 'too_long';
  if (!SLUG_SHAPE.test(slug)) return 'invalid';
  // demo-… links are kept for sample storefronts made for outreach (lib/baker-demos.ts).
  if (RESERVED_SLUGS.includes(slug) || slug.startsWith('demo-')) return 'reserved';
  return null;
}

export const SLUG_PROBLEM_TEXT: Record<NonNullable<ReturnType<typeof slugProblem>>, string> = {
  too_short: 'Use at least 3 letters or numbers.',
  too_long: 'Keep it to 30 characters or fewer.',
  reserved: 'That name is reserved. Try another.',
  invalid: 'Use only letters, numbers and dashes.',
};

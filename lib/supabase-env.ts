// Kept apart from lib/supabase-client.ts so the mode switch can check env vars without
// pulling @supabase/supabase-js into demo-mode bundles.

export const LIVE_ENV_MISSING_MESSAGE =
  'Live mode needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. See .env.example.';

/** The public Supabase settings for live mode; throws LIVE_ENV_MISSING_MESSAGE if either is unset. */
export function readLiveEnv(): { url: string; anonKey: string } {
  // Literal process.env reads, so Next.js can inline them into the browser bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) throw new Error(LIVE_ENV_MISSING_MESSAGE);
  return { url, anonKey };
}

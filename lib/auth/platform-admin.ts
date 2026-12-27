// Server only: who may check FSSAI numbers. Admins are the signed-in, email-confirmed users
// whose email is listed in PLATFORM_ADMIN_EMAILS (comma separated, set in Vercel).
import 'server-only';
import { createServerAuthClient, sessionUsedPassword } from '@/lib/auth/server';
import { isPlatformAdminEmail } from '@/lib/fssai';

export interface PlatformAdmin {
  id: string;
  email: string;
}

/** The signed-in platform admin, or null (not signed in, email unconfirmed, or not on the list). */
export async function getPlatformAdmin(): Promise<PlatformAdmin | null> {
  const supabase = await createServerAuthClient();
  const { data, error } = await supabase.auth.getUser();
  const user = data.user;
  if (error || !user?.email || !user.email_confirmed_at) return null;
  // The site never offers passwords, so a password login is never an admin (audit finding 3).
  if (await sessionUsedPassword(supabase)) return null;
  return isPlatformAdminEmail(user.email) ? { id: user.id, email: user.email } : null;
}

/** True when someone is signed in at all (to tell "please log in" from "not allowed"). */
export async function isSignedIn(): Promise<boolean> {
  const supabase = await createServerAuthClient();
  const { data } = await supabase.auth.getUser();
  return Boolean(data.user);
}

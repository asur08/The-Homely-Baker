'use client';

import { LogOut } from 'lucide-react';

/** Signs the baker out (live mode) and returns to the login page. */
export function LogoutButton({ className }: { className?: string }) {
  async function logOut() {
    const { getSupabaseClient } = await import('@/lib/supabase-client');
    await getSupabaseClient().auth.signOut().catch(() => undefined);
    window.location.assign('/login');
  }
  return (
    <button
      type="button"
      onClick={logOut}
      className={className ?? 'inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-xs font-semibold text-ink/80 hover:text-ink'}
    >
      <LogOut className="h-3.5 w-3.5" />
      Log out
    </button>
  );
}

'use client';

import { useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase-client';
import { signInWithGoogle } from '@/lib/auth/otp';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';

/** One-tap Google sign-in button wired to the live Supabase browser client. */
export function LiveGoogleButton({ next }: { next: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onGoogle() {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle(getSupabaseClient(), next);
    } catch {
      setError("We couldn't start Google sign-in. Try again or use a one-time code.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <GoogleSignInButton disabled={busy} onClick={() => void onGoogle()} />
      {error && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

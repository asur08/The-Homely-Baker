'use client';

import { useMemo } from 'react';
import { getSupabaseClient } from '@/lib/supabase-client';
import { createSupabaseOtpAuth } from '@/lib/auth/otp';
import { LoginForm } from '@/components/auth/LoginForm';

/** The login form wired to the real Supabase browser client. */
export function LiveLogin({ next, initialError }: { next: string | null; initialError?: string | null }) {
  const auth = useMemo(() => createSupabaseOtpAuth(getSupabaseClient()), []);
  return <LoginForm auth={auth} next={next} initialError={initialError} />;
}

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { parseLoginTarget, type LoginTarget, type OtpAuth } from '@/lib/auth/otp';
import { safeNextPath } from '@/lib/auth/access';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';

interface LoginFormProps {
  auth: OtpAuth;
  next: string | null;
  initialError?: string | null;
}

const RESEND_SECONDS = 30;
const field = 'w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-base';
const button = 'w-full rounded-full bg-sienna px-5 py-3 font-semibold text-white disabled:opacity-50';

/** Baker login: 1-tap Google OAuth primary with Email/Phone one-time-code fallback. */
export function LoginForm({ auth, next, initialError = null }: LoginFormProps) {
  const router = useRouter();
  const [raw, setRaw] = useState('');
  const [target, setTarget] = useState<LoginTarget | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(initialError);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function onGoogle() {
    if (!auth.signInWithGoogle) return;
    setBusy(true);
    setError(null);
    try {
      await auth.signInWithGoogle(next);
    } catch {
      setError("We couldn't start Google sign-in. Try a one-time code below.");
      setBusy(false);
    }
  }

  async function send(t: LoginTarget) {
    setBusy(true);
    setError(null);
    try {
      await auth.sendCode(t);
      setTarget(t);
      setWait(RESEND_SECONDS);
    } catch {
      setError("We couldn't send a code. Check the number or email and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onSend(e: FormEvent) {
    e.preventDefault();
    const t = parseLoginTarget(raw);
    if (!t) return setError('Enter a 10-digit mobile number or an email address.');
    await send(t);
  }

  async function onVerify(e: FormEvent) {
    e.preventDefault();
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      await auth.verifyCode(target, code.trim());
    } catch {
      setBusy(false);
      return setError("That code didn't work. Check it or ask for a new one.");
    }
    const safe = safeNextPath(next);
    if (safe) return router.push(safe);
    const slugs = await auth.myShopSlugs().catch(() => [] as string[]);
    router.push(slugs[0] ? `/s/${slugs[0]}/kitchen` : '/signup');
  }

  return (
    <div className="space-y-4">
      {!target && auth.signInWithGoogle && (
        <>
          <GoogleSignInButton disabled={busy} onClick={() => void onGoogle()} />
          <div className="flex items-center gap-3 text-xs font-medium text-steel">
            <span className="h-px flex-1 bg-sign/15" aria-hidden="true" />
            <span>or use a one-time code</span>
            <span className="h-px flex-1 bg-sign/15" aria-hidden="true" />
          </div>
        </>
      )}
      {!target ? (
        <form onSubmit={onSend} className="space-y-3">
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Phone number or email</span>
            <input className={field} value={raw} onChange={(e) => setRaw(e.target.value)} autoComplete="tel" />
          </label>
          <button type="submit" className={button} disabled={busy}>
            Send code
          </button>
        </form>
      ) : (
        <form onSubmit={onVerify} className="space-y-3">
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Code we sent you</span>
            <input
              className={field}
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </label>
          <button type="submit" className={button} disabled={busy || code.trim().length < 4}>
            Log in
          </button>
          <button
            type="button"
            className="w-full text-sm underline disabled:no-underline disabled:opacity-60"
            disabled={wait > 0 || busy}
            onClick={() => send(target)}
          >
            {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PHONE_LOGIN_ENABLED, parseLoginTarget, type LoginTarget, type OtpAuth } from '@/lib/auth/otp';
import { safeNextPath } from '@/lib/auth/access';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { CodeBoxes } from '@/components/auth/CodeBoxes';

interface LoginFormProps {
  auth: OtpAuth;
  next: string | null;
  initialError?: string | null;
}

const RESEND_SECONDS = 30;
const field =
  'w-full rounded border border-sign/20 bg-ivory px-4 py-3 text-base text-sign focus:border-sign focus:outline-none';
const button = 'btn-main w-full disabled:opacity-50';

/** Baker login: 1-tap Google OAuth primary with an email one-time-code fallback (phone when enabled). */
export function LoginForm({ auth, next, initialError = null }: LoginFormProps) {
  const router = useRouter();
  const [raw, setRaw] = useState('');
  const [target, setTarget] = useState<LoginTarget | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(initialError);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [verified, setVerified] = useState(false);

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
      setError(
        PHONE_LOGIN_ENABLED
          ? "We couldn't send a code. Check the number or email and try again."
          : "We couldn't send a code. Check the email address and try again in a minute.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onSend(e: FormEvent) {
    e.preventDefault();
    const t = parseLoginTarget(raw);
    if (!PHONE_LOGIN_ENABLED && t?.kind !== 'email') return setError('Enter your email address.');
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
    // The boxes turn green with a tick while the next page opens.
    setVerified(true);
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
            <span>{PHONE_LOGIN_ENABLED ? 'Phone number or email' : 'Email'}</span>
            <input
              className={field}
              type={PHONE_LOGIN_ENABLED ? 'text' : 'email'}
              inputMode={PHONE_LOGIN_ENABLED ? 'text' : 'email'}
              autoComplete={PHONE_LOGIN_ENABLED ? 'tel' : 'email'}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
            />
          </label>
          <button type="submit" className={button} disabled={busy}>
            Send code
          </button>
        </form>
      ) : (
        <form onSubmit={onVerify} className="space-y-3">
          {target.kind === 'email' && (
            <p className="text-sm text-steel">
              We emailed a 6-digit code to {target.email}. It can take a minute, so check spam too.
            </p>
          )}
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Code we sent you</span>
            <CodeBoxes value={code} onChange={setCode} done={verified} />
          </label>
          {verified && (
            <p role="status" className="text-sm font-bold text-bk-pine">
              Code accepted. Signing you in…
            </p>
          )}
          <button type="submit" className={button} disabled={busy || verified || code.trim().length < 4}>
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

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { safeNextPath } from '@/lib/auth/access';
import { parseLoginTarget, type LoginTarget, type OtpAuth } from '@/lib/auth/otp';

const RESEND_SECONDS = 30;
const input = 'w-full rounded-xl border border-ink/20 bg-white px-4 py-3 text-base text-ink';
const button = 'w-full rounded-full bg-ink px-5 py-3 font-semibold text-cream disabled:opacity-50';

/** Two steps: type a phone number or email, then the 6-digit code that arrives. */
export function LoginForm({ auth, next }: { auth: OtpAuth; next: string | null }) {
  const router = useRouter();
  const [raw, setRaw] = useState('');
  const [target, setTarget] = useState<LoginTarget | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function send(t: LoginTarget) {
    setBusy(true);
    setError(null);
    try {
      await auth.sendCode(t);
      setTarget(t);
      setWait(RESEND_SECONDS);
    } catch {
      setError("We couldn't send a code just now. Try again in a minute.");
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

  const sentTo = target ? (target.kind === 'phone' ? target.phone : target.email) : '';
  return (
    <div className="space-y-4">
      {!target ? (
        <form onSubmit={onSend} className="space-y-3">
          <label htmlFor="login-target" className="block text-sm font-medium">Phone number or email</label>
          <input id="login-target" className={input} value={raw} onChange={(e) => setRaw(e.target.value)} autoComplete="tel" placeholder="98xxx xxxxx" />
          <button type="submit" className={button} disabled={busy}>Send code</button>
        </form>
      ) : (
        <form onSubmit={onVerify} className="space-y-3">
          <p className="text-sm text-ink/80">We sent a code to {sentTo}.</p>
          <label htmlFor="login-code" className="block text-sm font-medium">6-digit code</label>
          <input id="login-code" className={input} value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={8} />
          <button type="submit" className={button} disabled={busy || code.trim().length < 6}>Log in</button>
          <button type="button" className="text-sm underline disabled:no-underline disabled:opacity-60" disabled={busy || wait > 0} onClick={() => send(target)}>
            {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
          </button>
        </form>
      )}
      {error && <p role="alert" className="text-sm font-medium text-accent">{error}</p>}
    </div>
  );
}

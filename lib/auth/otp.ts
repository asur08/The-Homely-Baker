import { normalizeIndianPhone } from '@/lib/phone';

// Login is a one-time code sent by SMS (Indian mobile) or email. No passwords.

export type LoginTarget = { kind: 'phone'; phone: string } | { kind: 'email'; email: string };

export interface OtpAuth {
  sendCode(t: LoginTarget): Promise<void>;
  verifyCode(t: LoginTarget, code: string): Promise<void>;
  /** Slugs of the shops the signed-in user is staff of. */
  myShopSlugs(): Promise<string[]>;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads what the baker typed as an email or an Indian mobile (`+91` + 10 digits). Null if neither. */
export function parseLoginTarget(raw: string): LoginTarget | null {
  const text = raw.trim();
  if (text.includes('@')) {
    const email = text.toLowerCase();
    return EMAIL.test(email) ? { kind: 'email', email } : null;
  }
  const local = normalizeIndianPhone(text);
  return /^[6-9]\d{9}$/.test(local) ? { kind: 'phone', phone: `+91${local}` } : null;
}

import type { WizardState } from '@/components/signup/wizard-state';

/**
 * Sign-up answers kept in this browser until the shop is saved, so a baker can build their shop
 * first and sign in at the end (a trip to Google and back, or a closed tab, loses nothing).
 * Nothing reaches the server until they sign in and press Finish.
 */
export interface SignupDraft {
  state: WizardState;
  step: number;
  reached: number;
  savedAt: number;
}

export const SIGNUP_DRAFT_KEY = 'signup:draft';
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export function saveSignupDraft(draft: Omit<SignupDraft, 'savedAt'>, now = Date.now()): void {
  try {
    window.localStorage.setItem(SIGNUP_DRAFT_KEY, JSON.stringify({ ...draft, savedAt: now }));
  } catch {
    // Storage full or blocked: the steps still work, only the safety copy is missing.
  }
}

/** The saved answers, or null when there are none, they are too old, or they look broken. */
export function loadSignupDraft(now = Date.now()): SignupDraft | null {
  try {
    const raw = window.localStorage.getItem(SIGNUP_DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<SignupDraft>;
    const ok =
      d.state &&
      typeof d.state.shopName === 'string' &&
      Array.isArray(d.state.products) &&
      typeof d.step === 'number' &&
      typeof d.reached === 'number' &&
      typeof d.savedAt === 'number' &&
      now - d.savedAt < MAX_AGE_MS;
    return ok ? (d as SignupDraft) : null;
  } catch {
    return null;
  }
}

export function clearSignupDraft(): void {
  try {
    window.localStorage.removeItem(SIGNUP_DRAFT_KEY);
  } catch {
    // ignore
  }
}

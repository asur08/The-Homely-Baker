'use client';

import { useEffect, useRef } from 'react';
import { loadSignupDraft, saveSignupDraft, type SignupDraft } from '@/components/signup/signup-draft';

/**
 * Brings back answers saved in this browser once (after a sign-in trip, or a closed tab), then keeps
 * the copy up to date. Off for the demo, which saves nothing.
 */
export function useSignupDraft(
  enabled: boolean,
  current: Omit<SignupDraft, 'savedAt'>,
  restore: (draft: SignupDraft) => void,
) {
  const ready = useRef(false);
  useEffect(() => {
    if (!enabled) return;
    const draft = loadSignupDraft();
    if (draft) restore(draft);
    ready.current = true;
    // Runs once on arrival; restore only sets state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  const { state, step, reached } = current;
  useEffect(() => {
    if (enabled && ready.current) saveSignupDraft({ state, step, reached });
  }, [enabled, state, step, reached]);
}

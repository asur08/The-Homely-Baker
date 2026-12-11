'use client';

import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { initialWizardState, stepProblem, STEP_TITLES, toSignupInput, type WizardState } from '@/components/signup/wizard-state';
import { ShopStep } from '@/components/signup/steps/ShopStep';
import { ContactStep } from '@/components/signup/steps/ContactStep';
import { FssaiStep } from '@/components/signup/steps/FssaiStep';
import { RulesStep } from '@/components/signup/steps/RulesStep';
import { ProductsStep } from '@/components/signup/steps/ProductsStep';
import { LookStep } from '@/components/signup/steps/LookStep';
import { ReviewStep } from '@/components/signup/steps/ReviewStep';

const STEPS = [ShopStep, ContactStep, FssaiStep, RulesStep, ProductsStep, LookStep];
const REVIEW = STEPS.length;
const primary = 'rounded-full bg-sienna px-6 py-3 font-semibold text-white disabled:opacity-40';

/** Five short screens plus a review; posts once at the end. */
export function SignupWizard() {
  const router = useRouter();
  const [state, setState] = useState<WizardState>(initialWizardState);
  const [step, setStepValue] = useState(0);
  // Steps slide in from the side the baker is heading (see .motion-step in globals.css).
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const setStep = (next: number) => {
    setDirection(next > step ? 'forward' : 'back');
    setStepValue(next);
  };
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const sent = useRef(false);
  const update = useCallback((patch: Partial<WizardState>) => setState((s) => ({ ...s, ...patch })), []);

  const built = step === REVIEW ? toSignupInput(state) : null;
  const problem = step < REVIEW ? stepProblem(step, state) : built && 'error' in built ? built.error : null;

  async function finish() {
    if (sent.current || !built || !('input' in built)) return;
    sent.current = true;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(built.input),
      });
      const body = (await res.json().catch(() => ({}))) as { slug?: string; message?: string; code?: string };
      if (res.status === 201 && body.slug) return router.push(`/s/${body.slug}/kitchen?welcome=1`);
      if (res.status === 401) return router.push('/login?next=/signup');
      setError(body.message ?? 'Something went wrong. Please try again.');
      if (body.code === 'slug_taken') {
        update({ slugStatus: 'taken' });
        setStep(0);
      }
    } catch {
      setError('No connection. Check your internet and try again.');
    }
    sent.current = false;
    setSending(false);
  }

  const Step = STEPS[step];
  return (
    <div className="space-y-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/75">
        {step < REVIEW ? `Step ${step + 1} of ${STEPS.length} · ${STEP_TITLES[step]}` : 'Check and finish'}
      </p>
      <div key={step} data-direction={direction} className="motion-step">
        {Step ? <Step state={state} update={update} /> : built && 'input' in built && <ReviewStep input={built.input} />}
      </div>

      {(error || (step === REVIEW && problem)) && (
        <p role="alert" className="text-sm font-medium text-accent">
          {error ?? problem}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        {step > 0 ? (
          <button type="button" className="font-semibold underline" onClick={() => setStep(step - 1)} disabled={sending}>
            Back
          </button>
        ) : (
          <span />
        )}
        {step < REVIEW ? (
          <button type="button" className={primary} disabled={problem !== null} onClick={() => setStep(step + 1)}>
            Next
          </button>
        ) : (
          <button type="button" className={primary} disabled={sending || problem !== null} onClick={() => void finish()}>
            Finish
          </button>
        )}
      </div>
    </div>
  );
}

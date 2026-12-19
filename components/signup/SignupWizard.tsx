'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DEMO_KITCHEN } from '@/lib/order-links';
import {
  initialWizardState,
  sampleWizardState,
  stepProblem,
  STEP_TITLES,
  toSignupInput,
  withClaimedShop,
  type WizardState,
} from '@/components/signup/wizard-state';
import { ShopStep } from '@/components/signup/steps/ShopStep';
import { ContactStep } from '@/components/signup/steps/ContactStep';
import { FssaiStep } from '@/components/signup/steps/FssaiStep';
import { RulesStep } from '@/components/signup/steps/RulesStep';
import { ProductsStep } from '@/components/signup/steps/ProductsStep';
import { LookStep } from '@/components/signup/steps/LookStep';
import { ReviewStep } from '@/components/signup/steps/ReviewStep';
import { PreviewPanel } from '@/components/signup/PreviewPanel';
import { useLivePreview } from '@/components/signup/use-live-preview';
import { useSignupDraft } from '@/components/signup/use-signup-draft';
import { clearSignupDraft } from '@/components/signup/signup-draft';

const STEPS = [ShopStep, ContactStep, FssaiStep, RulesStep, ProductsStep, LookStep];
const REVIEW = STEPS.length;
const primary = 'btn-main disabled:opacity-40';

/**
 * Six short screens plus a review; posts once at the end. With `demo`, the same steps run on
 * sample details and Finish saves nothing, then points to the demo kitchen. A baker who is not
 * signed in yet builds the whole shop first; `saveSlot` (the sign-in buttons) then takes Finish's
 * place, and the answers wait in this browser until they come back signed in.
 */
export function SignupWizard({
  demo = false,
  claimedShop,
  saveSlot,
}: {
  demo?: boolean;
  claimedShop?: string;
  saveSlot?: ReactNode;
}) {
  const router = useRouter();
  const [state, setState] = useState<WizardState>(() =>
    withClaimedShop(demo ? sampleWizardState() : initialWizardState(), claimedShop),
  );
  const [demoDone, setDemoDone] = useState(false);
  const [step, setStepValue] = useState(0);
  // The furthest step opened: parts of the live preview appear once their step is reached.
  const [reached, setReached] = useState(0);
  // Steps slide in from the side the baker is heading (see .motion-step in globals.css).
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const setStep = (next: number) => {
    setDirection(next > step ? 'forward' : 'back');
    setStepValue(next);
    setReached((r) => Math.max(r, next));
  };
  const { preview, change } = useLivePreview(state, reached);
  useSignupDraft(!demo, { state, step, reached }, (draft) => {
    // A name typed on the landing page wins over an older, nameless draft.
    if (claimedShop && !draft.state.shopName) return;
    setState(draft.state);
    setStepValue(draft.step);
    setReached(draft.reached);
  });
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const sent = useRef(false);
  const update = useCallback((patch: Partial<WizardState>) => setState((s) => ({ ...s, ...patch })), []);

  const built = step === REVIEW ? toSignupInput(state) : null;
  const problem = step < REVIEW ? stepProblem(step, state) : built && 'error' in built ? built.error : null;

  async function finish() {
    if (sent.current || !built || !('input' in built)) return;
    if (demo) return setDemoDone(true);
    sent.current = true;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(built.input),
      });
      const body = (await res.json().catch(() => ({}))) as {
        slug?: string;
        message?: string;
        code?: string;
      };
      if (res.status === 201 && body.slug) {
        clearSignupDraft();
        return router.push(`/s/${body.slug}/kitchen?welcome=1`);
      }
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

  if (demoDone) {
    return (
      <div role="status" className="space-y-4 rounded-[32px] bg-mint p-6 sm:p-8">
        <p className="font-heading text-2xl font-bold text-sign">This is a demo: nothing was saved.</p>
        <p className="text-bk-pine">See what your kitchen board would look like with a few sample orders.</p>
        <Link href={DEMO_KITCHEN} className={primary}>
          Open the demo kitchen
        </Link>
      </div>
    );
  }

  const Step = STEPS[step];
  return (
    <div className="pb-20 lg:grid lg:grid-cols-[minmax(0,560px)_400px] lg:items-start lg:justify-center lg:gap-16 lg:pb-0">
      <div
        data-testid="signup-steps"
        className="space-y-6 rounded-[32px] bg-white p-6 shadow-[0_22px_44px_-26px_rgba(59,34,24,0.45)] sm:p-8"
      >
        {demo && (
          <p className="rounded-[20px] bg-bk-butter px-4 py-3 text-[15px] font-semibold text-bk-honey-ink">
            Demo: try the steps with sample details. Nothing you type is saved.
          </p>
        )}
        <div>
          <p className="font-hand text-[26px] leading-none text-bk-terra">
            {step < REVIEW ? `step ${step + 1} of ${STEPS.length}` : 'last step'}
          </p>
          <p className="bk-soft mt-1 font-bake text-2xl font-bold text-bk-ink">
            {step < REVIEW ? STEP_TITLES[step] : 'Check and finish'}
          </p>
          {step < REVIEW && (
            <div className="mt-3 flex gap-1.5" aria-hidden="true">
              {STEPS.map((_, i) => (
                <span
                  key={i}
                  className={`h-2 flex-1 rounded-full transition-colors duration-300 ${i <= step ? 'bg-bk-terra' : 'bg-bk-blush'}`}
                />
              ))}
            </div>
          )}
        </div>
        <div key={step} data-direction={direction} className="motion-step">
          {Step ? (
            <Step state={state} update={update} demo={demo} />
          ) : (
            built && 'input' in built && <ReviewStep input={built.input} />
          )}
        </div>

        {(error || (step === REVIEW && problem)) && (
          <p role="alert" className="text-sm font-medium text-accent">
            {error ?? problem}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <button type="button" className="btn-quiet bk-small" onClick={() => setStep(step - 1)} disabled={sending}>
              Back
            </button>
          ) : (
            <span />
          )}
          {step < REVIEW ? (
            <button type="button" className={primary} disabled={problem !== null} onClick={() => setStep(step + 1)}>
              Next
            </button>
          ) : saveSlot ? null : (
            <button
              type="button"
              className={primary}
              disabled={sending || problem !== null}
              onClick={() => void finish()}
            >
              Finish
            </button>
          )}
        </div>
        {step === REVIEW && saveSlot && problem === null && (
          <div data-testid="save-my-shop" className="space-y-4 rounded-[26px] bg-bk-mint p-5 sm:p-6">
            <div>
              <p className="bk-soft font-bake text-2xl font-bold text-bk-ink">Save my shop</p>
              <p className="mt-1 text-[15px] text-bk-pine">
                Sign in so the shop is yours. Your answers stay on this device while you do.
              </p>
            </div>
            {saveSlot}
          </div>
        )}
      </div>
      <PreviewPanel shop={preview} change={change.text} changeId={change.id} />
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RulesFields } from '@/components/signup/RulesFields';
import { ContactStep } from '@/components/signup/steps/ContactStep';
import { FssaiStep } from '@/components/signup/steps/FssaiStep';
import { ProductsStep } from '@/components/signup/steps/ProductsStep';
import { ReviewStep } from '@/components/signup/steps/ReviewStep';
import { ShopStep, type SlugStatus } from '@/components/signup/steps/ShopStep';
import { initialWizardState, slugOf, stepProblem, toSignupInput, type WizardState } from '@/components/signup/wizard-state';
import { SLUG_PROBLEM_MESSAGES, type slugProblem } from '@/lib/slug';

const TITLES = ['Your shop', 'Orders and payments', 'Food licence', 'Your rules', 'Your menu', 'Check and finish'];
const REVIEW = 5;
const button = 'rounded-full px-5 py-2.5 font-semibold disabled:opacity-50';

/** Uses the debounced live check of the shop link (400 ms after the last keystroke). */
function useSlugStatus(slug: string): SlugStatus {
  const [status, setStatus] = useState<SlugStatus>({ kind: 'idle' });
  useEffect(() => {
    if (!slug) return setStatus({ kind: 'idle' });
    setStatus({ kind: 'checking' });
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/signup/slug?slug=${encodeURIComponent(slug)}`);
        const body = (await res.json()) as { slug: string; available: boolean; problem: ReturnType<typeof slugProblem> };
        if (!live) return;
        if (!res.ok) return setStatus({ kind: 'error' });
        if (body.available) return setStatus({ kind: 'free', slug: body.slug });
        const message = body.problem ? SLUG_PROBLEM_MESSAGES[body.problem] : `/s/${body.slug} is taken. Try another.`;
        setStatus({ kind: 'taken', slug: body.slug, message });
      } catch {
        if (live) setStatus({ kind: 'error' });
      }
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [slug]);
  return status;
}

/** Five short screens, then a review. All answers are posted once, at the end. */
export function SignupWizard({ initialStep = 0 }: { initialStep?: number }) {
  const router = useRouter();
  const [state, setState] = useState<WizardState>(initialWizardState);
  const [step, setStep] = useState(initialStep);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const sent = useRef(false);
  const slug = slugOf(state);
  const slugStatus = useSlugStatus(slug);
  const update = (patch: Partial<WizardState>) => setState((s) => ({ ...s, ...patch }));

  const problem = step < REVIEW ? stepProblem(step, state) : null;
  const canNext = !problem && (step !== 0 || (slugStatus.kind === 'free' && slugStatus.slug === slug));
  const built = step === REVIEW ? toSignupInput(state) : null;

  async function finish() {
    if (!built || 'error' in built || sent.current) return;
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
      if (res.status === 401) setError('Please log in first, then finish again.');
      else setError(body.message ?? 'Something went wrong. Please try again.');
    } catch {
      setError('We could not reach the server. Check your connection and try again.');
    }
    sent.current = false;
    setSending(false);
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-ink/80">Step {Math.min(step + 1, 6)} of 6</p>
      <h2 className="font-display text-2xl font-semibold">{TITLES[step]}</h2>
      {step === 0 && <ShopStep state={state} update={update} slugStatus={slugStatus} />}
      {step === 1 && <ContactStep state={state} update={update} />}
      {step === 2 && <FssaiStep state={state} update={update} />}
      {step === 3 && <RulesFields value={state} onChange={update} />}
      {step === 4 && <ProductsStep state={state} update={update} />}
      {step === REVIEW && built && ('error' in built ? <p className="text-accent">{built.error}</p> : <ReviewStep input={built.input} />)}

      {problem && step !== 0 && step !== 4 && <p className="text-sm text-ink/80">{problem}</p>}
      {error && <p role="alert" className="text-sm font-medium text-accent">{error}</p>}

      <div className="flex justify-between gap-3">
        <button type="button" className={`${button} border border-ink/20`} disabled={step === 0 || sending} onClick={() => setStep((s) => s - 1)}>
          Back
        </button>
        {step < REVIEW ? (
          <button type="button" className={`${button} bg-ink text-cream`} disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
            Next
          </button>
        ) : (
          <button type="button" className={`${button} bg-ink text-cream`} disabled={sending || !built || 'error' in built} onClick={finish}>
            {sending ? 'Creating your shop…' : 'Finish'}
          </button>
        )}
      </div>
    </div>
  );
}

export const fieldClass = 'w-full rounded-xl border border-ink/20 bg-white px-3 py-2.5 text-base';
export const labelClass = 'block space-y-1 text-sm font-medium';
export const hintClass = 'text-sm text-steel';

import type { WizardState } from '@/components/signup/wizard-state';

export interface StepProps {
  state: WizardState;
  update: (patch: Partial<WizardState>) => void;
  /** Demo walkthrough: nothing is sent to the server. */
  demo?: boolean;
  /** Moves on to the next screen (used by "Skip for now"). */
  next?: () => void;
}

import type { WizardState } from '@/components/signup/wizard-state';

export interface StepProps {
  state: WizardState;
  update: (patch: Partial<WizardState>) => void;
}

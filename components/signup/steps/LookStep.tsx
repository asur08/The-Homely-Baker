import Link from 'next/link';
import { ThemePicker } from '@/components/themes/ThemePicker';
import { hintClass, type StepProps } from '@/components/signup/steps/ui';

/** Sign-up: choose one of the ten shop designs (changeable later in Settings). */
export function LookStep({ state, update }: StepProps) {
  return (
    <div className="space-y-3">
      <p className={hintClass}>
        Pick the look of your shop page. You can change it any time in Settings.{' '}
        <Link href="/themes" target="_blank" className="font-semibold underline">
          See them larger
        </Link>
      </p>
      <ThemePicker value={state.themePreset} onChange={(themePreset) => update({ themePreset })} />
    </div>
  );
}

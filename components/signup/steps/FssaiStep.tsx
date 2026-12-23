import { BRAND_NAME } from '@/lib/brand';
import { fieldClass, hintClass, labelClass, type StepProps } from '@/components/signup/steps/ui';

/**
 * Screen 3: FSSAI number. Optional here: a baker without one yet can skip and set up the whole
 * shop. The shop goes live (shareable link and orders) once the number is checked.
 */
export function FssaiStep({ state, update, next }: StepProps) {
  const typed = state.fssai.trim().length > 0;
  return (
    <div className="space-y-4">
      <label className={labelClass}>
        <span>FSSAI number (licence or basic registration)</span>
        <input
          className={fieldClass}
          inputMode="numeric"
          autoComplete="off"
          placeholder="14 digits"
          value={state.fssai}
          onChange={(e) => update({ fssai: e.target.value.replace(/\D/g, '').slice(0, 14) })}
        />
      </label>
      {typed && (
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4"
            checked={state.fssaiConsent}
            onChange={(e) => update({ fssaiConsent: e.target.checked })}
          />
          <span>
            I agree that {BRAND_NAME} may check this number on FSSAI&apos;s record through a verification service.
          </span>
        </label>
      )}
      <p className={hintClass}>
        You need a checked FSSAI number to sell food online. We check it in a few seconds when you finish.
      </p>
      <div className="rounded-[20px] bg-bk-butter p-4 text-[15px] text-bk-honey-ink">
        <p className="font-semibold">Don&apos;t have one yet?</p>
        <p className="mt-1">
          Skip for now and set up your whole shop. Only you can see it until you add your number. Then you get your
          shop link and can take orders. Apply on foscos.fssai.gov.in.
        </p>
        <button
          type="button"
          className="btn-quiet bk-small mt-3"
          onClick={() => {
            update({ fssai: '', fssaiConsent: false });
            next?.();
          }}
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}

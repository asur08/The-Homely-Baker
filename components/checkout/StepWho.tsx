'use client';

import { useState } from 'react';
import { CheckoutInputSchema } from '@/lib/schemas';
import { normalizeIndianPhone } from '@/lib/phone';
import { ReminderFields, reminderError, type ReminderDraft } from '@/components/checkout/ReminderFields';
import { SHEET_ACTIONS } from '@/components/checkout/sheet';

export interface StepWhoValues {
  customerName: string;
  whatsapp: string;
  instagram: string;
  note: string;
  /** Optional "remind me next year" birthday or anniversary. */
  reminder: ReminderDraft;
}

interface StepWhoProps {
  shopName: string;
  /** The day the order is for, suggested as the occasion's date. */
  fulfilDate?: string;
  /** Pickup or delivery, so the note's hint fits (a gate code only matters for delivery). */
  method?: 'pickup' | 'delivery';
  values: StepWhoValues;
  onChange: (patch: Partial<StepWhoValues>) => void;
  onBack: () => void;
  onNext: () => void;
}

interface FieldErrors {
  customerName?: string;
  whatsapp?: string;
  note?: string;
  reminder?: string;
}

const FIELD_IDS = { customerName: 'checkout-name', whatsapp: 'checkout-whatsapp', note: 'checkout-note' } as const;
const FIELD = 'w-full rounded-[var(--radius-tile)] border bg-cream px-3.5 text-sm text-ink placeholder:text-ink/45 focus:outline-none';

/** Field border: the error colour (and thicker) when the box needs fixing. */
const border = (error?: string) => (error ? 'border-2 border-accent' : 'border-ink/20 focus:border-ink');

/** Props that mark a field wrong for screen readers and link it to its message. */
const invalid = (id: string, error?: string) =>
  error ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-error` } : {};

/**
 * Checkout Step 2: guest customer contact details validated via CheckoutInputSchema.
 */
export function StepWho({ shopName, fulfilDate, method = 'pickup', values, onChange, onBack, onNext }: StepWhoProps) {
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedPhone = normalizeIndianPhone(values.whatsapp);
    const parsed = CheckoutInputSchema.safeParse({
      customerName: values.customerName,
      whatsapp: normalizedPhone,
      instagram: values.instagram.trim() || undefined,
      note: values.note.trim() || undefined,
      method: 'pickup',
      fulfilDate: '2026-12-31',
      slotId: null,
      lines: [{ type: 'simple', productId: 'placeholder', qty: 1, pricePaise: 0 }],
    });

    const nextErrors: FieldErrors = {};
    const reminderProblem = reminderError(values.reminder);
    if (reminderProblem) nextErrors.reminder = reminderProblem;
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'customerName' && !nextErrors.customerName) {
          nextErrors.customerName = issue.message;
        } else if (key === 'whatsapp' && !nextErrors.whatsapp) {
          nextErrors.whatsapp = issue.message;
        } else if (key === 'note' && !nextErrors.note) {
          nextErrors.note = issue.message;
        }
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      // Take the customer to the first box that needs fixing.
      const first = (['customerName', 'whatsapp', 'note'] as const).find((k) => nextErrors[k]);
      if (first) document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }

    setErrors({});
    onChange({ whatsapp: normalizedPhone });
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="checkout-name" className="block text-xs font-semibold text-ink">
          Your name
        </label>
        <input
          id="checkout-name"
          type="text"
          autoComplete="name"
          value={values.customerName}
          onChange={(e) => onChange({ customerName: e.target.value })}
          placeholder="Full name"
          {...invalid('checkout-name', errors.customerName)}
          className={`${FIELD} py-2.5 ${border(errors.customerName)}`}
        />
        {errors.customerName && (
          <p id="checkout-name-error" className="text-xs font-medium text-accent-ink">
            {errors.customerName}
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="checkout-whatsapp" className="block text-xs font-semibold text-ink">
          WhatsApp number
        </label>
        <input
          id="checkout-whatsapp"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={values.whatsapp}
          onChange={(e) => onChange({ whatsapp: e.target.value })}
          placeholder="10-digit mobile (e.g. 9847012345)"
          {...invalid('checkout-whatsapp', errors.whatsapp)}
          className={`${FIELD} py-2.5 ${border(errors.whatsapp)}`}
        />
        <p className="text-[11px] text-ink/75">
          The baker confirms your order and sends the UPI payment link on this WhatsApp number. No account needed.
        </p>
        {errors.whatsapp && (
          <p id="checkout-whatsapp-error" className="text-xs font-medium text-accent-ink">
            {errors.whatsapp}
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="checkout-instagram" className="block text-xs font-medium text-ink/80">
          Instagram handle (optional)
        </label>
        <input
          id="checkout-instagram"
          type="text"
          value={values.instagram}
          onChange={(e) => onChange({ instagram: e.target.value })}
          placeholder="@yourhandle"
          className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="checkout-note" className="block text-xs font-medium text-ink/80">
          Kitchen note (optional)
        </label>
        <textarea
          id="checkout-note"
          rows={2}
          maxLength={300}
          value={values.note}
          onChange={(e) => onChange({ note: e.target.value })}
          placeholder={method === 'delivery' ? 'Allergies, gate code, or gift ribbon note' : 'Allergies, or a gift ribbon note'}
          {...invalid('checkout-note', errors.note)}
          className={`${FIELD} py-2 ${border(errors.note)}`}
        />
        {errors.note && (
          <p id="checkout-note-error" className="text-xs font-medium text-accent-ink">
            {errors.note}
          </p>
        )}
      </div>

      <ReminderFields
        shopName={shopName}
        value={values.reminder}
        suggestedDate={fulfilDate}
        error={errors.reminder}
        onChange={(reminder) => onChange({ reminder })}
      />

      <div data-testid="sheet-actions" className={`flex items-center gap-3 ${SHEET_ACTIONS}`}>
        <button
          type="button"
          onClick={onBack}
          className="rounded-full border border-ink/20 px-5 py-3 text-sm font-semibold text-ink hover:bg-butter"
        >
          Back
        </button>
        <button
          type="submit"
          className="flex-1 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5"
        >
          Review order
        </button>
      </div>
    </form>
  );
}

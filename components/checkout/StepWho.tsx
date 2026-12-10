'use client';

import { useState } from 'react';
import { CheckoutInputSchema } from '@/lib/schemas';
import { normalizeIndianPhone } from '@/lib/tray-format';
import { ReminderFields, reminderError, type ReminderDraft } from '@/components/checkout/ReminderFields';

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

/**
 * Checkout Step 2: guest customer contact details validated via CheckoutInputSchema.
 */
export function StepWho({ shopName, fulfilDate, values, onChange, onBack, onNext }: StepWhoProps) {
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
          value={values.customerName}
          onChange={(e) => onChange({ customerName: e.target.value })}
          placeholder="Full name"
          className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
        />
        {errors.customerName && <p className="text-xs font-medium text-accent">{errors.customerName}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="checkout-whatsapp" className="block text-xs font-semibold text-ink">
          WhatsApp number
        </label>
        <input
          id="checkout-whatsapp"
          type="tel"
          inputMode="numeric"
          value={values.whatsapp}
          onChange={(e) => onChange({ whatsapp: e.target.value })}
          placeholder="10-digit mobile (e.g. 9847012345)"
          className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
        />
        <p className="text-[11px] text-ink/75">
          We send order confirmation and UPI details on WhatsApp — no account needed.
        </p>
        {errors.whatsapp && <p className="text-xs font-medium text-accent">{errors.whatsapp}</p>}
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
          placeholder="Allergies, gate code, or gift ribbon note"
          className="w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3.5 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none"
        />
        {errors.note && <p className="text-xs font-medium text-accent">{errors.note}</p>}
      </div>

      <ReminderFields
        shopName={shopName}
        value={values.reminder}
        suggestedDate={fulfilDate}
        error={errors.reminder}
        onChange={(reminder) => onChange({ reminder })}
      />

      <div className="flex items-center gap-3 pt-2">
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

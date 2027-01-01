'use client';

import { needsDeliveryPin, quoteDelivery } from '@/lib/delivery';
import { useMemo, useState } from 'react';
import { addDaysToDateString, toIstDateString } from '@/lib/lead-time';
import { getOrderRepository } from '@/lib/repo';
import { EnquiryInputSchema } from '@/lib/schemas';
import { normalizeIndianPhone } from '@/lib/phone';
import { formatDayDate } from '@/lib/format';
import type { Enquiry, ShopConfig } from '@/lib/types';
import {
  EnquiryFulfilmentSection,
  type EnquiryContactValues,
} from '@/components/custom/EnquiryFulfilmentSection';
import { EnquirySuccessCard } from '@/components/custom/EnquirySuccessCard';
import { HumanCheck } from '@/components/ui/HumanCheck';
import { PhotoUpload } from '@/components/custom/PhotoUpload';

const OCCASIONS = [
  'Birthday',
  'Wedding',
  'Baptism / Holy Communion',
  'Engagement',
  'Corporate',
  'Other',
] as const;

interface EnquiryFormProps {
  shop: ShopConfig;
  initialFlavour?: string;
  initialNotes?: string;
}

const INPUT_CLASS =
  'w-full rounded-[var(--radius-tile)] border border-ink/20 bg-cream px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/45 focus:border-ink focus:outline-none';

/**
 * Custom cake enquiry form enforcing shop customLeadDays and validating via EnquiryInputSchema.
 */
export function EnquiryForm({ shop, initialFlavour = '', initialNotes = '' }: EnquiryFormProps) {
  const minDate = useMemo(
    () => addDaysToDateString(toIstDateString(new Date()), shop.customLeadDays),
    [shop.customLeadDays],
  );
  const [occasion, setOccasion] = useState<string>(OCCASIONS[0]);
  const [neededDate, setNeededDate] = useState(minDate);
  const [weightKg, setWeightKg] = useState('1.5');
  const [servings, setServings] = useState('');
  const [budget, setBudget] = useState('');
  const [flavour, setFlavour] = useState(initialFlavour);
  const [eggless, setEggless] = useState(false);
  const [notes, setNotes] = useState(initialNotes);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [company, setCompany] = useState('');
  const [quantity, setQuantity] = useState('');
  const [contact, setContact] = useState<EnquiryContactValues>({
    method: 'pickup',
    pincode: '',
    address: '',
    landmark: '',
    customerName: '',
    whatsapp: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedEnquiry, setSavedEnquiry] = useState<Enquiry | null>(null);
  const [demoNote, setDemoNote] = useState(false);

  if (savedEnquiry) {
    return (
      <EnquirySuccessCard
        shop={shop}
        enquiry={savedEnquiry}
        onReset={() => {
          setSavedEnquiry(null);
          setError(null);
        }}
      />
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (!neededDate || neededDate < minDate) {
      setError(`Custom cakes require at least ${shop.customLeadDays} days notice (earliest ${formatDayDate(minDate)}).`);
      return;
    }

    const parsedWeight = Number(weightKg);
    const parsedServings = servings.trim() ? Number.parseInt(servings, 10) : undefined;
    const parsedQty = quantity.trim() ? Number.parseInt(quantity, 10) : undefined;

    if (contact.method === 'delivery') {
      if (needsDeliveryPin(shop) && !contact.pin) {
        setError('Please mark your delivery address on the map.');
        return;
      }
      if (quoteDelivery(shop, { pin: contact.pin, subtotalPaise: 0 }).kind === 'outside') {
        setError(`This address is outside ${shop.name}'s delivery area. Please pick up instead, or message the baker.`);
        return;
      }
    }

    const parsed = EnquiryInputSchema.safeParse({
      occasion,
      neededDate,
      servings: parsedServings && Number.isFinite(parsedServings) ? parsedServings : undefined,
      weightKg: Number.isFinite(parsedWeight) ? parsedWeight : 0,
      budget: budget.trim() || undefined,
      flavour: flavour.trim(),
      eggless,
      notes: notes.trim(),
      photoUrls,
      method: contact.method,
      pin: contact.method === 'delivery' ? contact.pin : undefined,
      pincode: contact.method === 'delivery' ? contact.pincode || undefined : undefined,
      address: contact.method === 'delivery' ? contact.address.trim() || undefined : undefined,
      landmark: contact.method === 'delivery' ? contact.landmark.trim() || undefined : undefined,
      customerName: contact.customerName.trim(),
      whatsapp: normalizeIndianPhone(contact.whatsapp),
      company: occasion === 'Corporate' ? company.trim() || undefined : undefined,
      quantity: occasion === 'Corporate' && parsedQty && Number.isFinite(parsedQty) ? parsedQty : undefined,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check the highlighted fields.');
      return;
    }

    // A sample storefront (lib/baker-demos.ts) sends nothing: it says what would happen instead.
    if (shop.demo) {
      setError(null);
      setDemoNote(true);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      setSavedEnquiry(await getOrderRepository().createEnquiry(shop.slug, parsed.data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-[var(--radius-card)] border border-ink/15 bg-cream p-5 shadow-[var(--shadow-warm)] sm:p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="enquiry-occasion" className="block text-xs font-semibold text-ink">Occasion</label>
          <select id="enquiry-occasion" value={occasion} onChange={(e) => setOccasion(e.target.value)} className={INPUT_CLASS}>
            {OCCASIONS.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="enquiry-date" className="block text-xs font-semibold text-ink">Needed date</label>
          <input id="enquiry-date" type="date" min={minDate} value={neededDate} onChange={(e) => setNeededDate(e.target.value)} className={INPUT_CLASS} />
          <p className="text-sm text-ink/75">Minimum {shop.customLeadDays} days notice (earliest {formatDayDate(minDate)})</p>
        </div>
      </div>

      {occasion === 'Corporate' && (
        <div className="grid gap-4 rounded-[var(--radius-tile)] border border-ink/10 bg-butter/40 p-3.5 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="enquiry-company" className="block text-xs font-semibold text-ink">Company (optional)</label>
            <input id="enquiry-company" type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Studio or team name" className={INPUT_CLASS} />
          </div>
          <div className="space-y-1">
            <label htmlFor="enquiry-quantity" className="block text-xs font-semibold text-ink">Quantity / boxes (optional)</label>
            <input id="enquiry-quantity" type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 25" className={INPUT_CLASS} />
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <label htmlFor="enquiry-weight" className="block text-xs font-semibold text-ink">Weight (kg)</label>
          <input id="enquiry-weight" type="number" min="0.5" step="0.5" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className={INPUT_CLASS} />
        </div>
        <div className="space-y-1">
          <label htmlFor="enquiry-servings" className="block text-xs font-semibold text-ink">Servings (optional)</label>
          <input id="enquiry-servings" type="number" min={1} value={servings} onChange={(e) => setServings(e.target.value)} placeholder="e.g. 20" className={INPUT_CLASS} />
        </div>
        <div className="space-y-1">
          <label htmlFor="enquiry-budget" className="block text-xs font-semibold text-ink">Budget (optional)</label>
          <input id="enquiry-budget" type="text" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. ₹2,500 – ₹3,500" className={INPUT_CLASS} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-1">
          <label htmlFor="enquiry-flavour" className="block text-xs font-semibold text-ink">Flavour</label>
          <input id="enquiry-flavour" type="text" value={flavour} onChange={(e) => setFlavour(e.target.value)} placeholder="e.g. Belgian dark chocolate truffle" className={INPUT_CLASS} />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius-tile)] border border-ink/15 bg-butter/40 px-3.5 py-2.5 text-xs font-semibold text-ink">
          <input id="enquiry-eggless" type="checkbox" checked={eggless} onChange={(e) => setEggless(e.target.checked)} className="h-4 w-4 accent-[var(--c-accent)]" />
          100% Eggless
        </label>
      </div>

      <div className="space-y-1">
        <label htmlFor="enquiry-notes" className="block text-xs font-semibold text-ink">Theme, colours & message on cake</label>
        <textarea id="enquiry-notes" rows={3} maxLength={600} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe colours, tiers, inscription, or dietary notes" className={INPUT_CLASS} />
      </div>

      <PhotoUpload shopSlug={shop.slug} photos={photoUrls} onChange={setPhotoUrls} />

      <EnquiryFulfilmentSection
        shop={shop}
        values={contact}
        inputClass={INPUT_CLASS}
        onChange={(patch) => setContact((prev) => ({ ...prev, ...patch }))}
      />

      {error && <p className="text-xs font-medium text-accent">{error}</p>}
      {demoNote && (
        <p role="status" data-testid="demo-enquiry-note" className="rounded-[var(--radius-tile)] bg-butter/60 p-3 text-xs text-ink">
          Sample shop: nothing was sent. In your own shop this request lands in your kitchen with the photos, and you
          reply with a clear quote.
        </p>
      )}

      <HumanCheck />
      <button type="submit" disabled={submitting} className="w-full rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream transition-transform duration-150 hover:-translate-y-0.5 disabled:opacity-60">
        {submitting ? 'Saving enquiry…' : 'Send custom cake enquiry'}
      </button>
    </form>
  );
}

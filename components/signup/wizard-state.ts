import { draftToSimpleInput, emptyProductDraft, type ProductDraft } from '@/lib/product-draft';
import { rupeesToPaise } from '@/lib/money-input';
import { normalizeIndianPhone } from '@/lib/phone';
import { normalizeSlug } from '@/lib/slug';
import { POLICY_PRESETS, SignupInputSchema, type SignupInput } from '@/lib/schemas';
import type { ThemePresetName } from '@/lib/types';

export interface WizardState {
  shopName: string;
  slugText: string;
  slugEdited: boolean;
  themePreset: ThemePresetName;
  whatsapp: string;
  upiId: string;
  area: string;
  fssai: string;
  customLeadDays: string;
  closedDays: number[];
  sameDayCutoff: string;
  slots: { label: string; capacity: string }[];
  zones: { label: string; fee: string }[];
  /** An index into POLICY_PRESETS, 'custom' (write your own) or 'none'. */
  policyChoice: number | 'custom' | 'none';
  policyCustom: string;
  products: ProductDraft[];
}

export const initialWizardState = (): WizardState => ({
  shopName: '',
  slugText: '',
  slugEdited: false,
  themePreset: 'candy',
  whatsapp: '',
  upiId: '',
  area: '',
  fssai: '',
  customLeadDays: '1',
  closedDays: [],
  sameDayCutoff: '12:00',
  slots: [
    { label: 'Morning (10am–1pm)', capacity: '5' },
    { label: 'Evening (4pm–7pm)', capacity: '5' },
  ],
  zones: [],
  policyChoice: 0,
  policyCustom: '',
  products: [emptyProductDraft()],
});

export const slugOf = (s: WizardState) => normalizeSlug(s.slugText);

export function policyOf(s: WizardState): string | undefined {
  if (s.policyChoice === 'none') return undefined;
  if (s.policyChoice === 'custom') return s.policyCustom.trim() || undefined;
  return POLICY_PRESETS[s.policyChoice];
}

const toInt = (raw: string) => (/^\d+$/.test(raw.trim()) ? Number(raw.trim()) : NaN);

/** Builds the API body, or the first problem in plain words. */
export function toSignupInput(s: WizardState): { input: SignupInput } | { error: string } {
  const products = [];
  for (const d of s.products) {
    const r = draftToSimpleInput(d);
    if ('error' in r) return { error: `${d.name || 'An item'}: ${r.error}` };
    products.push(r.input);
  }
  const zones = [];
  for (const z of s.zones) {
    const fee = z.fee.trim() === '' || z.fee.trim() === '0' ? { paise: 0 } : rupeesToPaise(z.fee);
    if ('error' in fee) return { error: `${z.label || 'A delivery area'}: ${fee.error}` };
    zones.push({ label: z.label, feePaise: fee.paise });
  }
  const parsed = SignupInputSchema.safeParse({
    shopName: s.shopName,
    slug: slugOf(s),
    whatsapp: normalizeIndianPhone(s.whatsapp),
    upiId: s.upiId,
    fssai: s.fssai.replace(/\s/g, ''),
    area: s.area,
    themePreset: s.themePreset,
    customLeadDays: toInt(s.customLeadDays),
    closedDays: s.closedDays,
    sameDayCutoff: s.sameDayCutoff,
    slots: s.slots.map((x) => ({ label: x.label, capacity: toInt(x.capacity) })),
    deliveryZones: zones,
    products,
    policy: policyOf(s),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check your answers' };
  return { input: parsed.data };
}

const STEP_CHECKS = [
  SignupInputSchema.pick({ shopName: true }),
  SignupInputSchema.pick({ whatsapp: true, upiId: true, area: true }),
  SignupInputSchema.pick({ fssai: true }),
  SignupInputSchema.pick({ customLeadDays: true, closedDays: true, sameDayCutoff: true, slots: true, deliveryZones: true, policy: true }),
];

/** The first problem on one screen (0–4), or null when the screen is complete. */
export function stepProblem(step: number, s: WizardState): string | null {
  const all = toSignupInput(s);
  if (step === 4) return s.products.some((d) => 'error' in draftToSimpleInput(d)) ? 'Fix the items above' : null;
  if (step === 3 && 'error' in all && /delivery area/.test(all.error)) return all.error;
  const r = STEP_CHECKS[step]?.safeParse({
    shopName: s.shopName,
    whatsapp: normalizeIndianPhone(s.whatsapp),
    upiId: s.upiId,
    area: s.area,
    fssai: s.fssai.replace(/\s/g, ''),
    customLeadDays: toInt(s.customLeadDays),
    closedDays: s.closedDays,
    sameDayCutoff: s.sameDayCutoff,
    slots: s.slots.map((x) => ({ label: x.label, capacity: toInt(x.capacity) })),
    deliveryZones: s.zones.map((z) => ({ label: z.label, feePaise: 0 })),
    policy: policyOf(s),
  });
  if (!r || r.success) return null;
  return r.error.issues[0]?.message ?? 'Check this screen';
}

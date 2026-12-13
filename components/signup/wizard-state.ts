import { operatingHoursError } from '@/lib/format';
import { feeToPaise } from '@/lib/money-input';
import type { PolicyChoice } from '@/components/signup/PolicyPicker';
import { POLICY_PRESETS, SignupInputSchema, type SignupInput } from '@/lib/schemas';
import { draftToInput, emptyProductDraft, type ProductDraft } from '@/components/signup/SimpleProductFields';

export type SlugStatus = 'idle' | 'checking' | 'free' | 'taken' | 'error';

export interface WizardState {
  shopName: string;
  slug: string;
  slugEdited: boolean;
  slugStatus: SlugStatus;
  whatsapp: string;
  upiId: string;
  fssai: string;
  area: string;
  themePreset: SignupInput['themePreset'];
  customLeadDays: number;
  /** Share of each order paid as an advance by UPI once the baker confirms. */
  advancePercent: number;
  closedDays: number[];
  openTime: string;
  closeTime: string;
  sameDayCutoff: string;
  slots: { label: string; capacity: number }[];
  zones: { label: string; feeText: string }[];
  policyChoice: PolicyChoice;
  customPolicy: string;
  products: ProductDraft[];
}

export const initialWizardState = (): WizardState => ({
  shopName: '',
  slug: '',
  slugEdited: false,
  slugStatus: 'idle',
  whatsapp: '',
  upiId: '',
  fssai: '',
  area: '',
  themePreset: 'verbena',
  customLeadDays: 1,
  advancePercent: 50,
  closedDays: [],
  openTime: '10:00',
  closeTime: '21:00',
  sameDayCutoff: '18:00',
  slots: [
    { label: 'Morning (10am–1pm)', capacity: 5 },
    { label: 'Evening (4pm–7pm)', capacity: 5 },
  ],
  zones: [],
  policyChoice: 0,
  customPolicy: '',
  products: [emptyProductDraft()],
});

/**
 * Made-up details for the demo walkthrough (design audit F5). Clearly a sample: nothing is saved
 * and no real shop, number, UPI ID or licence is used.
 */
export const sampleWizardState = (): WizardState => ({
  ...initialWizardState(),
  shopName: 'Sample Home Bakes',
  slug: 'sample-home-bakes',
  whatsapp: '90000 00000',
  upiId: 'sample.baker@upi',
  fssai: '00000000000000',
  area: 'Kakkanad',
  products: [{ ...emptyProductDraft(), name: 'Sample plum cake', priceText: '650' }],
});

export const STEP_TITLES = [
  'Your shop',
  'Contact and payment',
  'Food licence',
  'Rules and delivery',
  'Your menu',
  'Your look',
] as const;

/** Builds the request body, or the first problem in plain words. */
export function toSignupInput(s: WizardState): { input: SignupInput } | { error: string } {
  const products: SignupInput['products'] = [];
  for (const draft of s.products) {
    const r = draftToInput(draft);
    if ('error' in r) return { error: draft.name ? `${draft.name}: ${r.error}` : r.error };
    products.push(r.input);
  }
  const deliveryZones: SignupInput['deliveryZones'] = [];
  for (const z of s.zones) {
    const fee = feeToPaise(z.feeText);
    if ('error' in fee) return { error: `${z.label || 'Delivery area'}: ${fee.error}` };
    deliveryZones.push({ label: z.label, feePaise: fee.paise });
  }
  const policy =
    s.policyChoice === 'custom' ? s.customPolicy.trim() || undefined : s.policyChoice === 'none' ? undefined : POLICY_PRESETS[s.policyChoice];
  const hoursProblem = operatingHoursError(s.openTime, s.closeTime, s.sameDayCutoff);
  if (hoursProblem) return { error: hoursProblem };
  const parsed = SignupInputSchema.safeParse({
    shopName: s.shopName,
    slug: s.slug,
    whatsapp: s.whatsapp,
    upiId: s.upiId,
    fssai: s.fssai,
    area: s.area,
    themePreset: s.themePreset,
    customLeadDays: s.customLeadDays,
    advancePercent: s.advancePercent,
    closedDays: s.closedDays,
    openTime: s.openTime,
    closeTime: s.closeTime,
    sameDayCutoff: s.sameDayCutoff,
    slots: s.slots,
    deliveryZones,
    products,
    policy,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check your answers' };
  return { input: parsed.data };
}

/** The problem that keeps "Next" disabled on a screen, or null. */
export function stepProblem(step: number, s: WizardState): string | null {
  const pick = (keys: (keyof SignupInput)[]) => {
    const mask = Object.fromEntries(keys.map((k) => [k, true])) as { [K in keyof SignupInput]?: true };
    const parsed = SignupInputSchema.pick(mask).safeParse(s);
    return parsed.success ? null : (parsed.error.issues[0]?.message ?? 'Check this screen');
  };
  switch (step) {
    case 0:
      if (s.shopName.trim().length < 2) return 'Enter your shop name';
      return s.slugStatus === 'free' ? null : 'Choose a free link name';
    case 1:
      return pick(['whatsapp', 'upiId']);
    case 2:
      return pick(['fssai']);
    case 3: {
      const area = pick([
        'area',
        'customLeadDays',
        'advancePercent',
        'closedDays',
        'openTime',
        'closeTime',
        'sameDayCutoff',
        'slots',
      ]);
      if (area) return area;
      const hoursProblem = operatingHoursError(s.openTime, s.closeTime, s.sameDayCutoff);
      if (hoursProblem) return hoursProblem;
      for (const z of s.zones) {
        if (!z.label.trim()) return 'Name each delivery area';
        const fee = feeToPaise(z.feeText);
        if ('error' in fee) return fee.error;
      }
      if (s.policyChoice === 'custom' && !s.customPolicy.trim()) return 'Write your cancellation policy';
      return null;
    }
    case 4: {
      const r = toSignupInput(s);
      return 'error' in r ? r.error : null;
    }
    default:
      return null;
  }
}

import { normalizeSlug } from '@/lib/slug';
import { operatingHoursError } from '@/lib/format';
import { resolveCancellationPolicy } from '@/lib/shop-builder';
import { emptyDeliveryArea, parseDeliveryArea, type DeliveryAreaDraft } from '@/lib/delivery-area-form';
import type { PolicyChoice } from '@/components/signup/PolicyPicker';
import { SignupInputSchema, type SignupInput } from '@/lib/schemas';
import { draftToInput, emptyProductDraft, type ProductDraft } from '@/components/signup/SimpleProductFields';

export type SlugStatus = 'idle' | 'checking' | 'free' | 'taken' | 'error';

export interface WizardState {
  shopName: string;
  slug: string;
  slugEdited: boolean;
  slugStatus: SlugStatus;
  whatsapp: string;
  upiId: string;
  /** Empty when the baker skips the FSSAI step for now (the shop then waits to go live). */
  fssai: string;
  /** The baker agreed to the FSSAI record check (asked only when a number is typed). */
  fssaiConsent: boolean;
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
  /** Delivery on or off, the kitchen's spot and the distance bands. */
  delivery: DeliveryAreaDraft;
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
  fssaiConsent: false,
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
  delivery: emptyDeliveryArea(),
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
  // No sample FSSAI number: the walkthrough shows the "Skip for now" path.
  fssai: '',
  area: 'Kakkanad',
  products: [{ ...emptyProductDraft(), name: 'Sample plum cake', priceText: '650' }],
});

/**
 * Fills in the shop's name (and the link made from it) when the baker typed it on the landing
 * page's "Claim my link" box. Anything that does not make a usable link is left for them to fix.
 */
export function withClaimedShop(state: WizardState, claimed?: string | null): WizardState {
  const shopName = (claimed ?? '').trim().slice(0, 60);
  if (!shopName) return state;
  const slug = normalizeSlug(shopName).slice(0, 30).replace(/-+$/, '');
  return { ...state, shopName, slug, slugEdited: false, slugStatus: slug ? 'checking' : 'idle' };
}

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
  const areaResult = parseDeliveryArea(s.delivery);
  if ('error' in areaResult) return { error: areaResult.error };
  const { area: deliveryArea } = areaResult;
  const policy = resolveCancellationPolicy(s.policyChoice, s.customPolicy);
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
    location: deliveryArea.location,
    deliveryBands: (deliveryArea.deliveryBands ?? []).map(({ upToKm, feePaise }) => ({ upToKm, feePaise })),
    freeDeliveryAbovePaise: deliveryArea.freeDeliveryAbovePaise,
    deliveryFeeByBaker: deliveryArea.deliveryFeeByBaker || undefined,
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
    case 2: {
      // Skipping is fine: the shop is set up now and goes live once a number is checked.
      if (!s.fssai.trim()) return null;
      const number = pick(['fssai']);
      if (number) return number;
      return s.fssaiConsent ? null : 'Tick the box so we can check your number on FSSAI’s record';
    }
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
      const delivery = parseDeliveryArea(s.delivery);
      if ('error' in delivery) return delivery.error;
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

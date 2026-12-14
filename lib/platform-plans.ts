import { BRAND_NAME } from '@/lib/brand';

/** What bakers pay the platform. Prices are in paise and include GST. */
export interface PlatformPlan {
  name: string;
  /** Who the plan is for, in one line. */
  who: string;
  monthlyPaise: number;
  /** Null for the free plan, which has no yearly option. */
  yearlyPaise: number | null;
  features: { label: string; value: string }[];
  highlight: boolean;
}

export const PLATFORM_PLANS: PlatformPlan[] = [
  {
    name: 'Free',
    who: 'For trying it out with your regular customers.',
    monthlyPaise: 0,
    yearlyPaise: null,
    features: [
      { label: 'Order page & link', value: 'Included' },
      { label: 'Kitchen board & bake list', value: 'Included' },
      { label: 'UPI links for advances', value: '0% fee' },
      { label: 'Monthly orders', value: 'Up to 20' },
      { label: 'Order page design', value: '1 simple design' },
      { label: `Small "Made with ${BRAND_NAME}" note`, value: 'On your page' },
    ],
    highlight: false,
  },
  {
    name: 'Home Baker',
    who: 'For bakers taking orders every week.',
    monthlyPaise: 49900,
    yearlyPaise: 499900,
    features: [
      { label: 'Everything in Free', value: 'Included' },
      { label: 'Monthly orders', value: 'Unlimited' },
      { label: 'Custom-cake quotes', value: 'Included' },
      { label: 'WhatsApp order alerts', value: 'Included' },
      { label: 'Delivery slots', value: 'Included' },
      { label: 'Customer reviews', value: 'Included' },
      { label: 'Monthly sales numbers', value: 'Included' },
    ],
    highlight: true,
  },
  {
    name: 'Pro Baker',
    who: 'For bakeries and cafés growing their own brand.',
    monthlyPaise: 99900,
    yearlyPaise: 999900,
    features: [
      { label: 'Everything in Home Baker', value: 'Included' },
      { label: 'Shop designs', value: 'All 12' },
      { label: 'Your own web address', value: 'Included' },
      { label: 'Your own badge', value: 'Included' },
      { label: 'Monthly menu ideas', value: 'From your sales & festivals' },
      { label: 'Deeper sales insights', value: 'Included' },
      { label: 'Staff logins', value: 'Included' },
      { label: 'Spot in "Find a baker"', value: 'Shown higher' },
    ],
    highlight: false,
  },
];

/** How much a baker saves by paying for a year instead of twelve months. */
export function yearlySavingPaise(plan: Pick<PlatformPlan, 'monthlyPaise' | 'yearlyPaise'>): number {
  return plan.yearlyPaise === null ? 0 : plan.monthlyPaise * 12 - plan.yearlyPaise;
}

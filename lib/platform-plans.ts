import { BRAND_NAME } from '@/lib/brand';

/**
 * Free launch: every baker uses the site free until 31 March 2027, so plan prices are hidden.
 * This is the one switch. Set it to true to bring back the pricing section and the Pricing link.
 */
export const SHOW_PLAN_PRICES = false;

/** The small line under the hero buttons while prices are hidden. Set to null to drop it. */
export const FREE_LAUNCH_NOTE: string | null = 'Free for every baker till 31 March 2027';

/** What bakers pay the platform. Prices are in paise and include GST. */
export interface PlatformPlan {
  name: string;
  /** Who the plan is for, in one line. */
  who: string;
  monthlyPaise: number;
  /** Null for the free plan, which has no yearly option. */
  yearlyPaise: number | null;
  features: string[];
  /** Small line under the button. */
  footnote: string;
  highlight: boolean;
}

export const PLATFORM_PLANS: PlatformPlan[] = [
  {
    name: 'Free',
    who: 'For trying it out with your regular customers.',
    monthlyPaise: 0,
    yearlyPaise: null,
    features: [
      'Order page & link',
      'Kitchen board & bake list',
      'UPI links for advances, 0% fee',
      'Up to 20 orders a month',
      '1 simple order page design',
      `Small "Made with ${BRAND_NAME}" note`,
    ],
    footnote: 'No card needed.',
    highlight: false,
  },
  {
    name: 'Home Baker',
    who: 'For bakers taking orders every week.',
    monthlyPaise: 49900,
    yearlyPaise: 499900,
    features: [
      'Everything in Free',
      'Unlimited orders',
      'Custom-cake quotes',
      'WhatsApp order alerts',
      'Delivery slots',
      'Customer reviews',
      'Monthly sales numbers',
    ],
    footnote: 'Start free, then upgrade from your kitchen once you are logged in.',
    highlight: true,
  },
  {
    name: 'Pro Baker',
    who: 'For bakeries and cafés growing their own brand.',
    monthlyPaise: 99900,
    yearlyPaise: 999900,
    features: [
      'Everything in Home Baker',
      'All 12 shop designs',
      'Your own web address',
      'Your own badge',
      'Monthly menu ideas',
      'Deeper sales insights',
      'Staff logins',
      'Shown higher in "Find a baker"',
    ],
    footnote: 'Start free, then upgrade from your kitchen once you are logged in.',
    highlight: false,
  },
];

/** How much a baker saves by paying for a year instead of twelve months. */
export function yearlySavingPaise(plan: Pick<PlatformPlan, 'monthlyPaise' | 'yearlyPaise'>): number {
  return plan.yearlyPaise === null ? 0 : plan.monthlyPaise * 12 - plan.yearlyPaise;
}

/** The yearly price spread over twelve months, rounded to the nearest rupee. */
export function yearlyPerMonthPaise(plan: Pick<PlatformPlan, 'yearlyPaise'>): number {
  return plan.yearlyPaise === null ? 0 : Math.round(plan.yearlyPaise / 12 / 100) * 100;
}

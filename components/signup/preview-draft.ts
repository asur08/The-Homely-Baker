import { formatOperatingHours, formatTime12h } from '@/lib/format';
import { rupeesToPaise } from '@/lib/money-input';
import { normalizeIndianPhone } from '@/lib/phone';
import type { ProductShape, ThemePresetName } from '@/lib/types';
import type { WizardState } from '@/components/signup/wizard-state';

/** One menu card in the live preview. Price is null until a valid amount is typed. */
export interface PreviewItem {
  key: string;
  name: string;
  pricePaise: number | null;
  shape: ProductShape;
  bg: string;
  eggless: boolean;
  enquiry: boolean;
}

/**
 * What the live shop preview shows, worked out from the sign-up answers so far. Everything is
 * lenient: half-typed answers show a friendly stand-in instead of an error. A part of the shop
 * only appears once the baker has reached its step, so it "pops in" as they go.
 */
export interface PreviewShop {
  name: string;
  /** False while the shop name is still the stand-in. */
  named: boolean;
  slug: string;
  linkFree: boolean;
  area: string | null;
  whatsapp: boolean;
  upi: boolean;
  advancePercent: number;
  fssai: boolean;
  /** "Order by 6:00 PM for same-day" once the rules step is reached. */
  cutoff: string | null;
  hours: string | null;
  leadDays: number | null;
  zones: string[];
  items: PreviewItem[];
  themePreset: ThemePresetName;
}

export const PREVIEW_NAME_STANDIN = 'Your bakery';

/** "Up to 3 km ₹40" for each band typed so far, or the one "up to" line when the baker sets fees. */
function deliveryPreviewLabels(s: WizardState): string[] {
  const d = s.delivery;
  if (!d.offersDelivery) return [];
  if (d.feeByBaker) return d.maxKmText.trim() ? [`Delivery up to ${d.maxKmText.trim()} km`] : [];
  return d.bands
    .filter((b) => b.kmText.trim() && b.feeText.trim())
    .map((b) => `Up to ${b.kmText.trim()} km ₹${b.feeText.replace(/[₹\s]/g, '')}`);
}
export const PREVIEW_SLUG_STANDIN = 'yourshop';

/** Sign-up step indexes, matching STEP_TITLES in wizard-state.ts. */
const STEP = { contact: 1, licence: 2, rules: 3, menu: 4 } as const;

/** The preview of the shop for the answers so far; `reached` is the furthest step opened. */
export function previewFromWizard(s: WizardState, reached: number): PreviewShop {
  const name = s.shopName.trim();
  const area = s.area.trim();
  const atRules = reached >= STEP.rules;
  return {
    name: name || PREVIEW_NAME_STANDIN,
    named: name.length > 0,
    slug: s.slug || PREVIEW_SLUG_STANDIN,
    linkFree: s.slugStatus === 'free',
    area: area || null,
    whatsapp: reached >= STEP.contact && normalizeIndianPhone(s.whatsapp).length === 10,
    upi: reached >= STEP.contact && /^[\w.-]{2,}@[a-z]{2,}$/i.test(s.upiId.trim()),
    advancePercent: s.advancePercent,
    fssai: reached >= STEP.licence && /^\d{14}$/.test(s.fssai.replace(/\s/g, '')),
    cutoff: atRules ? `Order by ${formatTime12h(s.sameDayCutoff)} for same-day` : null,
    hours: atRules ? formatOperatingHours(s.openTime, s.closeTime, s.closedDays) : null,
    leadDays: atRules ? s.customLeadDays : null,
    zones: atRules ? deliveryPreviewLabels(s) : [],
    items: s.products.flatMap((p, i) => {
      const itemName = p.name.trim();
      if (!itemName) return [];
      const price = rupeesToPaise(p.priceText);
      return [
        {
          key: `item-${i}`,
          name: itemName,
          pricePaise: 'paise' in price ? price.paise : null,
          shape: p.shape,
          bg: p.bg,
          eggless: p.eggless,
          enquiry: p.orderStyle === 'enquiry',
        },
      ];
    }),
    themePreset: s.themePreset,
  };
}

/** The short "what just changed" line for the phone's peek strip, or null when nothing new shows. */
export function previewChange(before: PreviewShop | null, after: PreviewShop): string | null {
  if (!before) return null;
  if (before.themePreset !== after.themePreset) return 'New look on your shop';
  if (after.items.length > before.items.length) return `${after.items.at(-1)?.name} is on your menu`;
  if (!before.named && after.named) return 'Your shop has a name';
  if (!before.linkFree && after.linkFree) return 'Your link is ready';
  if (!before.whatsapp && after.whatsapp) return 'WhatsApp button added';
  if (!before.upi && after.upi) return 'UPI advance added';
  if (!before.fssai && after.fssai) return 'Food licence added';
  if (!before.cutoff && after.cutoff) return 'Order times added';
  return null;
}

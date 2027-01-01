import { formatOperatingHours, operatingHoursError } from '@/lib/format';
import { feeToPaise } from '@/lib/money-input';
import { resolveCancellationPolicy } from '@/lib/shop-builder';
import { deliveryAreaFromShop, parseDeliveryArea, type DeliveryAreaDraft } from '@/lib/delivery-area-form';
import { POLICY_PRESETS, ShopConfigSchema } from '@/lib/schemas';
import { liveThemeId } from '@/lib/themes';
import type { BoxDefinition, ShopConfig, ShopMotion, ThemePresetName } from '@/lib/types';
import type { PolicyChoice } from '@/components/signup/PolicyPicker';
import type { SlotRow } from '@/components/kitchen/SettingsLists';

export interface SettingsForm {
  customLeadDays: number;
  closedDays: number[];
  openTime: string;
  closeTime: string;
  sameDayCutoff: string;
  slots: SlotRow[];
  delivery: DeliveryAreaDraft;
  minDeliveryText: string;
  pausedBanner: string;
  policyChoice: PolicyChoice;
  customPolicy: string;
  chime: boolean;
  offerBox: boolean;
  listedInDirectory: boolean;
  themePreset: ThemePresetName;
  /** How much the shop page moves (lib/shop-welcome.ts). */
  motion: ShopMotion;
}

const DEFAULT_CUSTOM_BOX: BoxDefinition = {
  id: 'custom-box',
  name: 'Build-Your-Own Box',
  group: 'custom-box',
  slotShape: 'square',
  sizes: [4, 6, 12].map((size) => ({
    size,
    label: `Box of ${size}`,
    pricePaise: 0,
  })),
};

export function formFromShop(shop: ShopConfig, pausedBanner: string, chime: boolean): SettingsForm {
  const policy = shop.policies?.cancellation;
  const preset = policy ? POLICY_PRESETS.indexOf(policy) : -1;
  return {
    customLeadDays: shop.customLeadDays,
    closedDays: [...shop.closedDays],
    openTime: shop.openTime ?? '10:00',
    closeTime: shop.closeTime ?? '21:00',
    sameDayCutoff: shop.sameDayCutoff,
    slots: shop.slots.map((s) => ({ id: s.id, label: s.label, capacity: s.capacity ?? 10 })),
    delivery: deliveryAreaFromShop(shop),
    minDeliveryText: String(shop.minDeliveryOrderPaise / 100),
    pausedBanner,
    policyChoice: preset >= 0 ? preset : policy ? 'custom' : 'none',
    customPolicy: preset >= 0 ? '' : (policy ?? ''),
    chime,
    offerBox: shop.boxes.length > 0,
    listedInDirectory: shop.listedInDirectory !== false,
    // A retired design (Noir Velvet) shows as its light replacement, so saving keeps what the shop shows.
    themePreset: liveThemeId(shop.themePreset),
    motion: shop.motion === 'calm' ? 'calm' : 'lively',
  };
}

/** The updated shop config, or the first problem in plain words. */
export function shopFromForm(shop: ShopConfig, f: SettingsForm): { config: ShopConfig } | { error: string } {
  if (f.slots.some((s) => !s.label.trim())) return { error: 'Name each time slot' };
  if (f.slots.some((s) => !Number.isInteger(s.capacity) || s.capacity < 1 || s.capacity > 100))
    return { error: 'Each time slot takes between 1 and 100 orders' };
  if (!Number.isInteger(f.customLeadDays) || f.customLeadDays < 0 || f.customLeadDays > 30)
    return { error: 'Notice must be between 0 and 30 days' };
  const hoursProblem = operatingHoursError(f.openTime, f.closeTime, f.sameDayCutoff);
  if (hoursProblem) return { error: hoursProblem };
  const areaResult = parseDeliveryArea(f.delivery, shop.deliveryZones);
  if ('error' in areaResult) return { error: areaResult.error };
  const { area } = areaResult;
  const min = feeToPaise(f.minDeliveryText);
  if ('error' in min) return { error: `Minimum delivery order: ${min.error}` };
  if (!f.pausedBanner.trim()) return { error: 'Write a pause message' };
  if (f.policyChoice === 'custom' && !f.customPolicy.trim()) return { error: 'Write your cancellation policy' };

  const cancellation = resolveCancellationPolicy(f.policyChoice, f.customPolicy);
  const sortedClosedDays = [...f.closedDays].sort();
  const { policies: _old, ...rest } = shop;
  const next: ShopConfig = {
    ...rest,
    customLeadDays: f.customLeadDays,
    closedDays: sortedClosedDays,
    openTime: f.openTime,
    closeTime: f.closeTime,
    hours: formatOperatingHours(f.openTime, f.closeTime, sortedClosedDays),
    sameDayCutoff: f.sameDayCutoff,
    slots: f.slots.map((s) => ({ id: s.id, label: s.label.trim(), capacity: s.capacity })),
    deliveryZones: area.deliveryZones,
    deliveryBands: area.deliveryBands,
    deliveryFeeByBaker: area.deliveryFeeByBaker,
    location: area.location,
    freeDeliveryAbovePaise: area.freeDeliveryAbovePaise,
    minDeliveryOrderPaise: min.paise,
    boxes: f.offerBox ? (shop.boxes.length > 0 ? shop.boxes : [DEFAULT_CUSTOM_BOX]) : [],
    listedInDirectory: f.listedInDirectory,
    themePreset: f.themePreset,
    motion: f.motion,
    ...(cancellation ? { policies: { cancellation } } : {}),
  };
  const parsed = ShopConfigSchema.safeParse(next);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Please check your settings' };
  return { config: parsed.data as ShopConfig };
}

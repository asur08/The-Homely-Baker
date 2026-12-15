import type { RulesDraft } from '@/components/signup/RulesFields';
import { rupeesToPaise } from '@/lib/money-input';
import { POLICY_PRESETS, SignupInputSchema } from '@/lib/schemas';
import { DEFAULT_SLOT_CAPACITY } from '@/lib/slots';
import type { ShopConfig } from '@/lib/types';

// Converts shop settings to the editable form and back, with the sign-up rules as the checks.

const RulesSchema = SignupInputSchema.pick({
  customLeadDays: true,
  closedDays: true,
  sameDayCutoff: true,
  slots: true,
  deliveryZones: true,
  policy: true,
});

const rupees = (paise: number) => (paise ? String(Math.round(paise / 100)) : '');

export function rulesFromShop(shop: ShopConfig): RulesDraft {
  const policy = shop.policies?.cancellation;
  const preset = policy ? POLICY_PRESETS.indexOf(policy) : -1;
  return {
    customLeadDays: String(shop.customLeadDays),
    closedDays: [...shop.closedDays],
    sameDayCutoff: shop.sameDayCutoff,
    slots: shop.slots.map((s) => ({ id: s.id, label: s.label, capacity: String(s.capacity ?? DEFAULT_SLOT_CAPACITY) })),
    zones: shop.deliveryZones.map((z) => ({ id: z.id, label: z.label, fee: rupees(z.feePaise) })),
    policyChoice: preset >= 0 ? preset : policy ? 'custom' : 'none',
    policyCustom: preset >= 0 ? '' : (policy ?? ''),
  };
}

/** Empty or 0 means free; otherwise whole rupees. */
function optionalPaise(raw: string): { paise: number } | { error: string } {
  const text = raw.trim();
  return text === '' || text === '0' ? { paise: 0 } : rupeesToPaise(text);
}

/** A fresh id like `slot-3` that no existing row uses. */
function freshId(prefix: string, used: Set<string>): string {
  let n = used.size + 1;
  while (used.has(`${prefix}-${n}`)) n += 1;
  used.add(`${prefix}-${n}`);
  return `${prefix}-${n}`;
}

/** The shop config with the edited rules, or the first problem in plain words. */
export function applyRules(shop: ShopConfig, rules: RulesDraft, minDelivery: string): { config: ShopConfig } | { error: string } {
  const min = optionalPaise(minDelivery);
  if ('error' in min) return { error: `Minimum delivery amount: ${min.error}` };
  const fees: number[] = [];
  for (const z of rules.zones) {
    const fee = optionalPaise(z.fee);
    if ('error' in fee) return { error: `${z.label || 'A delivery area'}: ${fee.error}` };
    fees.push(fee.paise);
  }
  const int = (raw: string) => (/^\d+$/.test(raw.trim()) ? Number(raw.trim()) : NaN);
  const policy =
    rules.policyChoice === 'none'
      ? undefined
      : rules.policyChoice === 'custom'
        ? rules.policyCustom.trim() || undefined
        : POLICY_PRESETS[rules.policyChoice];
  const parsed = RulesSchema.safeParse({
    customLeadDays: int(rules.customLeadDays),
    closedDays: rules.closedDays,
    sameDayCutoff: rules.sameDayCutoff,
    slots: rules.slots.map((s) => ({ label: s.label, capacity: int(s.capacity) })),
    deliveryZones: rules.zones.map((z, i) => ({ label: z.label, feePaise: fees[i] })),
    policy,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check your settings' };

  const slotIds = new Set(rules.slots.flatMap((s) => (s.id ? [s.id] : [])));
  const zoneIds = new Set(rules.zones.flatMap((z) => (z.id ? [z.id] : [])));
  const rest: ShopConfig = { ...shop };
  delete rest.policies;
  return {
    config: {
      ...rest,
      customLeadDays: parsed.data.customLeadDays,
      closedDays: parsed.data.closedDays,
      sameDayCutoff: parsed.data.sameDayCutoff,
      minDeliveryOrderPaise: min.paise,
      slots: parsed.data.slots.map((s, i) => ({ id: rules.slots[i].id ?? freshId('slot', slotIds), ...s })),
      deliveryZones: parsed.data.deliveryZones.map((z, i) => ({ id: rules.zones[i].id ?? freshId('zone', zoneIds), ...z })),
      ...(policy ? { policies: { cancellation: policy } } : {}),
    },
  };
}

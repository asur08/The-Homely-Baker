import { formatInr } from '@/lib/format';
import { THEME_DESIGNS } from '@/lib/themes';
import type { SignupInput } from '@/lib/schemas';
import { LegalLinks } from '@/components/legal/LegalPage';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Read-back of every answer before "Finish". */
export function ReviewStep({ input }: { input: SignupInput }) {
  const rows: [string, string][] = [
    ['Shop', input.shopName],
    ['Link', `/s/${input.slug}`],
    ['WhatsApp', input.whatsapp],
    ['UPI ID', input.upiId],
    ['FSSAI', input.fssai],
    ['Area', input.area],
    ['Notice', `${input.customLeadDays} day${input.customLeadDays === 1 ? '' : 's'}`],
    ['Closed', input.closedDays.length ? input.closedDays.map((d) => DAYS[d]).join(', ') : 'Open every day'],
    ['Same-day cut-off', input.sameDayCutoff],
    ['Times', input.slots.map((s) => `${s.label} (${s.capacity})`).join(', ')],
    [
      'Delivery',
      input.deliveryZones.length ? input.deliveryZones.map((z) => `${z.label} ${formatInr(z.feePaise)}`).join(', ') : 'Pickup only',
    ],
    ['Cancellation', input.policy ?? 'No policy'],
    ['Design', THEME_DESIGNS[input.themePreset].name],
  ];
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-medium text-ink/70">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="divide-y divide-ink/10 rounded-2xl border border-ink/10">
        {input.products.map((p, i) => (
          <li key={i} className="flex justify-between px-4 py-2.5 text-sm">
            <span>{p.name}</span>
            <span className="font-semibold">{formatInr(p.pricePaise)}</span>
          </li>
        ))}
      </ul>
      <LegalLinks lead="By tapping Finish you agree to our" className="text-xs text-ink/75" />
    </div>
  );
}

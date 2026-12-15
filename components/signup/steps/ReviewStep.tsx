'use client';

import { formatInr } from '@/lib/format';
import type { SignupInput } from '@/lib/schemas';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Everything at a glance before the shop is created. */
export function ReviewStep({ input }: { input: SignupInput }) {
  const row = (label: string, value: string) => (
    <div className="flex justify-between gap-4 border-b border-ink/10 py-1.5">
      <dt className="text-ink/80">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
  return (
    <div className="space-y-5">
      <dl className="text-sm">
        {row('Shop', input.shopName)}
        {row('Link', `/s/${input.slug}`)}
        {row('WhatsApp', input.whatsapp)}
        {row('UPI', input.upiId)}
        {row('FSSAI', input.fssai)}
        {row('Area', input.area)}
        {row('Notice', `${input.customLeadDays} day(s)`)}
        {row('Closed on', input.closedDays.length ? input.closedDays.map((d) => DAYS[d]).join(', ') : 'Open every day')}
        {row('Times', input.slots.map((s) => s.label).join(', '))}
        {row('Delivery', input.deliveryZones.length ? input.deliveryZones.map((z) => `${z.label} (${formatInr(z.feePaise)})`).join(', ') : 'Pickup only')}
      </dl>
      {input.policy && <p className="text-sm"><span className="font-medium">Cancellation: </span>{input.policy}</p>}
      <ul className="space-y-1.5">
        {input.products.map((p, i) => (
          <li key={i} className="flex justify-between rounded-xl bg-white/70 px-3 py-2 text-sm">
            <span>{p.name}{p.orderStyle === 'enquiry' ? ' (quote)' : ''}</span>
            <span className="font-semibold">{formatInr(p.pricePaise)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

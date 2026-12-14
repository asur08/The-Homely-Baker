import type { CSSProperties } from 'react';
import { formatInr } from '@/lib/format';

const ink = 'var(--color-bk-ink)';
const phone =
  'box-border flex max-w-full flex-col gap-3 rounded-[40px] border-[3px] border-bk-ink bg-white px-[18px] py-[22px] shadow-[0_8px_0_var(--color-bk-ink)]';
const chip = 'rounded-full px-3 py-2 text-[13px] font-bold';
const chipOn = `${chip} bg-bk-ink text-bk-sugar`;
const chipOff = `${chip} border-2 border-[#E6D3C4]`;

/** A drawn phone showing the customer's order page for the sample celebration cake. */
export function OrderPhone() {
  return (
    <div
      role="img"
      aria-label="The order page on a phone: choosing the cake weight and flavour for the Signature Celebration Cake, then picking a date."
      className={`${phone} w-[300px]`}
    >
      <div className="flex h-[120px] items-center justify-center rounded-[26px] bg-bk-rose-tint">
        <svg viewBox="0 0 120 80" aria-hidden="true" className="w-[120px]">
          <rect x="20" y="30" width="80" height="40" rx="8" fill="#7B3F26" stroke={ink} strokeWidth="2.5" />
          <path
            d="M18 36 C18 18 102 18 102 36 L102 42 C102 50 92 50 92 42 C92 54 78 54 78 42 C78 50 66 50 66 42 C66 56 50 56 50 42 C50 50 38 50 38 42 C38 52 26 52 26 42 C26 50 18 50 18 42 Z"
            fill="var(--color-bk-pink)"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="54" r="2.5" fill="var(--color-bk-sugar)" />
          <circle cx="72" cy="54" r="2.5" fill="var(--color-bk-sugar)" />
          <path d="M55 60 Q60 64 65 60" fill="none" stroke="var(--color-bk-sugar)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <p className="font-bake text-[19px] font-bold">Signature Celebration Cake</p>
      <p className="text-[13px] font-extrabold text-bk-umber">Cake weight</p>
      <div className="flex flex-wrap gap-2">
        <span className={chipOn}>500 g</span>
        <span className={chipOff}>1 kg · +{formatInr(65000)}</span>
        <span className={chipOff}>1.5 kg</span>
      </div>
      <p className="text-[13px] font-extrabold text-bk-umber">Flavour</p>
      <div className="flex flex-wrap gap-2">
        <span className={chipOn}>Dark chocolate truffle</span>
        <span className={chipOff}>Speculoos cream</span>
      </div>
      <span className="mt-1.5 rounded-full bg-bk-terra p-3.5 text-center text-[15px] font-extrabold text-white">
        Pick a date
      </span>
    </div>
  );
}

const BAKES = [
  { what: 'Chocolate truffle', when: 'Sat · 4 to 6 PM', tint: 'bg-bk-blush', badge: 'New!', badgeClass: 'bk-wiggle bg-bk-terra text-white' },
  { what: 'Plum cake', when: 'Sat · 6 to 8 PM', tint: 'bg-bk-butter', badge: 'Baking', badgeClass: 'border-2 border-bk-honey-ink bg-white text-bk-honey-ink' },
  { what: 'Brownie box', when: 'Sun · 10 AM to 12 PM', tint: 'bg-bk-mint', badge: 'Paid', badgeClass: 'border-2 border-bk-mint-ink bg-white text-bk-mint-ink' },
];

/** A drawn phone showing the baker's kitchen board for one day. */
export function BoardPhone() {
  return (
    <div
      role="img"
      aria-label="The kitchen board on a phone: Saturday's bakes, with a new chocolate truffle order, a plum cake that is baking and a brownie box that is paid."
      className={`${phone} w-[320px]`}
    >
      <p className="mx-1 font-bake text-xl font-bold">Saturday&apos;s bakes</p>
      {BAKES.map(({ what, when, tint, badge, badgeClass }) => (
        <div key={what} className={`flex items-center justify-between gap-2 rounded-[22px] px-4 py-3.5 ${tint}`}>
          <div>
            <p className="text-[15px] font-extrabold">{what}</p>
            <p className="mt-0.5 text-[13px] text-bk-cocoa">{when}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${badgeClass}`}
            style={badge === 'New!' ? ({ '--bk-dur': '1.4s' } as CSSProperties) : undefined}
          >
            {badge}
          </span>
        </div>
      ))}
    </div>
  );
}

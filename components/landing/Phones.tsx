import type { CSSProperties } from 'react';
import { formatInr } from '@/lib/format';
import { MiniCake } from '@/components/landing/MiniCake';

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
        <MiniCake />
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

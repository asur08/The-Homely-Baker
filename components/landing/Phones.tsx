'use client';

import { useMemo, useRef, type CSSProperties } from 'react';
import { Bell, Check } from 'lucide-react';
import { formatInr } from '@/lib/format';
import { useInViewTicker } from '@/lib/anim/use-ticker';
import { MiniCake } from '@/components/landing/MiniCake';

const phone =
  'box-border flex max-w-full flex-col gap-3 rounded-[40px] border-[3px] border-bk-ink bg-white px-[18px] py-[22px] shadow-[0_8px_0_var(--color-bk-ink)]';
const chip = 'bk-chip rounded-full px-3 py-2 text-[13px] font-bold';
const chipOn = `${chip} bg-bk-ink text-bk-sugar`;
const chipOff = `${chip} border-2 border-[#E6D3C4]`;

const BASE_PAISE = 90000;
const KG_EXTRA_PAISE = 65000;
const MESSAGE = ['', 'Happy', 'Happy Birth', 'Happy Birthday', 'Happy Birthday Ammu'];
const DAYS = [
  { day: 'Thu', date: '12', off: 'full' },
  { day: 'Fri', date: '13' },
  { day: 'Sat', date: '14' },
  { day: 'Sun', date: '15', off: 'closed' },
];

/** One loop of the order page, frame by frame: weight, flavour, the message typed in, a date, then sent. */
const FRAMES = 14;
function orderFrame(frame: number) {
  return {
    kg: frame >= 2,
    flavour: frame >= 3,
    message: MESSAGE[Math.max(0, Math.min(4, frame - 3))],
    date: frame >= 8,
    pressing: frame === 9,
    sent: frame >= 10,
  };
}

/**
 * A drawn phone showing the customer's order page for the sample celebration cake. While it is on
 * screen it plays the order through: the weight goes up (and the price with it), a flavour is
 * picked, the message for the cake is typed in, a free date is chosen (full and closed days are
 * greyed out), and the order is sent. Before it is seen, and with reduced motion, it shows the
 * finished order.
 */
export function OrderPhone() {
  const ref = useRef<HTMLDivElement>(null);
  const tick = useInViewTicker(ref, 750);
  const f = orderFrame(tick === 0 ? FRAMES - 1 : (tick - 1) % FRAMES);
  const total = BASE_PAISE + (f.kg ? KG_EXTRA_PAISE : 0);

  return (
    <div
      ref={ref}
      role="img"
      aria-label={`The order page on a phone: choosing 1 kg of the Signature Celebration Cake in dark chocolate truffle for ${formatInr(BASE_PAISE + KG_EXTRA_PAISE)}, typing Happy Birthday Ammu for the cake, and picking Saturday, with full and closed days greyed out.`}
      className={`${phone} w-[310px]`}
    >
      <div aria-hidden="true" className="contents">
        <div className="relative flex h-[108px] items-center justify-center rounded-[26px] bg-bk-rose-tint">
          <MiniCake />
          <span className="absolute top-3 right-3 rounded-full bg-white px-2.5 py-1 text-[12px] font-extrabold text-bk-rose-ink">
            Bestseller
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-bake text-[18px] leading-tight font-bold">Signature Celebration Cake</p>
          <span key={total} className="bk-bump font-bake text-[18px] font-bold text-bk-terra">
            {formatInr(total)}
          </span>
        </div>
        <p className="-mb-1 text-[12.5px] font-extrabold text-bk-umber">Cake weight</p>
        <div className="flex flex-wrap gap-2">
          <span className={f.kg ? chipOff : chipOn}>500 g</span>
          <span className={f.kg ? chipOn : chipOff}>1 kg · +{formatInr(KG_EXTRA_PAISE)}</span>
        </div>
        <p className="-mb-1 text-[12.5px] font-extrabold text-bk-umber">Flavour</p>
        <div className="flex flex-wrap gap-2">
          <span className={f.flavour ? chipOn : chipOff}>Dark chocolate truffle</span>
          <span className={chipOff}>Speculoos</span>
        </div>
        <p className="-mb-1 text-[12.5px] font-extrabold text-bk-umber">On the cake</p>
        <span
          className={`flex min-h-[38px] items-center rounded-[14px] border-2 px-3 text-[14px] ${
            f.message && !f.date ? 'border-bk-terra' : 'border-[#E6D3C4]'
          }`}
        >
          {f.message ? (
            <span className="font-hand text-[20px] leading-none text-bk-ink">{f.message}</span>
          ) : (
            <span className="text-bk-umber/60">Name or message</span>
          )}
          {f.message && f.message !== MESSAGE[4] && <span className="bk-caret ml-0.5 h-4 w-[2px] bg-bk-terra" />}
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {DAYS.map(({ day, date, off }) => {
            const picked = f.date && day === 'Sat';
            return (
              <span
                key={day}
                className={`bk-chip flex flex-col items-center rounded-[14px] py-1.5 text-[12px] leading-tight font-bold ${
                  off
                    ? 'bg-[#F3ECE5] text-bk-umber/55 line-through'
                    : picked
                      ? 'bg-bk-ink text-bk-sugar'
                      : 'border-2 border-[#E6D3C4]'
                }`}
              >
                <span>{day}</span>
                <span className="text-[15px]">{date}</span>
              </span>
            );
          })}
        </div>
        <span
          className={`bk-chip mt-1 flex items-center justify-center gap-2 rounded-full p-3.5 text-center text-[15px] font-extrabold text-white ${
            f.sent ? 'bg-bk-mint-ink' : 'bg-bk-terra'
          } ${f.pressing ? 'scale-95' : ''}`}
        >
          {f.sent ? (
            <>
              <Check className="h-4 w-4" strokeWidth={3} /> Order sent to the baker
            </>
          ) : (
            <>Send order · {formatInr(total)}</>
          )}
        </span>
      </div>
    </div>
  );
}

const ORDERS = [
  {
    what: 'Chocolate truffle',
    when: 'Sat · 4 to 6 PM',
    who: 'Meera',
    tint: 'bg-bk-blush',
  },
  {
    what: 'Plum cake',
    when: 'Sat · 6 to 8 PM',
    who: 'Farhan',
    tint: 'bg-bk-butter',
  },
  {
    what: 'Brownie box',
    when: 'Sun · 10 AM to 12 PM',
    who: 'Anjali',
    tint: 'bg-bk-mint',
  },
  {
    what: 'Red velvet cupcakes × 12',
    when: 'Sat · 11 AM to 1 PM',
    who: 'Divya',
    tint: 'bg-bk-peach',
  },
  {
    what: 'Pistachio cheesecake',
    when: 'Sun · 5 to 7 PM',
    who: 'Rahul',
    tint: 'bg-bk-rose-tint',
  },
  {
    what: 'Cookie tin',
    when: 'Sat · 2 to 4 PM',
    who: 'Sana',
    tint: 'bg-bk-butter',
  },
];

const STATUS = [
  { label: 'New!', cls: 'bk-wiggle bg-bk-terra text-white' },
  { label: 'Confirmed', cls: 'border-2 border-bk-ink bg-white text-bk-ink' },
  {
    label: 'Baking',
    cls: 'border-2 border-bk-honey-ink bg-white text-bk-honey-ink',
  },
  {
    label: 'Paid',
    cls: 'border-2 border-bk-mint-ink bg-white text-bk-mint-ink',
  },
];

const ROW_H = 72;
const SHOWN = 4;

/**
 * A drawn phone showing the baker's kitchen board. While it is on screen, a new order drops in at
 * the top every few seconds with a ding, and the ones below move along: confirmed, baking, paid.
 * Before it is seen, and with reduced motion, it shows a still board.
 */
export function BoardPhone() {
  const ref = useRef<HTMLDivElement>(null);
  const tick = useInViewTicker(ref, 2600);

  const cards = useMemo(() => {
    // Card n arrived at tick n - 3 (the first four were already there). Newest first.
    const newest = tick + 3;
    return Array.from({ length: SHOWN + 1 }, (_, slot) => {
      const n = newest - slot;
      return {
        n,
        slot,
        order: ORDERS[((n % ORDERS.length) + ORDERS.length) % ORDERS.length],
        status: STATUS[Math.min(slot, STATUS.length - 1)],
      };
    }).filter((c) => c.n >= 0);
  }, [tick]);

  const latest = ORDERS[(tick + 3) % ORDERS.length];

  return (
    <div
      ref={ref}
      role="img"
      aria-label="The kitchen board on a phone: new orders drop in at the top with a ding, a chocolate truffle cake, a plum cake, a brownie box, each marked new, confirmed, baking or paid."
      className={`${phone} w-[330px]`}
    >
      <div aria-hidden="true" className="contents">
        <div className="mx-1 flex items-center justify-between">
          <p className="font-bake text-xl font-bold">Saturday&apos;s bakes</p>
          <span
            key={tick}
            className="bk-ring flex h-9 w-9 items-center justify-center rounded-full bg-bk-butter text-bk-honey-ink"
          >
            <Bell className="h-[18px] w-[18px]" strokeWidth={2.5} />
          </span>
        </div>
        <p key={`t${tick}`} className="bk-toast mx-1 -mt-1 h-5 text-[13px] font-bold text-bk-terra">
          {tick > 0 ? `Ding! New order from ${latest.who}` : 'Four orders so far today'}
        </p>
        <div className="relative overflow-hidden" style={{ height: SHOWN * ROW_H - 8 }}>
          {cards.map(({ n, slot, order, status }) => (
            <div
              key={n}
              className={`bk-board-card absolute inset-x-0 flex h-[64px] items-center justify-between gap-2 rounded-[20px] px-4 ${order.tint} ${
                slot === 0 && tick > 0 ? 'bk-drop' : ''
              }`}
              style={
                {
                  transform: `translateY(${slot * ROW_H}px)`,
                  opacity: slot >= SHOWN ? 0 : 1,
                } as CSSProperties
              }
            >
              <div className="min-w-0">
                <p className="truncate text-[15px] font-extrabold">{order.what}</p>
                <p className="mt-0.5 truncate text-[12.5px] text-bk-cocoa">
                  {order.who} · {order.when}
                </p>
              </div>
              <span
                className={`flex-none rounded-full px-3 py-1.5 text-xs font-extrabold ${status.cls}`}
                style={status.label === 'New!' ? ({ '--bk-dur': '1.4s' } as CSSProperties) : undefined}
              >
                {status.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

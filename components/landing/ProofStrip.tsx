import type { ReactNode } from 'react';
import { Wave } from '@/components/landing/Decor';
import { Brownie, CakeWedge, Cookie, Croissant, Donut, Macaron } from '@/components/landing/Bakes';

const PROOF = [
  { big: '5 min', rest: 'to set up your shop', tone: 'text-bk-honey' },
  { big: '0%', rest: 'commission on orders', tone: 'text-bk-pink' },
  { big: 'No app', rest: 'for your customers', tone: 'text-bk-pistachio' },
];

/** What home bakers sell, as a slow ribbon of drawn bakes under the promises. */
const RIBBON: { name: string; art: ReactNode }[] = [
  {
    name: 'Birthday cakes',
    art: <CakeWedge ground={false} className="w-12" />,
  },
  { name: 'Doughnuts', art: <Donut ground={false} className="w-11" /> },
  { name: 'Brownie boxes', art: <Brownie ground={false} className="w-11" /> },
  { name: 'Macarons', art: <Macaron ground={false} className="w-10" /> },
  { name: 'Cookies', art: <Cookie ground={false} className="w-10" /> },
  { name: 'Croissants', art: <Croissant ground={false} className="w-12" /> },
  { name: 'Plum cakes', art: <CakeWedge ground={false} className="w-12" /> },
  {
    name: 'Cupcakes',
    art: <Macaron ground={false} shell="var(--color-bk-pink)" shade="#DD7C95" className="w-10" />,
  },
];

function RibbonRow({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center gap-12 pr-12" aria-hidden={hidden || undefined}>
      {RIBBON.map(({ name, art }) => (
        <li key={name} className="flex shrink-0 items-center gap-3">
          {art}
          <span className="font-hand text-[30px] leading-none whitespace-nowrap text-bk-sugar">{name}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The chocolate band under the first screen: three quick promises, then a slow ribbon of the
 * bakes home bakers sell, between two wavy edges. The ribbon pauses under the pointer and stands
 * still with reduced motion.
 */
export function ProofStrip() {
  return (
    <>
      <Wave from="cream" to="ink" />
      <div className="relative z-[1] bg-bk-ink pt-5 pb-8 text-bk-sugar">
        <ul className="mx-auto flex max-w-[1200px] flex-wrap justify-around gap-x-8 gap-y-3 px-5 text-lg font-extrabold sm:px-6">
          {PROOF.map(({ big, rest, tone }) => (
            <li key={big} className="flex items-center gap-2.5">
              <span className={`font-hand text-[28px] leading-none ${tone}`}>{big}</span>
              <span>{rest}</span>
            </li>
          ))}
        </ul>
        <div className="bk-ribbon mt-7 overflow-hidden border-t-2 border-dashed border-bk-sugar/25 pt-6">
          <div className="bk-ribbon-track flex w-max">
            <RibbonRow />
            <RibbonRow hidden />
          </div>
        </div>
      </div>
      <Wave from="ink" to="cream" />
    </>
  );
}

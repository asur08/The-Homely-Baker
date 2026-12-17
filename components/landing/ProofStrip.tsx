import { Wave } from '@/components/landing/Decor';

const PROOF = [
  { big: '5 min', rest: 'to set up your shop', tone: 'text-bk-honey' },
  { big: '0%', rest: 'commission on orders', tone: 'text-bk-pink' },
  { big: 'No app', rest: 'for your customers', tone: 'text-bk-pistachio' },
];

/** The chocolate band under the first screen with three quick promises, between two wavy edges. */
export function ProofStrip() {
  return (
    <>
      <Wave from="cream" to="ink" />
      <div className="relative z-[1] bg-bk-ink px-5 pt-5 pb-7 text-bk-sugar sm:px-6">
        <ul className="mx-auto flex max-w-[1200px] flex-wrap justify-around gap-x-8 gap-y-3 text-lg font-extrabold">
          {PROOF.map(({ big, rest, tone }) => (
            <li key={big} className="flex items-center gap-2.5">
              <span className={`font-hand text-[28px] leading-none ${tone}`}>{big}</span>
              <span>{rest}</span>
            </li>
          ))}
        </ul>
      </div>
      <Wave from="ink" to="cream" />
    </>
  );
}

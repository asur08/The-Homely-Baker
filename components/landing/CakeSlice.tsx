import { Fragment, type CSSProperties } from 'react';

/**
 * A round cake with one slice lifting out, drawn to stand in for a letter "o".
 * `sprinkles` adds a few sugar strands (used in the big headline).
 */
export function CakeSliceO({ sprinkles = false, stroke = 6 }: { sprinkles?: boolean; stroke?: number }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="inline-block h-[0.66em] w-[0.66em] overflow-visible align-[-0.02em]"
    >
      <path
        d="M50 50 L61.4 7.5 A44 44 0 1 0 92.5 38.6 Z"
        className="fill-bk-crust stroke-bk-ink"
        strokeWidth={stroke}
        strokeLinejoin="round"
      />
      <path d="M50 50 L59.6 14.3 A37 37 0 1 0 85.7 40.4 Z" className="fill-bk-pink" />
      <circle cx="36" cy="62" r={sprinkles ? 7 : 8} className="fill-bk-cherry stroke-bk-ink" strokeWidth={3} />
      {sprinkles && (
        <>
          <rect x="24" y="36" width="10" height="4" rx="2" className="fill-bk-sugar" transform="rotate(-30 29 38)" />
          <rect x="56" y="70" width="10" height="4" rx="2" className="fill-bk-pistachio" transform="rotate(25 61 72)" />
          <rect x="40" y="22" width="10" height="4" rx="2" className="fill-bk-honey" transform="rotate(60 45 24)" />
        </>
      )}
      <g className="bk-slice">
        <path
          d="M50 50 L61.4 7.5 A44 44 0 0 1 92.5 38.6 Z"
          className="fill-bk-crust stroke-bk-ink"
          strokeWidth={stroke}
          strokeLinejoin="round"
        />
        <path d="M50 50 L59.6 14.3 A37 37 0 0 1 85.7 40.4 Z" className="fill-bk-pink" />
      </g>
    </svg>
  );
}

/**
 * Writes `text` with its first "o" after `after` drawn as a cake slice. Screen readers and copy-paste
 * still get the plain letter. Falls back to plain text when there is no such "o".
 * With `reveal`, each word comes in on its own, one after another (see `.bk-word` in globals.css),
 * counting on from `start` so a second line can carry on the same rhythm.
 */
export function SliceWord({
  text,
  after,
  sprinkles,
  reveal = false,
  start = 0,
}: {
  text: string;
  after: string;
  sprinkles?: boolean;
  reveal?: boolean;
  start?: number;
}) {
  const at = text.indexOf(after);
  const found = at === -1 ? -1 : at + after.length;
  const o = found !== -1 && text[found] === 'o' ? found : -1;
  const cake = (head: string, tail: string) => (
    <>
      {head}
      <span className="sr-only">o</span>
      <CakeSliceO sprinkles={sprinkles} stroke={sprinkles ? 5 : 6} />
      {tail}
    </>
  );
  if (!reveal) return o === -1 ? <>{text}</> : cake(text.slice(0, o), text.slice(o + 1));

  let pos = 0;
  return (
    <>
      {text.split(' ').map((word, i) => {
        const from = pos;
        pos += word.length + 1;
        const hasCake = o >= from && o < from + word.length;
        return (
          <Fragment key={`${word}-${i}`}>
            {i > 0 && ' '}
            <span className="bk-word" style={{ '--bk-i': start + i } as CSSProperties}>
              {hasCake ? cake(word.slice(0, o - from), word.slice(o - from + 1)) : word}
            </span>
          </Fragment>
        );
      })}
    </>
  );
}

/** Plain words that come in one by one, carrying on the count from `start`. */
export function RevealWords({ text, start = 0 }: { text: string; start?: number }) {
  return <SliceWord text={text} after={'\u0000'} reveal start={start} />;
}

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
 */
export function SliceWord({ text, after, sprinkles }: { text: string; after: string; sprinkles?: boolean }) {
  const at = text.indexOf(after);
  const o = at === -1 ? -1 : at + after.length;
  if (o === -1 || text[o] !== 'o') return <>{text}</>;
  return (
    <>
      {text.slice(0, o)}
      <span className="sr-only">o</span>
      <CakeSliceO sprinkles={sprinkles} stroke={sprinkles ? 5 : 6} />
      {text.slice(o + 1)}
    </>
  );
}

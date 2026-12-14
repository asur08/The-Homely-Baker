const INK = 'var(--color-bk-ink)';
const CX = 60;
const RX = 40;
const RY = 9;
const TOP = 32;

const rim = (x: number, cy: number) => cy + RY * Math.sqrt(Math.max(0, 1 - ((x - CX) / RX) ** 2));
const r1 = (n: number) => Math.round(n * 10) / 10;

// Drips along the front: [centre x, length, width]
const DRIPS: [number, number, number][] = [
  [92, 6, 7], [81, 12, 8], [67, 6, 8], [56, 9, 8], [40, 13, 8], [27, 8, 7],
];

function frosting() {
  let d = `M${CX - RX - 1} ${TOP} A${RX + 1} ${RY + 1} 0 0 1 ${CX + RX + 1} ${TOP} L${CX + RX + 1} ${TOP + 4}`;
  for (const [c, len, w] of DRIPS) {
    const xr = c + w / 2;
    const xl = c - w / 2;
    const bottom = r1(rim(c, TOP) + 4 + len);
    d += ` L${xr} ${r1(rim(xr, TOP) + 4)} L${xr} ${r1(bottom - w / 2)} A${w / 2} ${w / 2} 0 0 1 ${xl} ${r1(bottom - w / 2)} L${xl} ${r1(rim(xl, TOP) + 4)}`;
  }
  return `${d} L${CX - RX - 1} ${TOP + 4} Z`;
}

const FROSTING = frosting();

/** The smiling celebration cake on the drawn order page: chocolate layers, pink drips and big shiny eyes. */
export function MiniCake() {
  return (
    <svg viewBox="0 0 120 84" aria-hidden="true" className="w-[132px] overflow-visible">
      <ellipse cx={CX} cy="76" rx="46" ry="4.5" fill={INK} opacity="0.14" />
      <path d={`M${CX - RX} ${TOP} L${CX - RX} 64 A${RX} ${RY} 0 0 0 ${CX + RX} 64 L${CX + RX} ${TOP} Z`} fill="#7A3B22" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d={`M${CX - RX + 1} 41 A${RX} ${RY} 0 0 0 ${CX + RX - 1} 41 L${CX + RX - 1} 46 A${RX} ${RY} 0 0 1 ${CX - RX + 1} 46 Z`} fill="#FCE4C7" />
      <path d={`M80 ${r1(rim(80, 34))} L99 ${r1(rim(99, 34))} L99 64 A${RX} ${RY} 0 0 1 80 ${r1(rim(80, 64))} Z`} fill="#4A1E10" opacity="0.35" />
      <path d={FROSTING} fill="var(--color-bk-pink)" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx={CX} cy={TOP} rx={RX - 2} ry={RY - 2} fill="#F9C3D0" />
      <path d="M30 29 Q44 24 58 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.75" />
      <rect x="40" y="31" width="6" height="2.5" rx="1.25" fill="var(--color-bk-honey)" transform="rotate(-25 43 32)" />
      <rect x="74" y="33" width="6" height="2.5" rx="1.25" fill="var(--color-bk-pistachio)" transform="rotate(30 77 34)" />
      <rect x="64" y="26" width="6" height="2.5" rx="1.25" fill="#fff" transform="rotate(70 67 27)" />
      {/* Cherry */}
      <path d="M61 22 Q64 13 71 11" fill="none" stroke="#5B7F3A" strokeWidth="2" strokeLinecap="round" />
      <circle cx="60" cy="25" r="6.5" fill="var(--color-bk-cherry)" stroke={INK} strokeWidth="2" />
      <ellipse cx="57.8" cy="22.6" rx="1.9" ry="1.3" fill="#fff" transform="rotate(-35 57.8 22.6)" />
      {/* Face: big shiny eyes, cheeks and a smile */}
      <ellipse cx="49" cy="63" rx="4.2" ry="4.8" fill="#FFF8EF" />
      <ellipse cx="71" cy="63" rx="4.2" ry="4.8" fill="#FFF8EF" />
      <circle cx="49.6" cy="64" r="2.8" fill="#2A160F" />
      <circle cx="71.6" cy="64" r="2.8" fill="#2A160F" />
      <circle cx="50.6" cy="62.8" r="1" fill="#fff" />
      <circle cx="72.6" cy="62.8" r="1" fill="#fff" />
      <ellipse cx="41" cy="70" rx="3.4" ry="2" fill="var(--color-bk-pink)" opacity="0.85" />
      <ellipse cx="79" cy="70" rx="3.4" ry="2" fill="var(--color-bk-pink)" opacity="0.85" />
      <path d="M56 70 Q60 74 64 70" fill="none" stroke="#FFF3D6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

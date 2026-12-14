/**
 * The hero's frosted layer cake on a porcelain stand, drawn in a polished cartoon style:
 * a three-quarter view with curved sponge layers, glossy pink drip frosting, piped cream
 * rosettes, shiny cherries and a lit candle. Shading is flat cel tones (no faces here).
 */

const INK = 'var(--color-bk-ink)';
const CX = 210;
const RX = 118; // cake radius across
const RY = 26; // how much of the round top we see
const TOP = 176; // centre of the cake's top
const BASE = 300; // centre of the cake's base

/** Height of the front rim of an ellipse centred on (CX, cy) at x. */
const rim = (x: number, cy: number, rx = RX, ry = RY) => cy + ry * Math.sqrt(Math.max(0, 1 - ((x - CX) / rx) ** 2));
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A band that follows the cake's curve between two heights (sponge layers, cream filling). */
function band(y1: number, y2: number, x1 = CX - RX, x2 = CX + RX) {
  return `M${x1} ${r1(rim(x1, y1))} A${RX} ${RY} 0 0 0 ${x2} ${r1(rim(x2, y1))} L${x2} ${r1(rim(x2, y2))} A${RX} ${RY} 0 0 1 ${x1} ${r1(rim(x1, y2))} Z`;
}

// Drips along the front edge: [centre x, length, width]
const DRIPS: [number, number, number][] = [
  [318, 18, 14], [296, 40, 17], [268, 24, 16], [240, 52, 18], [212, 30, 17],
  [184, 46, 18], [156, 22, 16], [130, 38, 17], [106, 20, 15],
];

/** The frosting cap: the back of the top, the lip down the front and rounded drips, as one shape. */
function frostingPath() {
  const left = CX - RX - 2;
  const right = CX + RX + 2;
  const lip = 10;
  let d = `M${left} ${TOP} A${RX + 2} ${RY + 1} 0 0 1 ${right} ${TOP} L${right} ${TOP + lip}`;
  for (const [c, len, w] of DRIPS) {
    const xr = c + w / 2;
    const xl = c - w / 2;
    const yr = r1(rim(xr, TOP) + lip);
    const yl = r1(rim(xl, TOP) + lip);
    const bottom = r1(rim(c, TOP) + lip + len);
    d += ` L${xr + 5} ${r1(rim(xr + 5, TOP) + lip)} Q${xr} ${yr} ${xr} ${yr + 6} L${xr} ${bottom - w / 2}`;
    d += ` A${w / 2} ${w / 2} 0 0 1 ${xl} ${bottom - w / 2} L${xl} ${yl + 6} Q${xl} ${yl} ${xl - 5} ${r1(rim(xl - 5, TOP) + lip)}`;
  }
  return `${d} L${left} ${TOP + lip} Z`;
}

const FROSTING = frostingPath();

// Piped rosettes round the rim: [angle in degrees, 90 = front]
const BACK_ROSETTES = [200, 235, 270, 305, 340];
const FRONT_ROSETTES = [20, 55, 90, 125, 160];

function Rosette({ angle }: { angle: number }) {
  const a = (angle * Math.PI) / 180;
  const x = r1(CX + (RX - 14) * Math.cos(a));
  const y = r1(TOP + (RY - 4) * Math.sin(a));
  const s = 1.02 + 0.2 * Math.sin(a); // nearer ones look a little bigger
  return (
    <g transform={`translate(${x} ${y}) scale(${r1(s * 10) / 10})`}>
      <ellipse cx="0" cy="5" rx="14" ry="5" fill="#DD7C95" opacity="0.6" />
      <path
        d="M-14 3 C-16 -5 -9 -10 -3 -11 C1 -12 3 -16 2 -21 C10 -16 16 -8 14 2 C12 8 -12 9 -14 3 Z"
        fill="#FFF4E6"
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M-9 1 C-9 -5 -2 -7 4 -5 M-4 5 C1 5 8 3 9 -2" fill="none" stroke="#E2C4A6" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 -2 C9 -5 9 -9 6 -13" fill="none" stroke="#E2C4A6" strokeWidth="2" strokeLinecap="round" />
      <path d="M-10 -3 Q-7 -8 -2 -8" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

function Cherry({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M1 -9 C3 -20 9 -26 16 -28" fill="none" stroke="#5B7F3A" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="0" cy="0" r="10.5" fill="var(--color-bk-cherry)" stroke={INK} strokeWidth="2.5" />
      <path d="M-2 9 A10 10 0 0 0 9 -1 A12 12 0 0 1 -2 9 Z" fill="#8E1F2A" />
      <ellipse cx="-3.5" cy="-4" rx="3.2" ry="2.2" fill="#fff" transform="rotate(-35 -3.5 -4)" />
    </g>
  );
}

const SPRINKLES: [number, number, number, string][] = [
  [150, 170, -25, 'var(--color-bk-honey)'], [176, 186, 40, 'var(--color-bk-pistachio)'],
  [246, 168, 20, 'var(--color-bk-sky)'], [262, 184, -45, '#fff'], [196, 164, 70, '#fff'],
  [232, 190, -15, 'var(--color-bk-honey)'], [136, 182, 55, 'var(--color-bk-sky)'], [286, 174, 10, 'var(--color-bk-pistachio)'],
];

// Little air pockets in the sponge
const CRUMBS: [number, number][] = [
  [124, 266], [168, 280], [214, 262], [252, 286], [296, 270], [140, 306], [190, 316],
  [240, 312], [286, 304], [108, 290], [232, 228], [306, 236],
];

export function HeroCake() {
  return (
    <svg viewBox="0 0 420 380" aria-hidden="true" className="relative w-full max-w-[440px] overflow-visible">
      <defs>
        <radialGradient id="bk-flame-glow">
          <stop offset="0" stopColor="#FFE7A3" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFE7A3" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Stand: soft floor shadow, foot, column and plate */}
      <ellipse cx={CX} cy="368" rx="96" ry="9" fill={INK} opacity="0.12" />
      <ellipse cx={CX} cy="360" rx="62" ry="11" fill="#E9DDD3" stroke={INK} strokeWidth="3" />
      <path d="M190 330 C192 344 182 352 176 358 L244 358 C238 352 228 344 230 330 Z" fill="#FFFDFB" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M220 334 C220 346 228 352 234 356 L244 357 C238 351 229 344 230 333 Z" fill="#E9DDD3" />
      <ellipse cx={CX} cy="318" rx="176" ry="24" fill="#E9DDD3" stroke={INK} strokeWidth="3" />
      <ellipse cx={CX} cy="312" rx="174" ry="21" fill="#FFFDFB" stroke={INK} strokeWidth="3" />
      <path d="M62 306 Q100 296 150 294" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
      <ellipse cx={CX} cy={BASE + 6} rx={RX + 6} ry={RY - 2} fill={INK} opacity="0.12" />

      {/* Sponge, with curved cream layers and a shaded side */}
      <path d={band(TOP, BASE)} fill="#7A3B22" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d={band(TOP + 52, TOP + 64, CX - RX + 1.5, CX + RX - 1.5)} fill="#FCE4C7" />
      <path d={band(TOP + 92, TOP + 104, CX - RX + 1.5, CX + RX - 1.5)} fill="#FCE4C7" />
      <path d={band(TOP + 64, TOP + 67, CX - RX + 1.5, CX + RX - 1.5)} fill="#E7B98C" opacity="0.8" />
      <path d={band(TOP + 104, TOP + 107, CX - RX + 1.5, CX + RX - 1.5)} fill="#E7B98C" opacity="0.8" />
      {CRUMBS.map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2.6" ry="1.8" fill="#5A2614" opacity="0.7" />
      ))}
      <path d={band(TOP + 12, BASE - 2, CX + 52, CX + RX - 1.5)} fill="#4A1E10" opacity="0.35" />
      <path d={band(TOP + 20, BASE - 4, CX - RX + 8, CX - RX + 20)} fill="#A9643F" opacity="0.55" />

      {/* Frosting cap with drips, then the lighter round top */}
      <path d={FROSTING} fill="var(--color-bk-pink)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {DRIPS.filter(([c]) => c > 230).map(([c, len, w]) => (
        <path key={c} d={`M${c + 1} ${r1(rim(c, TOP) + 14)} L${c + 1} ${r1(rim(c, TOP) + 10 + len - w / 2)} A${w / 2 - 1.5} ${w / 2 - 1.5} 0 0 1 ${c - w / 2 + 3} ${r1(rim(c, TOP) + 10 + len - w / 2 + 3)}`} fill="none" stroke="#DD7C95" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      ))}
      {DRIPS.filter(([c]) => c < 200).map(([c, len, w]) => (
        <path key={c} d={`M${c - w / 2 + 4.5} ${r1(rim(c, TOP) + 16)} L${c - w / 2 + 4.5} ${r1(rim(c, TOP) + 6 + len - w / 2)}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      ))}
      <ellipse cx={CX} cy={TOP} rx={RX - 3} ry={RY - 4} fill="#F9C3D0" />
      <path d={`M${CX - 86} ${TOP - 8} Q${CX - 40} ${TOP - 20} ${CX + 6} ${TOP - 19}`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.75" />

      {SPRINKLES.map(([x, y, rot, color]) => (
        <rect key={`${x}-${y}`} x={x - 6} y={y - 2} width="12" height="4" rx="2" fill={color} transform={`rotate(${rot} ${x} ${y})`} />
      ))}
      {BACK_ROSETTES.map((a) => (
        <Rosette key={a} angle={a} />
      ))}

      {/* Candle and flame */}
      <circle cx={CX} cy="98" r="30" fill="url(#bk-flame-glow)" />
      <rect x="203" y="116" width="14" height="62" rx="4" fill="var(--color-bk-sugar)" stroke={INK} strokeWidth="2.5" />
      <path d="M204 128 L216 121 L216 127 L204 134 Z M204 146 L216 139 L216 145 L204 152 Z M204 164 L216 157 L216 163 L204 170 Z" fill="var(--color-bk-pink)" />
      <rect x="211" y="118" width="4.5" height="58" rx="2" fill="#E2C9A6" opacity="0.6" />
      <path d="M210 116 L210 108" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <path className="bk-flame" d="M210 78 C224 94 222 108 210 110 C198 108 196 94 210 78 Z" fill="#F59E2B" stroke={INK} strokeWidth="2" />
      <path d="M210 90 C217 99 216 106 210 107 C204 106 203 99 210 90 Z" fill="#FFD66B" />

      {FRONT_ROSETTES.map((a) => (
        <Rosette key={a} angle={a} />
      ))}
      <Cherry x={150} y={186} />
      <Cherry x={268} y={186} />
    </svg>
  );
}

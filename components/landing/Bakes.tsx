/**
 * Small drawn bakes in the landing page's style: chocolate outlines on the silhouette, flat cel
 * shading (a darker tone on the shadow side, a white shine on the lit side) and a soft ground
 * shadow. No faces: only the cupcake mascots and the order-page cake smile (see DESIGN.md).
 * All are decorative and hidden from screen readers.
 */
const INK = 'var(--color-bk-ink)';
const W = 3;

type BakeProps = { className?: string; ground?: boolean };

function Ground({ cy = 92, rx = 32 }: { cy?: number; rx?: number }) {
  return <ellipse cx="50" cy={cy} rx={rx} ry="4.5" fill={INK} opacity="0.14" />;
}

/** A ring doughnut with pink icing, drips and sprinkles. */
export function Donut({ className = '', ground = true }: BakeProps) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`overflow-visible ${className}`}>
      {ground && <Ground />}
      <ellipse cx="50" cy="58" rx="42" ry="28" fill="var(--color-bk-crust)" stroke={INK} strokeWidth={W} />
      <path d="M80 44 Q94 58 84 72 Q70 86 50 86 Q72 80 80 64 Z" fill="#C98F4A" />
      <path
        d="M12 52 C10 36 30 26 50 26 C72 26 90 36 88 52 C88 58 84 60 82 58 C80 66 74 66 73 60 C70 66 62 66 62 60 C56 66 46 66 44 60 C40 68 32 66 32 60 C26 64 20 62 20 58 C16 62 12 58 12 52 Z"
        fill="var(--color-bk-pink)"
        stroke={INK}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <path d="M70 32 Q86 40 84 52 Q78 46 70 32 Z" fill="#DD7C95" />
      <ellipse cx="50" cy="46" rx="12" ry="6.5" fill="#C98F4A" stroke={INK} strokeWidth={W} />
      <path d="M22 42 Q30 32 44 30" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
      <rect x="28" y="48" width="9" height="3.5" rx="1.75" fill="var(--color-bk-honey)" transform="rotate(-25 32 50)" />
      <rect
        x="64"
        y="50"
        width="9"
        height="3.5"
        rx="1.75"
        fill="var(--color-bk-pistachio)"
        transform="rotate(30 68 52)"
      />
      <rect x="56" y="33" width="9" height="3.5" rx="1.75" fill="var(--color-bk-sky)" transform="rotate(70 60 35)" />
      <rect x="36" y="36" width="8" height="3.5" rx="1.75" fill="#fff" transform="rotate(10 40 38)" />
      <rect
        x="74"
        y="42"
        width="8"
        height="3.5"
        rx="1.75"
        fill="var(--color-bk-cherry)"
        transform="rotate(-50 78 44)"
      />
    </svg>
  );
}

/** A pistachio macaron: two domed shells, ruffled feet and a cream filling. */
export function Macaron({
  className = '',
  ground = true,
  shell = 'var(--color-bk-pistachio)',
  shade = '#5FA58A',
}: BakeProps & { shell?: string; shade?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`overflow-visible ${className}`}>
      {ground && <Ground cy={90} rx={30} />}
      <path
        d="M14 66 L86 66 Q86 86 50 86 Q14 86 14 66 Z"
        fill={shell}
        stroke={INK}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <path d="M66 68 L84 68 Q82 80 64 84 Q72 76 66 68 Z" fill={shade} />
      <rect x="16" y="54" width="68" height="13" rx="6" fill="#FFF3D6" stroke={INK} strokeWidth={W} />
      <path d="M14 52 Q14 22 50 22 Q86 22 86 52 Z" fill={shell} stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <path d="M68 28 Q84 36 84 50 L70 50 Q72 38 68 28 Z" fill={shade} />
      <path
        d="M14 52 L86 52 L84 57 Q78 54 74 57 Q68 54 62 57 Q56 54 50 57 Q44 54 38 57 Q32 54 26 57 Q20 54 16 57 Z"
        fill={shade}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M26 40 Q30 30 42 28" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/** A golden croissant: five plump rolled segments, the middle one biggest, the tips curling down. */
export function Croissant({ className = '', ground = true }: BakeProps) {
  const seg = (cx: number, cy: number, rx: number, ry: number, rot: number) => (
    <g key={cx} transform={`rotate(${rot} ${cx} ${cy})`}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="var(--color-bk-crust)" stroke={INK} strokeWidth={W} />
      <path
        d={`M${cx + rx * 0.2} ${cy - ry * 0.95} A${rx} ${ry} 0 0 1 ${cx + rx * 0.2} ${cy + ry * 0.95} A${rx * 0.75} ${ry} 0 0 0 ${cx + rx * 0.2} ${cy - ry * 0.95} Z`}
        fill="#C98F4A"
      />
      <path
        d={`M${cx - rx * 0.55} ${cy - ry * 0.35} Q${cx - rx * 0.4} ${cy - ry * 0.75} ${cx - rx * 0.05} ${cy - ry * 0.8}`}
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.75"
      />
    </g>
  );
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`overflow-visible ${className}`}>
      {ground && <Ground cy={86} rx={42} />}
      {seg(14, 70, 8, 11, 40)}
      {seg(86, 70, 8, 11, -40)}
      {seg(29, 60, 12, 17, 25)}
      {seg(71, 60, 12, 17, -25)}
      {seg(50, 54, 15, 22, 0)}
    </svg>
  );
}

/** A chocolate-chip cookie with a bite-free round edge. */
export function Cookie({ className = '', ground = true }: BakeProps) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`overflow-visible ${className}`}>
      {ground && <Ground cy={90} rx={30} />}
      <circle cx="50" cy="50" r="38" fill="#D9A15C" stroke={INK} strokeWidth={W} />
      <path d="M74.4 20.9 A38 38 0 0 1 37 85.7 A46 46 0 0 0 74.4 20.9 Z" fill="#B97E3C" />
      <path d="M26 34 Q32 22 46 18" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
      {[
        [36, 40, 6],
        [58, 32, 5],
        [64, 56, 6.5],
        [40, 64, 5.5],
        [52, 50, 4],
        [28, 54, 3.5],
        [70, 40, 3.5],
      ].map(([cx, cy, r]) => (
        <path
          key={`${cx}-${cy}`}
          d={`M${cx - r} ${cy} Q${cx - r} ${cy - r} ${cx} ${cy - r} Q${cx + r} ${cy - r} ${cx + r} ${cy} Q${cx + r * 0.6} ${cy + r} ${cx} ${cy + r * 0.8} Q${cx - r * 0.8} ${cy + r} ${cx - r} ${cy} Z`}
          fill="#4A1E10"
        />
      ))}
    </svg>
  );
}

/** A slice of layer cake: pink frosting on top, sponge and cream layers on the side, a cherry. */
export function CakeWedge({ className = '', ground = true }: BakeProps) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`overflow-visible ${className}`}>
      {ground && <Ground cy={90} rx={40} />}
      <path d="M8 58 L92 50 L92 84 L8 88 Z" fill="#7A3B22" stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <path d="M8 69 L92 63 L92 70 L8 76 Z" fill="#FCE4C7" />
      <path d="M70 52 L92 50 L92 84 L70 85 Z" fill="#4A1E10" opacity="0.35" />
      <path d="M8 58 L66 32 L92 50 Z" fill="var(--color-bk-pink)" stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <path
        d="M8 58 L92 50 L92 56 Q84 60 80 55 Q74 62 68 56 Q60 62 54 57 Q46 64 40 58 Q30 64 24 59 Q16 64 8 62 Z"
        fill="var(--color-bk-pink)"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M24 52 L56 38" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
      <path d="M66 32 Q70 20 80 18" fill="none" stroke="#5B7F3A" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="66" cy="34" r="8" fill="var(--color-bk-cherry)" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="63" cy="31" rx="2.4" ry="1.6" fill="#fff" transform="rotate(-35 63 31)" />
    </svg>
  );
}

/** A square fudgy brownie with a crackled top. */
export function Brownie({ className = '', ground = true }: BakeProps) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={`overflow-visible ${className}`}>
      {ground && <Ground cy={88} rx={40} />}
      <path
        d="M10 48 L58 36 L90 48 L90 74 L42 88 L10 74 Z"
        fill="#5A2A18"
        stroke={INK}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <path d="M42 62 L90 48 L90 74 L42 88 Z" fill="#3E1A0E" />
      <path d="M10 48 L58 36 L90 48 L42 62 Z" fill="#7A3B22" stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      <path
        d="M28 48 L40 46 L46 50 M56 44 L66 46 M36 54 L48 52"
        fill="none"
        stroke="#A0573A"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M18 48 Q34 42 48 40" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      <path d="M10 48 L42 62 L42 88" fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

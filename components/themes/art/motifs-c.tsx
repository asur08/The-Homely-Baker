import type { ReactNode } from 'react';

/** Drawings for the orchard, kiln, tea-house and brioche designs (paints as in motifs-a.tsx). */
export const MOTIFS_C: Record<string, ReactNode> = {
  croissant: (
    <>
      <ellipse className="fd" cx="50" cy="86" rx="42" ry="4.5" opacity="0.3" />
      {(
        [
          [14, 70, 8, 11, 40],
          [86, 70, 8, 11, -40],
          [29, 60, 12, 17, 25],
          [71, 60, 12, 17, -25],
          [50, 54, 15, 22, 0],
        ] as const
      ).map(([cx, cy, rx, ry, rot]) => (
        <g key={cx} transform={`rotate(${rot} ${cx} ${cy})`}>
          <ellipse className="al fk" cx={cx} cy={cy} rx={rx} ry={ry} />
          <path className="fd" d={`M${cx + rx * 0.3} ${cy - ry * 0.9} Q${cx + rx * 1.1} ${cy} ${cx + rx * 0.3} ${cy + ry * 0.9} Q${cx + rx * 0.7} ${cy} ${cx + rx * 0.3} ${cy - ry * 0.9} Z`} />
          <path className="sh" d={`M${cx - rx * 0.5} ${cy - ry * 0.3} Q${cx - rx * 0.4} ${cy - ry * 0.7} ${cx} ${cy - ry * 0.8}`} />
        </g>
      ))}
    </>
  ),
  fig: (
    <>
      <path className="al fa" d="M50 10 Q56 20 62 26 Q88 40 86 66 Q82 92 50 92 Q18 92 14 66 Q12 40 38 26 Q44 20 50 10 Z" />
      <path className="al fp" d="M50 30 Q74 40 74 64 Q72 82 50 82 Q28 82 26 64 Q26 40 50 30 Z" />
      <path className="al fb" d="M50 44 Q62 52 60 64 Q58 72 50 72 Q42 72 40 64 Q38 52 50 44 Z" />
      {[
        [46, 54],
        [54, 56],
        [48, 64],
        [56, 66],
        [44, 62],
        [52, 50],
      ].map(([x, y], i) => (
        <ellipse key={i} className="fa" cx={x} cy={y} rx="1.4" ry="2.2" />
      ))}
      <path className="al fg" d="M50 10 Q46 4 40 4" />
    </>
  ),
  tart: (
    <>
      <ellipse className="fd" cx="50" cy="86" rx="42" ry="5" opacity="0.3" />
      <path className="al fk" d="M8 56 H92 L86 80 Q50 88 14 80 Z" />
      <path className="ht" d="M18 62 V76 M28 62 V80 M38 62 V82 M50 62 V82 M62 62 V82 M72 62 V80 M82 62 V76" />
      <ellipse className="al fb" cx="50" cy="56" rx="42" ry="10" />
      <circle className="al fa" cx="30" cy="52" r="6" />
      <circle className="al fa" cx="50" cy="48" r="7" />
      <circle className="al fa" cx="70" cy="52" r="6" />
      <circle className="al fp" cx="40" cy="58" r="5" />
      <circle className="al fp" cx="60" cy="58" r="5" />
      <path className="al fg" d="M50 41 Q56 34 62 38 Q56 42 50 41 Z" />
      <path className="sh" d="M26 49 Q28 46 32 46" />
    </>
  ),
  sun: (
    <>
      <g className="am-spin">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} className="al fk" d="M50 4 L56 18 L44 18 Z" transform={`rotate(${i * 30} 50 50)`} />
        ))}
      </g>
      <circle className="al fa" cx="50" cy="50" r="26" />
      <circle className="fd" cx="58" cy="56" r="18" opacity="0.6" />
      <circle className="al fb" cx="50" cy="50" r="15" />
      <path className="sh" d="M34 42 Q38 32 48 30" />
    </>
  ),
  pot: (
    <>
      <ellipse className="fd" cx="50" cy="92" rx="30" ry="4" opacity="0.3" />
      <path className="al fa" d="M34 14 H66 V22 Q62 26 64 30 Q88 42 86 64 Q84 88 50 90 Q16 88 14 64 Q12 42 36 30 Q38 26 34 22 Z" />
      <path className="fd" d="M66 34 Q86 46 84 66 Q80 84 60 88 Q78 66 66 34 Z" />
      <path className="al fb" d="M18 56 Q50 64 82 56 Q83 62 82 66 Q50 74 18 66 Q17 62 18 56 Z" />
      <path className="al" d="M30 60 L34 66 L38 60 L42 66 L46 60 L50 66 L54 60 L58 66 L62 60 L66 66 L70 60" />
      <path className="sh" d="M24 46 Q28 38 36 36" />
    </>
  ),
  matchaBowl: (
    <>
      <ellipse className="fd" cx="50" cy="90" rx="36" ry="5" opacity="0.3" />
      <path className="al fc" d="M8 46 H92 Q92 86 50 86 Q8 86 8 46 Z" />
      <path className="al fd" d="M36 84 H64 L62 90 H38 Z" />
      <ellipse className="al fg" cx="50" cy="46" rx="42" ry="9" />
      <path className="fc" d="M36 46 Q50 38 64 46 Q50 52 36 46 Z" opacity="0.7" />
      <path className="ht" d="M18 58 Q22 74 34 80" />
      <g className="am-whisk">
        <path className="al fk" d="M70 4 L78 6 L74 22 L66 20 Z" />
        <path className="al fb" d="M66 20 L74 22 Q78 36 68 42 Q58 38 66 20 Z" />
        <path className="al" d="M66 26 Q66 34 66 40 M70 25 Q70 34 70 41" />
      </g>
      <path className="sh" d="M14 52 Q16 64 24 72" />
    </>
  ),
  blossom: (
    <>
      <g className="am-spin-slow">
        {Array.from({ length: 5 }, (_, i) => (
          <path
            key={i}
            className="al fp"
            d="M50 50 Q34 34 40 18 Q46 10 50 18 Q54 10 60 18 Q66 34 50 50 Z"
            transform={`rotate(${i * 72} 50 50)`}
          />
        ))}
        <circle className="al fa" cx="50" cy="50" r="7" />
        {Array.from({ length: 5 }, (_, i) => (
          <circle key={i} className="fa" cx="50" cy="36" r="2" transform={`rotate(${i * 72 + 36} 50 50)`} />
        ))}
      </g>
    </>
  ),
  dango: (
    <>
      <path className="al fk" d="M48 98 L56 4" />
      <circle className="al fa" cx="54" cy="24" r="14" />
      <circle className="al fc" cx="52" cy="50" r="14" />
      <circle className="al fg" cx="50" cy="76" r="14" />
      <path className="sh" d="M46 18 Q48 12 54 12 M44 44 Q46 38 52 38 M42 70 Q44 64 50 64" />
    </>
  ),
  butterPat: (
    <>
      <ellipse className="al fc" cx="50" cy="76" rx="44" ry="14" />
      <path className="al fb" d="M22 46 L60 34 L82 46 L82 62 Q70 74 62 66 Q58 78 50 70 Q40 76 22 64 Z" />
      <path className="al fb" d="M22 46 L44 56 L82 46" />
      <path className="al" d="M44 56 V72" />
      <path className="fd" d="M44 56 L82 46 L82 62 Q70 74 62 66 Q58 78 50 70 L44 72 Z" opacity="0.45" />
      <path className="sh" d="M30 48 L54 40" />
    </>
  ),
  donut: (
    <>
      <ellipse className="fd" cx="50" cy="92" rx="34" ry="4.5" opacity="0.3" />
      <ellipse className="al fk" cx="50" cy="58" rx="42" ry="28" />
      <path className="al fp" d="M12 52 C10 36 30 26 50 26 C72 26 90 36 88 52 C88 58 84 60 82 58 C80 66 74 66 73 60 C70 66 62 66 62 60 C56 66 46 66 44 60 C40 68 32 66 32 60 C26 64 20 62 20 58 C16 62 12 58 12 52 Z" />
      <ellipse className="al fk" cx="50" cy="46" rx="12" ry="6.5" />
      <path className="sh" d="M22 42 Q30 32 44 30" />
      {(
        [
          [32, 50, -25, 'fa'],
          [68, 52, 30, 'fg'],
          [60, 35, 70, 'fb'],
          [40, 38, 10, 'fa'],
          [78, 44, -50, 'fc'],
        ] as const
      ).map(([x, y, r, c], i) => (
        <rect key={i} className={c} x={x - 4.5} y={y - 1.75} width="9" height="3.5" rx="1.75" transform={`rotate(${r} ${x} ${y})`} />
      ))}
    </>
  ),
  brioche: (
    <>
      <ellipse className="fd" cx="50" cy="90" rx="38" ry="4.5" opacity="0.3" />
      <path className="al fc" d="M14 58 L22 88 H78 L86 58 Z" />
      <path className="ht" d="M24 64 L28 86 M36 62 L38 88 M50 62 V88 M64 62 L62 88 M76 64 L72 86" />
      <path className="al fk" d="M12 60 Q10 36 32 36 Q50 32 68 36 Q90 36 88 60 Q50 68 12 60 Z" />
      <circle className="al fk" cx="50" cy="26" r="13" />
      <path className="fd" d="M70 38 Q88 42 86 58 Q78 60 70 60 Q78 48 70 38 Z" />
      <path className="sh" d="M20 48 Q24 40 34 40 M42 20 Q46 15 52 15" />
    </>
  ),
};

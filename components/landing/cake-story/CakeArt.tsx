import type { CSSProperties, ReactNode } from 'react';

/**
 * The hero cake story's drawing: every stage of one chocolate truffle cake (bowl, tin, oven, stand,
 * ganache jug, toppings, box) in the landing page's cel-shaded style (see `Bakes.tsx` and DESIGN.md
 * "Drawings": chocolate outline on silhouettes, flat shading, a white shine, no faces).
 *
 * Each moving piece is a `<g data-part>`, listed back to front. Smaller pieces the story moves on
 * their own carry `data-bit`. Drawn as the finished still: the cake on its stand inside a window box,
 * with the earlier stages hidden (`opacity="0"`). `CakeStory` rewinds and plays it with the scroll.
 */

const INK = 'var(--color-bk-ink)';
const W = 3;
const BATTER = '#6B3A26';
const SPONGE = '#8C5133';
const SPONGE_SHADE = '#6A3820';
const GANACHE = '#3A1A10';
const KRAFT = '#E9B872';
const KRAFT_SHADE = '#C99A55';

/** A part the story moves. `origin` is where it turns or grows from, inside its own box. */
function Part({
  name,
  hidden = false,
  origin = '50% 50%',
  children,
}: {
  name: string;
  hidden?: boolean;
  origin?: string;
  children: ReactNode;
}) {
  const style: CSSProperties = { transformBox: 'fill-box', transformOrigin: origin };
  return (
    <g data-part={name} opacity={hidden ? 0 : undefined} style={style}>
      {children}
    </g>
  );
}

function Bit({
  name,
  origin = '50% 50%',
  children,
  hidden = false,
}: {
  name: string;
  origin?: string;
  children: ReactNode;
  hidden?: boolean;
}) {
  return (
    <g data-bit={name} opacity={hidden ? 0 : undefined} style={{ transformBox: 'fill-box', transformOrigin: origin }}>
      {children}
    </g>
  );
}

/** Ganache drips hanging off the front rim: [x, length]. Rim heights follow the cake's top ellipse. */
const DRIPS: [number, number][] = [
  [120, 26],
  [146, 18],
  [172, 32],
  [200, 22],
  [228, 30],
  [254, 16],
  [280, 24],
];
const rimY = (x: number) => 230 + 23 * Math.sqrt(Math.max(0, 1 - ((x - 200) / 92) ** 2));

function Strawberry({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g data-bit="topping" transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path
        d="M0 -10 C8 -10 12 -2 8 6 C5 12 0 14 0 14 C0 14 -5 12 -8 6 C-12 -2 -8 -10 0 -10 Z"
        fill="#E0414F"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M4 -8 C9 -4 9 4 5 10 C8 2 7 -4 4 -8 Z" fill="#B42A3A" />
      <circle cx="-3" cy="-1" r="1.1" fill="#FFE9A8" />
      <circle cx="3" cy="3" r="1.1" fill="#FFE9A8" />
      <circle cx="-2" cy="6" r="1.1" fill="#FFE9A8" />
      <path
        d="M-7 -10 L-2 -16 L0 -11 L3 -16 L7 -10 L0 -8 Z"
        fill="#5B9A4A"
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </g>
  );
}

function Curl({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g data-bit="topping" transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x="-12" y="-4.5" width="24" height="9" rx="4.5" fill="#5E311D" stroke={INK} strokeWidth="2.2" />
      <path d="M-7 -1 Q0 2 7 -1" fill="none" stroke="#8C5133" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

function Rod({ x, y, turn, color }: { x: number; y: number; turn: number; color: string }) {
  return (
    <rect
      x={x - 4.5}
      y={y - 1.75}
      width="9"
      height="3.5"
      rx="1.75"
      fill={color}
      transform={`rotate(${turn} ${x} ${y})`}
    />
  );
}

export function CakeArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 420" aria-hidden="true" className={`overflow-visible ${className}`}>
      {/* Soft shadow on the counter, under whatever stands there. */}
      <ellipse cx="200" cy="364" rx="128" ry="9" fill={INK} opacity="0.12" />

      {/* Round cake tin with batter, and the dome the sponge rises into in the oven. */}
      <Part name="tin" hidden>
        <path
          d="M122 286 L122 320 A78 15 0 0 0 278 320 L278 286 Z"
          fill="#C3CBD4"
          stroke={INK}
          strokeWidth={W}
          strokeLinejoin="round"
        />
        <path d="M252 287 L276 287 L276 320 A78 15 0 0 1 252 332 Z" fill="#9AA5B1" />
        <path d="M134 296 L134 318" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
        <ellipse cx="200" cy="286" rx="78" ry="15" fill="#9AA5B1" stroke={INK} strokeWidth={W} />
        <Bit name="tin-batter" origin="50% 100%">
          <ellipse cx="200" cy="289" rx="70" ry="11" fill={BATTER} />
        </Bit>
        <Bit name="tin-dome" origin="50% 100%" hidden>
          <path
            d="M131 289 Q140 258 200 254 Q260 258 269 289 Q200 300 131 289 Z"
            fill={SPONGE}
            stroke={INK}
            strokeWidth="2.5"
          />
          <path d="M226 260 Q258 266 262 286 Q244 278 226 260 Z" fill={SPONGE_SHADE} />
          <path
            d="M150 276 Q160 264 182 261"
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.5"
          />
        </Bit>
      </Part>

      {/* A little retro oven. Its window is see-through, so the tin shows inside when it slides in. */}
      <Part name="oven" hidden>
        <rect x="110" y="334" width="22" height="16" rx="4" fill={INK} />
        <rect x="268" y="334" width="22" height="16" rx="4" fill={INK} />
        <path
          fillRule="evenodd"
          d="M114 136 H286 Q310 136 310 160 V316 Q310 340 286 340 H114 Q90 340 90 316 V160 Q90 136 114 136 Z M134 200 H266 Q284 200 284 218 V292 Q284 310 266 310 H134 Q116 310 116 292 V218 Q116 200 134 200 Z"
          fill="var(--color-bk-pistachio)"
          stroke={INK}
          strokeWidth={W}
        />
        <path d="M290 137 Q309 140 309 160 V316 Q309 336 290 339 Z" fill="#6FA58F" />
        <path d="M92 180 H308" stroke={INK} strokeWidth={W} />
        <rect x="116" y="200" width="168" height="110" rx="18" fill={INK} opacity="0.32" />
        <path
          d="M132 214 L150 206 M130 230 L170 212"
          stroke="#fff"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.35"
        />
        <rect x="116" y="200" width="168" height="110" rx="18" fill="none" stroke={INK} strokeWidth={W} />
        <circle cx="124" cy="158" r="10" fill="var(--color-bk-sugar)" stroke={INK} strokeWidth="2.5" />
        <path d="M124 158 L130 152" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="158" cy="158" r="10" fill="var(--color-bk-sugar)" stroke={INK} strokeWidth="2.5" />
        <path d="M158 158 L152 151" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <rect x="226" y="147" width="62" height="24" rx="7" fill={INK} />
        <text
          x="257"
          y="164.5"
          textAnchor="middle"
          fontSize="14"
          fontWeight="800"
          fill="var(--color-bk-honey)"
          style={{ fontFamily: 'var(--font-landing-sans), ui-rounded, sans-serif' }}
        >
          180°
        </text>
        <rect
          x="132"
          y="186"
          width="136"
          height="8"
          rx="4"
          fill="var(--color-bk-sugar)"
          stroke={INK}
          strokeWidth="2.5"
        />
      </Part>

      {/* The oven at work: a warm glow in the window, heat waves, and a "ding!" when it's done. */}
      <Part name="oven-glow" hidden>
        <rect x="118" y="202" width="164" height="106" rx="16" fill="#F9A54B" opacity="0.55" />
        <path
          d="M160 226 q6 -8 0 -16 q-6 -8 0 -16 M200 222 q6 -8 0 -16 q-6 -8 0 -16 M240 226 q6 -8 0 -16 q-6 -8 0 -16"
          fill="none"
          stroke="#FFF3D6"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.8"
          transform="translate(0 6)"
        />
        <Bit name="ding" origin="50% 100%">
          <text
            x="318"
            y="128"
            textAnchor="middle"
            fontSize="28"
            fill="var(--color-bk-terra)"
            transform="rotate(12 318 128)"
            style={{ fontFamily: 'var(--font-landing-hand), cursive', fontWeight: 700 }}
          >
            ding!
          </text>
          <path
            d="M296 136 L286 146 M338 134 L348 142 M318 98 L318 86"
            stroke="var(--color-bk-terra)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </Bit>
      </Part>

      {/* Batter pouring from the tipped bowl into the tin. Grows down from the bowl's lip. */}
      <Part name="batter-stream" hidden origin="50% 0%">
        <path d="M232 194 C220 228 208 260 204 292" fill="none" stroke={INK} strokeWidth="19" strokeLinecap="round" />
        <path
          d="M232 194 C220 228 208 260 204 292"
          fill="none"
          stroke={BATTER}
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M228 206 C222 226 216 244 212 262"
          fill="none"
          stroke="#8C5133"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </Part>

      {/* Mixing bowl full of chocolate batter, with puffs of flour. */}
      <Part name="bowl" hidden>
        <ellipse cx="200" cy="326" rx="50" ry="8" fill="#7C99D1" stroke={INK} strokeWidth={W} />
        <path
          d="M92 214 Q96 322 200 324 Q304 322 308 214 Z"
          fill="var(--color-bk-sky)"
          stroke={INK}
          strokeWidth={W}
          strokeLinejoin="round"
        />
        <path d="M252 222 L306 220 Q300 318 200 323 Q284 296 252 222 Z" fill="#7C99D1" />
        <path
          d="M114 236 Q120 280 148 302"
          fill="none"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.6"
        />
        <ellipse cx="200" cy="214" rx="108" ry="22" fill="#BFD0F0" stroke={INK} strokeWidth={W} />
        <ellipse cx="200" cy="218" rx="94" ry="15" fill={BATTER} />
        <path
          d="M148 218 Q176 208 204 216 Q228 224 250 214"
          fill="none"
          stroke="#8C5133"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <Bit name="flour">
          <circle cx="146" cy="196" r="8" fill="#fff" opacity="0.9" />
          <circle cx="160" cy="184" r="6" fill="#fff" opacity="0.85" />
          <circle cx="134" cy="182" r="5" fill="#fff" opacity="0.8" />
        </Bit>
      </Part>

      {/* Balloon whisk, stirring in the bowl while the page waits. */}
      <Part name="whisk" hidden origin="30% 85%">
        <Bit name="stir" origin="30% 90%">
          <path d="M266 92 L228 186" stroke={INK} strokeWidth="16" strokeLinecap="round" />
          <path d="M266 92 L228 186" stroke="var(--color-bk-honey)" strokeWidth="10" strokeLinecap="round" />
          <path d="M262 102 L252 126" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
          <g fill="none" stroke="#8E99A6" strokeWidth="3">
            <ellipse cx="220" cy="206" rx="15" ry="28" transform="rotate(22 220 206)" />
            <ellipse cx="220" cy="206" rx="9" ry="28" transform="rotate(22 220 206)" />
            <ellipse cx="220" cy="206" rx="3" ry="28" transform="rotate(22 220 206)" />
          </g>
        </Bit>
      </Part>

      {/* Cake stand: a pink plate on a short foot. */}
      <Part name="stand" origin="50% 100%">
        <path
          d="M178 316 L166 346 L234 346 L222 316 Z"
          fill="#DD7C95"
          stroke={INK}
          strokeWidth={W}
          strokeLinejoin="round"
        />
        <ellipse cx="200" cy="348" rx="46" ry="9" fill="var(--color-bk-pink)" stroke={INK} strokeWidth={W} />
        <path
          d="M84 296 L84 304 A116 20 0 0 0 316 304 L316 296 Z"
          fill="#DD7C95"
          stroke={INK}
          strokeWidth={W}
          strokeLinejoin="round"
        />
        <ellipse cx="200" cy="296" rx="116" ry="20" fill="var(--color-bk-pink)" stroke={INK} strokeWidth={W} />
        <path
          d="M104 298 Q120 306 150 309"
          fill="none"
          stroke="#fff"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.7"
        />
      </Part>

      {/* The baked chocolate sponge, with a cream layer through the middle. */}
      <Part name="sponge" origin="50% 100%">
        <path
          d="M110 232 L110 292 A90 22 0 0 0 290 292 L290 232 A90 22 0 0 1 110 232 Z"
          fill={SPONGE}
          stroke={INK}
          strokeWidth={W}
          strokeLinejoin="round"
        />
        <path d="M258 248 L288 236 L288 292 A90 22 0 0 1 258 310 Z" fill={SPONGE_SHADE} />
        <path d="M111 264 A90 22 0 0 0 289 264" fill="none" stroke="var(--color-bk-sugar)" strokeWidth="6" />
        <path d="M120 250 L120 284" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
        <ellipse cx="200" cy="232" rx="90" ry="22" fill="#9A5C3B" stroke={INK} strokeWidth={W} />
      </Part>

      {/* Glossy ganache on top, and the stream it pours in from the jug. */}
      <Part name="ganache">
        <Bit name="ganache-stream" origin="50% 0%" hidden>
          <path d="M238 140 C230 168 212 196 204 224" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" />
          <path
            d="M238 140 C230 168 212 196 204 224"
            fill="none"
            stroke={GANACHE}
            strokeWidth="9"
            strokeLinecap="round"
          />
        </Bit>
        <Bit name="ganache-top">
          <ellipse cx="200" cy="230" rx="93" ry="23.5" fill={GANACHE} stroke={INK} strokeWidth={W} />
          <path
            d="M136 222 Q160 212 196 212"
            fill="none"
            stroke="#fff"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.45"
          />
          <path
            d="M226 240 Q252 238 270 230"
            fill="none"
            stroke="#6B3A26"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.8"
          />
        </Bit>
      </Part>

      {/* Ganache dripping down the sides. They grow down from the rim. */}
      <Part name="drips" origin="50% 0%">
        <path d="M108 230 A92 23 0 0 0 292 230 L292 237 A92 23 0 0 1 108 237 Z" fill={GANACHE} />
        {DRIPS.map(([x, len]) => {
          const y = rimY(x) + 4;
          const d = `M${x - 7} ${y} Q${x - 8} ${y + len} ${x} ${y + len + 5} Q${x + 8} ${y + len} ${x + 7} ${y}`;
          return <path key={x} d={d} fill={GANACHE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />;
        })}
        <path
          d="M108 236 A92 23 0 0 0 120 244 M280 244 A92 23 0 0 0 292 236"
          fill="none"
          stroke={INK}
          strokeWidth="2.5"
        />
      </Part>

      {/* Strawberries, chocolate curls, a cherry and sprinkles. Each `data-bit="topping"` drops on its own. */}
      <Part name="toppings">
        <Curl x={132} y={232} turn={18} />
        <Curl x={268} y={232} turn={-18} />
        <Strawberry x={154} y={222} turn={-20} />
        <Strawberry x={246} y={222} turn={18} />
        <Curl x={200} y={246} turn={4} />
        <Strawberry x={174} y={240} turn={-8} />
        <Strawberry x={226} y={240} turn={10} />
        <g data-bit="topping">
          <Rod x={186} y={222} turn={-30} color="var(--color-bk-honey)" />
          <Rod x={214} y={226} turn={40} color="var(--color-bk-pistachio)" />
          <Rod x={150} y={240} turn={70} color="var(--color-bk-sky)" />
          <Rod x={252} y={242} turn={-60} color="var(--color-bk-sugar)" />
          <Rod x={200} y={232} turn={12} color="var(--color-bk-pink)" />
        </g>
        <g data-bit="topping">
          <path d="M200 208 Q203 196 212 191" fill="none" stroke="#5B7F3A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="200" cy="215" r="9" fill="var(--color-bk-cherry)" stroke={INK} strokeWidth="2.5" />
          <path d="M194 221 A8 8 0 0 0 208 214 A10 10 0 0 1 194 221 Z" fill="#8E1F2A" />
          <ellipse cx="197" cy="212" rx="2.4" ry="1.6" fill="#fff" transform="rotate(-35 197 212)" />
        </g>
      </Part>

      {/* "Happy Birthday Ammu" topper on two sticks. */}
      <Part name="topper" origin="50% 100%">
        <path d="M176 186 L178 214 M224 186 L222 214" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <rect
          x="126"
          y="148"
          width="148"
          height="42"
          rx="12"
          fill="var(--color-bk-honey)"
          stroke={INK}
          strokeWidth={W}
        />
        <path d="M262 152 L270 152 L270 186 L262 186 Z" fill="#E3B95E" />
        <text
          x="198"
          y="166"
          textAnchor="middle"
          fontSize="16"
          fill={INK}
          style={{ fontFamily: 'var(--font-landing-hand), cursive', fontWeight: 700 }}
        >
          Happy Birthday
        </text>
        <text
          x="198"
          y="184"
          textAnchor="middle"
          fontSize="16"
          fill="var(--color-bk-terra-deep)"
          style={{ fontFamily: 'var(--font-landing-hand), cursive', fontWeight: 700 }}
        >
          Ammu
        </text>
      </Part>

      {/* Ganache jug that tips to pour. */}
      <Part name="jug" hidden>
        <path
          d="M326 108 Q348 112 344 134 Q340 152 322 150"
          fill="none"
          stroke={INK}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M326 108 Q348 112 344 134 Q340 152 322 150"
          fill="none"
          stroke="var(--color-bk-sugar)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M272 96 L256 89 L270 110 Z"
          fill="var(--color-bk-sugar)"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M272 96 H326 L320 168 Q299 178 278 168 Z"
          fill="var(--color-bk-sugar)"
          stroke={INK}
          strokeWidth={W}
          strokeLinejoin="round"
        />
        <path d="M273 118 H325 L323.5 138 H274.5 Z" fill="var(--color-bk-pink)" />
        <path d="M306 100 L324 100 L318 168 Q312 172 304 173 Z" fill="#EBD9B4" opacity="0.8" />
        <ellipse cx="299" cy="97" rx="26" ry="6" fill={GANACHE} stroke={INK} strokeWidth="2.5" />
      </Part>

      {/* Bakery box with a clear window, so the cake still shows once it's packed. */}
      <Part name="box" origin="50% 100%">
        <path
          fillRule="evenodd"
          d="M80 118 H320 Q330 118 330 128 V354 Q330 364 320 364 H80 Q70 364 70 354 V128 Q70 118 80 118 Z M116 140 H284 Q302 140 302 158 V316 Q302 334 284 334 H116 Q98 334 98 316 V158 Q98 140 116 140 Z"
          fill={KRAFT}
          stroke={INK}
          strokeWidth={W}
        />
        <path d="M310 120 Q328 120 328 130 V354 Q328 362 318 362 H310 Z" fill={KRAFT_SHADE} />
        <rect x="98" y="140" width="204" height="194" rx="18" fill="#fff" opacity="0.14" />
        <path
          d="M112 318 L164 156 M130 322 L170 200"
          stroke="#fff"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.4"
        />
        <rect x="98" y="140" width="204" height="194" rx="18" fill="none" stroke={INK} strokeWidth="2" />
        <rect x="60" y="102" width="280" height="24" rx="10" fill="#DDA866" stroke={INK} strokeWidth={W} />
        <g transform="translate(108 346)">
          <rect
            x="-4"
            y="-9"
            width="70"
            height="18"
            rx="9"
            fill="var(--color-bk-rose-tint)"
            stroke={INK}
            strokeWidth="2"
          />
          <text
            x="31"
            y="4.5"
            textAnchor="middle"
            fontSize="11"
            fill="var(--color-bk-rose-ink)"
            style={{ fontFamily: 'var(--font-landing-sans), ui-rounded, sans-serif', fontWeight: 800 }}
          >
            for Ammu
          </text>
        </g>
      </Part>

      {/* A red ribbon and bow on the box lid. */}
      <Part name="ribbon" origin="50% 100%">
        <rect x="188" y="102" width="24" height="38" fill="var(--color-bk-cherry)" stroke={INK} strokeWidth="2.5" />
        <rect x="188" y="334" width="24" height="30" fill="var(--color-bk-cherry)" stroke={INK} strokeWidth="2.5" />
        <path
          d="M197 104 L184 130 L192 127 L196 134 Z M203 104 L216 130 L208 127 L204 134 Z"
          fill="var(--color-bk-cherry)"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M200 100 C180 74 156 84 168 100 C174 108 190 104 200 100 Z"
          fill="var(--color-bk-cherry)"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M200 100 C220 74 244 84 232 100 C226 108 210 104 200 100 Z"
          fill="var(--color-bk-cherry)"
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M176 92 Q182 86 190 90"
          fill="none"
          stroke="#fff"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.6"
        />
        <circle cx="200" cy="100" r="7" fill="#8E1F2A" stroke={INK} strokeWidth="2.5" />
      </Part>

      {/* A burst of sprinkles once the box is tied. */}
      <Part name="burst" hidden>
        {[
          ['var(--color-bk-honey)', 0],
          ['var(--color-bk-pink)', 30],
          ['var(--color-bk-pistachio)', 60],
          ['var(--color-bk-sky)', 120],
          ['var(--color-bk-cherry)', 150],
          ['var(--color-bk-honey)', 180],
          ['var(--color-bk-pink)', 210],
          ['var(--color-bk-pistachio)', 330],
          ['var(--color-bk-sky)', 300],
          ['var(--color-bk-cherry)', 240],
        ].map(([color, deg], i) => {
          const a = ((Number(deg) - 90) * Math.PI) / 180;
          const r = i % 2 ? 92 : 78;
          const x = 200 + Math.cos(a) * r * 1.5;
          const y = 104 + Math.sin(a) * r * 0.7;
          return <Rod key={i} x={Math.round(x)} y={Math.round(y)} turn={Number(deg) + 90} color={String(color)} />;
        })}
      </Part>
    </svg>
  );
}

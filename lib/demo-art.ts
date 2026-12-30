/**
 * Drawn product pictures for the sample storefronts (lib/baker-demos.ts).
 *
 * A demo item with no photo gets a coloured drawing of what it is (a layer cake, a bento box,
 * cookies, a loaf...) in its flavour's colours, so a menu without photos still looks like food.
 * The drawings are plain SVG made here (no stock or copied pictures), served by
 * app/demo-art/[art]/route.ts at /demo-art/<kind>-<flavour>.svg, and a wide top picture for the
 * shop at /demo-art/hero~<kind>-<flavour>~<kind>-<flavour>~<kind>-<flavour>.svg.
 */

export const DEMO_ART_KINDS = [
  'layer',
  'tiered',
  'floral',
  'custom',
  'bento',
  'tub',
  'cupcakes',
  'cheesecake',
  'jars',
  'brownies',
  'browniebox',
  'cookies',
  'hamper',
  'loaf',
  'sourdough',
  'rolls',
  'focaccia',
  'teacake',
  'macarons',
] as const;
export type DemoArtKind = (typeof DEMO_ART_KINDS)[number];

interface Palette {
  /** Soft page tint behind the drawing (the product card's background). */
  tint: string;
  /** Cake, crumb or biscuit colour. */
  sponge: string;
  /** Frosting or outer coat. */
  frost: string;
  /** Main decoration colour. */
  accent: string;
  /** Second decoration colour. */
  accent2: string;
  /** Glaze or drip; null for none. */
  drip: string | null;
}

const FLAVOURS = {
  chocolate: { tint: '#F3E4D6', sponge: '#5B3423', frost: '#6B3E2A', accent: '#D9A35B', accent2: '#B8323F', drip: '#3A2016' },
  redvelvet: { tint: '#FBE1E4', sponge: '#A8243A', frost: '#FFF6EF', accent: '#C8203A', accent2: '#F2B8C2', drip: null },
  vanilla: { tint: '#FFF1D9', sponge: '#F2D29B', frost: '#FFF9EE', accent: '#E58FA6', accent2: '#7FB6D9', drip: null },
  strawberry: { tint: '#FDE4E8', sponge: '#F7D3D8', frost: '#FFE6EB', accent: '#E0435A', accent2: '#7FA34A', drip: '#F08CA0' },
  pistachio: { tint: '#E8F1DC', sponge: '#D3DFAA', frost: '#F3F6E6', accent: '#7FA34A', accent2: '#E9A3B4', drip: null },
  biscoff: { tint: '#F7E7D3', sponge: '#D9A46B', frost: '#F4E0C4', accent: '#9C5B2A', accent2: '#E7C08E', drip: '#B0703A' },
  saffron: { tint: '#FFF0CF', sponge: '#F6DFA3', frost: '#FFF7E6', accent: '#E5A11F', accent2: '#8DB35A', drip: null },
  caramel: { tint: '#F8E8D2', sponge: '#C98A4B', frost: '#F1D3A8', accent: '#8A4E1E', accent2: '#F4C26B', drip: '#A8642A' },
  blueberry: { tint: '#ECE6F7', sponge: '#EEE4F3', frost: '#F7F2FB', accent: '#4E4AA6', accent2: '#8DB07A', drip: '#7B6CC6' },
  floral: { tint: '#FBE7EC', sponge: '#FFF7F3', frost: '#FFFDFB', accent: '#E58FA6', accent2: '#8DB07A', drip: null },
  mixed: { tint: '#FDECDD', sponge: '#E2B27A', frost: '#FFF6EA', accent: '#D9485F', accent2: '#3E8E7E', drip: null },
  wheat: { tint: '#F6EBDA', sponge: '#F1DDB5', frost: '#C98A4B', accent: '#8A5A2B', accent2: '#FFFFFF', drip: null },
  seeded: { tint: '#EFE6D3', sponge: '#E6CFA4', frost: '#A8703D', accent: '#4E3B28', accent2: '#F3EAD6', drip: null },
  ragi: { tint: '#F1E3DC', sponge: '#A9705A', frost: '#7A4B3A', accent: '#5A3020', accent2: '#E4C79A', drip: null },
  plum: { tint: '#F5E1D8', sponge: '#B9773F', frost: '#8A4A2E', accent: '#6A1F2D', accent2: '#E8B34A', drip: null },
  cinnamon: { tint: '#F8EADB', sponge: '#E1B27A', frost: '#FFF8EE', accent: '#9C5B2A', accent2: '#FFFFFF', drip: '#FFFAF2' },
  rosemary: { tint: '#EEF1E2', sponge: '#EFCB86', frost: '#D9A45C', accent: '#5E8C4A', accent2: '#D9473F', drip: null },
} as const satisfies Record<string, Palette>;

export type DemoArtFlavour = keyof typeof FLAVOURS;
export const DEMO_ART_FLAVOURS = Object.keys(FLAVOURS) as DemoArtFlavour[];

export interface DemoArtSpec {
  kind: DemoArtKind;
  flavour: DemoArtFlavour;
}

const isKind = (v: string): v is DemoArtKind => (DEMO_ART_KINDS as readonly string[]).includes(v);
const isFlavour = (v: string): v is DemoArtFlavour => Object.prototype.hasOwnProperty.call(FLAVOURS, v);

/** The card colour behind a drawing of this flavour. */
export function demoArtTint(flavour: DemoArtFlavour): string {
  return FLAVOURS[flavour].tint;
}

export function demoArtPath(spec: DemoArtSpec): string {
  return `/demo-art/${spec.kind}-${spec.flavour}.svg`;
}

export function demoHeroPath(specs: readonly DemoArtSpec[]): string {
  return `/demo-art/hero~${specs.map((s) => `${s.kind}-${s.flavour}`).join('~')}.svg`;
}

function parseSpec(part: string): DemoArtSpec | null {
  const dash = part.indexOf('-');
  if (dash < 1) return null;
  const kind = part.slice(0, dash);
  const flavour = part.slice(dash + 1);
  return isKind(kind) && isFlavour(flavour) ? { kind, flavour } : null;
}

/** Reads a file name from /demo-art/; null for anything that isn't one of our drawings. */
export function parseDemoArtName(
  name: string,
): { type: 'item'; spec: DemoArtSpec } | { type: 'hero'; specs: DemoArtSpec[] } | null {
  if (!name.endsWith('.svg') || name.length > 200) return null;
  const base = name.slice(0, -4);
  if (base.startsWith('hero~')) {
    const parts = base.slice(5).split('~');
    if (parts.length < 1 || parts.length > 3) return null;
    const specs = parts.map(parseSpec);
    return specs.every((s): s is DemoArtSpec => s !== null) ? { type: 'hero', specs } : null;
  }
  const spec = parseSpec(base);
  return spec ? { type: 'item', spec } : null;
}

/** Guesses a drawing from an item's name, for demo items whose profile names none. */
export function inferDemoArt(name: string): DemoArtSpec {
  const n = name.toLowerCase();
  const has = (...words: string[]) => words.some((w) => n.includes(w));
  const flavour: DemoArtFlavour = has('red velvet')
    ? 'redvelvet'
    : has('pistachio')
      ? 'pistachio'
      : has('biscoff', 'lotus')
        ? 'biscoff'
        : has('rasmalai', 'saffron', 'kesar')
          ? 'saffron'
          : has('strawberry')
            ? 'strawberry'
            : has('blueberry')
              ? 'blueberry'
              : has('caramel', 'basque', 'tres leches')
                ? 'caramel'
                : has('floral', 'wedding', 'engagement')
                  ? 'floral'
                  : has('plum')
                    ? 'plum'
                    : has('ragi')
                      ? 'ragi'
                      : has('seeded', 'multigrain')
                        ? 'seeded'
                        : has('cinnamon')
                          ? 'cinnamon'
                          : has('focaccia', 'rosemary')
                            ? 'rosemary'
                            : has('sourdough', 'bread', 'loaf', 'banana')
                              ? 'wheat'
                              : has('hamper', 'thank-you', 'gift', 'assorted', 'cupcake')
                                ? 'mixed'
                                : has('chocolate', 'truffle', 'brownie', 'fudge', 'choco', 'cookie')
                                  ? 'chocolate'
                                  : 'vanilla';
  const kind: DemoArtKind = has('bento')
    ? 'bento'
    : has('cupcake')
      ? 'cupcakes'
      : has('tub', 'tres leches')
        ? 'tub'
        : has('jar') && has('cheesecake')
          ? 'jars'
          : has('cheesecake')
            ? 'cheesecake'
            : has('brownie') && has('box')
              ? 'browniebox'
              : has('brownie')
                ? 'brownies'
                : has('cookie')
                  ? 'cookies'
                  : has('hamper', 'thank-you', 'gift box')
                    ? 'hamper'
                    : has('macaron')
                      ? 'macarons'
                      : has('roll')
                        ? 'rolls'
                        : has('focaccia')
                          ? 'focaccia'
                          : has('sourdough', 'bread')
                            ? 'sourdough'
                            : has('tea cake', 'teacake')
                              ? 'teacake'
                              : has('loaf')
                                ? 'loaf'
                                : has('tier', 'wedding')
                                  ? 'tiered'
                                  : has('floral', 'engagement')
                                    ? 'floral'
                                    : has('custom', 'theme')
                                      ? 'custom'
                                      : 'layer';
  return { kind, flavour };
}

// ---------------------------------------------------------------------------------------------
// Drawing helpers. Every item is drawn on a 240 x 180 canvas, standing on y = 150.

const f = (n: number) => Number(n.toFixed(1));
const SHADE = 'rgba(40,22,12,0.12)';
const LIGHT = 'rgba(255,255,255,0.35)';

/** A standing cylinder (cake tier, jar, tub): side with a rounded bottom, then the top ellipse. */
function cylinder(cx: number, top: number, bottom: number, rx: number, ry: number, side: string, topFill: string): string {
  const l = cx - rx;
  const r = cx + rx;
  return [
    `<path d="M${f(l)} ${f(top)}V${f(bottom)}A${f(rx)} ${f(ry)} 0 0 0 ${f(r)} ${f(bottom)}V${f(top)}Z" fill="${side}"/>`,
    `<path d="M${f(cx + rx * 0.45)} ${f(top)}V${f(bottom)}A${f(rx)} ${f(ry)} 0 0 1 ${f(r)} ${f(bottom)}V${f(top)}Z" fill="${SHADE}"/>`,
    `<rect x="${f(l + rx * 0.12)}" y="${f(top + ry * 0.6)}" width="${f(rx * 0.1)}" height="${f(Math.max(4, bottom - top - ry * 0.4))}" rx="${f(rx * 0.05)}" fill="${LIGHT}"/>`,
    `<ellipse cx="${f(cx)}" cy="${f(top)}" rx="${f(rx)}" ry="${f(ry)}" fill="${topFill}"/>`,
  ].join('');
}

/** Glaze running down the front of a cylinder's top edge. */
function drip(cx: number, top: number, rx: number, ry: number, color: string): string {
  const n = 9;
  let d = `M${f(cx - rx)} ${f(top)}`;
  for (let i = 0; i <= n; i += 1) {
    const x = cx - rx + (2 * rx * i) / n;
    const edge = top + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
    const len = i % 3 === 1 ? 16 : i % 2 === 0 ? 5 : 10;
    const w = (rx / n) * 0.45;
    d += `L${f(x - w)} ${f(edge + 2)}Q${f(x - w)} ${f(edge + len + 3)} ${f(x)} ${f(edge + len + 3)}Q${f(x + w)} ${f(edge + len + 3)} ${f(x + w)} ${f(edge + 2)}`;
  }
  d += `L${f(cx + rx)} ${f(top)}A${f(rx)} ${f(ry)} 0 0 0 ${f(cx - rx)} ${f(top)}Z`;
  return `<path d="${d}" fill="${color}"/>`;
}

/** Piped dots along the front rim of a top ellipse. */
function rimDots(cx: number, top: number, rx: number, ry: number, color: string, count = 9, size = 4.5): string {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const a = Math.PI * (0.06 + (0.88 * i) / (count - 1));
    out += `<circle cx="${f(cx - rx * Math.cos(a) * 0.92)}" cy="${f(top + ry * Math.sin(a) * 0.92)}" r="${size}" fill="${color}"/>`;
  }
  return out;
}

function berry(x: number, y: number, r: number, color: string): string {
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${color}"/><circle cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.35)}" r="${f(r * 0.3)}" fill="${LIGHT}"/>`;
}

function flower(x: number, y: number, r: number, petal: string, centre = '#F4C26B'): string {
  let out = '';
  for (let i = 0; i < 5; i += 1) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    out += `<circle cx="${f(x + Math.cos(a) * r * 0.62)}" cy="${f(y + Math.sin(a) * r * 0.62)}" r="${f(r * 0.48)}" fill="${petal}"/>`;
  }
  return `${out}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.3)}" fill="${centre}"/>`;
}

function leaf(x: number, y: number, len: number, angle: number, color: string): string {
  return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(len)}" ry="${f(len * 0.38)}" fill="${color}" transform="rotate(${angle} ${f(x)} ${f(y)})"/>`;
}

function sprinkles(cx: number, cy: number, rx: number, ry: number, colors: string[], count = 14, seed = 3): string {
  let out = '';
  let s = seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < count; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.85;
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    out += `<rect x="${f(x)}" y="${f(y)}" width="5" height="1.8" rx="0.9" fill="${colors[i % colors.length]}" transform="rotate(${Math.round(rand() * 180)} ${f(x)} ${f(y)})"/>`;
  }
  return out;
}

function ground(cx = 120, y = 152, rx = 78): string {
  return `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="9" fill="rgba(40,22,12,0.13)"/>`;
}

function board(cx: number, y: number, rx: number, color = '#E7D7BE'): string {
  return `<ellipse cx="${cx}" cy="${y + 3}" rx="${rx}" ry="${f(rx * 0.22)}" fill="rgba(40,22,12,0.12)"/><ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${f(rx * 0.22)}" fill="${color}"/>`;
}

// ---------------------------------------------------------------------------------------------
// One drawing per kind. Each returns the inside of the 240 x 180 SVG.

const DRAW: Record<DemoArtKind, (p: Palette) => string> = {
  layer: (p) =>
    ground() +
    board(120, 140, 76) +
    cylinder(120, 72, 136, 62, 15, p.frost, p.frost) +
    `<rect x="58" y="112" width="124" height="7" fill="${p.sponge}" opacity="0.35"/>` +
    (p.drip ? drip(120, 72, 62, 15, p.drip) + `<ellipse cx="120" cy="72" rx="62" ry="15" fill="${p.drip}"/>` : rimDots(120, 72, 62, 15, p.accent2, 11, 4)) +
    berry(100, 66, 6, p.accent) +
    berry(116, 62, 6.5, p.accent2) +
    berry(132, 66, 6, p.accent) +
    `<circle cx="146" cy="70" r="3.5" fill="${p.accent}"/><circle cx="88" cy="71" r="3.5" fill="${p.accent2}"/>`,

  custom: (p) =>
    ground() +
    board(120, 140, 76) +
    cylinder(120, 76, 136, 62, 15, p.frost, p.frost) +
    `<path d="M58 106c10 8 20-6 31 2s21-6 31 2 21-6 31 2 21-6 31 0" fill="none" stroke="${p.accent}" stroke-width="5" stroke-linecap="round"/>` +
    rimDots(120, 76, 62, 15, p.accent2, 11, 4) +
    `<path d="M120 76V30" stroke="#6B4A2E" stroke-width="2"/><path d="M120 30l22 7-22 7Z" fill="${p.accent}"/>` +
    `<path d="M100 74V46M140 74V46" stroke="${p.accent2}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M100 44l-2-5 2-3 2 3ZM140 44l-2-5 2-3 2 3Z" fill="#F4C26B"/>` +
    `<path d="M80 40l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1Z" fill="#F4C26B"/><path d="M164 50l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1Z" fill="${p.accent}"/>`,

  floral: (p) =>
    ground() +
    board(120, 140, 72) +
    cylinder(120, 62, 136, 56, 13, p.frost, p.frost) +
    `<path d="M64 128c18 5 74 5 112 0" stroke="${p.accent}" stroke-width="2" fill="none" opacity="0.6"/>` +
    leaf(96, 58, 9, -30, p.accent2) +
    leaf(146, 60, 9, 25, p.accent2) +
    flower(108, 58, 12, p.accent) +
    flower(130, 56, 10, '#F7C9D3') +
    flower(120, 48, 8, '#FFFFFF') +
    leaf(154, 92, 7, 60, p.accent2) +
    flower(160, 100, 9, p.accent) +
    flower(150, 116, 7, '#F7C9D3'),

  tiered: (p) =>
    ground(120, 154, 70) +
    board(120, 146, 64) +
    cylinder(120, 108, 142, 54, 12, p.frost, p.frost) +
    cylinder(120, 72, 106, 40, 9, p.frost, p.frost) +
    cylinder(120, 40, 70, 27, 6, p.frost, p.frost) +
    `<path d="M66 132c18 4 70 4 108 0M80 98c14 3 52 3 80 0M93 64c9 2 26 2 54 0" stroke="#E2C27D" stroke-width="2" fill="none"/>` +
    leaf(138, 70, 7, 30, p.accent2) +
    flower(132, 70, 9, p.accent) +
    flower(146, 82, 7, '#F7C9D3') +
    flower(150, 106, 9, p.accent) +
    leaf(162, 116, 7, 50, p.accent2) +
    flower(160, 124, 7, '#F7C9D3') +
    flower(116, 38, 7, p.accent),

  bento: (p) =>
    ground(120, 152, 84) +
    `<path d="M44 92h152l-10 54H54Z" fill="#E9D3B0"/><path d="M44 92h152l-3 8H47Z" fill="#D9BE92"/>` +
    `<path d="M52 60h136l8 32H44Z" fill="#F2E2C6"/>` +
    cylinder(120, 92, 122, 46, 13, p.frost, p.frost) +
    rimDots(120, 92, 46, 13, p.accent, 10, 3.2) +
    `<path d="M96 92c6-4 10 4 16 0s10 4 16 0 10 4 16 0" stroke="${p.accent}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
    berry(146, 86, 5, p.accent) +
    `<rect x="164" y="104" width="34" height="5" rx="2.5" fill="#F7F1E6" transform="rotate(-18 164 104)"/>`,

  tub: (p) =>
    ground(120, 152, 64) +
    `<path d="M70 70h100l-8 76H78Z" fill="rgba(255,255,255,0.55)" stroke="rgba(40,22,12,0.18)" stroke-width="1.5"/>` +
    `<path d="M77 126h86l-2 20H79Z" fill="${p.sponge}"/>` +
    `<path d="M75 104h90l-2 22H77Z" fill="${p.frost}"/>` +
    `<path d="M73 86h94l-2 18H75Z" fill="#FFF8EC"/>` +
    `<ellipse cx="120" cy="80" rx="52" ry="9" fill="#FFF8EC"/>` +
    sprinkles(120, 80, 44, 6, [p.accent, p.drip ?? p.accent], 18, 7) +
    `<ellipse cx="120" cy="70" rx="52" ry="9" fill="none" stroke="rgba(40,22,12,0.18)" stroke-width="1.5"/>` +
    `<rect x="148" y="40" width="44" height="6" rx="3" fill="#E9E2D6" transform="rotate(28 148 40)"/>`,

  cupcakes: (p) => {
    const cup = (x: number, frost: string, top: string) =>
      `<path d="M${x - 18} 112h36l-5 34h-26Z" fill="${p.accent2}"/>` +
      `<path d="M${x - 12} 112v34M${x - 4} 112v34M${x + 4} 112v34M${x + 12} 112v34" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>` +
      `<path d="M${x - 21} 113c0-12 8-16 12-18 0-8 6-14 9-15 3 1 9 7 9 15 4 2 12 6 12 18Z" fill="${frost}"/>` +
      berry(x, 82, 5, top);
    return (
      ground(120, 152, 86) +
      `<path d="M34 120h172l-8 32H42Z" fill="#E9D3B0"/>` +
      cup(78, p.frost, p.accent) +
      cup(120, '#F7C9D3', '#B8323F') +
      cup(162, '#6B3E2A', p.accent) +
      `<path d="M34 128h172l-6 24H40Z" fill="#E1C69E"/>`
    );
  },

  cheesecake: (p) =>
    ground() +
    board(120, 140, 76, '#FFFFFF') +
    cylinder(120, 92, 134, 64, 16, '#F6E3B8', p.drip ?? p.frost) +
    `<ellipse cx="120" cy="92" rx="54" ry="12" fill="${p.accent}" opacity="0.55"/>` +
    `<ellipse cx="112" cy="90" rx="26" ry="6" fill="${p.accent}" opacity="0.5"/>` +
    `<path d="M56 100c8 3 8 30 0 34M184 100c-8 3-8 30 0 34" stroke="#F7F1E6" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    berry(150, 86, 6, '#B8323F') +
    leaf(160, 84, 6, 20, '#7FA34A'),

  jars: (p) => {
    const jar = (x: number, top: string, mid: string) =>
      `<rect x="${x - 17}" y="88" width="34" height="58" rx="7" fill="rgba(255,255,255,0.55)" stroke="rgba(40,22,12,0.16)" stroke-width="1.5"/>` +
      `<rect x="${x - 14}" y="128" width="28" height="15" rx="4" fill="${p.sponge}"/>` +
      `<rect x="${x - 14}" y="108" width="28" height="20" fill="${mid}"/>` +
      `<rect x="${x - 14}" y="98" width="28" height="10" fill="${top}"/>` +
      `<rect x="${x - 19}" y="82" width="38" height="9" rx="3" fill="#D9BE92"/>`;
    return (
      ground(120, 152, 84) +
      jar(66, '#C88B4A', p.frost) +
      jar(102, '#4E4AA6', '#FFF6EA') +
      jar(138, '#4A2A1C', '#F4E0C4') +
      jar(174, '#F2B43B', '#FFF6EA')
    );
  },

  brownies: (p) => {
    const sq = (x: number, y: number, w: number) =>
      `<path d="M${x} ${y}h${w}l8-8h-${w}Z" fill="${p.frost}"/><rect x="${x}" y="${y}" width="${w}" height="${f(w * 0.55)}" fill="${p.sponge}"/>` +
      `<path d="M${x + w} ${y}l8-8v${f(w * 0.55)}l-8 8Z" fill="${p.drip ?? p.sponge}"/>` +
      `<path d="M${x + 8} ${y - 3}l6-3m10 2l6-3" stroke="${p.accent}" stroke-width="1.6" stroke-linecap="round"/>`;
    return (
      ground(120, 152, 80) +
      board(120, 140, 80, '#E7D7BE') +
      sq(56, 112, 40) +
      sq(100, 116, 40) +
      sq(144, 112, 40) +
      sq(78, 82, 40) +
      sq(122, 84, 40) +
      `<circle cx="104" cy="72" r="3" fill="${p.accent}"/><circle cx="150" cy="76" r="3" fill="${p.accent}"/>`
    );
  },

  browniebox: (p) => {
    let tiles = '';
    const tops = [p.accent, '#FFFFFF', p.accent2, '#F4C26B', p.accent, '#8DB07A'];
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const x = 64 + c * 38 - r * 6;
        const y = 86 + r * 26;
        tiles +=
          `<rect x="${x}" y="${y}" width="34" height="24" rx="3" fill="${p.sponge}"/>` +
          `<rect x="${x}" y="${y}" width="34" height="5" rx="2" fill="${p.drip ?? p.frost}"/>` +
          `<circle cx="${x + 17}" cy="${y + 13}" r="3.2" fill="${tops[r * 3 + c]}"/>`;
      }
    }
    return (
      ground(120, 152, 86) +
      `<path d="M46 66h150l-6 18H52Z" fill="#F2E2C6"/>` +
      `<path d="M48 80h146l-8 66H56Z" fill="#E9D3B0"/>` +
      tiles +
      `<path d="M48 80h146" stroke="#D9BE92" stroke-width="3"/>`
    );
  },

  cookies: (p) => {
    const cookie = (cx: number, cy: number, rx: number) =>
      `<ellipse cx="${cx}" cy="${cy + 6}" rx="${rx}" ry="${f(rx * 0.36)}" fill="#B9773F"/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f(rx * 0.36)}" fill="#D9A45C"/>` +
      `<circle cx="${cx - rx * 0.4}" cy="${cy - 2}" r="4" fill="${p.sponge}"/><circle cx="${cx + rx * 0.2}" cy="${cy + 3}" r="4.5" fill="${p.sponge}"/><circle cx="${cx + rx * 0.5}" cy="${cy - 4}" r="3.4" fill="${p.sponge}"/><circle cx="${cx - rx * 0.05}" cy="${cy - 6}" r="3" fill="${p.sponge}"/>`;
    return (
      ground(120, 152, 80) +
      cookie(110, 134, 50) +
      cookie(118, 114, 46) +
      cookie(112, 94, 44) +
      `<path d="M150 146c4-10 14-14 24-12l2 14Z" fill="#D9A45C"/><circle cx="162" cy="142" r="3.4" fill="${p.sponge}"/>`
    );
  },

  hamper: (p) =>
    ground(120, 152, 86) +
    `<circle cx="92" cy="64" r="16" fill="#D9A45C"/><circle cx="88" cy="60" r="3" fill="#5B3423"/><circle cx="98" cy="68" r="3" fill="#5B3423"/>` +
    `<rect x="116" y="46" width="22" height="34" rx="5" fill="#F7E7D3" stroke="rgba(40,22,12,0.15)"/><rect x="114" y="42" width="26" height="8" rx="3" fill="${p.accent2}"/>` +
    `<rect x="146" y="58" width="28" height="20" rx="3" fill="#5B3423" transform="rotate(10 146 58)"/>` +
    `<path d="M48 78h144l-8 70H56Z" fill="${p.accent}"/>` +
    `<path d="M48 78h144v12H48Z" fill="${p.accent}" opacity="0.8"/>` +
    `<path d="M112 78h16v70h-16Z" fill="#F4C26B"/>` +
    `<path d="M120 84c-18-18-34-6-26 4 6 6 20 2 26-4Zm0 0c18-18 34-6 26 4-6 6-20 2-26-4Z" fill="#F4C26B"/>` +
    `<circle cx="120" cy="84" r="5" fill="#E2A93C"/>`,

  loaf: (p) =>
    ground(120, 152, 84) +
    board(116, 142, 84, '#E7D7BE') +
    `<path d="M44 138V94c0-16 12-24 30-24h62c18 0 26 8 26 24v44Z" fill="${p.frost}"/>` +
    `<path d="M56 78c20-10 66-12 94 0" stroke="${p.accent}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M90 72c3-4 8-4 10 0M118 70c3-4 8-4 10 0" stroke="#6B4A2E" stroke-width="3" stroke-linecap="round"/>` +
    `<g transform="rotate(8 186 120)"><path d="M168 100c0-8 6-12 18-12s18 4 18 12v42h-36Z" fill="${p.frost}"/><path d="M172 102c0-6 4-9 14-9s14 3 14 9v40h-28Z" fill="${p.sponge}"/>` +
    `<circle cx="180" cy="112" r="2.4" fill="${p.accent}"/><circle cx="192" cy="122" r="2" fill="${p.accent}"/><circle cx="182" cy="132" r="2.2" fill="${p.accent}"/></g>`,

  sourdough: (p) =>
    ground() +
    board(120, 142, 80, '#C9A47A') +
    `<path d="M50 138c-4-46 26-70 70-70s74 24 70 70Z" fill="${p.frost}"/>` +
    `<path d="M70 104c20-24 70-30 104-6" stroke="${p.sponge}" stroke-width="9" fill="none" stroke-linecap="round"/>` +
    `<path d="M70 104c20-24 70-30 104-6" stroke="${p.accent}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.6"/>` +
    sprinkles(112, 86, 46, 14, [p.accent2, '#FFFFFF'], 22, 11) +
    `<path d="M150 140c10-4 22-4 30 0" stroke="${p.accent}" stroke-width="2" opacity="0.4"/>`,

  rolls: (p) => {
    const roll = (cx: number, cy: number, r: number) =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.sponge}"/>` +
      `<path d="M${cx} ${cy}m-2 0a3 3 0 1 1 5 2a7 7 0 1 1-10-6a11 11 0 1 1 14 12" stroke="${p.accent}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      `<path d="M${cx - r + 4} ${cy - 6}c8 6 14-6 22 0s10-4 14 2" stroke="${p.drip ?? p.frost}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    return (
      ground(120, 152, 86) +
      `<rect x="40" y="78" width="160" height="70" rx="10" fill="#B0703A"/><rect x="44" y="82" width="152" height="62" rx="8" fill="#C98A4B"/>` +
      roll(82, 98, 22) +
      roll(124, 98, 22) +
      roll(100, 128, 21) +
      roll(146, 128, 21) +
      roll(168, 98, 20)
    );
  },

  focaccia: (p) => {
    let dimples = '';
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 6; c += 1) {
        dimples += `<ellipse cx="${62 + c * 23 + (r % 2) * 10}" cy="${96 + r * 17}" rx="4" ry="2.6" fill="${p.frost}"/>`;
      }
    }
    return (
      ground(120, 152, 90) +
      `<rect x="36" y="80" width="168" height="68" rx="8" fill="#3E3A36"/>` +
      `<rect x="42" y="84" width="156" height="58" rx="8" fill="${p.sponge}"/>` +
      dimples +
      leaf(80, 100, 7, 30, p.accent) +
      leaf(86, 96, 7, -20, p.accent) +
      leaf(150, 120, 7, 40, p.accent) +
      leaf(156, 116, 7, -10, p.accent) +
      berry(118, 106, 6, p.accent2) +
      berry(170, 96, 6, p.accent2) +
      berry(66, 128, 6, p.accent2)
    );
  },

  teacake: (p) =>
    ground() +
    board(120, 142, 80, '#F7F1E6') +
    `<path d="M48 136V96c0-12 10-20 24-20h96c14 0 24 8 24 20v40Z" fill="${p.frost}"/>` +
    `<path d="M48 104h144v32H48Z" fill="${p.sponge}"/>` +
    `<circle cx="70" cy="116" r="4" fill="${p.accent}"/><circle cx="96" cy="124" r="3.5" fill="${p.accent2}"/><circle cx="120" cy="112" r="4" fill="${p.accent}"/><circle cx="146" cy="126" r="3.5" fill="#8DB07A"/><circle cx="168" cy="114" r="4" fill="${p.accent}"/>` +
    `<path d="M60 88c20-6 40 2 60-2s40-6 60 0" stroke="rgba(255,255,255,0.7)" stroke-width="4" fill="none" stroke-linecap="round"/>`,

  macarons: (p) => {
    const mac = (cx: number, cy: number, color: string, filling: string) =>
      `<ellipse cx="${cx}" cy="${cy + 9}" rx="20" ry="8" fill="${color}"/>` +
      `<rect x="${cx - 18}" y="${cy + 2}" width="36" height="6" rx="3" fill="${filling}"/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="20" ry="8" fill="${color}"/>` +
      `<ellipse cx="${cx - 6}" cy="${cy - 3}" rx="7" ry="2" fill="${LIGHT}"/>`;
    return (
      ground(120, 152, 86) +
      `<rect x="40" y="112" width="160" height="36" rx="6" fill="#FFFFFF" stroke="rgba(40,22,12,0.12)"/>` +
      mac(66, 116, '#9BC47A', '#FFF6EA') +
      mac(106, 116, '#F2A7B8', '#FFFFFF') +
      mac(146, 116, '#E0B06A', '#7A4520') +
      mac(184, 116, '#E5596E', '#FFF6EA') +
      mac(98, 88, p.accent, '#FFFFFF') +
      mac(140, 88, '#C9B6E4', '#FFF6EA') +
      mac(120, 62, p.accent2, '#FFFFFF')
    );
  },
};

const NS = 'xmlns="http://www.w3.org/2000/svg"';

/** One item drawing, transparent background (the card supplies the tint). */
export function demoArtSvg(spec: DemoArtSpec): string {
  const p = FLAVOURS[spec.flavour];
  return `<svg ${NS} viewBox="0 0 240 180" width="480" height="360">${DRAW[spec.kind](p)}</svg>`;
}

/** The wide picture at the top of a demo shop: up to three items on a table, on the first item's tint. */
export function demoHeroSvg(specs: readonly DemoArtSpec[]): string {
  const items = specs.slice(0, 3);
  const first = FLAVOURS[items[0]?.flavour ?? 'vanilla'];
  const places =
    items.length === 1
      ? [{ x: 180, y: 20, s: 1.2 }]
      : items.length === 2
        ? [
            { x: 80, y: 40, s: 1.05 },
            { x: 290, y: 40, s: 1.05 },
          ]
        : [
            { x: 10, y: 66, s: 0.88 },
            { x: 168, y: 22, s: 1.16 },
            { x: 378, y: 66, s: 0.88 },
          ];
  const groups = items
    .map((spec, i) => {
      const pl = places[i];
      return `<g transform="translate(${pl.x} ${pl.y}) scale(${pl.s})">${DRAW[spec.kind](FLAVOURS[spec.flavour])}</g>`;
    })
    .join('');
  const confetti = sprinkles(300, 60, 280, 40, [first.accent, first.accent2, '#F4C26B'], 26, 5);
  return (
    `<svg ${NS} viewBox="0 0 600 260" width="1200" height="520" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${first.tint}"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient></defs>` +
    `<rect width="600" height="260" fill="url(#g)"/>` +
    `<rect y="214" width="600" height="46" fill="${first.tint}"/><rect y="212" width="600" height="3" fill="rgba(40,22,12,0.08)"/>` +
    confetti +
    groups +
    `</svg>`
  );
}

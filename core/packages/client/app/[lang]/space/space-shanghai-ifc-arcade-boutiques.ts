import { front, length, panel, ribbon, type Face, type Plan } from './space-shanghai-block';
import { board, shelf, vitrine } from './space-shanghai-ifc-arcade-displays';
import { course, inscription, strip, type Arcade } from './space-shanghai-ifc-arcade-kit';
import { L1, L2, L3, westEnd, westReturn, type ArcadePlan } from './space-shanghai-ifc-arcade-plan';
import { salon } from './space-shanghai-ifc-arcade-salons';

type Front = 'marquetry' | 'pearl' | 'gilt' | 'onyx' | 'walnut' | 'silk' | 'aquamarine';
type Tenant = [title: string, front: Front, window: number];
// The two corner anchors correspond to the signed exterior on facets 21
// and 25. The remaining names identify a sample of documented mall tenants.
// The 2019 leasing diagram was schematic. These are not current suite IDs.
const ground: Record<string, Tenant> = {
  N2: ['SAINT LAURENT', 'onyx', 1], N3: ['miu miu', 'silk', 1],
  S18: ['PRADA', 'marquetry', 0], S20: ['BOTTEGA VENETA', 'walnut', 1],
  N8: ['BVLGARI', 'gilt', 2], N12: ['CHANEL', 'onyx', 0],
  N19: ['GUCCI', 'marquetry', 1], N26: ['Cartier', 'gilt', 2],
  S7: ['LOUIS VUITTON', 'walnut', 1], S10: ['Dior', 'pearl', 0],
  S13: ['BLANCPAIN', 'onyx', 2], S15: ['VACHERON CONSTANTIN', 'silk', 2],
};
const second: Record<string, Tenant> = {
  N11: ['LOEWE', 'walnut', 1], N14: ['FENDI', 'gilt', 1], S10: ['VERSACE', 'onyx', 0],
};
const styles: Front[] = ['onyx', 'pearl', 'gilt', 'silk', 'walnut', 'aquamarine', 'marquetry'];

function palette({ m }: Arcade, kind: Front) {
  return {
    onyx: [m.black, m.nickel, m.white],
    pearl: [m.ivory, m.grey, m.black],
    gilt: [m.brass, m.bronze, m.claret],
    marquetry: [m.jade, m.brass, m.white],
    silk: [m.fabric, m.bronze, m.black],
    walnut: [m.wood, m.brass, m.white],
    aquamarine: [m.jade, m.nickel, m.ivory],
  }[kind];
}

// Narrow folded screens vary with the upper part of each flagship facade.
// Side profiles are clipped at the ends of the bay, clear of the next shop.
function screen(s: Arcade, f: Face, width: number, lo: number, hi: number, type: Front) {
  const { g, m } = s;
  const [base, trim] = palette(s, type);
  const half = width / 2;
  board(s, f, -half, half, lo, hi, -.036, base);
  if (type === 'gilt' || type === 'marquetry') {
    const n = Math.ceil(width / .573);
    for (let j = 0; j < n; j++) {
      const u = (j / n - .5) * width;
      const left = (d: number) => [f(u + d, lo, .035), f(u + d + width / n / 2, hi, .091)];
      ribbon(g, left(0), left(.056), j % 2 ? trim : m.warm);
      const v = u + width / n;
      const right = (d: number) => [f(v - d, lo, .069), f(v - d - width / n / 2, hi, .029)];
      ribbon(g, right(.051), right(0), m.brass);
    }
  } else {
    const n = Math.max(4, Math.ceil(width / .91));
    for (let j = 0; j < n; j++) {
      const l = -half + width * j / n, r = -half + width * (j + 1) / n;
      const bright = j % 4 === 1;
      board(s, f, l + .059, r - .058, lo + .131, hi - .095, .004, bright ? trim : m.inlay);
      board(s, f, l + .011, l + .043, lo, hi, .048, bright ? m.warm : m.brass);
    }
  }
}

// Secondary retail panes use the existing parallax shop shader with the
// same vertical grid as the street facade. The display and the lintel sit
// at different depths, with an actual return between them.
function showroom(s: Arcade, f: Face, half: number, y: number, top: number, style: number) {
  const { g, m } = s;
  const row = (h: number) => [f(-half, h, -.339), f(half, h, -.339)];
  ribbon(g, row(top), row(y), m.liner, (u, v) => [u, 1.4 + 5.285 * (1 - v)]);
  shelf(s, f, -half, half, y, -.34, 0, m.stone);
  shelf(s, f, -half, half, top, .02, -.34, m.ivory);
  board(s, f, -half, half, y + .14, top - .093, .009, m.glass);
  board(s, f, -half, half, y, y + .14, .023, m.bronze);
  board(s, f, -half, half, top - .11, top, .021, m.warm);
  for (const k of [-1, 1]) {
    const x = k * Math.min(1.559, half * .421);
    panel(g, f, [.072, top - y, .129], [x, (top + y) / 2, .007], style % 3 ? m.brass : m.nickel);
    const l = k * (half - .024);
    panel(g, f, [.077, top - y, .434], [l, (top + y) / 2, -.147], m.bronze);
  }
  if (style % 2) {
    board(s, f, -.803, .803, y + 2.614, y + 2.68, .063, m.nickel);
    for (const hand of [-1, 1]) panel(g, f, [.031, 1.21, .055], [hand * .14, y + 1.19, .071], m.brass);
  }
}

function frontage(s: Arcade, f: Face, width: number, key: string, y: number, high: boolean, seed: number) {
  const { g, m } = s;
  const entry = (y === L1 ? ground : second)[key];
  const kind = entry?.[1] ?? styles[seed % styles.length];
  const [base, trim, ink] = palette(s, kind);
  const cap = (y === L1 && !high ? L2 : L3) - 1.083;
  const half = width * .5;
  if (width < 5.3) {
    board(s, f, -half, half, y, cap, 0, m.ivory);
    board(s, f, -half, half, y, y + .168, .013, m.inlay);
    for (const x of [-half * .834, half * .834]) {
      panel(g, f, [.069, cap - y, .143], [x, (cap + y) / 2, .017], m.brass);
    }
    return;
  }
  const revealWidth = (seed % 3) * .132 + .202;
  const show = half - revealWidth;
  const head = high ? 4.361 : cap - (entry ? 1.062 : .762);
  const box = high ? 5.378 : cap;
  // Narrow mitred feet continue across closed-shop corners.
  for (const hand of [-1, 1]) {
    const low = hand < 0 ? -half : show, right = hand < 0 ? -show : half;
    board(s, f, low, right, y, box, 0, base);
    panel(g, f, [.094, box - y, .131], [show * hand, (y + box) / 2, .006], trim);
  }
  board(s, f, -show, show, head, box, .023, base);
  board(s, f, -show, show, head + .027, head + .071, .051, kind === 'pearl' ? trim : m.warm);
  if (high) screen(s, f, width, box - .006, cap, kind);
  if (entry) {
    const title = entry[0], cursive = title === 'Cartier' || title === 'Dior';
    const h = cursive ? .526 : Math.min(.432, width / (title.length * 1.19));
    const textWidth = Math.min(width * .711, title.length * (cursive ? .504 : .383));
    inscription(s, f, title, [0, (head + box) / 2, .077], textWidth, h, ink);
  } else {
    // Horizontal light slots and thin folded fins differentiate the two levels.
    const len = show * (seed % 2 ? .621 : .395);
    board(s, f, -len, len, head + .316, head + .367, .049, trim);
  }
  if (y === L1 && (key === 'S7' || key === 'N11')) {
    salon(s, f, show, y, head - y, key === 'N11');
  } else if (entry || high || seed % 3 === 1) {
    vitrine(s, f, show + .064, y, head - y, base, entry?.[2] ?? seed % 2);
  } else showroom(s, f, show, y, head, seed);
}

function parade(s: Arcade, path: Plan, north: boolean) {
  const { g, m } = s;
  const side = north ? 'N' : 'S';
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const f = front(b, a), width = length(a, b);
    const high = north ? i < westEnd : i >= westReturn;
    const phase = i + (north ? 5 : 11);
    frontage(s, f, width, side + i, L1, high, phase);
    if (!high) frontage(s, f, width, side + i, L2, false, phase + 12);
  }
  const fascia = (p: Plan, y: number, soffit: number) => {
    course(g, p, y + .008, .173, .371, m.inlay);
    course(g, p, y + .008, .618, .688, m.brass);
    strip(g, p, soffit - .244, soffit, .291, m.ivory);
    strip(g, p, soffit - .128, soffit - .084, .304, m.warm);
    course(g, p, soffit - .244, .292, -.019, m.brass);
    course(g, p, soffit - .012, .73, .618, m.warm);
  };
  const high = north ? path.slice(1, westEnd + 1) : path.slice(westReturn, -1);
  const low = north ? path.slice(westEnd, -1) : path.slice(1, westReturn + 1);
  fascia(high, L1, L3 - 1.088);
  fascia(low, L1, L2 - 1.088);
  fascia(low, L2, L3 - 1.088);
}

export function boutiques(s: Arcade, plan: ArcadePlan) {
  parade(s, plan.north, true);
  parade(s, plan.south, false);
}

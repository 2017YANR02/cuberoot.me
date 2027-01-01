import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { oilOutline } from './space-shanghai-banks31-dongjiadu-oil-plan';
import { both, jamb, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { between, front, length, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, panel, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';

type Paint = Wharf['m'];

// Original brick stock, steel sash windows and stone shop surrounds.
// In the narrower lanes the sill, door and jamb sit inside a single reveal.
export function shell(k: Wharf, way: number, height: number, blue = false) {
  const p = oilOutline(way, k.outline(way));
  k.g.extrude({ points: p }, -.397, .598, k.m.ochre.material);
  k.g.extrude({ points: p }, .164, height - .172, (blue ? k.m.blue : k.m.red).material);
  k.g.extrude({ points: p }, height - .043, .12, k.m.slate.material);
  return p;
}

export function sash(m: Paint, f: Face, u: number, y: number, width: number, height: number, trim = false) {
  const a = u - width / 2, b = u + width / 2;
  sheet(m.glass, f, y, y + height, a, b, .047, 0, 0, 2, 1);
  panel(m.iron, u, y + height * .719, .086, width, .076, f);
  panel(m.iron, u, y + height * .5, .091, .086, height, f);
  panel(trim ? m.pale : m.iron, u, y - .061, .146, width + .188, .151, f);
  top(m.ochre, a - .091, b + .091, .024, .153, y + .016, f);
  if (trim) panel(m.pale, u, y + height + .064, .091, width + .186, .166, f);
}

export function shop(m: Paint, f: Face, u: number, w: number, high = 4.247, stone = false) {
  const half = w / 2, frame = stone ? m.ochre : m.iron, out = stone ? .372 : .181;
  sheet(m.shop, f, .18, high - .197, u - half, u + half, .113, 0, 0, 4, 1);
  for (const s of both) {
    jamb(frame, f, u + s * (half - .068), .173, high, stone ? .347 : .192, out);
    panel(m.iron, u + s * w * .186, high * .495, .125, .096, high - .363, f);
    panel(m.bronze, u + s * .133, 1.448, .18, .064, .632, f);
  }
  panel(m.iron, u, high / 2, .138, .081, high - .311, f);
  box(frame, u, high - .209, out / 2, w + .257, .458, out + .083, f);
  panel(m.light, u, high - .451, out + .053, w * .892, .054, f);
  panel(m.iron, u, high - .959, .142, w, .125, f);
}

export function archedShop(m: Paint, f: Face, u: number, w: number) {
  const r = w / 2, y = 4.714;
  shop(m, f, u, w, y + .071, true);
  const edge = (i: number) => f(u + r * Math.cos(i * Math.PI / 9), y + r * Math.sin(i * Math.PI / 9), .103);
  for (let j = 0; j < 9; j++) m.glass.triangle(f(u, y, .103), edge(j), edge(j + 1));
  arc(m.pale, f, u, y, .38, r, r, .237, 9);
  arc(m.iron, f, u, y, .141, r - .206, r - .206, .129, 9);
  panel(m.iron, u, y + .447 * r, .145, .113, r * .935, f);
}

export function windows(m: Paint, f: Face, width: number, ground: number, rows: number, roof: number,
  n: number, trim: boolean, store = true) {
  const pitch = (roof - ground) / rows, step = width / n;
  for (let j = 0; j < n; j++) {
    const u = (j + .5 - n / 2) * step;
    if (store) shop(m, f, u, step - .685, ground - .215, false);
    for (let i = 0; i < rows; i++)
      sash(m, f, u, ground + .152 + pitch * i, step * .546, pitch * .721, trim);
  }
  box(trim ? m.pale : m.ochre, 0, roof - .113, .071, width + .093, .172, .281, f);
}

// The photographs show both plain gables and short hips. Form all four
// slopes from the surveyed eaves rather than expanding a rectangular box
// over a lane. The two gable ends can have slightly different spans.
export function ridge(m: Paint, p: Plan, edge: number, height: number, rise: number, hip = 0,
  grey = false, light = false) {
  const ring = [...p.slice(edge), ...p.slice(0, edge)];
  const [a, b, c, d] = ring;
  const at = ([x, z]: Point, y = height): Vec3 => [x, y, z];
  const middle = between(a, b, .5), rear = between(c, d, .5);
  const high = (t: number) => at(between(middle, rear, t), height + rise);
  const roof = grey ? m.slate : m.red, w = length(a, b), lengthwise = length(middle, rear);
  for (const [j, left, right] of [[0, a, b], [1, c, d]] as const) {
    const e = front(left, right), peak = high(j === 0 ? hip : 1 - hip);
    const other = high(j === 0 ? 1 - hip : hip), end = j === 0 ? c : a;
    const lo = at(left), hi = at(right);
    const span = length(left, right);
    (hip ? roof : m.red).triangle(hi, lo, peak, 0, 0, span, 0, span * .5, rise);
    roof.quad(hi, peak, other, at(end), 0, 0, lengthwise, w / 2);
    m.ochre.strut(lo, peak, .142);
    m.ochre.strut(hi, peak, .142);
    if (!light) box(m.iron, 0, height - .059, .052, span - .012, .148, .189, e);
    if (light && !hip) {
      const u = span / 2;
      m.light.chain([e(-u, height - .173, .143), e(0, height + rise - .183, .143),
        e(u, height - .173, .143)], .087);
    }
    const n = Math.floor(lengthwise * .607);
    for (let i = 1; i < n; i++)
      m.bronze.strut(at(between(right, end, i / n)),
        high(j === 0 ? hip + (1 - 2 * hip) * i / n : 1 - hip - (1 - 2 * hip) * i / n), .047, 3);
  }
  m.ochre.strut(high(hip), high(1 - hip), .213);
}

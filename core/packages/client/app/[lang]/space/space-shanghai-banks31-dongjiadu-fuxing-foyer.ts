import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

type Paint = Record<'lobby' | 'ashlar' | 'metal' | 'pewter' | 'light' | 'brass' | 'service', Members>;

const transom = 4.457;
const stone = .516;

// The lanes have tall slatted windows over dark glass. Light stone
// piers and the inset grey panels continue across the corner addresses.
function pier(m: Paint, f: Face, x: number, w: number, h: number, course: number) {
  if (w <= .03) return;
  jamb(m.ashlar, f, x, -.03, h, w, stone, -.117);
  const step = h / 10;
  for (let j = 0; j < 10; j++) {
    if ((j + course) % 4 === 1 && w > .813)
      panel(m.service, x + w * (j % 3 && course > 0 ? .19 : -.235), (j + .5) * step,
        stone + .014, Math.min(.133, w * .105), step - .061, f);
  }
}

function glazing(m: Paint, f: Face, w: number, h: number, verticals: boolean) {
  const n = Math.max(2, Math.round(w / 1.617));
  const lo = transom + .361, hi = h - .581;
  const half = w / 2;
  panel(m.metal, 0, 3.398, .121, w, .111, f);
  for (let j = 1; j < n; j++)
    panel(m.metal, w * (j / n - .5), 2.175, .104, .085, 3.937, f);
  box(m.metal, 0, transom, .138, w + .064, .763, .419, f);
  panel(m.brass, 0, transom - .296, .368, w, .041, f);
  const fins = verticals ? n * 3 : n;
  for (let j = 1; j < fins; j++) {
    const u = w * (j / fins - .5);
    if (verticals) jamb(m.metal, f, u, lo, hi, j % 3 ? .091 : .132, j % 3 ? .237 : .322);
    else panel(m.metal, u, (lo + hi) * .5, .14, .093, hi - lo, f);
  }
  for (const s of both)
    jamb(m.metal, f, s * (half - .021), .179, hi, .12, .218);
  box(m.ashlar, 0, .102, .107, w + .079, .405, .49, f);
}

function doorway(m: Paint, f: Face, w: number, h: number) {
  const half = Math.min(3.521, w / 2);
  sheet(m.lobby, f, .157, transom - .247, -half, half, .088, 0, 0, 6, 1);
  for (let j = -3; j <= 3; j++)
    jamb(m.metal, f, j * half / 3, .107, transom, j === 0 ? .21 : .109, .254, .059);
  box(m.metal, 0, 3.179, .182, w, .173, .256, f);
  for (const s of both) {
    box(m.brass, s * .22, 1.572, .432, .069, 1.465, .107, f);
    for (const y of [1.018, 2.116])
      box(m.brass, s * .22, y, .273, .081, .07, .363, f);
    m.pewter.strut(f(s * (half - .23), 4.332, 1.863), f(s * (half - .23), 5.727, .196), .051, 5);
    box(m.light, s * (half - .5), 3.897, .319, .372, .093, .111, f);
  }
  const head = transom + .26, top = h - .524;
  for (let j = -3; j <= 3; j++) jamb(m.metal, f, j * half / 3, head, top, .093, .217);
  box(m.metal, 0, transom, .137, w, .627, .368, f);
  box(m.metal, 0, 4.266, .952, w + .378, .245, 2.324, f);
  panel(m.light, 0, 4.236, 2.137, w - .31, .071, f);
  box(m.light, 0, 4.132, 1.475, w - .145, .061, .149, f);
  box(m.ashlar, 0, .062, .507, half * 2 + .024, .23, 1.111, f);
  box(m.metal, 0, .157, .51, half * 1.571, .067, .653, f);
}

// West face of Zhongshan South Road No. 699, beside the turn into
// Gongyi Wharf Street. https://www.sge.com.cn/gyjjs/lxwm
// The gold plaque and its vertical lettering share the large corner pier.
// https://www.meipian.cn/3xvf1tzw
function exchange(g: CityGeometry, font: Font, m: Paint, f: Face, y: number) {
  box(m.metal, 0, y - 1.052, .58, .769, .778, .17, f);
  box(m.brass, 0, y - 1.052, .674, .735, .741, .11, f);
  printSign(g, f, font, 'SGE', [0, y - 1.052, .746], .563, .387, m.metal.material);
  for (const [i, ch] of Array.from('上海黄金交易所').entries())
    printSign(g, f, font, ch, [0, y - 1.772 - .417 * i, .573], .447, .39, m.metal.material);
  box(m.metal, -.801, 2.802, .566, .534, .247, .133, f);
  printSign(g, f, font, '699', [-.801, 2.802, .647], .371, .162, m.pewter.material);
}

export function lobby(g: CityGeometry, font: Font, m: Paint, f: Face, span: number, y: number,
  entrance: boolean, southWest: boolean, river: boolean) {
  if (span < 3.86) {
    pier(m, f, 0, span, y, 1);
    return;
  }
  const left = -span / 2, right = span / 2;
  const hi = y - .576;
  sheet(m.lobby, f, .204, hi, left, right, 0, 0, 0, Math.round(span / 1.594), 2);
  box(m.ashlar, 0, y - .341, .183, span + .053, .718, .637, f);
  // A bay centred on the canopy keeps the paired doors clear of a pier.
  const count = Math.max(1, Math.round(span / 6.443));
  const n = entrance && count % 2 === 0 ? count + 1 : count;
  const step = span / n, abutment = Math.min(1.789, step * .29);
  let start = left;
  for (let i = 0; i < n; i++) {
    const door = entrance && i === (n - 1) / 2;
    const a = left + step * i, b = a + step;
    const l = a + (door ? .476 : i === 0 ? abutment : step * .174);
    const r = b - (door ? .476 : southWest && i === n - 1 ? 3.698 : i === n - 1 ? abutment : step * .164);
    pier(m, f, (start + l) / 2, l - start, y, i);
    const sub = turn(f, (l + r) / 2, 0, 0);
    if (door) doorway(m, sub, r - l, y);
    else glazing(m, sub, r - l, y, !river || i % 2 === 1);
    start = r;
  }
  pier(m, f, (start + right) / 2, right - start, y, southWest ? 0 : n);
  if (southWest) exchange(g, font, m, turn(f, right - 1.231, 0, 0), y);
}

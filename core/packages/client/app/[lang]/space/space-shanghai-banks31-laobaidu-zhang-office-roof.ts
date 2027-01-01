import { both, eaves, sash, type OfficeKit } from './space-shanghai-banks31-laobaidu-zhang-office-kit';
import { zhangOffice } from './space-shanghai-banks31-laobaidu-zhang-office-plan';
import type { Face } from './space-shanghai-block';

const { half, elbow, front, north } = zhangOffice.room;
const ridge = -2.309, peak = 14.286;
const top = 12.283, outer = (half + zhangOffice.gallery.wing) / 2;

function gable(k: OfficeKit, f: Face, left: number, right: number, y: number, h: number, dormer = false) {
  const { wall, plaster, stone, coping } = k;
  const material = dormer ? plaster : wall;
  const tip = f(0, h - .093, .015);
  material.triangle(f(left, y - .034, .015), f(right, y - .034, .015), tip,
    left, y, right, y, 0, h);
  for (const u of [left, right]) {
    const along = (p: number, drop: number) => f(u * p, h - p * (h - y) - drop, dormer ? .112 : .141);
    stone.strut(along(0, .178), along(1, .178), dormer ? .082 : .194, 4, dormer ? .143 : .239);
    if (!dormer) coping.strut(along(.022, .457), along(.883, .457), .077, 4, .137);
  }
}

function pitches(k: OfficeKit, f: Face, left: number, right: number,
  b: number, t: number, y: number, h: number, dormer = false) {
  const { tile, coping, wood, lead } = k;
  const thick = dormer ? .089 : .153;
  for (const [a, c, lo, hi] of [[left, 0, y, h], [0, right, h, y]]) {
    const span = Math.hypot(a - c, hi - lo);
    const row = (dy: number) => [f(a, lo - dy, t), f(c, hi - dy, t), f(c, hi - dy, b), f(a, lo - dy, b)];
    const upper = row(0), lower = row(thick);
    tile.quad(upper[0], upper[1], upper[2], upper[3], 0, 0, span, t - b);
    wood.quad(lower[3], lower[2], lower[1], lower[0]);
    for (let i = 0; i < 4; i++) {
      if ((i === 1 && !c) || (i === 3 && !a)) continue;
      const n = (i + 1) % 4;
      coping.quad(upper[i], lower[i], lower[n], upper[n]);
    }
    const u = a || c;
    if (!dormer) lead.strut(f(u, y - .17, b), f(u, y - .17, t), .127, 7);
    const count = Math.ceil((t - b) / (dormer ? .44 : .694));
    for (let i = 0; i < count; i++) {
      const v = b + (t - b) * (i + .5) / count;
      const end = .406 / span;
      wood.strut(f(u, y - thick - .026, v), f(u * (1 - end), y + (h - y) * end - thick, v),
        dormer ? .044 : .109, 4, dormer ? .057 : .136);
    }
  }
  const diameter = dormer ? .112 : .185;
  coping.strut(f(0, h - .013, b - .074), f(0, h - .013, t + .074), diameter, 8);
  if (!dormer) {
    const n = Math.floor((t - b) / .448);
    for (let i = 0; i <= n; i++) {
      const z = b + (t - b) * i / n;
      tile.strut(f(0, h - .013, z - .019), f(0, h - .013, z + .019), diameter + .029, 7);
    }
  }
}

// The long ridge sits behind two gables and three small dormers.
// The north wing is legible both in the L-shaped lot and on the aerial.
export function officeRoof(k: OfficeKit) {
  const { at, box, plaster, wood, coping } = k;
  const south = 4.613 - ridge, back = 6.544 + ridge;
  pitches(k, at(0, ridge, -Math.PI / 2), -south, back, -half - .411, half + .411,
    eaves + .019, peak);
  for (const s of both) {
    const end = at(s * half, ridge, -s * Math.PI / 2);
    gable(k, end, s > 0 ? -south : -back, s > 0 ? back : south, eaves, peak - .031);
    sash(k, end, 0, eaves + .571, 1.246, 1.322, 2, 2 + s, false);
    const f = at(s * outer, front);
    gable(k, f, -2.431, 2.431, eaves, top - .042);
    pitches(k, f, -2.716, 2.716, -5.231, .389, eaves - .117, top);
    for (let i = 0; i < 5; i++) {
      const w = .927 - .079 * i;
      box(wood, f, 0, eaves + .542 + .168 * i, .035, w, .177, .159);
      box(coping, f, 0, eaves + .581 + .168 * i, .154, w + .065, .071, .186);
    }
  }
  const n = at((elbow + half) / 2, north, Math.PI);
  gable(k, n, -3.921, 3.921, eaves + .011, 12.466);
  pitches(k, n, -4.179, 4.179, -9.41, .408, eaves - .074, 12.518);
  sash(k, n, 0, eaves + .511, 1.244, 1.279, 2, 9, false);
  for (const x of [-3.074, 0, 3.074]) {
    const f = at(x, 1.631);
    box(plaster, f, 0, 10.945, -.998, 1.726, 1.654, 2.021);
    gable(k, f, -.888, .888, 12.56, 13.483, true);
    pitches(k, f, -1.064, 1.064, -3.366, .243, 12.412, 13.536, true);
    sash(k, f, 0, 11.647, .991, .858, 2, x + 3.074, false);
  }
}

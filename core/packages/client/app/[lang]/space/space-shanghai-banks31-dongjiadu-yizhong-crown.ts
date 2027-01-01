import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { screen, type Campus, type Palette } from './space-shanghai-banks31-dongjiadu-yizhong-kit';
import { area, at, crest, endTop, levels } from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import { between, front, length, localFace, type Face, type Plan } from './space-shanghai-block';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// The two upper rows sit in a single deep frame. The small projecting
// sashes face the playing field and the upper court.
// https://xxschool.oss-cn-shanghai.aliyuncs.com/k5llie7s2m0fmxhq7vlblyl5byiz
const low = levels[4], glassBase = low + .341, glassTop = levels[6] + .148;
function glazing(m: Palette, f: Face, w: number, surround: Members, recessed: boolean) {
  const flanks = recessed ? .127 : .453;
  const n = Math.max(3, Math.round((w - 2 * flanks) / 1.063)), module = (w - 2 * flanks) / n;
  const half = module * n / 2;
  for (const s of both) jamb(surround, f, s * (w - flanks) / 2, low, crest, flanks, .489);
  sheet(m.pane, f, glassBase, glassTop, -half, half, .096, 0, 0, n, 2);
  for (let i = 0; i <= n; i++) {
    const x = module * i - half;
    const depth = i % 3 === 0 ? .518 : .341;
    jamb(m.case, f, x, glassBase, glassTop, .078, depth, .053);
    panel(m.rail, x, (glassTop + glassBase) * .5, depth + .015, .043, glassTop - glassBase, f);
    if (i === n) break;
    for (const row of [0, 1]) {
      if ((i * 13 + row * 19 + n) % 11 > 2) continue;
      const l = x + .071, r = x + module - .071;
      const y = glassBase + .944 + row * 3.736, t = y + 1.212;
      // An awning sash is hinged at its head and tilted outward.
      const a = f(l, y, .397), b = f(r, y, .397);
      const c = f(r, t, .139), d = f(l, t, .139);
      m.pane.quad(a, b, c, d, 0, 0, 1, 1);
      box(m.case, (l + r) / 2, y, .408, r - l + .041, .065, .086, f);
      m.case.strut(a, d, .041, 4);
      m.case.strut(b, c, .041, 4);
    }
  }
  for (const y of [glassBase + .056, levels[5] - .191, levels[5] + .114, glassTop - .065])
    box(m.case, 0, y, .147, module * n, .109, .144, f);
}

// The northwest corner is cut back on the upper two floors, leaving a
// skylit landing inside the outline of the continuous top beam.
// https://img.mp.sohu.com/upload/20170608/278daf2f332e4cccb05eb02d543d2436_th.png
function corner(m: Palette, p: Plan, colour: Members) {
  const [a, b, , d] = p;
  for (const [u, v] of [[a, b], [d, a]]) {
    const f = front(u, v), w = length(u, v);
    box(colour, 0, low, .191, w + .083, .715, .636, f);
    box(colour, 0, crest - .299, .203, w + .083, .598, .677, f);
    for (const y of [.31, 1.234]) box(m.rail, 0, glassBase + y, -.26, w, .05, .062, f);
    const n = Math.ceil(w / .253);
    for (let j = 0; j < n; j++)
      box(m.case, (j / n - .5) * w, glassBase + .617, -.26, .035, 1.233, .039, f);
  }
  const [x, z] = a;
  box(colour, x, (low + crest) / 2, z, .813, crest - low, .898);
  const beam = (u: number, v: number): [number, number, number] => {
    const [x, z] = at(p, u, v);
    return [x, crest - .184, z];
  };
  for (let i = 0; i <= 4; i++) {
    m.case.strut(beam(i / 4, 0), beam(i / 4, 1), .091, 4);
    m.case.strut(beam(0, i / 4), beam(1, i / 4), .089, 4);
  }
}

function roof(m: Palette, p: Plan, red: boolean) {
  const [a, b] = p;
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const f = localFace(...at(p, red ? .214 : .295, .213), angle);
  const w = red ? 6.526 : 5.237;
  const h = endTop - levels[6], shell = red ? m.terra : m.grey;
  box(shell, 0, endTop - h * .5, 0, w, h, 5.236, f);
  box(m.case, 0, endTop - .078, 0, w + .204, .232, 5.448, f);
  box(m.concrete, 0, endTop + .028, 0, w + .126, .094, 5.364, f);
  box(m.case, -.213 * w, endTop - 1.459, 2.628, 1.19, 2.312, .098, f);
  box(m.rail, -.213 * w + .444, endTop - 1.486, 2.722, .08, .392, .089, f);
  for (const s of both) {
    box(m.vent, .144 * w, endTop - 1.236, s * 2.639, 1.653, .944, .101, f);
    box(m.rail, .137 * w, endTop - .704, s * 2.744, 1.936, .074, .424, f);
  }
  for (const [i, v] of [.284, .573, .746].entries()) {
    const [x, z] = at(p, .765 + (i === 0 ? -.112 : 0), v);
    const e = localFace(x, z, angle);
    const span = i === 0 ? 3.484 : 2.743;
    box(m.concrete, 0, levels[6] + .314, 0, span + .382, .773, 2.362, e);
    box(m.vent, 0, crest + .333, 0, span, .971, 1.874, e);
    box(m.rail, 0, crest + .852, 0, span + .075, .121, 1.961, e);
    for (const s of both) box(m.case, s * span * .229, crest + .93, 0, 1.002, .084, 1.022, e);
  }
  for (const t of [.458, .513]) {
    const [x, z] = between(p[0], p[1], t);
    m.rail.strut([x, crest, z], [x, crest + 1.904, z], .051, 5);
  }
}

export function topStoreys({ m, g }: Campus, p: Plan, red: boolean) {
  const cut = area(p, 0, 0, red ? .104 : .155, .379);
  const ring = [cut[1], p[1], p[2], p[3], cut[3], cut[2]];
  const tile = red ? m.terra : m.grey;
  g.extrude({ points: ring }, low, levels[6] - low + .134, m.concrete.material);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], w = length(a, b);
    const f = front(a, b), recess = i >= 4, skin = recess ? m.concrete : tile;
    const opaque = red ? i === 1 : i === 3;
    if (opaque) {
      box(skin, 0, (low + crest) / 2, .056, w + .07, crest - low, .256, f);
      screen(m, f, w * .534, glassBase + .195, glassTop - .306, red);
    } else glazing(m, f, w, skin, recess);
    box(skin, 0, low + .012, .145, w + .072, .732, .754, f);
    box(skin, 0, crest - .314, .122, w + .075, .668, .827, f);
    box(m.rail, 0, crest + .028, .126, w + .095, .081, .941, f);
  }
  corner(m, cut, tile);
  roof(m, p, red);
}

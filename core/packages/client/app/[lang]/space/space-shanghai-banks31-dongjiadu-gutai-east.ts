import {
  curve, eastTop, eastWay, insideRadius, outsideRadius, sideAxis, steps,
} from './space-shanghai-banks31-dongjiadu-gutai-plan';
import { planter, spray } from './space-shanghai-banks31-dongjiadu-planting';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { between, front, length, planPoint, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, panel, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const floor = 5.243;

function sideDoor(k: StreetBlock, f: Face) {
  const { m } = k;
  const landing = steps[steps.length - 1].y;
  let bottom = -.409;
  for (const { points, y } of steps) {
    const plan = points.map(([u, v]) => planPoint(f, u, v));
    k.slab(plan, bottom, y - bottom - .033, m.roof);
    k.slab(plan, y - .046, .046, m.trim);
    bottom = y - .012;
  }
  sheet(m.door, f, landing, 4.177, sideAxis - 1.212, sideAxis + 1.212, .069, 0, 0, 3, 1);
  box(m.stone, sideAxis, 4.374, .218, 3.318, .492, .681, f);
  box(m.trim, sideAxis, 4.63, .286, 3.427, .119, .788, f);
  for (const s of both) {
    jamb(m.stone, f, sideAxis + 1.346 * s, landing, 4.273, .369, .456);
    box(m.lamp, sideAxis + 1.346 * s, 3.271, .468, .106, .486, .075, f);
    box(m.bronze, sideAxis + .13 * s, 2.073, .196, .049, .782, .066, f);
    box(m.iron, sideAxis + 1.131 * s, 2.56, .113, .098, 3.261, .092, f);
  }
  box(m.iron, sideAxis, 2.19, .127, .094, 2.537, .086, f);
  box(m.iron, sideAxis, 3.441, .121, 2.339, .122, .093, f);
  box(m.iron, sideAxis, 4.017, .276, 2.458, .189, .522, f);
  box(m.lamp, sideAxis, 3.909, .374, 1.56, .043, .096, f);
}

// The ramp, banded retaining walls and planted outside edge follow the
// same radii and the same high and low points as the collision surface.
function ramp(k: StreetBlock, f: Face) {
  const { m } = k;
  const shrubs = new Members(k.g, planter(k.finish, 'Podium hedges'));
  for (let i = 1; i < curve.length; i++) {
    const at = (index: number, radius: number, dy: number) => {
      const { path, level } = curve[index];
      const [u, v] = path(radius);
      return f(u, dy === -1 ? -.401 : level + dy, v);
    };
    const course = (paint: Members, r: number, h: number, r2: number, h2: number) => {
      paint.quad(at(i - 1, r, h), at(i - 1, r2, h2), at(i, r2, h2), at(i, r, h));
    };
    course(m.roof, outsideRadius - .102, 0, insideRadius + .097, 0);
    for (const r of [insideRadius + .892, outsideRadius - 1.367])
      course(m.trim, r, .021, r - .096, .021);
    for (const [inner, outer] of [[insideRadius, insideRadius + .512],
      [outsideRadius - .978, outsideRadius]]) {
      course(m.stone, inner, .988, inner, -1);
      course(m.stone, outer, -1, outer, .988);
      course(m.trim, outer + .067, .979, outer + .067, 1.052);
      course(m.trim, outer + .067, 1.052, inner - .059, 1.052);
      course(m.trim, inner - .059, 1.052, inner - .059, .979);
      for (const y of [.25, .68])
        course(m.roof, outer + .022, y, outer + .022, y + .032);
      if (i === curve.length - 1)
        m.stone.quad(at(i, outer, -1), at(i, outer, 1.049), at(i, inner, 1.049), at(i, inner, -1));
    }
    const r = outsideRadius - .453;
    course(m.iron, r + .362, 1.061, r - .409, 1.061);
    for (const t of [.255, .785]) {
      const [u, v] = between(curve[i - 1].path(r), curve[i].path(r), t);
      const y = (1 - t) * curve[i - 1].level + t * curve[i].level;
      spray(shrubs, f, u, y + 1.029, v, .448, .416 + .086 * Math.sin(i * 1.834), 8);
    }
  }
  shrubs.flush();
  const width = outsideRadius - insideRadius - 1.49;
  const x = curve[0].path(insideRadius + .512)[0] + width / 2;
  box(m.plant, x, 3.442, .086, width, 3.124, .221, f);
  box(m.trim, x, 4.905, .266, width + .493, .313, .553, f);
  for (const s of both) box(m.lamp, x + 1.478 * s, 4.714, .419, .179, .094, .137, f);
}

function bays(k: StreetBlock, f: Face, w: number, east: boolean) {
  const { m } = k;
  const n = east ? 3 : Math.round(w / 4.346), step = w / n;
  const rows = [floor, 9.135, 12.785, 16.147, eastTop];
  sheet(m.glass, f, floor - .038, eastTop, -w / 2, w / 2, 0, 0, 0, n * 2, 4);
  for (let j = 0; j <= n; j++) {
    const width = step * .372;
    const u = (j / n - .5) * (w - width);
    jamb(m.stone, f, u, floor - .05, eastTop, width, .227);
    if (j === n) continue;
    const span = (w - width) / n;
    panel(m.iron, u + span / 2, 12.11, .076, .093, 13.804, f);
  }
  for (let j = 0; j < 4; j++) {
    const y = rows[j];
    const height = j === 3 ? 1.269 : .944;
    box(m.stone, 0, y + height / 2 - .126, .114, w, height, .289, f);
    panel(m.trim, 0, y + height - .151, .289, w, .092, f);
    panel(m.iron, 0, rows[j + 1] - .749, .092, w, .075, f);
  }
}

function bend(a: Point, b: Point, c: Point): Plan {
  const e = between(b, a, 2.264 / length(a, b));
  const g = between(b, c, 2.264 / length(b, c));
  return Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    return between(between(e, b, t), between(b, g, t), t);
  });
}

// The east parcel is the lower wing of Zhongshan South Road 969. Take the
// shared wall from the tower including its slight bend in the middle.
export function eastWing(k: StreetBlock, p: Plan) {
  const { m } = k;
  const [a, b, c, d] = k.outline(eastWay);
  if (length(p[1], a) > .01 || length(p[4], d) > .01) throw Error('Check Gutai east podium joint');
  const north = bend(a, b, c), south = bend(b, c, d);
  const ring = [a, ...north, ...south, d, p[3], p[2]];
  const f = front(b, c);
  const lower = [a, planPoint(f, 7.286), planPoint(f, -6.836), d, p[3], p[2]];
  k.footing(lower, .206);
  for (let i = 0; i < 3; i++) {
    const q = lower[i], r = lower[i + 1], w = length(q, r);
    const e = front(q, r);
    if (i === 1) {
      sheet(m.stone, e, .173, floor, -w / 2, w / 2, 0, 0, 0, w, floor);
      continue;
    }
    const n = Math.round(w / 4.12);
    sheet(m.door, e, .182, floor, -w / 2, w / 2, 0, 0, 0, n * 2, 1);
    for (let j = 0; j <= n; j++)
      jamb(m.stone, e, (j / n - .5) * (w - 1.534), .19, floor, 1.546, .244);
    box(m.stone, 0, floor - .491, .091, w, .984, .276, e);
  }
  ramp(k, f);
  sideDoor(k, f);
  for (let i = 0; i < ring.length - 3; i++) {
    const q = ring[i], r = ring[i + 1], e = front(q, r), w = length(q, r);
    if (w > 4.5) bays(k, e, w, i === north.length);
    else {
      jamb(m.stone, e, 0, floor - .395, eastTop, w + .071, .268, -.071);
      for (const y of [7.02, 9.311, 11.638, 15.738, 17.156])
        panel(m.roof, 0, y, .278, w + .074, .042, e);
    }
  }
  const centre = planPoint(f, 0, -13.618);
  for (const y of [floor - .214, 15.927, eastTop - .143]) {
    k.slab(scaled(ring, 1.039, centre), y - .233, .379, m.trim);
    k.slab(scaled(ring, 1.034, centre), y + .139, .108, m.stone);
  }
  k.slab(scaled(ring, .986, centre), eastTop + .083, .086, m.roof);
  box(m.plant, -.214, eastTop + .77, -11.994, 7.613, 1.358, 13.622, f);
  box(m.stone, -.214, eastTop + 1.462, -11.994, 7.971, .19, 13.866, f);
  for (const u of [-2.152, 1.821]) {
    box(m.roof, u, eastTop + 1.654, -12.517, 2.693, .226, 8.72, f);
    top(m.iron, u - 1.098, u + 1.098, -16.477, -8.698, eastTop + 1.788, f);
  }
}

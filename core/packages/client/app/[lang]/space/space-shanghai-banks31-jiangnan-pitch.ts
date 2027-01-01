import { front, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { wireNet } from './space-shanghai-tennis';
import type { Members } from './space-shanghai-tower-members';
import { axis, signs } from './space-shanghai-banks31-jiangnan-kit';
import { footballGoal } from './space-shanghai-banks31-jiangnan-football';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import {
  clubCars, clubRows, field, parkingBay, parkingStart, pitchKey, sportsAngle, sportsOrigin,
} from './space-shanghai-banks31-jiangnan-plan';

// The main field doubles as two smaller transverse pitches. Both the
// extra penalty arcs and the small white goals show in the north view.
// https://imagepphcloud.thepaper.cn/pph/image/230/129/259.jpg
function football(k: Landscape, white: Members, posts: Members) {
  const { strip, paint, box, pad, fill } = k;
  const wire = paint('Sports netting', 0x586568, .114, .718, .061);
  const green = paint('Synthetic turf', 0x659835, .027, .851, .109);
  const pale = paint('Brushed turf', 0x76a943, .011, .852, .123);
  wireNet(wire.material);
  bedding(green.material);
  bedding(pale.material);
  const mid = (i: number) => field.reduce((v, p) => v + p[i] / 4, 0);
  const f = localFace(mid(0), mid(1), Math.atan2(field[1][1] - field[0][1], field[1][0] - field[0][0]));
  const p = (x: number, z: number): Point => {
    const [u, , v] = f(x, 0, z);
    return [u, v];
  };
  const a = 24.66, b = 41.734;
  pad(green, field, .027);
  for (let i = 0; i < 8; i++) {
    const z = -b + b * i / 4;
    fill(pale, [p(-a, z), p(a, z), p(a, z + b / 8), p(-a, z + b / 8)], .035);
  }
  const paintLine = (path: Plan, h = .051, w = .118) =>
    strip(white, path.map(([x, z]) => p(x, z)), w, h);
  function arc(x: number, z: number, radius: number, start: number, end: number, n = 12) {
    paintLine(Array.from({ length: n + 1 }, (_, i): Point => {
      const t = start + (end - start) * i / n;
      return [x + radius * Math.cos(t), z + radius * Math.sin(t)];
    }), .058);
  }
  paintLine([[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]]);
  paintLine([[-a, 0], [a, 0]], .054);
  arc(0, 0, 8.109, 0, Math.PI * 2, 32);
  paintLine([[-.154, 0], [.154, 0]], .057, .305);
  for (const s of signs) {
    for (const [half, d] of [[17.49, 14.87], [8.051, 5.156]])
      paintLine([[-half, s * b], [-half, s * (b - d)], [half, s * (b - d)], [half, s * b]], .055);
    paintLine([[-.154, s * (b - 10.01)], [.154, s * (b - 10.01)]], .057, .305);
    arc(0, (b - 10.01) * s, 8.109, -Math.PI * s / 2 - .926, -Math.PI * s / 2 + .926);
    for (const t of signs) {
      const angle = Math.atan2(-s, -t);
      arc(t * a, s * b, 1.021, angle - Math.PI / 4, angle + Math.PI / 4, 6);
      const z = s * b / 2;
      paintLine([[t * a, z - 8.172], [t * (a - 7.137), z - 8.172],
        [t * (a - 7.137), z + 8.172], [t * a, z + 8.172]], .049, .097);
      arc(t * (a - 4.588), z, 4.519, (t > 0 ? Math.PI : 0) - .971, (t > 0 ? Math.PI : 0) + .971);
    }
  }

  function goal(x: number, z: number, heading: number, small = false) {
    footballGoal(white, wire, (i, y, v = 0) => f(x + i * Math.cos(heading) - v * Math.sin(heading),
      y, z + i * Math.sin(heading) + v * Math.cos(heading)), small);
  }
  goal(0, b, 0);
  goal(0, -b, Math.PI);
  for (const s of signs) for (const t of signs) goal(s*a, t*b/2, -s * Math.PI / 2, true);

  // Leave a pedestrian gap on each side as well as two on the hall side.
  function fence(a: Point, b: Point) {
    const q = front(a, b), w = length(a, b), h = 5.078, n = Math.ceil(w / 4.35);
    sheet(wire, q, .076, h, -w / 2, w / 2, 0, 0, 0, w, h);
    for (let i = 0; i <= n; i++) {
      const u = w * (i / n - .5);
      posts.strut(q(u, -.051), q(u, h + .067), .087);
    }
    for (const y of [.143, 1.158, 3.06, h]) posts.strut(q(-w / 2, y), q(w / 2, y), .074);
  }
  fence(p(-27.01, -44.29), p(27.011, -44.29));
  fence(p(-19.671, 44.17), p(19.671, 44.17));
  for (const s of signs) {
    for (const [l, r] of [[-44.169, -1.611], [1.629, 44.149]]) {
      fence(p(s * 26.976, l), p(s * 26.976, r));
      box(posts, s * 26.876, .569, (l + r) / 2, .085, .993, r - l - .173, f);
      for (let i = 0; i < 6; i++) box(k.granite, s * 26.814, .616, l + 3.592 + 7.035 * i, .062, .639, 6.767, f);
    }
    fence(p(s * 22.391, 44.17), p(s * 26.888, 44.17));
    for (const z of [-39.362, -14.41, 14.36, 39.393]) {
      const u = s * 27.096;
      posts.strut(f(u, -.171, z), f(u, 11.473, z), .171, 6);
      box(posts, u, 11.434, z, .276, .287, 2.129, f);
      for (const t of signs) {
        box(posts, u - s * .177, 11.409, z + .462*t, .392, .736, .769, f);
        box(k.light, u - s * .391, 11.39, z + .462*t, .071, .581, .655, f);
      }
    }
  }
  return green;
}

function parking(k: Landscape, white: Members, posts: Members, grass: Members) {
  const { strip, box, fill, tree } = k;
  const asphalt = k.paint('Parking asphalt', 0x555557, .04, .829, .08, 'tarmac');
  const apron: Plan = [[7.725, -101.71], [93.587, -101.65], [93.487, -14.97],
    [88.889, -3.681], [-5.934, -3.689], [1.375, -42.035]];
  k.pad(asphalt, apron, -.031);
  for (const { x, face } of clubRows) {
    const start = parkingStart - parkingBay / 2;
    strip(white, [[x - 2.502 * face, start], [x - 2.502 * face, start + parkingBay * 30]], .103, -.012);
    for (let i = 0; i < 31; i++) {
      const z = start + parkingBay * i;
      strip(white, [[x - 2.485, z], [x + 2.485, z]], .096, -.015);
      if (i < 30) box(k.granite, x - 1.911 * face, .044, z + parkingBay / 2, .212, .149, 1.218);
    }
  }
  for (let i = 0; i < 12; i++) {
    const z = -87.32 + i * 6.59;
    strip(white, [[21.313, z - 1.582], [21.313, z + 1.582]], .097, -.011);
  }
  for (const [x, z0, z1] of [[34.545, -95.278, -13.68], [8.876, -83.95, -12.588]]) {
    fill(grass, [[x - .969, z0], [x + .969, z0], [x + .969, z1], [x - .969, z1]], .063);
    for (const s of signs) box(k.granite, x + .977*s, -.063, (z0 + z1) / 2, .191, .319, z1 - z0);
    const count = Math.round((z1 - z0) / 7.173);
    for (let i = 0; i < count; i++) tree([x, z0 + (i + .5) * (z1 - z0) / count], 4.276, .071);
  }

  parkedCars(k, white, posts, clubCars, axis);
}

// Surface and parked-bay positions are based on the 2022 park photos,
// not the present-day occupancy. Keep both original outdoor greens.
// https://imagepphcloud.thepaper.cn/pph/image/230/129/257.jpg
export const bansongPitch: ShanghaiSite = {
  key: pitchKey, ways: [], requires: [1287055056],
  build(lots, material, _font, roads) {
    const k = landscape('Expo Huangpu Football Ground', sportsOrigin, sportsAngle, lots, material, roads);
    const white = k.paint('White enamel', 0xe4e5d8, .142, .733, .089);
    const grass = football(k, white, k.steel);
    parking(k, white, k.steel, grass);
    return k.build();
  },
};

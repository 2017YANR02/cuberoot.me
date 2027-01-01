import { baskets, courts, fieldKey, schoolWay, stadium, track } from './space-shanghai-banks31-dongjiadu-shangwen-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { basket } from './space-shanghai-banks31-shiliupu-shiba-court';
import { localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, top } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Three short courts, six blue uprights and the red oval show up together
// in both the elevated south view and imagery of the finished school.
// https://image.thepaper.cn/depository/image/13/890/388.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214244/439088
function games(k: Landscape, white: Members) {
  const blue = k.paint('Blue uprights', 0x285492, .151, .494, .117);
  const green = k.paint('Rubber courts', 0x388479, .024, .81, .091, 'tarmac');
  const f = localFace(0, 0, 0), y = track.h;
  const radius = track.d / 2;
  k.pad(k.track, stadium(radius).map(k.project), y - .013);
  k.fill(green, stadium(radius - 3.894).map(k.project), y);
  const at = ([x, z]: Point): Vec3 => [x, y + .007, z];
  for (let i = 0; i <= 4; i++) {
    const r = radius - .085 - i * .942;
    const a = stadium(r - .035).map(k.project), b = stadium(r + .035).map(k.project);
    for (let j = 0; j < a.length; j++) {
      const n = (j + 1) % a.length;
      white.quad(at(a[j]), at(a[n]), at(b[n]), at(b[j]));
    }
  }
  for (const s of both) {
    const u = s * track.w / 2;
    for (let j = 0; j < 4; j++) {
      const z = s * (radius - .564 - .942 * j);
      const x = u - s * j * 1.481;
      top(white, x - .049, x + .049, z - .417, z + .417, y + .01, f);
    }
  }
  for (const u of courts) {
    const court = localFace(u, 0, 0), half = 8.191, d = 6.862;
    const line = (x: number, z: number, w: number, deep: number) =>
      top(white, x - w / 2, x + w / 2, z - deep / 2, z + deep / 2, y + .012, court);
    line(0, 0, .077, 2 * d);
    ring(white, court, 0, 1.549, 0, Math.PI * 2);
    for (const side of both) {
      const end = side * half, wing = side * (half - 4.033);
      line(end, 0, .077, 2 * d);
      line(0, d * side, 2 * half, .077);
      line(wing, 0, .071, 3.936);
      for (const s of both) line((wing + end) / 2, s * 1.968, 4.033, .071);
      ring(white, court, wing, 1.419, 0, Math.PI * 2);
      // The short courts leave less room for the arc than a regulation
      // court. Keep it off the centre circle and join the sidelines exactly.
      const start = side > 0 ? Math.PI : 0, sweep = 1.267;
      const source = half - 1.385, radius = source - 1.979;
      const toe = source - radius * Math.cos(sweep);
      ring(white, court, side * source, radius, start - sweep, start + sweep);
      for (const s of both)
        line(side * (half + toe) / 2, s * radius * Math.sin(sweep), half - toe, .078);
    }
  }
  for (const { u, sign } of baskets) {
    const frame = localFace(u - sign * 1.512, 0, -sign * Math.PI / 2);
    basket({ frame: k.steel, dark: k.granite }, frame, white, blue, k.track, y);
  }
}

function ring(m: Members, f: Face, x: number, r: number, a: number, b: number) {
  const sample = (i: number, delta: number) => {
    const t = a + (b - a) * i / 24;
    return f(x + (r + delta) * Math.cos(t), track.h + .015, (r + delta) * Math.sin(t));
  };
  for (let j = 0; j < 24; j++)
    m.quad(sample(j, -.038), sample(j + 1, -.038), sample(j + 1, .038), sample(j, .038));
}

const schoolGround: Plan = [
  [-146.1, 3692.44], [-121.36, 3694.71], [-88.81, 3691.58], [-19.94, 3681.58],
  [-7.82, 3755.92], [-34.88, 3758.56], [-87.52, 3764.73], [-147.08, 3760.23],
];
const verge: Plan = [
  [-142.11, 3696.71], [-123.14, 3699.11], [-87.24, 3695.91], [-24.27, 3686.19],
  [-22.62, 3692.38], [-84.91, 3700.61], [-122, 3705.82], [-142.23, 3707.67],
];
const shrubs: [Point, Point, number][] = [
  [[-137.71, 3698.81], [-121.97, 3700.51], 1.162],
  [[-121.47, 3700.34], [-88.19, 3697.76], 1.227],
  [[-86.11, 3697.32], [-27.27, 3688.09], 1.116],
  [[-20.26, 3709.09], [-19.28, 3716.37], 1.09],
  [[-119.48, 3758.09], [-103.41, 3759.47], 1.103],
  [[-99.13, 3760.26], [-59.18, 3760.11], 1.014],
];

function yard(k: Landscape) {
  k.pad(k.granite, schoolGround.map(k.project), -.052);
  k.fill(k.lawn, verge.map(k.project), -.041);
  const east = localFace(...k.project([-17.418, 3725.291]), -.171 - track.angle);
  const lead = [planPoint(east, -25), planPoint(east, 4.117)];
  k.strip(k.paving, lead, 7.583, -.036);
  for (const s of both) k.strip(k.granite, lead, .232, -.021, s * 3.333);
  for (const s of both) {
    box(k.steel, -1.376, .312, 2.568 * s, .18, .77, .183, east);
    box(k.light, -1.376, .61, 2.568 * s, .206, .058, .207, east);
  }
  for (const [a, b, r] of shrubs) k.shrubs(k.project(a), k.project(b), r);
  const rows: [Point, Point, number, number][] = [
    [[-139, 3700.68], [-119.32, 3703.11], 3, 7.071],
    [[-112.62, 3701.35], [-82.32, 3698.56], 4, 7.31],
    [[-82.27, 3698.39], [-30.23, 3690.47], 6, 7.089],
    [[-26.48, 3692.21], [-20.94, 3718.68], 4, 6.731],
    [[-125.63, 3756.61], [-98.22, 3760.91], 4, 6.457],
    [[-98.61, 3761.23], [-53.65, 3760.72], 6, 6.454],
  ];
  for (const [a, b, n, h] of rows)
    for (let i = 0; i < n; i++) {
      const t = (i + .375) / n;
      k.tree(k.project([a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t]), h, -.052);
    }
  for (const p of [[-24.227, 3750.35], [-18.34, 3751.34], [-48.66, 3725.58]] as Point[])
    k.tree(k.project(p), 6.737, -.048);
  for (const [a, b] of [[[-75.42, 3727.84], [-55.21, 3725.79]],
    [[-42.26, 3722.61], [-33.56, 3721.13]]] as [Point, Point][])
    k.shrubs(k.project(a), k.project(b), 1.071);
}

export const shangwenField: ShanghaiSite = {
  key: fieldKey, ways: [], requires: [schoolWay],
  build(lots, material, _font, roads) {
    const k = landscape('Shangwen athletics', track.centre, track.angle, lots, material, roads);
    const white = k.paint('Lane markings', 0xece9d9, .047, .643, .193);
    yard(k);
    games(k, white);
    return k.build();
  },
};

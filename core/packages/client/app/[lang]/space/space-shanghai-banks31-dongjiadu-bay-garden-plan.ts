import { bayObstacle, bayRect, spanFrame, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The water is on the municipal green belt between 1/2 and 7. The
// recovered lane north from Xie House ends at the short dogleg jetty.
// https://p6.itc.cn/q_70/images03/20230215/c0cc210504364461ae830f718e5512e0.jpeg
export const gardenKey = 'dongjiaduBayGarden';
export const gatesKey = 'dongjiaduBayGates';

export function soften(points: Plan, closed = false, t = .214): Plan {
  const r: Plan = closed ? [] : [points[0]];
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
    const [x, z] = points[i], [u, v] = points[(i + 1) % points.length];
    for (const a of [t, 1 - t]) r.push([x + a * (u - x), z + a * (v - z)]);
  }
  if (!closed) r.push(points[points.length - 1]);
  return r;
}

export const bayPond = soften([
  [84.18, 3782.94], [86.25, 3770.58], [82.71, 3752.92], [89.56, 3741.27],
  [97.82, 3732.14], [100.46, 3721.56], [95.77, 3708.79], [99.88, 3696.44],
  [105.88, 3691.59], [109.47, 3695.73], [109.19, 3709.58], [116.03, 3722.73],
  [122.65, 3726.86], [127.09, 3735.67], [128.26, 3746.65], [124.38, 3753.67],
  [119.18, 3764.25], [122.42, 3777.18], [119.85, 3786.75], [121.27, 3795.14],
  [118.58, 3808.22], [114.41, 3815.17], [105.22, 3823.85], [98.11, 3824.26],
  [86.32, 3822.37], [76.22, 3826.12], [68.32, 3830.84], [59.65, 3829.47],
  [52.39, 3824.14], [50.81, 3816.12], [58.94, 3818.75], [67.13, 3819.94],
  [74.18, 3816.86], [78.16, 3808.17], [87.56, 3797.13], [89.03, 3789.58],
], true, .266);

export const crossing = spanFrame([78.717, 3780.511], [130.6, 3799.1], 3.937, .179);
export const jettyEnd: Point = [90.113, 3803.6];
export const turningPad = Array.from({ length: 18 }, (_, i): Point => {
  const a = i * Math.PI / 9 - .219;
  return [jettyEnd[0] + Math.cos(a) * 3.271, jettyEnd[1] + Math.sin(a) * 3.226];
});
export const jettyStart: Point = [71.7, 3814.8];
export const jetty = spanFrame(jettyStart, jettyEnd, 3.674, .159);
export const landing = spanFrame(jettyEnd, [90.113, 3835.952], 3.674, .16);
export const quaysideTrees: [Point, number][] = [
  [[84.217, 3787.138], 7.242], [[88.942, 3779.764], 6.227],
  [[123.463, 3791.644], 6.467], [[120.851, 3800.411], 7.014],
];
export const terrace: Survey = { centre: [47.29, 3819.99], angle: .438, w: 12.984, d: 13.191, h: .177 };
export const basin: Survey = { centre: [-33.781, 3851.618], angle: .004, w: 12.785, d: 19.953, h: .297 };
export const poolTerrace: Survey = { ...basin, w: 21.979, d: 28.109, h: .067 };
export const entry: Survey = { centre: [-33.656, 3875.442], angle: .004, w: 18.462, d: 18.941, h: 5.554 };
export const lintel = bayRect(entry, 0, 9.268, 18.531, .984);
export const gatePosts = [-1, 1].flatMap(s => [-8.792, .017, 8.726].map(v => {
  const u = s * 8.881;
  return { u, v, plan: bayRect(entry, u, v, .334, .339) };
}));
// Horizontal limestone bands along New Wharf Street end at the north
// pedestrian approach to the former Zhongshan Road villa.
export const enclosures = [
  spanFrame([15.67, 3678.62], [114.54, 3664.72], .442, 2.391),
  spanFrame([129.63, 3662.54], [140.29, 3661.11], .442, 2.391),
  spanFrame([140.29, 3661.11], [155.33, 3722.04], .442, 2.391),
];

// Clip the visible pond into closed banks. Do not rely on the paved
// height alone to override a water obstacle: the swept pedestrian cylinder
// and vehicle wheels also check the individual perimeter segments.
function bank(points: Plan, frame: Survey, side: number, clearance: number): Plan {
  const [x, z] = frame.centre, cos = Math.cos(frame.angle), sin = Math.sin(frame.angle);
  const offset = ([a, b]: Point) => side * (cos * (b - z) - sin * (a - x)) - clearance;
  const out: Plan = [];
  let p = points[points.length - 1];
  for (const q of points) {
    const u = offset(p), v = offset(q);
    if (u * v < 0)
      out.push([p[0] + (q[0] - p[0]) * u / (u - v), p[1] + (q[1] - p[1]) * u / (u - v)]);
    if (v >= 0) out.push(q);
    p = q;
  }
  return out;
}

function ponds() {
  const north = bank(bayPond, crossing, -1, crossing.d / 2 - .139);
  const south = bank(bayPond, crossing, 1, crossing.d / 2 - .139);
  const half = landing.d / 2 - .113;
  const left = bank(south, landing, 1, half);
  const east = bank(south, landing, -1, half);
  // Only the last leg is aligned with the historic lane. Join its two
  // sides under the water north of the bend.
  const turn = { ...jetty, centre: jettyEnd, angle: 0 };
  const tip = bank(bank(bank(south, landing, 1, -half), landing, -1, -half), turn, -1, 1.927);
  // The west lobe curls back past the start of the jetty. Stop clipping
  // there so no artificial chord cuts across the dry approach.
  const end = { ...landing, centre: jettyStart };
  const face = { ...terrace, angle: terrace.angle - Math.PI / 2 };
  const west = bank(bank(left, end, 1, 0), face, 1, terrace.w / 2);
  const elbow = bank(left, end, -1, 0);
  return [north, east, tip, west, bank(elbow, jetty, 1, jetty.d / 2 - .1), bank(elbow, jetty, -1, jetty.d / 2 - .1)];
}

export function bindBayGarden(terrain: ShanghaiTerrain, walls: ShanghaiPolygon[], overhead: ShanghaiPolygon[],
  keys: ReadonlySet<string>) {
  if (keys.has(gardenKey)) {
    // The terrain drops building boundaries below world y=.4. Give the
    // pond a low collision rim with its top just above that threshold.
    for (const [i, p] of ponds().entries()) walls.push(bayObstacle('pond/' + i, p, 1.063));
    for (const [i, b] of enclosures.entries()) walls.push(bayObstacle('north-wall/' + i, bayRect(b), b.h));
    for (const [i, [[x, z]]] of quaysideTrees.entries()) {
      const ring = Array.from({ length: 12 }, (_, j): Point => {
        const a = .101 + j * Math.PI / 6;
        return [x + Math.cos(a) * 1.957, z + Math.sin(a) * 1.957];
      });
      walls.push(bayObstacle('tree-bed/' + i, ring, 1.067));
    }
    for (const b of [crossing, landing, jetty, terrace]) terrain.addPaving(bayRect(b), () => b.h - .65);
    terrain.addPaving(turningPad, () => -.463);
  }
  if (keys.has(gatesKey)) {
    walls.push(bayObstacle('reflecting-pool', bayRect(basin), 1.063));
    walls.push(bayObstacle('marker', lintel, entry.h));
    for (const [i, post] of gatePosts.entries()) walls.push(bayObstacle('gate/' + i, post.plan, entry.h));
    overhead.push(bayObstacle('pergola', bayRect(entry), entry.h, 4.693));
    terrain.addPaving(bayRect(poolTerrace), () => poolTerrace.h - .65);
    terrain.addPaving(bayRect(entry, 0, -.414, 17.26, 18.192), () => -.585);
  }
}

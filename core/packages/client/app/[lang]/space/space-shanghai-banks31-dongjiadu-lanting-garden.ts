import { grove } from './space-shanghai-banks31-dongjiadu-lanting-beds';
import { garden } from './space-shanghai-banks31-dongjiadu-lanting-paths-plan';
import { footprint, lane, places, type Place, type Rect } from './space-shanghai-banks31-dongjiadu-lanting-place';
import { ruyi } from './space-shanghai-banks31-dongjiadu-lanting-plan';
import { course } from './space-shanghai-banks31-dongjiadu-lanting-skin';
import { blooms } from './space-shanghai-banks31-dongjiadu-planting';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { zhongfuWay } from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { between, front, length, localFace, sides, type Plan, type Point } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The pool sits level with the courtyard. The bronze rim and planted
// oval return down into the water. Do not cap the rim over the water.
// https://static.goa.com.cn/f1f1fa3f4f0f48678bd5322c6b330f9b.jpg
const level = lane + .051;
function pool(k: Landscape, pool: Rect, water: Members, bronze: Members) {
  const { x, z, w, d } = pool;
  course(pool, level, .569, 5, [
    [0, -.136, k.granite], [0, .075, k.steel], [.074, .075, bronze],
    [.277, .068, k.granite], [.291, .046, k.steel], [.291, -.056, k.steel],
  ], [x, z]);
  k.fill(water, footprint(pool, .569, .278), level);
  for (const s of both) {
    const n = Math.max(1, Math.floor(w / 2.949));
    for (let j = 0; j < n; j++) {
      const u = x + w * ((j + .5) / n - .5), v = z + s * (d / 2 - .186);
      box(k.steel, u, level + .069, v, .608, .025, .144);
      box(k.light, u, level + .082, v, .416, .011, .074);
    }
  }
}

// Keep the short, branching ornamental tree at the scale of the
// walkway. Its leaning trunk and two low forks are exposed over the pool.
function island(k: Landscape, b: Rect, bronze: Members, petals: Members, west: boolean) {
  const f = localFace(b.x + (west ? .123 : -.112) * b.w, b.z, west ? -.321 : .637);
  const rim = ellipse(3.921, 2.569, 24);
  loft(bronze, f, 0, 0, rim, [[lane - .119, .939], [lane + .249, 1]]);
  loft(k.lawn, f, 0, 0, rim, [[lane + .236, .966], [lane + .307, .958]]);
  const foot = f(.033, lane + .247, 0);
  const bend = f(-.293, 1.397, .102), fork = f(.202, 2.341, .084);
  k.bark.strut(foot, bend, .359, 8);
  k.bark.strut(bend, fork, .264, 7);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.39996, cos = Math.cos(a), sin = Math.sin(a);
    const start = i % 3 ? fork : bend;
    const h = i % 3 ? 2.541 + .295 * Math.cos(i) : 1.947;
    const branch: Vec3 = f(cos * .964, h, sin * .664);
    k.bark.strut(start, branch, .123, 5);
    k.bark.strut(f(.021, lane + .551, 0), f(cos * .655, lane + .258, sin * .529), .118, 5);
    for (let j = 0; j < 3; j++) {
      const angle = a + (j - 1) * .514;
      const x = Math.cos(angle) * (j === 1 ? 1.212 : 1.883);
      const z = Math.sin(angle) * (j === 1 ? 1.131 : 1.626);
      const y = h + .478 + .764 * (j % 2);
      const q = f(x, y, z);
      k.bark.strut(branch, q, .073, 4);
      k.crown(k.canopy, q[0], q[1] + .214, q[2], 1.076, .677);
      blooms(petals, q[0], q[2], q[1] + .126, 1.122, 2.176 * i + j);
    }
  }
}

function bollard(k: Landscape, x: number, z: number) {
  box(k.granite, x, lane + .119, z, .321, .284, .322);
  box(k.steel, x, lane + .511, z, .191, .633, .195);
  box(k.light, x, lane + .842, z, .201, .149, .202);
  box(k.steel, x, lane + .947, z, .27, .081, .268);
}

function hedge(k: Landscape, p: Place, bed: Plan, index: number, flower: Members) {
  k.fill(k.lawn, bed, lane + .083);
  const { trees } = grove(p);
  const planted: Point[] = [];
  sides(bed, (a, b, i, span) => {
    const f = front(a, b);
    box(k.granite, 0, lane + .032, 0, span + .064, .168, .141, f);
    const count = Math.floor(span / 1.613);
    for (let j = 0; j < count; j++) {
      const phase = (j + 1.293 * i + index * 2.784) * 2.3266;
      const c = between(a, b, (j + .5) / count);
      const inset = .762 + .115 * Math.cos(phase);
      const x = c[0] + (a[1] - b[1]) * inset / span;
      const z = c[1] + (b[0] - a[0]) * inset / span;
      const q: Point = [x, z];
      if (clears(q, bed, 0) || planted.some(point => length(point, q) < 1.043)) continue;
      if (trees.some(([u, v]) => Math.hypot(x - u, z - v) < .566)) continue;
      planted.push(q);
      if (j % 7 === 4 && i % 2 === 0) {
        bollard(k, x, z);
        continue;
      }
      const r = .946 + .143 * Math.sin(phase + .35);
      const h = .474 + .132 * Math.cos(phase);
      k.crown(k.hedge, x, lane + h * .627, z, r, h);
      if (i === index % bed.length && j % 4 === 3)
        blooms(flower, x, z, lane + h * 1.479 - .334, r * .998, phase);
    }
  });
}

export const lantingGardens: ShanghaiSite[] = places.map(p => ({
  key: p.gardenKey, ways: [], requires: [zhongfuWay],
  build(lots, material, _font, roads) {
    const k = landscape('Lanting ' + (p.west ? 'west' : 'east') + ' gardens', ruyi.centre, ruyi.angle, lots, material, roads);
    const water = k.paint('Pool', 0x394b4f, .426, .169, .002);
    reflectivePool(water.material);
    const bronze = k.paint('Bronze', 0xae875c, .617, .259, .095);
    const flower = k.paint('Spring blossom', 0xe3b4a4, .054, .923, .081);
    const g = grove(p), { pools } = garden(p);
    for (const b of pools) pool(k, b, water, bronze);
    island(k, pools[0], bronze, flower, p.west);
    for (const [i, bed] of g.beds.entries()) hedge(k, p, bed, i, flower);
    for (const [x, z, h] of g.trees) k.tree([x, z], h, lane + .026);
    return k.build();
  },
}));

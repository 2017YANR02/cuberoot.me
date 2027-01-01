import { heritageFinish } from './space-bund-heritage-finish';
import { arbour } from './space-shanghai-banks31-dongjiadu-haiqi-arbour';
import { gardenKey } from './space-shanghai-banks31-dongjiadu-haiqi-court-plan';
import { ornaments } from './space-shanghai-banks31-dongjiadu-haiqi-flower';
import { beds, circle, grove, knots, paths } from './space-shanghai-banks31-dongjiadu-haiqi-garden-plan';
import { gardenFloor, haiqiTowers } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { between, length, sides, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';

const base = gardenFloor;

// A low, interlocking parterre, round grove and a shaded wood trellis.
// The source photograph predates most of the high canopy in current imagery.
// https://img1.soufunimg.com/viewimage/agents/2011_02/16/75/35/sh/houseinfo/405276415900/1400x1050.jpg?t=1
function edge(k: Landscape, ground: Members, plan: Plan, h: number) {
  k.fill(ground, plan, base + h);
  sides(plan, ([x, z], [u, v], _i, w) => {
    k.granite.quad([x, base - .036, z], [x, base + h, z],
      [u, base + h, v], [u, base - .036, v], 0, 0, w, h);
  });
}

function hedge(k: Landscape, [x, z]: Point, r: number, y: number) {
  const n = .11 * Math.sin(3.371 * x + 6.614 * z);
  k.crown(k.hedge, x, base + y, z, r * (1 + n), .624 * r);
}

function parterre(k: Landscape, m: Members) {
  for (const [i, knot] of knots.entries()) {
    const line = knot.map(k.project);
    k.strip(m, line, 2.271, base + .181 + i * .005);
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1], b = line[j], n = Math.ceil(length(a, b) / .864);
      for (let i = 0; i < n; i++)
        hedge(k, between(a, b, (i + .5) / n), .929, .493);
    }
  }
  const [x, z] = k.project(grove);
  edge(k, k.lawn, circle([x, z], 7.432), .174);
  for (const r of [3.364, 6.94]) {
    const ring = circle([x, z], r, 34);
    k.strip(k.granite, [...ring, ring[0]], .641, base + .186);
    for (const [j, p] of ring.entries())
      if (r > 4 || j % 2 === 0) hedge(k, p, r < 4 ? .89 : .953, .555);
  }
}

function highTrees(k: Landscape) {
  const limits = haiqiTowers.map(b => k.plan(b.way));
  for (const [i, bed] of beds.entries()) {
    const p = bed.map(k.project);
    edge(k, k.lawn, p, .165);
    if (i === 8) continue;
    const us = p.map(q => q[0]), vs = p.map(q => q[1]);
    const minX = Math.min(...us), maxX = Math.max(...us);
    const minZ = Math.min(...vs), maxZ = Math.max(...vs);
    const middle: Point = [us.reduce((a, b) => a + b, 0) / p.length, vs.reduce((a, b) => a + b, 0) / p.length];
    sides(p, (a, b, j, w) => {
      const n = Math.ceil(w / 1.432);
      for (let t = 0; t < n; t++) {
        const c = between(between(a, b, (t + .5) / n), middle, .144);
        hedge(k, c, 1.157 + .112 * Math.sin(j + t * 11), .423);
      }
    });
    for (let z = minZ + 1.22; z < maxZ; z += 6.539) {
      for (let x = minX + 1.118; x < maxX; x += 6.241) {
        const jitter: Point = [x + .793 * Math.cos(53.735 * z), z + .458 * Math.sin(x * 34.793)];
        const h = 6.732 + 1.346 * Math.cos(jitter[1] * 5.073 + jitter[0]);
        if (clears(jitter, p, 0) || limits.some(q => !clears(jitter, q, h * .52 + 1.92))) continue;
        k.tree(jitter, h, base + .129);
      }
    }
  }
}

export const haiqiGarden: ShanghaiSite = {
  key: gardenKey, ways: [], requires: haiqiTowers.map(b => b.way),
  build(lots, material, _font, roads) {
    const k = landscape('Haiqi roof garden', [0, 3460], 0, lots, material, roads);
    const light = k.paint('Pale stone', 0xcfc5b5, .049, .737, .082, 'promenade');
    const wood = k.paint('Pergola timber', 0x784c31, .063, .648, .061);
    heritageFinish(wood.material, 'wood');
    for (const [i, p] of paths.entries()) {
      const w = i === 0 ? 4.295 : i === 1 ? 3.145 : 2.213;
      k.strip(k.granite, p.map(k.project), w, base + .009 + i * .005);
      k.strip(light, p.map(k.project), w - .421, base + .012 + i * .005);
    }
    highTrees(k);
    parterre(k, light);
    arbour(k, wood);
    ornaments(k, wood);
    return k.build();
  },
};

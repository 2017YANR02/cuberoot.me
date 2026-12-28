import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, between, length, offsetPoint, type Lot, type Plan, type Point } from './space-shanghai-block';
import { avenueTree } from './space-shanghai-avenue';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// OpenStreetMap contributors, huangpu.json, ODbL. The origin is the junction
// of paths 1038601332 and 1038601335 in park 450545076. +X points inland.
// Follow the five vertices of way/64378279, not the old east-west camera ray.
export const revision = 'qiantan-public-riverfront-20261227-friendship-park';
export const anchor: Point = [-3034.2, 10341.2];
const local = (x: number, z: number): Point => [x - anchor[0], z - anchor[1]];
const shore: Plan = [
  local(-3042.5, 10318.7), local(-3048.1, 10339.4), local(-3054.8, 10362.7),
  local(-3059.1, 10381.6), local(-3069.3, 10435.5),
];
// Keep the cycleway on its surveyed inland alignment (way/730536946).
// The red strip beside the river is a running track. These routes never
// cross the long building between them, even in the extended 6 m buffer.
const cycle: Plan = [local(-2929.4, 10306.8), local(-2931.7, 10320.6), local(-2932.1, 10341.5)];
export const sourceGuard = {
  path: 'core/packages/client/public/assets/space/shanghai-v1/huangpu.json',
  sha256: 'fda51f2ad4724acbdc2dc4f5f1fa9422bb29c1791eb1c33ecc479aac9bce9bbb',
  expandedBuildingClearance: 6,
  park: 450545076, bank: 64378279, cycle: 730536946, neighbour: 865188886,
} as const;

// Build both metadata and surfaces from the same sections. A bounding
// rectangle alone would incorrectly extend the walk out over the Huangpu.
export type Segment = {
  id: string;
  x0: number; x1: number; z0: number; z1: number;
  points: Plan;
  features: readonly string[];
};
function segment(id: string, points: Plan, features: readonly string[]): Segment {
  const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
  return { id, points, features, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}
// Both southbound strips are wound west to east, including the paint.
// offsetPoint's positive normal faces west on the East Bank.
const alongCycle = (east: number): Plan => cycle.map((_, i) => offsetPoint(cycle, i, -east));
const alongShore = (east: number): Plan => shore.map(([x,z]) => [x + east,z]);
function band(edge: (east: number) => Plan, lo: number, hi: number): Plan {
  return edge(lo).concat(edge(hi).reverse());
}
function bankX(z: number) {
  const i = shore.findIndex(p => p[1] >= z);
  if (i < 0 || z < shore[0][1]) throw Error('Outside Qiantan surveyed frontage');
  if (!i) return shore[0][0];
  const a = shore[i-1], b = shore[i];
  return between(a, b, (z - a[1]) / (b[1] - a[1]))[0];
}
// GLB root/69 is at -0.75 and the path in root/2/3 is at -0.64. Keep the
// new wearing surface 3.5 cm clear of the old path. Only the river-side
// flagstones rise towards the coping. The block origin is at -0.65.
const width = 13.8, level = .045, lip = .21, deck = .084;
const walk = segment('river-walk', band(alongShore, .47, 5.8), ['lower-deck', 'river-rail']);
const run = segment('jogging-path', band(alongShore, 5.8, 9.2), ['running-track']);
const inland = segment('inland-walk', band(alongShore, 9.2, width), ['upper-promenade', 'planters', 'tree-line']);
const approach = segment('garden-path', [
  [bankX(17) + width, 17], [bankX(20.5) + width, 20.5], [27,20.5], [27,17],
], ['upper-promenade']);
const court = segment('garden-court', [[27,15],[27,27],[37,27],[37,15]], ['pavilion', 'tree-line']);
const greenway = segment('east-bank-cycleway', band(alongCycle, -1, 1), ['cycle-track']);
export const safeSegments: readonly Segment[] = [walk, run, inland, approach, court, greenway];
const heights = (s: Segment) => s.points.map((_, i) => s === walk && i < shore.length ? lip : level);
export const walkSurfaces = safeSegments.map(s => ({
  id: s.id, kind: s === greenway ? 'bike' as const : 'walk' as const,
  minX: s.x0, maxX: s.x1, minZ: s.z0, maxZ: s.z1, points: s.points, y: level,
  levels: heights(s),
}));

// Additional centroids from park way/450545076 north and east of the
// promenade. Keep the trees, replacing the original solid ellipsoids.
const grove: Plan = [
  [-2993.7,10200.4],[-3027.9,10276.8],[-2910.6,10417.8],[-3008,10235.5],[-3026,10299.5],
  [-2910.1,10403.2],[-2948.4,10234.7],[-2897.9,10220.7],[-2908.1,10238],
];
export function bindQiantanPark(root: THREE.Group, datum: number, terrain?: ShanghaiTerrain) {
  for (const s of safeSegments) {
    const plan = s.points.map(([x,z]): Point => [x + anchor[0], z + anchor[1]]);
    terrain?.addPaving(plan, (x,z) => {
      if (s === court && Math.abs(x-anchor[0]-32) <= 2.9 && Math.abs(z-anchor[1]-21) <= 2.9)
        return datum + level + deck;
      if (s !== walk) return datum + level;
      const d = x - anchor[0] - bankX(z-anchor[1]);
      return datum + THREE.MathUtils.lerp(lip, level, THREE.MathUtils.clamp((d-.47)/(5.8-.47),0,1));
    });
  }
  const world = new THREE.Matrix4(), p = new THREE.Vector3();
  root.traverse(node => {
    if (!(node instanceof THREE.InstancedMesh) || !(node.userData.spaceParkTrees ||
      (node.userData.spaceId === 'root/148' && node.geometry.attributes.position?.count === 240))) return;
    let kept = 0;
    for (let i = 0; i < node.count; i++) {
      node.getMatrixAt(i, world);
      p.setFromMatrixPosition(world);
      const [x, z] = local(p.x, p.z);
      if (z >= walk.z0 && z <= walk.z1 && x >= bankX(z) - 4 && x <= bankX(z) + 22) continue;
      if (grove.some(([u,v]) => Math.abs(p.x-u) < .1 && Math.abs(p.z-v) < .1)) continue;
      if (i !== kept) node.setMatrixAt(kept, world);
      kept++;
    }
    if (kept === node.count) return;
    node.count = kept;
    node.instanceMatrix.needsUpdate = true;
  });
}

export function qiantanRiverfrontPublicSafe(lots: Lot, material: MaterialFactory, _font: Font) {
  const { g, finish, group } = block('Qiantan Friendship Park river walk', anchor, lots, material);
  const stone = exteriorFinish(finish('Granite promenade', 0xb5b1a8, .04, .72, .044), 'promenade');
  const pale = exteriorFinish(finish('Limestone coping', 0xd4cec1, .025, .67, .052), 'court');
  const plinth = exteriorFinish(finish('Basalt revetment', 0x555855, .06, .78, .025), 'ashlar');
  const rubber = finish('Oxide red running track', 0x9b473b, .01, .89, .026);
  const asphalt = finish('Greenway wearing course', 0x506560, .01, .88, .023);
  const wood = exteriorFinish(finish('Oiled timber', 0x925d37, .015, .64, .116), 'timber');
  const steel = finish('Painted steel', 0x384447, .46, .42, .044);
  const silver = finish('Brushed rail', 0xabb4af, .57, .33, .07);
  const lamp = finish('Recessed amber diffusers', 0xffce8b, .02, .36, .94);
  const leaves = plantMaterial(finish('Riverside foliage', 0xb2d59b, .01, .89, .028));
  const shrubs = bedding(finish('Planter foliage', 0x617e42, .01, .91, .037));
  const flowers = bedding(finish('Hydrangea heads', 0xb0acca, .01, .91, .061));
  const rails = new Members(g, silver), joinery = new Members(g, wood), roof = new Members(g, steel);
  const box = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
    g.box([w,h,d], [x,y,z], m);
  // Each strip has two chains of points in opposite directions. Bound the
  // exposed edges only. Adjacent strips share a seam without buried walls.
  const paving = new Members(g, stone), limestone = new Members(g, pale);
  const red = new Members(g, rubber), green = new Members(g, asphalt), basalt = new Members(g, plinth);
  function strip(points: Plan, surface: Members, levels: number[] | number, sides: 'both' | 'right' | 'ends' | 'paint') {
    const n = points.length;
    const v = (i: number, y = typeof levels === 'number' ? levels : levels[i]): Vec3 => [points[i][0], y, points[i][1]];
    const close = (i: number, j: number) => surface.quad(v(i,-.38),v(j,-.38),v(j),v(i));
    for (let i = 0; i < n / 2 - 1; i++) {
      surface.quad(v(i), v(i+1), v(n-2-i), v(n-1-i));
      if (sides === 'both') close(i, i+1);
      if (sides === 'both' || sides === 'right') close(n-2-i, n-1-i);
    }
    if (sides !== 'paint') {
      close(n-1,0);
      close(n/2-1,n/2);
    }
  }
  strip(walk.points, paving, heights(walk), 'ends');
  strip(run.points, red, level, 'ends');
  strip(inland.points, paving, level, 'right');
  strip(approach.points, paving, level, 'ends');
  strip(court.points, limestone, level, 'both');
  strip(greenway.points, green, level, 'both');
  // A continuous wall extends down past the waterline. The white lines
  // are paint films, without the former pair of overlapping stone slabs.
  strip(band(alongShore, 0, .47), basalt, lip + .105, 'both');
  for (const line of [band(alongShore, 5.96, 6.024), band(alongShore, 9.04, 9.104),
    band(alongCycle, -.94, -.87), band(alongCycle, .87, .94)]) strip(line, limestone, level + .009, 'paint');
  for (const part of [paving,limestone,red,green,basalt]) part.flush();
  for (let i = 1; i < shore.length; i++) {
    const a = shore[i-1], b = shore[i], span = length(a,b), n = Math.ceil(span / 2.38);
    const at = (t: number, h: number): Vec3 => {
      const [x,z] = between(a,b,t);
      return [x + .23, lip + h, z];
    };
    // End each rail inside its post to keep adjacent bends from sharing
    // a top face. Cap the two ends and the three changes of direction.
    const inset = .019 / span;
    for (const h of [.26,.48,.7,.92,1.16]) rails.strut(at(inset,h), at(1-inset,h), h > 1 ? .078 : .033, 6);
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      rails.strut(at(j/n,.12), at(j/n,1.16), .082);
      g.box([.16,.08,.16], at(j/n,.145), steel);
      if (!j || j === n) g.box([.106,.104,.106], at(j/n,1.16), steel);
    }
  }

  // Park photographs show pale rectangular planters, dark lamps and a red
  // track. Heights, planting intervals and seating bays are estimates.
  // https://touch.travel.qunar.com/comment/10156134788
  // https://www.pudong.gov.cn/zwgk/14482.gkml_ywl_lhlygl/2026/43/351183.html
  function planter(x: number, z: number, ground: number) {
    box(pale, x,ground + .24,z, 1.16,.48,3.8);
    box(plinth, x,ground + .49,z, 1.01,.035,3.62);
    for (let j = 0; j < 4; j++) {
      const u = z - 1.32 + j * .88, h = .33 + .06 * Math.cos(z + j);
      g.add(new THREE.IcosahedronGeometry(.52, 0).scale(1,h / .52,1.32), shrubs, [x,ground + .6,u]);
      const bud = new THREE.IcosahedronGeometry(.166 + .038 * Math.sin(3 * u), 0);
      g.add(bud, flowers, [x + .18 * Math.cos(7 * u), ground + .58 + h, u + .17 * Math.sin(u)]);
    }
  }
  function bench(x: number, z: number, floor: number) {
    for (const t of [-1.05,1.05]) {
      box(steel, x,floor + .2,z + t, .52,.4,.105);
      box(steel, x + .23,floor + .58,z + t, .067,.59,.08);
    }
    for (const u of [-.2,0,.2]) box(wood, x + u,floor + .44,z, .186,.08,2.75);
    for (const h of [.66,.83]) box(wood, x + .164,floor + h,z, .065,.137,2.75);
  }
  for (const z of [-14, 5, 31, 49, 69, 86]) {
    const x = bankX(z);
    planter(x + 12.48, z, level);
    bench(bankX(z + 4.5) + 11.86, z + 4.5, level);
    const pole = x + 5.21;
    box(steel, pole,level + 2.18,z, .13,4.36,.13);
    box(steel, pole - .45,level + 4.42,z, 1.17,.12,.21);
    box(lamp, pole - .72,level + 4.34,z, .58,.052,.158);
    const r = 2.4 + .36 * Math.sin(z);
    avenueTree(g, [x + 17.6,-.1,z, 2.32,3.95 + Math.cos(z),r,r * .94,z,6], wood, leaves);
  }

  // Break up the formal river row on the grass side. Keep the sight line
  // from the path to the pavilion, and the centre of the cycle track clear.
  for (const [u,v] of grove) {
    const [x,z] = local(u,v);
    avenueTree(g, [x,-.1,z,2.8,5.8 + Math.sin(x),3.7,3.15,z,2], wood, leaves);
  }
  for (const z of [-19,-8,-2,10,25,36,42,54,61,76,81,91]) {
    const x = bankX(z) + 16.5 + 1.24 * Math.sin(z);
    avenueTree(g, [x,-.1,z,2.52,4.8 + Math.sin(z),3.1,2.57,z,z > 35 ? 2 : 7], wood, leaves);
  }
  for (const side of [-1,1]) {
    for (let i = 0; i < 5; i++) {
      const [x,z] = between(cycle[0], cycle[2], (i + (side < 0 ? .2 : .6)) / 5);
      avenueTree(g, [x + side * (4.1 + .67 * Math.cos(i)), -.1, z, 2.7, 4.9 + .85 * Math.cos(z),
        3.3, 3.05, x, i % 3 === 0 ? 7 : 2], wood, leaves);
    }
    for (let i = 0; i < 7; i++) {
      const z = 21 + side * (6.8 + .29 * Math.sin(i)), x = 28 + 1.28 * i;
      g.add(new THREE.IcosahedronGeometry(.9, 1).scale(1.28,.56 + .18 * Math.cos(i),1), shrubs, [x,.2,z]);
      for (let j = 0; j < 3; j++) {
        g.add(new THREE.IcosahedronGeometry(.126 + .023 * j, 1), flowers,
          [x + .4 * (j-1),.56 + .17 * Math.cos(i+j), z - side * .54]);
      }
    }
  }
  // The park visitor's account identifies a four-sided timber shelter.
  // The exact position, hipped roof pitch and detailing are inferred within
  // the park. Both sides of the central aisle remain open.
  // https://www.oldkids.cn/blog/view.php?bid=1254797
  const px = 32, pz = 21;
  const p = (x: number, y: number, z: number): Vec3 => [px + x,level + y,pz + z];
  const signs = [-1,1] as const;
  box(wood, px,level + deck / 2,pz, 5.8,deck,5.8);
  for (const a of signs) {
    const x = 2.13 * a;
    box(wood, px + x,level + 2.86,pz, .19,.26,5.44);
    box(wood, px,level + 2.86,pz + x, 4.26 - .19,.26,.19);
    for (const b of signs) {
      const z = 2.13 * b;
      g.box([.39,.3,.39], p(x,deck + .15,z), plinth);
      g.box([.227,2.36,.227], p(x,1.563,z), wood);
      g.box([.32,.117,.32], p(x,2.68,z), steel);
      joinery.strut(p(x,2.08,z), p(x - .76 * a,2.79,z), .126);
      joinery.strut(p(x,2.08,z), p(x,2.79,z - .76 * b), .126);
      g.box([.26,.06,.26], p(x - .35 * a,2.7,z), lamp);
    }
  }
  const corners: Plan = [[-1,-1],[-1,1],[1,1],[1,-1]];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i], b = corners[(i + 1) % corners.length];
    const edge = (u: number, h: number, r = 3.28) => {
      const [x,z] = between(a,b,u);
      return p(x * r,h,z * r);
    };
    // Raised hip seam, folded fascia, boarded underside and exposed rafters.
    roof.triangle(edge(0,3.08), edge(1,3.08), p(0,4.46,0));
    roof.quad(edge(0,2.94), edge(1,2.94), edge(1,3.08), edge(0,3.08));
    joinery.triangle(edge(1,2.94), edge(0,2.94), p(0,4.32,0));
    roof.strut(edge(0,3.105), edge(0,4.445,.095), .092);
    const trim = i % 2 ? .0515 / 6.56 : 0;
    joinery.strut(edge(trim,2.91), edge(1-trim,2.91), .103);
    for (let j = 1; j < 10; j++) {
      const t = j / 10;
      joinery.strut(edge(t,2.89), edge(t,4.21,.156), .078);
      if (j % 2) roof.strut(edge(t,3.101), edge(t,4.39,.21), .045);
    }
  }
  const cap = new THREE.CylinderGeometry(.12,.21,.18,8);
  g.add(cap, steel, p(0,4.49,0));
  bench(px + 1.86, pz, level + deck);
  for (const a of signs) {
    planter(px + 4.1, pz + a * 2.1, level);
    avenueTree(g, [px + 2,-.1,pz + a * 9, 2.5,4.1,2.46,2.13,a * .37,6], wood, leaves);
  }
  for (const part of [rails,joinery,roof]) part.flush();

  const result = group();
  result.userData.spaceQiantanRiverfrontRevision = revision;
  result.userData.spaceQiantanRiverfrontSourceGuard = sourceGuard;
  result.userData.spaceWalkSurfaces = walkSurfaces;
  result.userData.spaceRiverfrontAnchor = anchor;
  result.userData.spaceRiverfrontFeatures = [...new Set(safeSegments.flatMap(s => s.features))];
  result.userData.spaceRiverfrontSafeSegments = safeSegments;
  return result;
}

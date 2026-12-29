import type { BufferGeometry } from 'three';
import { woodBend, woodPlan, woodRoof } from './space-shanghai-bank-e02';
import { between, length, type Point } from './space-shanghai-block';
import { expand, roof, signs } from './space-shanghai-qiantan-taikoo-kit';
import type { course } from './space-shanghai-qiantan-taikoo-loop';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export type WoodFinish = 'wood' | 'teak' | 'dark' | 'glass' | 'metal' | 'track' | 'lamp';
export type WoodBatches = Record<WoodFinish, Members>;
export type WoodRoute = ReturnType<typeof course>;

// OSM 1206370540 on the riverfront-20261226 export. Check the actual
// crossing faces, not their order in Blender's indexed or the worker's
// unindexed mesh. Any changed survey leaves the existing balustrade intact.
const edge = woodRoof(woodPlan([
  [-2118.8, 10841.4], [-2088.7, 10848.9], [-2072.7, 10919.4], [-2137.5, 10904.3],
]));
const profiles = [
  // The third value is the exposed edge where the old material enters
  // the solid cap. Terminate the new pieces there instead of burying them.
  ['wood', [[.228, -.31], [.228, .23, .179]]],
  ['wood', [[-.114, 0], [-.114, .224, .179]]],
  ['teak', [[.262, .28], [-.158, .28], [.262, .179], [-.158, .179]]],
  ['glass', [[-.045, .27, .28], [-.045, 1.191, 1.159]]],
  ['dark', [[.006, 1.244], [-.096, 1.244], [.006, 1.159], [-.096, 1.159]]],
] as const;
const c = Math.cos(woodBend.bearing), s = Math.sin(woodBend.bearing);

// Find each side of the bridge independently. At its southern landing
// the two rails reach the timber facade more than 2.5 metres apart.
function gate(path: WoodRoute, edgeIndex: number) {
  const rail = expand(edge, -.045), a = rail[edgeIndex], b = rail[(edgeIndex + 1) % edge.length];
  const w = length(a, b), dx = (b[0] - a[0]) / w, dz = (b[1] - a[1]) / w;
  const along = ([x,,z]: Vec3) => (x-a[0])*dx + (z-a[1])*dz;
  const distance = ([x,,z]: Vec3) => (x-a[0])*dz - (z-a[1])*dx;
  const point = (u: number, h: number, out = 0): Vec3 =>
    [a[0] + u*dx + out*dz, roof + h, a[1] + u*dz - out*dx];
  const enter = edgeIndex === 20;
  const ends = signs.map(sign => {
    const side = sign * (woodBend.half + .016);
    let low = enter ? 50 : 98, high = enter ? 55 : 102;
    for (let i = 0; i < 18; i++) {
      const d = (low + high) / 2;
      if ((distance(path.section(d, side)) > 0) === enter) low = d;
      else high = d;
    }
    const d = (low + high) / 2;
    const u = along(path.section(d, side)) + (enter ? -sign : sign) * .48;
    return { sign, u, d: d + (enter ? -.68 : .68), at: (h: number, out = 0) => point(u, h, out) };
  });
  const [left, right] = enter ? [ends[1].u, ends[0].u] : [ends[0].u, ends[1].u];
  return { ends, left, right, point, along, edgeIndex };
}
export type WoodGate = ReturnType<typeof gate>;

type Vertex = { p: Vec3; uv: Point; u: number };

// Clip each source face twice and interpolate its existing UVs. Only the
// portion within the opening disappears. The rest of both long rail runs
// keeps its material and winding, including the inside of the kick plate.
function keepSide(input: Vertex[], end: number, side: number, batch: Members) {
  const output: Vertex[] = [];
  for (let i = 0; i < input.length; i++) {
    const a = input[i], b = input[(i+1) % input.length];
    if (side*(a.u-end) > 0) output.push(a);
    if ((a.u-end)*(b.u-end) >= 0) continue;
    const t = (end-a.u)/(b.u-a.u);
    const p: Vec3 = [a.p[0]+(b.p[0]-a.p[0])*t, a.p[1]+(b.p[1]-a.p[1])*t, a.p[2]+(b.p[2]-a.p[2])*t];
    output.push({ p, uv: between(a.uv, b.uv, t), u: end });
  }
  for (let i = 2; i < output.length; i++) {
    const a = output[0], b = output[i-1], d = output[i];
    batch.triangle(a.p, b.p, d.p, ...a.uv, ...b.uv, ...d.uv);
  }
}

function trim(geometry: BufferGeometry, gate: WoodGate, profile: readonly (readonly [number, number, number?])[],
  batch: Members, remove: Set<number>) {
  const { position, uv } = geometry.attributes, index = geometry.index?.array;
  const corners = profile.flatMap(([out, h]) => {
    const list = expand(edge, out);
    return [gate.edgeIndex, (gate.edgeIndex+1) % list.length].map(i => {
      const [x, z] = list[i];
      return [x, roof+h, z] as Vec3;
    });
  });
  const match = (i: number) => {
    const y = position.getY(i) - .21;
    if (y < roof-.311 || y > roof+1.245) return -1;
    const x = position.getX(i), z = position.getZ(i);
    return corners.findIndex(([u,h,v]) => Math.abs(h-y) < .00004 &&
      Math.abs(x*c+z*s-u) < .00004 && Math.abs(z*c-x*s-v) < .00004);
  };
  // The first pair is one outward ribbon. The two solid trims continue
  // around a four-sided section. Permit index reordering, but reject a
  // repeated or reversed face even if all corner positions still match.
  const ribbon = [[0,2,1],[1,2,3]];
  const faces = corners.length === 4 ? ribbon : [...ribbon,[2,6,3],[3,6,7],[6,4,7],[7,4,5],[4,0,5],[5,0,1]];
  let used = 0;
  for (let i = 0; i < (index?.length ?? position.count); i += 3) {
    const x = index?.[i] ?? i, a = match(x);
    if (a < 0) continue;
    const y = index?.[i+1] ?? i+1, b = match(y);
    if (b < 0) continue;
    const z = index?.[i+2] ?? i+2, d = match(z);
    if (d < 0) continue;
    const facet = faces.findIndex(([p,q,r]) => a === p && b === q && d === r ||
      a === q && b === r && d === p || a === r && b === p && d === q);
    if (facet < 0 || used & (1 << facet) || remove.has(i)) return false;
    remove.add(i);
    used |= 1 << facet;
    const v = (corner: number, j: number): Vertex => {
      const p = corners[corner], h = profile[corner >> 1][2];
      return { p: h === undefined ? p : [p[0], roof+h, p[2]], u: gate.along(p), uv: [uv.getX(j), uv.getY(j)] };
    };
    const triangle = [v(a, x), v(b, y), v(d, z)];
    keepSide(triangle, gate.left, -1, batch);
    keepSide(triangle, gate.right, 1, batch);
  }
  return used === (1 << faces.length)-1;
}

export function woodGates(path: WoodRoute, geometry: Record<WoodFinish, BufferGeometry>, m: WoodBatches) {
  const gates = [gate(path, 20), gate(path, 27)];
  const cuts = new Map<BufferGeometry, Set<number>>();
  for (const g of gates) {
    for (const [name, profile] of profiles) {
      const original = geometry[name];
      const remove = cuts.get(original) ?? new Set<number>();
      if (!trim(original, g, profile, m[name], remove)) return;
      cuts.set(original, remove);
    }
    // The original outer timber also covers the front of the slab below
    // the walking surface. Return this lower edge under the bridge shoe.
    const fascia = (u: number, h: number) => g.point(u, h, .273);
    m.wood.quad(fascia(g.left, -.31), fascia(g.left, .005), fascia(g.right, .005), fascia(g.right, -.31));
  }
  return { cuts, gates };
}

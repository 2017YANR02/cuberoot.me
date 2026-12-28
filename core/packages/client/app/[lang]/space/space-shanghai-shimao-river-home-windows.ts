import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { length, type Face, type Point } from './space-shanghai-block';
import { outside } from './space-shanghai-residential';
import survey from './space-shanghai-shimao-plan.json';

// The stepped, projecting bay in the northern half of the pair. The edge
// between 29 and 30 is the party wall, not the centre of one wide lounge.
const tower = survey.towers.find(t => t.id === 1429697322)!;
const level = 42;
const wing = tower.wing;
const origin = wing.xz[30];
const [ax, az] = origin;
const angle = Math.atan2(wing.xz[29][1] - az, wing.xz[29][0] - ax);
const y0 = tower.floors[level - 1], y1 = tower.floors[level];
const floor = y0 + .124;
const cos = Math.cos(angle), sin = Math.sin(angle);
export const homeFrame = {
  anchor: [tower.anchor[0] + ax, tower.anchor[1] + az] as Point,
  floor, angle,
  plan(x: number, z: number): Point {
    return [(x - ax) * cos + (z - az) * sin, (z - az) * cos - (x - ax) * sin];
  },
};

// Locate the five lights by their surveyed endpoints. Use the exact same
// stationing as the existing aluminium frames, including the balcony ledge.
function light(edge: number, bay = 0) {
  const e = wing.edges[edge], a = wing.xz[edge] as Point, b = wing.xz[edge + 1] as Point;
  const width = length(a, b), f = outside(a, b, e.normalXZ);
  const casement = e.type === 'window', balcony = e.type === 'balcony';
  const centre = casement ? width * ((bay + .5) / e.bays - .5) : 0;
  const half = (casement ? e.openingWidth! : width) / 2;
  const band = balcony ? e.bandHeight! : e.spandrel!;
  const lo = y0 + (casement ? e.sill! : band * .51);
  const hi = casement ? y0 + e.head! : y1 - band * .49;
  const offset = casement ? .024 : balcony ? .137 : .055;
  const split = casement ? lo + (hi - lo) * e.split! : hi - .543;
  const skin = casement ? 'green casements' : balcony ? 'bay glazing' : 'upper return';
  const start = centre - half, end = centre + half;
  const point = (u: number) => {
    const [x, , z] = f(u, 0, offset);
    return homeFrame.plan(x, z);
  };
  return { edge, bay, f, width, start, end, lo, hi, offset, split, skin, casement,
    count: casement ? 2 : e.glass, left: point(start), right: point(end) };
}

export const homeWindows = [
  light(29), light(27), light(26, 2), light(60), light(62),
];
type Opening = typeof homeWindows[number];

// Four-corner matching is intentional. The original render consists of a
// pair of triangles extending over the entire wing height on each facet.
// Never select the neighbouring bay, caps, frames or refuges by centre.
function cornersOf(f: Face, l: number, r: number, lo: number, hi: number, offset: number) {
  return [f(r, lo, offset), f(r, hi, offset), f(l, hi, offset), f(l, lo, offset)];
}
function returns(w: Opening) {
  // ExtrudeGeometry stores its depth in Float32 before the slab is moved.
  // Match the original cap exactly at the two ends of each retained strip.
  const [base, cap] = wing.y, half = w.width / 2;
  const bottom = Math.fround(base), top = Math.fround(Math.fround(cap - base) + base);
  const position: number[] = [], uv: number[] = [];
  function strip(l: number, r: number, lo: number, hi: number) {
    if (r - l < .001) return;
    const vertices = cornersOf(w.f, l, r, lo, hi, 0);
    const dx = Math.abs(vertices[0][0] - vertices[2][0]);
    const dz = Math.abs(vertices[0][2] - vertices[2][2]);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z] = vertices[i];
      position.push(x, y, z);
      uv.push(dx > dz ? x : -z, 1 - y);
    }
  }
  strip(-half, half, bottom, w.lo);
  strip(-half, half, w.hi, top);
  strip(-half, w.start, w.lo, w.hi);
  strip(w.end, half, w.lo, w.hi);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function openRiverHome(group: THREE.Group) {
  const render = 'apricot render';
  for (const role of [render, ...new Set(homeWindows.map(v => v.skin))]) {
    const mesh = group.children.find(m => m.name === group.name + ' ' + role);
    if (!(mesh instanceof THREE.Mesh) || mesh.geometry.index)
      throw new Error('Shimao 8 facade batch changed: ' + role);
    const original: THREE.BufferGeometry = mesh.geometry;
    const p = original.getAttribute('position'), keep: number[] = [];
    const cuts = homeWindows.filter(w => role === render || role === w.skin).map(w => ({
      w, removed: 0,
      corners: role === render
        ? cornersOf(w.f, -w.width / 2, w.width / 2, wing.y[0], wing.y[1], 0)
        : cornersOf(w.f, w.start, w.end, w.lo, w.hi, w.offset),
    }));
    for (let j = 0; j < p.count; j += 3) {
      const cut = cuts.find(c => {
        const matches = (i: number) => c.corners.some(([x, y, z]) =>
          Math.abs(y - p.getY(i)) < .00005 && Math.abs(x - p.getX(i)) < .00005 &&
          Math.abs(z - p.getZ(i)) < .00005);
        return matches(j) && matches(j + 1) && matches(j + 2);
      });
      if (cut) ++cut.removed;
      else keep.push(j, j + 1, j + 2);
    }
    for (const cut of cuts) if (cut.removed !== 2)
      throw new Error('Shimao 8 opening mismatch: ' + role + ' / ' + cut.w.edge);
    original.setIndex(keep);
    const kept = original.toNonIndexed();
    if (role === render) {
      const pieces = [kept, ...cuts.map(c => returns(c.w))];
      mesh.geometry = mergeGeometries(pieces);
      for (const g of pieces) g.dispose();
    } else mesh.geometry = kept;
    original.dispose();
    mesh.geometry.computeBoundingSphere();
  }
}

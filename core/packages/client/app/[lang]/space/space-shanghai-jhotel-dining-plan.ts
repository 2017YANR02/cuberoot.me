import * as THREE from 'three';
import type { Studio } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import { polar, section } from './space-shanghai-tower-layout';
import crown from './space-shanghai-tower-crown.json';
import type { Vec3 } from './space-state';

// A separate annular fit-out between the original observation decks and
// the crown plant. Angles increase from east towards south, in degrees.
const slab = crown.view.floors[1];
export const diningFloor = slab.height + .15;
export const ceiling = 3.53;
export const drum = 19.56;
export const radians = Math.PI / 180;
export const at = (a: number, r: number): Point => polar(r, a * radians);
export const xyz = (a: number, r: number, y: number): Vec3 => {
  const [x, z] = at(a, r);
  return [x, y, z];
};

// Kept panes of the clear A skin. B glazing stops below the restaurant.
// Crown bay IDs are zero-based. Heights are in tower-local metres, before
// the shared -0.65 m world translation. Both upper limits are exclusive.
// Use the real bay cuts, not a cylinder fitted to the exterior silhouette.
export const jhotelDiningWindow = {
  first: 46, end: 125, sill: crown.levels[3], head: crown.levels[4],
} as const;
export function isDiningWindow(bay: number, height: number) {
  const { first, end, sill, head } = jhotelDiningWindow;
  return bay >= first && bay < end && height >= sill && height < head;
}
const bearing = ([x, z]: Point) => (Math.atan2(z, x) / radians + 360) % 360;
const ring = section(slab.height, .43);
export const bays = ring.flatMap((_, i) => isDiningWindow(i, diningFloor) ? [i] : []);
export const edge = [...bays, jhotelDiningWindow.end].map(i => ring[i]);
export const start = bearing(edge[0]), end = bearing(edge[edge.length - 1]);
export const bearings = edge.map(bearing);
export function windowRadius(a: number) {
  const i = a > end ? bearings.length-1 : Math.max(1, bearings.findIndex(b => b >= a));
  const [x, z] = edge[i-1], [u, v] = edge[i], [dx, dz] = at(a, 1);
  return (x*v - z*u) / (dx*(v-z) - dz*(u-x));
}

// Local furniture x advances with the gallery. Local z points to the drum.
export function bay(k: Studio, a: number, r: number, build: () => void) {
  k.place(...xyz(a, r, 0), (a + 90) * radians, build);
}

export type Finish = THREE.Material;
export function panel(k: Studio, m: Finish, x: number, y: number, z: number, w: number, h: number, d: number) {
  k.add(m, new THREE.BoxGeometry(w, h, d), x, y, z);
}

// The same ordered surface grid works for the floor, ribbons, curved
// upholstery and curtains. A single smooth skin per side avoids overlaps.
export function net(k: Studio, m: Finish, n: number, rows: number,
  sample: (u: number, v: number, i: number, j: number) => Vec3, flip = false) {
  const mesh = new THREE.BufferGeometry();
  const pos: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
    pos.push(...sample(i/n, j/rows, i, j));
    uv.push(i/n, j/rows);
    if (i && j) {
      const d = j*(n+1) + i, c = d-1, b = d-n-1, a = b-1;
      if (flip) ix.push(a, c, b, b, c, d);
      else ix.push(a, b, c, c, b, d);
    }
  }
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  mesh.setIndex(ix);
  mesh.computeVertexNormals();
  k.add(m, mesh);
}

export function lining(k: Studio, m: Finish, a0: number, a1: number, r: number, y0: number, y1: number, rows = 1) {
  net(k, m, Math.max(2, Math.ceil(.9*(a1-a0))), rows,
    (u, v) => xyz(a0 + (a1-a0)*u, r, y0 + (y1-y0)*v), true);
}

export function trim(k: Studio, m: Finish, a0: number, a1: number, y: number, inner: number, outer: number, top: boolean) {
  net(k, m, Math.max(2, Math.ceil(.9*(a1-a0))), 1,
    (u, v) => xyz(a0 + (a1-a0)*u, inner + (outer-inner)*v, y), !top);
}

export function downlight(k: Studio, a: number, r: number, h = ceiling) {
  const [x, z] = at(a, r);
  k.add(k.m.bronze, new THREE.CylinderGeometry(.073,.05,.027,8,1,true), x, h - .013, z);
  k.add(k.m.wick, new THREE.CircleGeometry(.05, 8).rotateX(Math.PI/2), x, h - .027, z);
}

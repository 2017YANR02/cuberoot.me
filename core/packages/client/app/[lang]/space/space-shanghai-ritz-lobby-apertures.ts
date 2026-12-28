import { BufferGeometry, Float32BufferAttribute, type Material } from 'three';
import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

// IFC South. Storey rows count upwards from 187.44 m, bays run from the
// first endpoint of each edge. The old curtain is drawn in reverse order.
export const ritzSuiteWindow = { row: 4, edge: 4, start: 0, end: 8, bays: 8 } as const;
export const auraWest = { row: 6, edge: 5, start: 0, end: 16, bays: 16 } as const;
export const auraNorthwest = { row: 6, edge: 4, start: 4, end: 8, bays: 8 } as const;
const apertures = [ritzSuiteWindow, auraWest, auraNorthwest];
export const hotelLevel = (row: number) => 187.44 + row * 4.14;
export const sill = .54;
export const head = .51;

// Replace only the opaque hotel-glass quad at a matching row and edge.
// Preserve the clipped UV coordinates behind the original spandrel covers.
// The clips are on two straight, vertical facets whose end bays taper.
export function clipRitzWindow(g: CityGeometry, glass: Material, edge: number, bays: number,
  a: Vec3, b: Vec3, c: Vec3, d: Vec3, uv: (u: number, v: number) => Point) {
  const cut = apertures.find(w => w.edge === edge && Math.abs(a[1] - hotelLevel(w.row)) < .0001);
  if (!cut) return false;
  const h = c[1] - a[1];
  if (cut.bays !== bays || Math.abs(h - 4.14) > .0001) throw new Error('Check IFC South glazing grid');
  const width = Math.hypot(a[0] - b[0], a[2] - b[2]);
  // Compute the uncut quad normals first. Discretising a narrow strip in
  // Float32 and recomputing them would slightly change shared vertices on
  // the neighbouring storey after mergeVertices, even outside the aperture.
  function piece(left: number, bottom: number, right: number, top: number) {
    const geo = new BufferGeometry();
    const points = new Float32BufferAttribute([...a, ...c, ...b, ...b, ...c, ...d], 3);
    geo.setAttribute('position', points);
    geo.computeVertexNormals();
    const coords: number[] = [];
    let i = 0;
    function vertex(u: number, v: number) {
      const value = (j: number) => (a[j]*(1-u) + b[j]*u)*(1-v) + (c[j]*(1-u) + d[j]*u)*v;
      points.setXYZ(i++, value(0), value(1), value(2));
      coords.push(...uv(width*u, v));
    }
    vertex(left, bottom); vertex(left, top); vertex(right, bottom);
    vertex(right, bottom); vertex(left, top); vertex(right, top);
    geo.setAttribute('uv', new Float32BufferAttribute(coords, 2));
    g.add(geo, glass);
  }
  const lo = sill / h, hi = 1 - head / h;
  piece(0, 0, 1, lo);
  piece(0, hi, 1, 1);
  if (cut.start) piece(1 - cut.start / bays, lo, 1, hi);
  if (cut.end < bays) piece(0, lo, 1 - cut.end / bays, hi);
  return true;
}

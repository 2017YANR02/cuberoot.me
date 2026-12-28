import { ExtrudeGeometry } from 'three';
import type { Kit } from './space-bund-three-kit';
import { between, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';

// Three on the Bund. SGA venue plan, sheets 22–24. Row 1 is the third floor.
// The two southernmost lights belong to the private rooms. The cut stops at
// the gallery's west wall, just beyond the three windows of the reception.
export const galleryStreetDatum = 12.09;
export const galleryWest = -4.287;
export const gallerySouth = 23.534;
export function galleryPane(side: number, row: number, aperture: number) {
  return row === 1 && (side === 2 ? aperture >= 2 && aperture < 9 :
    side === 3 ? aperture < 3 : side === 4 && aperture < 11);
}

// Reuse both caps and the side and rear faces of the original inner lining.
// Lower only the six street-side triangles to the underside of the new slab,
// then restore the spans above and beyond the occupied rooms.
export function galleryBacking(k: Kit, points: Plan) {
  const { g, m, sides, quad } = k;
  const mesh = new ExtrudeGeometry(shanghaiShape({ points }), { depth: 30.847, bevelEnabled: false });
  mesh.rotateX(-Math.PI / 2).translate(0, -.519, 0);
  const p = mesh.getAttribute('position');
  const bottom = galleryStreetDatum - .062, top = galleryStreetDatum + 4.442;
  const north = sides[4].f;
  const [ox,,oz] = north(0, 0), [ex,,ez] = north(-1, 0);
  const co = ex - ox, si = ez - oz;
  const east = ([x, z]: Point) => (x - ox) * co + (z - oz) * si;
  const south = ([x, z]: Point) => (z - oz) * co - (x - ox) * si;
  const upper = (a: Point, b: Point, lo: number, hi: number) =>
    quad([a[0], lo, a[1]], [b[0], lo, b[1]], [b[0], hi, b[1]], [a[0], hi, a[1]], m.shade);
  for (const i of [2, 3, 4]) {
    const a = points[i], b = points[(i + 1) % points.length];
    const at = (j: number, q: Point) => Math.abs(p.getX(j) - q[0]) + Math.abs(p.getZ(j) - q[1]) < .0001;
    let count = 0;
    for (let j = 0; j < p.count; j += 3) {
      const tri = [j, j + 1, j + 2];
      if (!tri.every(t => at(t, a) || at(t, b))) continue;
      for (const t of tri) if (p.getY(t) > 30) p.setY(t, bottom);
      count++;
    }
    if (count !== 2) throw Error('Three on the Bund lining has changed');
    upper(a, b, top, 30.328);
    if (i === 2) upper(a, between(a, b, (gallerySouth - south(a)) / (south(b) - south(a))), bottom, top);
    if (i === 4) upper(between(a, b, (galleryWest - east(a)) / (east(b) - east(a))), b, bottom, top);
  }
  g.add(mesh, m.shade);
}

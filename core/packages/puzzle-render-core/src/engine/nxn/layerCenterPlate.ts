import type { LayerMold } from './layerMold';
import { block } from './smartCore';
import { PAD, turn, X, Z } from './speedMold';

type Plate = { half: number; radius: number; ribs: number };

// See the exposed fixed centres on Hong 10, M Pro 5/7 08–09 and Spark
// V2 08. Width and curvature are fitted in the normalized 62 mm envelope.
const plates: Partial<Record<string, Plate>> = {
  '555-hong': { half: 9.95, radius: 22.19, ribs: 8 },
  '555-qiyi-m-pro': { half: 10.02, radius: 22.28, ribs: 8 },
  '777-spark-v2': { half: 8.82, radius: 22.17, ribs: 16 },
  '777-qiyi-m-pro': { half: 8.77, radius: 22.23, ribs: 16 },
};

export function centerPlate(m: LayerMold) {
  return m.painted ? plates[m.hw.id] : undefined;
}

// The shaft, ribs and bowed retaining plate share the centre's local
// pigment through a scramble. Keep the spring bore open to the core.
export function centerSleeve(m: LayerMold, r: number, { half, radius: track, ribs }: Plate) {
  const seven = m.order === 7;
  const base = seven ? 8.95 : 8.18, sleeve = seven ? 2.12 : 2.35;
  const neck = r * .73;
  const height = (radial: number) => Math.sqrt(track * track - radial * radial);
  turn(m, Z, PAD, [[base, 1.87], [base, sleeve - .1], [base + .14, sleeve],
    [21.42, sleeve], [21.75, sleeve + .22], [22.14, neck], [23.68, neck],
    [23.68, 1.87], [base, 1.87]], 24);
  // Superellipse in plan with a rolled rim. The spherical section keeps
  // the sliding shoes at a constant radial clearance through a slice turn.
  const extent = (x: number, y: number) => half / (x ** 10 + y ** 10) ** .1;
  const circle = Array.from({ length: 48 }, (_, i) => X.clone().applyAxisAngle(Z, i * Math.PI / 24));
  let previous: number[] | undefined;
  for (const [t, h, tilt] of [
    [0, -.61, Math.PI], [.23, -.61, Math.PI], [.47, -.61, Math.PI],
    [.72, -.61, Math.PI], [.975, -.61, Math.PI], [.994, -.55, 2.45],
    [1, -.43, 1.57], [1, -.14, 1.57], [.993, -.04, .62], [.978, 0, 0],
    [.72, 0, 0], [.47, 0, 0], [.23, 0, 0], [0, 0, 0],
  ]) {
    const ring = circle.map(dir => {
      const radius = (1 - t) * (sleeve - .1) + t * extent(dir.x, dir.y);
      const point = dir.clone().multiplyScalar(radius).setZ(height(radius) + h);
      const lid = point.clone().setZ(height(radius)).normalize();
      const side = dir.clone().set(dir.x ** 9, dir.y ** 9, 0).normalize();
      const normal = lid.multiplyScalar(Math.cos(tilt)).addScaledVector(side, Math.sin(tilt)).normalize();
      return m.vertex(point, normal, PAD, .58);
    });
    if (previous) m.link(previous, ring);
    previous = ring;
  }
  for (let i = 0; i < ribs; i++) {
    const dir = X.clone().applyAxisAngle(Z, i * 2 * Math.PI / ribs);
    const end = extent(dir.x, dir.y) * (ribs === 16 && i % 2 ? .79 : .95);
    const start = neck - .12;
    for (let j = 0; j < 3; j++) {
      const mid = start + (j + .5) * (end - start) / 3;
      const slope = mid / height(mid);
      const length = (end - start) / 3 * Math.hypot(1, slope);
      const point = dir.clone().multiplyScalar(mid).setZ(height(mid) + .13);
      const normal = dir.clone().multiplyScalar(slope).setZ(1).normalize();
      block(m, PAD, point, normal, dir.clone().setZ(-slope).normalize(), length + .04, .33, .44);
    }
  }
}

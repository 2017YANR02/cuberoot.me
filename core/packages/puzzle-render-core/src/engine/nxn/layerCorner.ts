import { Vector3 } from 'three';
import { LC, type LayerMold } from './layerMold';
import { turn } from './speedMold';

const diagonal = new Vector3(1, 1, 1).normalize();
const across = new Vector3(1, 0, -1).normalize();
const up = diagonal.clone().cross(across);

// The stem, secondary shoulder and magnet seat follow the same pigment.
// Radius and stem sizes are visual fits to the corresponding disassemblies,
// in the same normalized mm as the surrounding tracks. Keep other SKUs on
// their existing carriers until the back of a detached corner is visible.
type Foot = { plastic: number; cup: number; shoulder: number; stem: number; nose?: boolean };
const profiles: Partial<Record<string, Foot>> = {
  '444-gan460-v2': { plastic: LC.body, cup: 5.46, shoulder: 3.93, stem: 1.48 },
  '444-jinghong': { plastic: LC.body, cup: 5.55, shoulder: 3.81, stem: 1.49 },
  '444-qiyi-m-pro-v2': { plastic: LC.body, cup: 5.62, shoulder: 3.94, stem: 1.43 },
  '555-gan562-m': { plastic: LC.body, cup: 4.92, shoulder: 3.77, stem: 1.28, nose: true },
  '555-hong': { plastic: LC.sleeveYellow, cup: 5.43, shoulder: 3.96, stem: 1.22 },
  '555-qiyi-m-pro': { plastic: LC.orange, cup: 5.38, shoulder: 3.82, stem: 1.26 },
  '666-qiyi-m-pro': { plastic: LC.sleeveRed, cup: 5.11, shoulder: 3.71, stem: 1.12 },
  '777-qiyi-m-pro': { plastic: LC.sleeveGreen, cup: 4.97, shoulder: 3.58, stem: 1.08 },
  '777-spark-v2': { plastic: LC.sleeveBlue, cup: 4.98, shoulder: 3.55, stem: 1.05 },
};

// A rounded equilateral triangle has a straight tangent between each pair
// of fillets. The three flat portions face the adjacent edge keys.
const sectors = 12;
const perimeter = Array.from({ length: 3 * sectors }, (_, i) => {
  const step = Math.PI * 2 / (3 * sectors);
  const angle = i * step + Math.PI / 2;
  const offset = Math.abs((i + sectors / 2) % sectors - sectors / 2) * step;
  const radius = .34, arm = 1 - radius;
  const extent = offset < Math.atan2(radius * Math.sqrt(3), 2 - radius)
    ? arm * Math.cos(offset) + Math.sqrt(radius ** 2 - (arm * Math.sin(offset)) ** 2)
    : (1 + radius) / (2 * Math.cos(Math.PI / 3 - offset));
  const direction = across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
  return { direction, extent };
});

export function triangularCornerFoot(m: LayerMold): boolean {
  const profile = profiles[m.hw.id];
  if (!profile || !m.core) return false;
  const { cup, shoulder, stem, plastic } = profile;
  // The 562 core diagram shows a projecting cylindrical boss on a flared
  // foot. Follow the teardown's natural plastic instead of the diagram's
  // dark tint. Other corners have a pocket inside their triangular rim.
  const socket = m.order === 4 ? 29.36 : (m.cut + .225) * Math.sqrt(3);
  type Ring = [height: number, radius: number, triangular: number];
  const face: Ring[] = profile.nose ? [
    [9.52, 1.53, 0], [9.78, 1.72, .12], [10.11, cup * .63, .72],
    [10.56, cup * .91, .93], [10.77, cup * .99, 1], [10.95, cup, 1],
    [11.16, cup * .96, 1], [11.28, cup * .73, .91],
  ] : [
    [9.51, 1.51, 0], [9.7, 1.68, 0], [9.72, cup * .63, .9],
    [9.55, cup * .69, 1], [8.18, cup * .79, 1], [8.04, cup * .85, 1],
    [8.04, cup * .96, 1], [8.22, cup, 1], [8.62, cup, 1], [9.1, cup * .95, 1],
  ];
  const section: Ring[] = [
    [8.37, 1.07, 0], [8.05, 1.07, 0], [7.99, 1.16, 0], [7.99, 1.38, 0],
    [8.12, 1.47, 0], ...face, [11.48, 2.15, .76],
    [11.8, 1.86, .2], [12.63, 1.86, .2], [12.89, 2.12, .62],
    [13.84, shoulder * .95, 1], [14.07, shoulder, 1], [14.48, shoulder, 1],
    [14.77, shoulder * .94, 1], [15.99, stem + .17, .1], [16.28, stem, 0],
    [socket - .42, stem, 0], [socket, stem + .31, 0], [socket + 2.75, stem + .31, 0],
  ];
  const rings = section.map(([z, r, triangular]) => perimeter.map(({ direction, extent }) =>
    diagonal.clone().multiplyScalar(z).addScaledVector(direction, r * (1 + triangular * (extent - 1)))));
  const count = perimeter.length;
  let last: number[] | undefined;
  rings.forEach((ring, i) => {
    const row = ring.map((p, j) => {
      const tangent = ring[(j + 1) % count].clone().sub(ring[(j + count - 1) % count]);
      const before = p.clone().sub(rings[i - 1]?.[j] ?? p).normalize();
      const after = (rings[i + 1]?.[j] ?? p).clone().sub(p).normalize();
      const normal = tangent.cross(before.add(after)).normalize();
      return m.vertex(p, normal, plastic, !profile.nose && i >= 5 && i <= 8 ? .38 : .58);
    });
    if (last) m.link(last, row);
    last = row;
  });
  turn(m, diagonal, LC.pole, [[7.94, 0], [7.94, .98], [8.03, 1.075], [8.38, 1.075]], 24);
  return true;
}

import type { Vector3 } from 'three';
import { LC, LayerMold } from './layerMold';
import { axes, type Mold, turn } from './speedMold';
import { block, cornerAxis, loft } from './smartCore';

export function isSolarS2(m: Mold) {
  return m instanceof LayerMold && m.hw.id === '222-solar-s' && m.hw.edition === 'magnetic';
}

// S2M 6954256108185, Halcube photo 1123. Three ribs end between the paired
// edge magnets. Three snap catches alternate with them under the face caps.
// Distances along the corner diagonal are estimates from the open corner.
export function solarCarrier(m: LayerMold, inside: number, seat: number) {
  const pole = cornerAxis;
  const tips = axes.map(axis => axis.clone().projectOnPlane(pole).normalize());
  // Rounded triangular shoulder pressing up from the spherical slide.
  // The hollow middle leaves the three small tabs of the post visible.
  let prev: number[] = [];
  for (const [height, reach, fillet, tilt, shade] of [
    [inside + .33, 2.76, 2.49, -1.67, .27],
    [21.81, 3.52, 2.83, -1.54, .32],
    [23.31, 5.45, 3.21, -1.03, .4],
    [23.57, 5.54, 3.36, -.24, .59],
    [23.57, 5.52, 3.82, .09, .66],
    [23.19, 5.14, 6.55, .25, .72],
    [22.12, 4.98, 8.43, .67, .67],
    [20.63, 4.92, 9.09, 1.26, .61],
    [17.69, 4.91, 9.33, 1.56, .33],
  ]) {
    const row = tips.flatMap(tip => Array.from({ length: 11 }, (_, j) => {
      const normal = tip.clone().applyAxisAngle(pole, (j - 5) * Math.PI / 15);
      const p = pole.clone().multiplyScalar(height).addScaledVector(tip, reach).addScaledVector(normal, fillet);
      return m.vertex(p, normal.multiplyScalar(Math.sin(tilt)).addScaledVector(pole, Math.cos(tilt)), LC.body, shade);
    }));
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  turn(m, pole, LC.body, [[inside + .39, 2.38], [23.12, 2.29], [23.44, 2.06],
    [23.44, 1.66], [23.05, 1.52], [23.05, 0]], 18);

  for (let i = 0; i < axes.length; i++) {
    const w = axes[i], tip = tips[i], across = pole.clone().cross(tip);
    const span = axes[(i + 1) % 3].clone().add(axes[(i + 2) % 3]);
    // Lift the underside as it meets the mitre to clear the sliding surface.
    loft(m, LC.body, [[1.36, 21.19], [7.14, 21.74], [12.66, 20.02], [17.77, 26.41]].map(([r, floor]) => {
      const base = pole.clone().multiplyScalar(26.95).addScaledVector(tip, -r);
      return [[-.34, floor - 26.95], [-.3, -.13], [-.19, 0], [.19, 0], [.3, -.13], [.34, floor - 26.95]]
        .map(([x, z]) => base.clone().addScaledVector(across, x).addScaledVector(pole, z));
    }), .74);
    block(m, LC.body, pole.clone().multiplyScalar(25.32).addScaledVector(tip, -1.82),
      pole, across, 2.06, 1.76, 4.25, .78);
    block(m, LC.second, pole.clone().multiplyScalar(27.14).addScaledVector(tip, 1.07),
      pole, across, 3.92, .56, .64, .85);
    const normal = pole.clone().addScaledVector(tip, -.16).normalize();
    for (const sign of [-1, 1]) {
      const base = span.clone().multiplyScalar(18.68).addScaledVector(across, sign * 2.14);
      solarSleeve(m, w, across, base);
      const mark = pole.clone().multiplyScalar(23.42).addScaledVector(tip, -8.22).addScaledVector(across, sign * 4.16);
      turn(m, normal, LC.seam, [[-.21, 1.38], [.01, 1.33], [.01, 0]], 16, mark, .58);
    }
    // The three rectangular latch sockets sit opposite the radial webs.
    const latch = w.clone().multiplyScalar(seat - 1.47).addScaledVector(span, 9.21);
    const along = span.normalize();
    block(m, LC.post, latch.clone().addScaledVector(w, -.88), w, across, 4.46, 3.47, 1.16, .36);
    for (const s of [-1, 1]) {
      block(m, LC.body, latch.clone().addScaledVector(across, 2.01 * s), w, along, 3.58, .45, 2.92);
      block(m, LC.body, latch.clone().addScaledVector(along, 1.59 * s), w, across, 3.93, .48, 2.76);
    }
    block(m, LC.body, latch.clone().addScaledVector(w, .88), w, across, 3.72, .62, .82, .56);
  }
}

function solarSleeve(m: LayerMold, w: Vector3, across: Vector3, base: Vector3) {
  // Recessed magnetic disc with a narrow annular shoulder and a square
  // retainer. The unbroken black rubbing face covers its outside end.
  turn(m, w, LC.body, [[.73, 1.69], [2.39, 1.69], [2.58, 1.54],
    [2.58, 1.35], [2.44, 1.26], [1.86, 1.26]], 18, base, .5);
  turn(m, w, LC.pole, [[1.53, 1.29], [2.31, 1.29], [2.42, 1.21], [2.42, 1.08]], 18, base, .34);
  turn(m, w, LC.steel, [[2.42, 1.08], [2.37, .96], [2.37, 0]], 18, base, .14);
  const edge = w.clone().cross(across);
  const mid = base.clone().addScaledVector(w, 1.74);
  for (const sign of [-1, 1]) {
    block(m, LC.body, mid.clone().addScaledVector(edge, sign * 1.66),
      w, across, 3.72, .42, 2.02, .63);
    block(m, LC.body, mid.clone().addScaledVector(across, sign * 1.63),
      w, edge, 2.94, .49, 2.57, .59);
  }
  block(m, LC.body, base.clone().addScaledVector(w, 2.71).addScaledVector(edge, .24),
    w, across, 3.1, .52, .31, .62);
}

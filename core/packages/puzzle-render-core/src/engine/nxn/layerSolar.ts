import { Vector2, Vector3 } from 'three';
import { LC, type LayerMold } from './layerMold';
import { turn, Y } from './speedMold';
import { sheet } from './smartCore';

// 2022 Solar S4M, black internals. The loose white/orange wing at 1:11 in
// the teardown has a cross brace between four open cells and a hooked nose.
// Only the side profile is photographed. Wall depth is an estimate.
function contour(points: number[][], radius: number) {
  const corners = points.map(([x, y]) => new Vector2(x, y));
  return corners.flatMap((p, i) => {
    const inset = (q: Vector2) => p.clone().lerp(q, Math.min(.4, radius / p.distanceTo(q)));
    const a = inset(corners[(i + corners.length - 1) % corners.length]);
    const b = inset(corners[(i + 1) % corners.length]);
    return [0, 1/3, 2/3, 1].map(t => a.clone().lerp(p, t).lerp(p.clone().lerp(b, t), t));
  });
}

export function solarWing(m: LayerMold, seat: number, gap: number) {
  const lo = m.cut + gap;
  const pad = contour([
    [seat, seat], [lo, seat], [lo, 25.13], [lo+1.12, 24.36], [lo, 20.16],
    [lo, 18.94], [18.94, lo], [20.16, lo], [24.36, lo+1.12], [25.13, lo], [seat, lo],
  ], .63);
  extrude(m, [pad], gap, m.cut - gap, .26, true);
  const outer = contour([
    [12.35, -5.4], [12.74, -5.5], [13.74, -4.3], [17.64, -6.37],
    [20.21, -3.77], [20.27, -2.9], [22.23, -2.03], [26.58, -2.69],
    [26.58, 2.69], [22.23, 2.03], [20.27, 2.9], [20.21, 3.77],
    [17.64, 6.37], [13.74, 4.3], [12.74, 5.5], [12.35, 5.4],
    [12.92, 2.37], [13.01, 0], [12.92, -2.37],
  ], .37);
  const slots = [-1, 1].flatMap(side => [
    [[13.94, .41], [16.57, .41], [16.57, 4.83], [14.06, 3.42]],
    [[17.51, .41], [19.38, .41], [19.38, 3.45], [17.63, 4.92]],
  ].map(ring => contour(ring.map(([x,y]) => [x, side*y]), .48)));
  extrude(m, [outer, ...slots], 3.56, 10.77, .095, false);
}

function extrude(m: LayerMold, loops: Vector2[][], bottom: number, top: number, bevel: number, pad: boolean) {
  const point = ({x, y}: Vector2, depth: number) => pad ? new Vector3(x, depth, y) :
    new Vector3((x + y) * Math.SQRT1_2, depth, (x - y) * Math.SQRT1_2);
  const normals = loops.map((ring, j) => {
    const area = ring.reduce((s, v, i) => s + v.cross(ring[(i+1) % ring.length]), 0);
    return ring.map((_, i) => {
      const tangent = ring[(i+1) % ring.length].clone().sub(ring[(i+ring.length-1) % ring.length]);
      return new Vector2(tangent.y, -tangent.x).normalize().multiplyScalar(Math.sign(area) * (j ? -1 : 1));
    });
  });
  const lips = loops.map((ring,j) => ring.map((p,i) => p.clone().addScaledVector(normals[j][i], -bevel)));
  for (const face of [-1, 1]) {
    const level = face < 0 ? bottom : top;
    sheet(m, pad ? LC.solarPad : LC.body, lips[0], lips.slice(1), p => point(p, level), Y.clone().multiplyScalar(face), .72);
  }
  loops.forEach((ring, j) => {
    const row = (level: number, side: number) => ring.map((p, i) => {
      const n = point(normals[j][i], side).normalize();
      return m.vertex(point(side ? lips[j][i] : p, level), n, LC.body, side ? .72 : j ? .27 : .55);
    });
    const low = row(bottom + bevel, 0), high = row(top - bevel, 0);
    m.link(row(bottom,-.94), low);
    m.link(low, high);
    m.link(high, row(top,.94));
  });
}

// The visible end is a small disc of coloured plastic, with the actual
// magnet behind it. Keep the pigment tied to a face even after scrambling.
export function solarSeat(m: LayerMold, axis: Vector3, seat: Vector3, pigment: number) {
  turn(m, axis, LC.pole, [[-1, 1.47], [-.15, 1.47], [-.15, 0]], 20, seat);
  turn(m, axis, LC.body, [[-.34, 2.24], [.04, 2.24], [.127, 2.12],
    [.13, 1.92], [.026, 1.79]], 32, seat, .74);
  turn(m, axis, pigment, [[-.06, 1.79], [.079, 1.79], [.127, 1.71], [.127, 0]], 32, seat, .86);
}

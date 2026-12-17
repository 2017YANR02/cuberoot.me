import { Vector2, Vector3 } from 'three';
import { LC, type LayerMold } from './layerMold';
import { circle, sheet } from './smartCore';
import { axes, type Profile, turn, Z } from './speedMold';

// A partial annulus with solid ends. The two male keys are narrower than
// the matching slots, leaving the centre of the shaft visible in the gap.
function arc(m: LayerMold, id: number, start: number, end: number, section: Profile) {
  const steps = Math.ceil((end - start) * 5);
  const profile = section.map(([z, r]) => new Vector2(r, z));
  let prev: number[][] = [];
  for (let i = 0; i <= steps; ++i) {
    const a = start + (end - start) * i / steps;
    const out = new Vector3(Math.cos(a), Math.sin(a), 0);
    const point = (p: Vector2) => out.clone().multiplyScalar(p.x).setZ(p.y);
    const row = profile.map((p, j) => {
      const next = profile[(j + 1) % profile.length];
      const n = out.clone().multiplyScalar(next.y - p.y).setZ(p.x - next.x).normalize();
      return [m.vertex(point(p), n, id, .59), m.vertex(point(next), n, id, .59)];
    });
    if (i) for (let j = 0; j < row.length; j++) {
      m.triangle(prev[j][0], row[j][0], row[j][1]);
      m.triangle(prev[j][0], row[j][1], prev[j][1]);
    }
    if (!i || i === steps) {
      const wall = new Vector3(-out.y, out.x, 0).multiplyScalar(i ? 1 : -1);
      sheet(m, id, profile, [], point, wall, .44);
    }
    prev = row;
  }
}

// In the side-by-side teardown at 06:42 the MGC4 exposes the wider keys
// on the left and bottom, the Elite exposes narrow ones on the left and
// top. Opposite arms hidden in that still use the same paired key pattern.
function keyAngle(m: LayerMold, axis: Vector3) {
  const half = Math.PI / 2;
  if (m.hw.id === '444-zhilong') return axis.x ? half : 0;
  if (m.hw.id === '444-mgc4-elite') return axis.x < 0 ? -half : axis.y < 0 ? half : 0;
  return axis.x < 0 || axis.y > 0 || axis.z > 0 ? half : axis.y < 0 ? Math.PI : 0;
}

// YJ8108 and the original ZhiLong Mini 4 cutaways show cylindrical arms
// meeting directly. Widths are estimated from the axial inset and the
// teardown. The ZhiLong ball-core edition uses its own hub.
export function keyedStem(m: LayerMold, sleeve: number, axis: Vector3) {
  turn(m, Z, LC.hub, [[0, 2.1], [5.76, 2.1], [5.86, 2.01], [5.86, 1.29],
    [7.94, 1.29], [8.02, 1.2], [8.02, .92], [7.64, .92]], 32);
  const elite = m.hw.id === '444-mgc4-elite', offset = keyAngle(m, axis);
  const narrow = elite ? .17 : .21, wide = elite ? .21 : .35, gap = .036;
  const key: Profile = [[5.83, 2.09], [7.87, 2.09], [7.98, 1.98], [7.98, 1.26], [5.83, 1.26]];
  const socket: Profile = [[6.02, 2.12], [8.12, 2.12], [8.12, 1.35], [5.94, 1.35], [5.94, 2.03]];
  for (const sign of [-1, 1]) {
    const a = sign * Math.PI / 2 + offset;
    const half = sign > 0 ? narrow : wide;
    arc(m, LC.hub, a - half, a + half, key);
    const other = sign > 0 ? wide : narrow;
    arc(m, sleeve, a + half + gap, a + Math.PI - other - gap, socket);
  }
}

// On the Mini 4 the screw sits inside a dished insert between four blind
// holes in the flange. Keep the outside within the original carrier sweep.
export function miniFourPlate(m: LayerMold, id: number, outline: Vector2[], top: number,
                              base: number, bore: number, axis: Vector3) {
  const holes = [circle(new Vector2(), 4.06, 32)];
  for (const x of [-3.55, 3.55]) for (const y of [-3.55, 3.55]) {
    holes.push(circle(new Vector2(x, y), .65, 14));
    turn(m, Z, id, [[top, .65], [top - .1, .56], [top - .89, .54], [top - 1.02, .43],
      [top - 1.02, 0]], 14, new Vector3(x, y, 0), .37);
  }
  sheet(m, id, outline, holes, p => new Vector3(p.x, p.y, top), Z, .66);
  turn(m, Z, id, [[top, 4.06], [top - .12, 3.97], [top - .35, 3.97], [top - .35, 3.86],
    [top - .08, 3.86], [top + .04, 3.73], [top + .16, 3.35], [top + .19, 2.41],
    [top + .1, 2.34], [top - .49, 2.25], [top - .62, 2.08], [top - .62, bore],
    [base + .28, bore]], 32);
  // Only three seats show the raised indexing fin in the factory cutaway.
  if (axis.x < 0 || axis.y > 0 || axis.z > 0) {
    arc(m, id, Math.PI / 2 - .22, Math.PI / 2 + .22, [[top - .04, 4.86],
      [top + .43, 4.86], [top + .57, 4.73], [top + .57, 4.29], [top + .43, 4.16], [top - .04, 4.16]]);
  }
}

// The Mini 5 cutaway shows a solid triangular web between each pair of
// adjacent tubes. Each web has two broad faces and a bevel along its rim.
export function miniFiveRibs(m: LayerMold) {
  for (let i = 0; i < 3; ++i) for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const u = axes[i].clone().multiplyScalar(x), v = axes[(i + 1) % 3].clone().multiplyScalar(y);
    const n = u.clone().cross(v);
    const edge = u.clone().add(v).normalize();
    const point = (a: number, b: number, z: number) =>
      u.clone().multiplyScalar(a).addScaledVector(v, b).addScaledVector(n, z);
    let prev: number[] = [];
    for (const [z, tip, slope] of [[-.42, 5.84, -1], [-.33, 5.97, 0], [.33, 5.97, 0], [.42, 5.84, 1]]) {
      const normal = slope ? n.clone().multiplyScalar(slope) : edge;
      const a = m.vertex(point(1.62, tip, z), normal, LC.hub, .63);
      const b = m.vertex(point(tip, 1.62, z), normal, LC.hub, .63);
      if (slope) m.triangle(a, b, m.vertex(point(1.62, 1.62, z), normal, LC.hub, .63));
      if (prev.length) {
        m.triangle(prev[0], prev[1], b);
        m.triangle(prev[0], b, a);
      }
      prev = [a, b];
    }
  }
}

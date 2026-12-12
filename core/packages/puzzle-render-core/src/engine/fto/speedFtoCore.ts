import { Vector3 } from 'three';
import { GRAPHITE, MAGNET, Mold, POM, SEAM, STEEL, turn, X, Y } from '../nxn/speedMold';

// The four faces of one tetrahedral orbit have through screws. The
// opposite four use floating guides with opposed magnets (CN222623629U).
function threaded(n: Vector3) {
  return n.y > .9 || (n.y < 0 && n.y > -.9);
}

export function ftoHub(normals: Vector3[]) {
  const m = new Mold();
  let prev: number[] = [];
  for (let i = 0; i <= 28; i++) {
    const a = i * Math.PI / 28;
    const row = Array.from({ length: 48 }, (_, j) => {
      const n = new Vector3(Math.sin(a), -Math.cos(a), 0).applyAxisAngle(Y, j * Math.PI / 24);
      return m.vertex(n.clone().multiplyScalar(6.07), n, POM, .65);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  turn(m, Y, GRAPHITE, [[-.054, 6.09], [.054, 6.09]], 48);
  for (const n of normals) {
    turn(m, n, POM, [[5.1, 2.55], [6.16, 2.55], [6.46, 2.27], [8.91, 2.27],
      [9.1, 2.08], [9.1, 1.72], [8.85, 1.59], [7.61, 1.59]]);
    if (threaded(n)) {
      turn(m, n, STEEL, [[8.18, 1.59], [8.96, 1.59], [8.96, 1.1], [8.17, 1.1]]);
      turn(m, n, SEAM, [[7.72, 1.6], [7.72, 0]]);
    } else {
      turn(m, n, MAGNET, [[8.22, 1.58], [9.04, 1.58], [9.16, 1.46], [9.16, 0]]);
    }
  }
  return m.build();
}

// A closed, rounded triangular ring curved over the ball. Stay inside a
// 35° cone even at the lobes: opposing guides can turn independently.
function guide(m: Mold, n: Vector3, lobes: Vector3[], r: number, reach: number, width: number) {
  const path = lobes.flatMap(d => Array.from({ length: 11 }, (_, i) => ({
    center: d.clone().multiplyScalar(reach),
    dir: d.clone().applyAxisAngle(n, (i - 5) * Math.PI / 15),
  })));
  const profile = [[r, .75], [r, width - .2], [r + .2, width], [r + 1.12, width],
    [r + 1.32, width - .2], [r + 1.32, .75], [r + 1.14, .57], [r + .18, .57], [r, .75]];
  for (let i = 1; i < profile.length; i++) {
    const [r0, w0] = profile[i - 1], [r1, w1] = profile[i];
    const row = (radius: number, w: number) => path.map(({ center, dir }) => {
      const p = center.clone().addScaledVector(dir, w);
      p.addScaledVector(n, Math.sqrt(radius ** 2 - p.lengthSq()));
      const normal = dir.clone().multiplyScalar(r1 - r0).addScaledVector(p, (w0 - w1) / radius).normalize();
      return m.vertex(p, normal, GRAPHITE, .65);
    });
    m.link(row(r0, w0), row(r1, w1));
  }
}

function screw(m: Mold, axis: Vector3) {
  // Cut the cross into the head. The outer ring matches turn's 32 samples.
  turn(m, axis, STEEL, [[17.87, 0], [17.87, 1.85], [18.08, 2.08], [18.6, 2.08],
    [18.87, 1.82], [18.94, 1.63]], 32);
  const u = axis.clone().cross(Math.abs(axis.y) < .9 ? Y : X).normalize();
  const center = axis.clone().multiplyScalar(18.94);
  const mid = m.vertex(axis.clone().multiplyScalar(18.23), axis, SEAM, .25);
  const rim: number[] = [], opening: number[] = [], bottom: number[] = [];
  const wall: Vector3[] = [];
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const d = u.clone().applyAxisAngle(axis, a);
    const extent = Math.min(1.33, .265 / Math.min(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))));
    const offset = d.clone().multiplyScalar(extent);
    wall.push(offset);
    rim.push(m.vertex(center.clone().addScaledVector(d, 1.63), axis, STEEL, .72));
    opening.push(m.vertex(center.clone().add(offset), axis, STEEL, .52));
    bottom.push(m.vertex(center.clone().addScaledVector(offset, .61).addScaledVector(axis, -.71), axis, SEAM, .3));
  }
  m.link(rim, opening);
  for (const [i, p] of wall.entries()) {
    const j = (i + 1) % wall.length;
    const slope = p.clone().multiplyScalar(-.39).addScaledVector(axis, -.71);
    const n = wall[j].clone().sub(p).cross(slope).normalize();
    const pair = (v: Vector3) => [
      m.vertex(center.clone().add(v), n, STEEL, .41),
      m.vertex(center.clone().addScaledVector(v, .61).addScaledVector(axis, -.71), n, STEEL, .17),
    ];
    const [a, b] = pair(p), [c, d] = pair(wall[j]);
    m.triangle(a, b, c);
    m.triangle(b, c, d);
    m.triangle(mid, bottom[i], bottom[j]);
  }
}

export function ftoLock(n: Vector3, octa: Vector3[]) {
  const m = new Mold();
  const lobes = octa.filter(v => n.dot(v) > .99).map(v => v.clone().projectOnPlane(n).normalize());
  // Keep the rounded path in winding order around the axis.
  if (lobes[0].clone().cross(lobes[1]).dot(n) < 0) lobes.reverse();
  guide(m, n, lobes, 14.24, 5.16, 2.82);
  guide(m, n, lobes, 17.05, 6.23, 3.24);
  for (const d of lobes) {
    const lug = d.clone().multiplyScalar(6.23);
    turn(m, n, GRAPHITE, [[12.91, 0], [12.91, 1.67], [13.06, 1.94], [17.2, 1.94],
      [17.42, 1.7], [17.42, 1.24], [17.23, 1.07], [16.9, 1.07]], 20, lug);
    turn(m, n, SEAM, [[16.96, 1.1], [16.96, 0]], 20, lug);
    turn(m, d, GRAPHITE, [[2.21, .91], [5.06, .91]], 16, n.clone().multiplyScalar(16.62));
  }
  turn(m, n, GRAPHITE, [[13.71, 1.26], [13.71, 2.38], [14.08, 2.69], [17.13, 2.69],
    [17.43, 2.95], [18.11, 2.95], [18.38, 2.7], [18.38, 2.24], [17.9, 2.24], [17.9, 1.1]]);
  if (threaded(n)) {
    // The shank seats inside the hub's steel bushing (1.10 mm bore).
    turn(m, n, STEEL, [[7.95, 0], [7.95, .92], [8.21, 1.06], [17.99, 1.06]], 20);
    screw(m, n);
  } else {
    turn(m, n, MAGNET, [[9.33, 0], [9.33, 1.47], [9.46, 1.58], [10.17, 1.58]], 24);
    turn(m, n, GRAPHITE, [[9.48, 1.57], [9.48, 1.91], [9.65, 2.09], [11.81, 2.09],
      [12.14, 1.7], [14.14, 1.7], [14.14, 0]]);
    turn(m, n, SEAM, [[17.87, 0], [17.87, 2.13], [18.14, 2.13], [18.34, 1.92], [18.34, 0]]);
  }
  return m.build();
}

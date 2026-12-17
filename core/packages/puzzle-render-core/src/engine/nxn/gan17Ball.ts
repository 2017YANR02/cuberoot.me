import { Vector3 } from 'three';
import { GES } from './gan16';
import { axes, type Mold, turn, X, Y, Z } from './speedMold';

const signs = [-1, 1];
export const spindles = axes.flatMap(axis => signs.map(s => axis.clone().multiplyScalar(s)));
export const octants = signs.flatMap(x => signs.flatMap(y =>
  signs.map(z => new Vector3(x, y, z).normalize())));

// Eight octants share their boundary curves, even where two halves of a
// smart shell come apart. Divide each octant into spherical triangles
// and loft from the circular sockets to the bisectors. This leaves real
// bores for the shafts and magnets rather than floating decals on a ball.
export function socketBall(m: Mold, radius: number, top: number, bottom: number, edgeSockets: boolean) {
  for (const corner of octants) {
    const id = corner.y > 0 ? top : bottom;
    const pole = axes.map(a => a.clone().multiplyScalar(Math.sign(a.dot(corner))));
    for (let i = 0; i < 3; i++) {
      const a = pole[i], b = pole[(i + 1) % 3];
      const e = a.clone().add(b).normalize();
      const triangles = edgeSockets ? [[a, e, corner], [e, b, corner]] : [[a, b, corner]];
      for (const tri of triangles) {
        const mid = tri[0].clone().add(tri[1]).add(tri[2]).normalize();
        for (let j = 0; j < 3; j++) {
          const axis = tri[j];
          const r = axis === corner ? 1.86 : axis === e ? 1.67 : edgeSockets ? 1.97 : 2.78;
          const height = Math.sqrt(radius ** 2 - r ** 2);
          for (const k of [1, 2]) {
            const end = axis.clone().add(tri[(j + k) % 3]).normalize();
            const cols = edgeSockets ? 4 : 6;
            let prev: number[] = [];
            const rows = edgeSockets ? 3 : 5;
            for (let t = -1; t <= rows; t++) {
              const row = Array.from({length: cols + 1}, (_, c) => {
                const outer = end.clone().lerp(mid, c / cols).normalize();
                const radial = outer.clone().projectOnPlane(axis).normalize();
                const p = axis.clone().multiplyScalar(height).addScaledVector(radial, r);
                if (t < 0) return m.vertex(p.addScaledVector(axis, -.47), radial.negate(), id, .5);
                const n = p.normalize().lerp(outer, t / rows).normalize();
                return m.vertex(n.clone().multiplyScalar(radius), n, id, .89);
              });
              for (let u = 1; u < prev.length; u++) {
                m.triangle(prev[u - 1], prev[u], row[u]);
                m.triangle(prev[u - 1], row[u], row[u - 1]);
              }
              prev = row;
            }
          }
        }
      }
    }
  }
}

export function keyEnd(m: Mold, axis: Vector3, id: number) {
  const across = axis.y ? X : Y, along = axis.clone().cross(across);
  let prev: number[] = [];
  for (const [h, r, ratio, bevel] of [[22.24, 1.25, 1, 0], [22.38, 1.4, .68, -.44],
    [23.52, 1.4, .68, 0], [23.69, 1.25, .68, .99], [23.69, 0, .68, Math.PI / 2]]) {
    const row = Array.from({length: 28}, (_, i) => {
      const a = i * Math.PI / 14, x = Math.cos(a), y = Math.sin(a);
      const v = across.clone().multiplyScalar(x).addScaledVector(along, Math.max(-ratio, Math.min(ratio, y)));
      const n = Math.abs(y) <= ratio ? v.clone() : along.clone().multiplyScalar(Math.sign(y));
      return m.vertex(v.multiplyScalar(r).addScaledVector(axis, h),
        n.multiplyScalar(Math.cos(bevel)).addScaledVector(axis, Math.sin(bevel)), id, .86);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
}

// Two opposite flats on each retaining head fit the narrow slot in the
// inner dial. A shoulder bridges the round stem and flattened cap.
export function keyedHead(m: Mold, id: number, height = 25.48) {
  turn(m, Z, GES.travel, [[height - .74, 1.19], [height - .74, 1.97], [height - .64, 2.03],
    [height - .48, 2.03], [height - .43, 1.97], [height - .43, 1.22]], 36);
  let prev: number[] = [];
  for (const [h, r, slope] of [[-1.83, 1.18, 0], [-.57, 1.18, 0], [-.41, 1.74, -.7],
    [-.15, 1.74, 0], [0, 1.57, 1.23], [0, 0, Math.PI / 2]]) {
    const row = Array.from({length: 36}, (_, j) => {
      const a = j * Math.PI / 18;
      const v = new Vector3(Math.cos(a), Math.sin(a), 0);
      const flat = Math.abs(v.y) > .65;
      if (flat) v.y = Math.sign(v.y) * .65;
      const normal = flat ? new Vector3(0, Math.sign(v.y), 0) : v.clone();
      normal.multiplyScalar(Math.cos(slope)).setZ(Math.sin(slope));
      return m.vertex(v.multiplyScalar(r).setZ(height + h), normal, id, .77);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  turn(m, Z, id, [[height - 1.83, 0], [height - 1.83, 1.19],
    [height - 1.77, 1.24], [height - .57, 1.24]], 32);
}

import { Vector3 } from 'three';
import { LC, type LayerMold } from './layerMold';
import { axes, turn, X, Z } from './speedMold';
import { block } from './smartCore';

// The 10 Years product photos show the bosses below the glassy caps,
// a clear spider in the Air, and individual magnet cups in the Leap.
// Fit the bosses to the rectified green face. Hidden depths are estimates.
export function clear251(m: LayerMold) {
  return m.hw.id === '222-gan251-m' && m.hw.surface?.faceClear;
}

const diagonal = new Vector3(1, 1, 1).normalize();

export function capSockets(m: LayerMold, w: Vector3, u: Vector3, v: Vector3, h: number) {
  // The two oblique bores present an oval mouth through each cover.
  const span = u.clone().add(v).normalize(), tangent = u.clone().sub(v).normalize();
  for (const sign of [-1, 1]) {
    const center = span.clone().multiplyScalar(17.37).addScaledVector(tangent, sign * 5.88)
      .addScaledVector(w, h - 2.67);
    turn(m, diagonal, LC.body,
      [[-6.17, 2.74], [-.64, 2.46], [-.17, 2.52], [0, 2.37], [0, 1.91]], 20, center);
    turn(m, diagonal, LC.post, [[0, 1.91], [-.21, 1.77], [-4.38, 1.64], [-5.53, 1.62]],
      20, center, .22);
    turn(m, diagonal, LC.seam, [[-5.46, 1.67], [-5.72, 1.33], [-5.72, 0]], 16, center, .28);
    const rib = center.clone().addScaledVector(diagonal, -4.13).addScaledVector(tangent, -3.14 * sign);
    block(m, LC.body, rib, diagonal, tangent, 6.55, .68, 4.1, .42);
  }

  // One rectangular latch under the inner radius and thin guide webs
  // along the mitre. Leave the space behind the outer corner hollow.
  const seat = span.clone().multiplyScalar(6.32).addScaledVector(w, h - 1.59);
  for (const sign of [-1, 1]) {
    block(m, LC.body, seat.clone().addScaledVector(span, 1.08 * sign), w, tangent, 5.32, .59, 3.26);
    block(m, LC.body, seat.clone().addScaledVector(tangent, 2.41 * sign), w, span, 2.12, .49, 3.1);
  }
  block(m, LC.post, seat.clone().addScaledVector(w, -1.43), w, tangent, 4.38, 1.65, .45, .29);
  block(m, LC.shell, seat.clone().addScaledVector(w, .26), w, tangent, 3.84, .76, 2.64);
  block(m, LC.shell, w.clone().add(u).multiplyScalar(h - .31).addScaledVector(v, 12.61),
    w, u, .65, 21.85, .62);

  // Thin webs join the three cap seats along their mitres. A view
  // normal to a cap sees its own two bosses, without an extra pair
  // from each adjacent cap crossing the middle of the sliding cup.
  const normal = w.clone().sub(u).normalize();
  const radial = w.clone().add(u);
  if (w === Z) {
    // The common join is visible as a fine diagonal through all three caps.
    const reach = Math.sqrt(3) * (h - .67);
    turn(m, diagonal, LC.post, [[23.3, .42], [reach - .3, .48],
      [reach, .31], [reach, 0]], 12, undefined, .2);
  }
  for (const sign of [-1, 1]) {
    const n = normal.clone().multiplyScalar(sign);
    let last: number[] | undefined;
    for (let j = 0; j <= 16; j++) {
      const y = .74 + j * (h - 1.41) / 16;
      const inner = Math.max(y, Math.sqrt(Math.max(0, 21.25 ** 2 - y ** 2) / 2));
      const row = [inner, h - .67].map(d => m.vertex(radial.clone().multiplyScalar(d)
        .addScaledVector(v, y).addScaledVector(n, .19), n, LC.post, d === inner ? .52 : .16));
      if (last) {
        m.triangle(last[0], last[1], row[0]);
        m.triangle(last[1], row[1], row[0]);
      }
      last = row;
    }
  }
}

export function hasWingCore(m: LayerMold) {
  return m.hw.id === '222-gan251-v2' || (m.hw.id === '222-gan251-m' && !m.core);
}

// GAN's 251 V2 chart identifies a wing-shaped core. Estimate the web
// outline from the braced Air spindle, without inferring a transparent
// material for the V2 from the transparent numerical tension nuts.
export function wingSpider(m: LayerMold) {
  const wing = m.hw.id === '222-gan251-v2' ? LC.hub : LC.glass;
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const u = axes[i].clone().multiplyScalar(s), v = axes[(i + 1) % 3].clone().multiplyScalar(t);
    const n = u.clone().cross(v);
    const points = [[1.15, 1.15], [5.94, .99], [4.45, 1.85], [1.85, 4.45], [.99, 5.94]];
    const rims = [-1, 1].map(sign => {
      const normal = n.clone().multiplyScalar(sign);
      const row = points.map(([x, y]) => m.vertex(u.clone().multiplyScalar(x).addScaledVector(v, y)
        .addScaledVector(normal, .33), normal, LC.hub, .72));
      for (let j = 2; j < row.length; j++) {
        if (sign > 0) m.triangle(row[0], row[j - 1], row[j]);
        else m.triangle(row[0], row[j], row[j - 1]);
      }
      return row;
    });
    m.link(rims[0], rims[1]);
    const center = u.clone().add(v).multiplyScalar(3.36);
    block(m, wing, center, n, u.clone().sub(v).normalize(), 6.77, .58, 1.06);
  }
}

export function clearNut(m: LayerMold) {
  // A bright annular lip remains visible inside the coloured GES. Keep
  // the twin windows open so the insert catches the light as it turns.
  turn(m, Z, LC.cap, [[18.84, 3.21], [19.22, 3.21], [19.26, 3.04], [19.26, 2.92],
    [19.16, 2.78], [18.87, 2.78]], 32, undefined, .97);
  turn(m, Z, LC.steel, [[18.91, 2.55], [19.12, 2.58], [19.19, 2.37], [19.09, 2.15],
    [19.17, 1.83], [19.22, 1.46], [19.11, 1.29], [18.92, 1.29]], 24, undefined, .91);
  turn(m, Z, LC.glass, [[18.71, 3.87], [18.98, 4.06], [19.22, 3.86], [19.29, 3.36],
    [19.38, 3.21], [19.38, 2.94], [19.24, 2.77], [19.24, 1.56], [19.13, 1.47]], 32, undefined, .98);
  for (const sign of [-1, 1]) {
    block(m, LC.frost, new Vector3(0, sign * 2.22, 19.26), Z, X, 1.97, .72, .43);
    block(m, LC.glass, new Vector3(sign * 1.94, 0, 19.24), Z, X, .74, 1.58, .29);
  }
  turn(m, Z, LC.glass, [[18.81, 1.29], [19.37, 1.29], [19.49, 1.14], [19.49, .94],
    [19.11, .94]], 8);
  turn(m, Z, LC.glass, [[18.64, .93], [18.79, .93], [18.79, 0]], 8, undefined, .94);
}

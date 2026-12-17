import { ShapeUtils, Vector2, Vector3 } from 'three';
import { axes, type Mold, PAD, POM, turn, X, Y } from './speedMold';

export const foot = {
  side: 64, corner: 78, cornerPole: 79, edge: 80, edgePole: 81, socket: 82, padLine: 83,
} as const;
export const diagonal = new Vector3(1, 1, 1).normalize();
export const edgeAxis = new Vector3(1, 0, 1).normalize();
const side = new Vector3(1, 0, -1).normalize();
const u = X.clone().projectOnPlane(diagonal).normalize(), v = diagonal.clone().cross(u);

// Three seats on the corner and two on the edge meet at each of the
// 24 interfaces. The flush disc sits under an opaque, milky cover.
export function mfgPad(m: Mold, w: number, plane: number, start: number, end: number, edge: boolean) {
  const a = axes[(w + 1) % 3], b = axes[(w + 2) % 3];
  const n = axes[w].clone().multiplyScalar(edge ? Math.sign(plane) : -1);
  const point = (x: number, y: number) => axes[w].clone().multiplyScalar(plane).addScaledVector(a, x).addScaledVector(b, y);
  const c = 23.69, r = 1.47;
  const center = point(c, c);
  const corners = [point(start, start), point(end, start), point(end, end), point(start, end)];
  const rim = corners.flatMap((p, i) => Array.from({ length: 8 }, (_, j) => {
    const q = p.clone().lerp(corners[(i + 1) % 4], j / 8);
    return [q.clone().sub(center).setLength(r).add(center), q];
  }));
  const row = (i: number) => rim.map(p => m.vertex(p[i], n, PAD, .47));
  m.link(row(0), row(1));
  turn(m, n, POM, [[0, r], [-.035, r - .04], [-.13, r - .11]], 32, center, .53);
  turn(m, n, foot.side, [[-.21, 1.4], [-.06, 1.4], [-.02, 1.32], [0, 1.21], [0, 0]], 32, center, .68);
  // Broad engagement surface with the paired raised rails seen in the
  // manufacturer's 45-degree photograph of the inner slice.
  if (!edge) {
    const strip = (offset: number, h: number) => {
      const p = (t: number) => point(t + offset, t - offset).addScaledVector(n, h);
      return [m.vertex(p(start + 1), n, foot.padLine, .5), m.vertex(p(end - 1), n, foot.padLine, .5)];
    };
    for (const sign of [1, -1]) {
      const a = strip(.88 * sign, .006), b = strip(.95 * sign, .018);
      m.triangle(a[0], a[1], b[0]);
      m.triangle(a[1], b[1], b[0]);
    }
  }
}

// Sweep a closed section along the spindle. Tangents are shared only across
// the curved sections; the square-foot magnet has its own independent skin.
function loft(m: Mold, id: number, rings: Vector3[][], brightness = .66) {
  let prev: number[] = [];
  rings.forEach((points, i) => {
    const last = rings[i - 1] ?? points, next = rings[i + 1] ?? points;
    const size = points.length;
    const row = points.map((p, j) => {
      const tangent = points[(j + 1) % size].clone().sub(points[(j + size - 1) % size]);
      const slope = next[j].clone().sub(p).normalize().add(p.clone().sub(last[j]).normalize());
      return m.vertex(p, tangent.cross(slope).normalize(), id, brightness);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  });
}

const polar = (r: number, a: number) => new Vector2(r * Math.cos(a), r * Math.sin(a));
const circle = (r: number, length: number) => Array.from({ length }, (_, j) => polar(r, j * 2 * Math.PI / length));

// A shallow dished triangle with three unobstructed eyelets surrounding
// the twist-lock bore. The sphere-facing skin follows the core's radius.
function cornerBell(m: Mold) {
  const tip = Array.from({ length: 72 }, (_, j) => {
    const a = j * Math.PI / 36;
    return polar(5.59 + 1.06 * Math.cos(3 * a) + .14 * Math.cos(6 * a), a);
  });
  const skin = (p: Vector2, height: number) => diagonal.clone().multiplyScalar(height - .038 * p.lengthSq())
    .addScaledVector(u, p.x).addScaledVector(v, p.y);
  const aperture = [0, 1, 2].map(i => polar(4.78, i * 2 * Math.PI / 3));
  const holes = [circle(2.15, 36), ...aperture.map(c => circle(.87, 20).map(p => p.add(c)))];
  const lip = tip.map(p => p.clone().multiplyScalar(.952));
  const indices = ShapeUtils.triangulateShape(lip, holes);
  for (const sign of [-1, 1]) {
    const surface = [...lip, ...holes.flat()].map(p => {
      const normal = diagonal.clone().addScaledVector(u, .076 * p.x).addScaledVector(v, .076 * p.y);
      return m.vertex(skin(p, sign < 0 ? 13.24 : 14.88), normal.normalize().multiplyScalar(sign), POM, .67);
    });
    for (const [a, b, c] of indices) m.triangle(surface[a], surface[b], surface[c]);
  }
  loft(m, POM, [[13.24, .952], [13.29, .978], [13.42, .994], [13.56, 1],
    [14.54, 1], [14.72, .993], [14.82, .978], [14.88, .952]]
    .map(([height, scale]) => tip.map(p => skin(p.clone().multiplyScalar(scale), height))));
  for (const c of aperture) {
    loft(m, foot.socket, [[14.88, .87], [14.79, .78], [14.61, .75],
      [13.48, .75], [13.3, .78], [13.24, .87]].map(([h, r]) =>
      circle(r, 20).map(p => skin(p.add(c), h))), .39);
  }
  // Recess below the bell and two grooves on the inside of its bearing lip.
  turn(m, diagonal, POM, [[14.54, 3.21], [15.2, 2.69], [15.55, 2.28],
    [16.3, 2.14], [21.86, 2.14], [22.69, 2.31], [23.21, 2.58], [23.74, 3.16],
    [24.23, 3.51], [24.21, 1.67], [23.94, 1.58], [15.47, 1.58], [15.41, 1.68],
    [15.21, 1.68], [15.01, 1.94], [13.1, 1.94], [13.04, 2.01], [13.06, 2.15],
    [14.71, 2.15]], 36);
  for (const radius of [3.48, 3.81]) {
    const z = 14.88 - .038 * radius * radius;
    turn(m, diagonal, POM, [[z - .03, radius + .09], [z + .07, radius], [z, radius - .1]], 36);
  }
}

// Rounded bayonet keys on the two removable carriers. Each key is
// extruded along the spindle, with a chamfer on the two end faces.
function key(m: Mold, id: number, axis: Vector3, tangent: Vector3,
             begin: number, end: number, width: number, bottom: number, top: number) {
  const cross = axis.clone().cross(tangent);
  const rim = [[begin, -width], [end - .14, -width], [end, .13 - width],
    [end, width - .13], [end - .14, width], [begin, width]];
  const center = (begin + end) * .5;
  const rows = [[bottom, .87, -1], [bottom + .09, 1, 0], [top - .09, 1, 0], [top, .87, 1]]
    .map(([z, scale, sign]) => rim.map(([x, y], i) => {
      const p = axis.clone().multiplyScalar(z).addScaledVector(tangent, center + scale * (x - center))
        .addScaledVector(cross, y * scale);
      const normal = sign ? axis.clone().multiplyScalar(sign) :
        tangent.clone().multiplyScalar(i === 2 || i === 3 ? 1 : i < 3 || i === 4 ? .25 : -.04)
          .addScaledVector(cross, Math.sign(y) * (i === 2 || i === 3 ? .28 : 1)).normalize();
      return m.vertex(p, normal, id, .84);
    }));
  for (let i = 1; i < rows.length; i++) m.link(rows[i - 1], rows[i]);
  for (const row of [rows[0], rows[3]]) for (let k = 2; k < row.length; k++) m.triangle(row[0], row[k - 1], row[k]);
}

export function mfgCorner(m: Mold, compact: boolean) {
  cornerBell(m);
  // The 2081/2085 shaft reaches the smaller sphere. The magnet itself is
  // narrower and sits at the end of the extended clear barrel.
  const tip = compact ? 7.81 : 12.37, r = compact ? 1.08 : 1.39;
  turn(m, diagonal, foot.cornerPole, [[tip, 0], [tip, r - .06], [tip + .06, r],
    [tip + 1.92, r], [tip + 1.95, 0]], 28);
  const head = compact ? 1.64 : 1.81;
  turn(m, diagonal, foot.corner, [[tip + 1.91, r], [tip + .06, r], [tip + .03, r + .09],
    [tip + .03, head - .25], [tip + .15, head - .11], [tip + .32, head - .11],
    [tip + .38, head], [tip + .61, head], [tip + .66, head - .09],
    [tip + .89, head - .09], [tip + .97, head], [tip + 1.93, head],
    [tip + 2.04, head - .08]], 32);
  if (compact) {
    turn(m, diagonal, foot.corner, [[tip + 2.04, head - .08], [10.38, 1.56],
      [10.43, 1.33], [10.55, 1.27], [13.56, 1.27], [13.69, 1.52],
      [13.78, 1.73], [14.41, 1.73]], 32);
  }
  const shoulder = compact ? 14.41 : tip + 2.04;
  turn(m, diagonal, foot.corner, [[shoulder, 1.73], [14.87, 1.73], [15.03, 1.63], [15.03, 1.34],
    [15.16, 1.27], [15.39, 1.27], [15.43, .84], [22.28, .84], [22.36, .92],
    [23.38, .92], [23.48, .81], [23.48, 0]], 32);
  for (let i = 0; i < 3; i++) {
    const arm = u.clone().applyAxisAngle(diagonal, i * 2 * Math.PI / 3);
    key(m, foot.corner, diagonal, arm, .68, 1.44, .41, 22.41, 23.47);
    if (compact) key(m, foot.corner, diagonal, arm, 1.37, 1.76, .32, 8.88, 10.38);
  }
}

// A rectangular module on a radiused saddle. The stem, two transverse
// stiffeners and the spring clips all leave the foot with the insert.
function edgeModule(m: Mold) {
  const point = (x: number, y: number, z: number) =>
    edgeAxis.clone().multiplyScalar(z + .8 - .047 * x * x - .043 * y * y).addScaledVector(side, x).addScaledVector(Y, y);
  const section = (z: number, a: number, b: number, r: number) => Array.from({ length: 40 }, (_, i) => {
    const q = Math.floor(i / 10), angle = (q + i % 10 / 9) * Math.PI / 2;
    return point((q === 0 || q === 3 ? a - r : r - a) + r * Math.cos(angle),
      (q < 2 ? b - r : r - b) + r * Math.sin(angle), z);
  });
  turn(m, edgeAxis, foot.edgePole, [[13.78, 0], [13.78, .76], [13.84, .86],
    [16.92, .86], [16.98, .79], [16.98, 0]], 28);
  turn(m, edgeAxis, foot.edge, [[16.98, .86], [13.94, .86], [13.84, .93], [13.84, 1.04],
    [13.93, 1.13], [14.43, 1.13], [14.58, 1.24], [15.13, 1.24], [15.23, 1.12],
    [15.33, 1.12], [15.41, 1.18], [17.42, 1.18], [17.53, 1.07], [17.53, .96],
    [17.42, .89], [16.95, .89]], 28);
  const bands = [[13.05, 1.08, 1.04, .98], [13.08, 2.09, 1.78, 1.21],
    [13.13, 3.39, 2.82, 1.29], [13.19, 3.71, 3.01, 1.42],
    [13.38, 3.88, 3.14, 1.51], [13.69, 3.88, 3.14, 1.51], [13.82, 3.75, 3.04, 1.39],
    [13.82, 3.47, 2.76, 1.21], [13.57, 3.44, 2.74, 1.19], [13.48, 1.31, 1.24, 1.18],
    [13.49, 1.11, 1.1, 1.07]];
  loft(m, foot.edge, bands.map(([z, a, b, r]) => section(z, a, b, r)), .8);
  for (const s of [-1, 1]) {
    for (const shift of [0, -.71, .71]) {
      const along = shift === 0;
      const span = along ? 3.66 : 3.02;
      const rows = Array.from({ length: 8 }, (_, i) => {
        const t = s * (1.04 + (span - 1.04) * i / 7);
        return circle(.127, 8).map(p => point(along ? t : shift + s * p.x,
          along ? -s * p.x : t, 13.77 + p.y));
      });
      loft(m, foot.edge, rows);
    }
    key(m, foot.edge, edgeAxis, side.clone().multiplyScalar(s), .98, 1.92, .32, 16.08, 17.46);
    key(m, foot.edge, edgeAxis, Y.clone().multiplyScalar(s), 2.85, 3.38, .97, 13.69, 14.31);
  }
}

export function mfgEdge(m: Mold) {
  edgeModule(m);
  // Two broad cheeks flare towards the corner rails. The short axis
  // wraps over the V while the long axis drops away towards each tip.
  const bands = [
    [14.89, 2.08, 2.08], [14.92, 2.39, 2.48], [15.02, 3.59, 4.26],
    [14.84, 4.42, 6.28], [14.87, 4.98, 7.08], [15.03, 5.21, 7.33],
    [15.2, 5.29, 7.47], [15.94, 5.36, 7.52], [16.1, 5.31, 7.48],
    [16.22, 5.18, 7.29], [16.32, 4.89, 6.9], [16.42, 4.56, 6.11],
    [16.76, 4.22, 5.46], [17.68, 4.18, 5.16], [20.35, 4.26, 5.19],
    [21.11, 4.51, 5.29], [21.78, 5.1, 5.76], [22.34, 6.1, 6.22], [22.42, 1.83, 1.83],
  ];
  const rings = bands.map(([h, w, l], i) => Array.from({ length: 64 }, (_, j) => {
    const a = Math.PI / 32 * j;
    const x = w * Math.cos(a), y = l * Math.sin(a);
    const arc = Math.min(i / 4, 1) * (.22 * (Math.hypot(x, .77) - .77) - .014 * y * y);
    return edgeAxis.clone().multiplyScalar(h + arc).addScaledVector(side, x).addScaledVector(Y, y);
  }));
  loft(m, POM, rings);
  turn(m, edgeAxis, foot.socket, [[22.42, 1.83], [18.21, 1.83], [18.05, 2.05],
    [14.97, 2.05], [14.89, 2.08]], 32);
  for (const s of [-1, 1]) {
    const slots = [[14.64, 1.88, .94], [14.28, 1.88, .94], [14.19, 1.78, .84],
      [14.19, 1.58, .68], [14.29, 1.47, .58], [14.62, 1.47, .58]]
      .map(([z, a, b]) => circle(1, 20).map(p => edgeAxis.clone().multiplyScalar(z)
        .addScaledVector(side, a * p.x).addScaledVector(Y, 4.84 * s + b * p.y)));
    loft(m, POM, slots);
    const floor = slots[4].map(p => m.vertex(p, edgeAxis.clone().negate(), foot.socket, .43));
    for (let i = 2; i < floor.length; i++) m.triangle(floor[0], floor[i - 1], floor[i]);
  }
}

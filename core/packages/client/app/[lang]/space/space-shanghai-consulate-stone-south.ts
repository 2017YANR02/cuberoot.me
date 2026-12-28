import * as THREE from 'three';
import { both, each, east, eastBay, gallery, portico, relocate, river, south } from './space-bund-consulate-craft';
import { localFace, type Face, type Point } from './space-shanghai-block';
import type { Carving } from './space-shanghai-consulate-stone-carving';
import type { Vec3 } from './space-state';

// The gallery and the two bows have different timber sections. In the
// gallery the front of the sash is 116 mm behind the masonry plane.
export function glazing(c: Carving, f: Face, width: number, lower: number, top: number, rise: number, n: number) {
  const { box, oak, ring } = c;
  const r = width / 2, bar = top - (rise || (top - lower) * .262);
  const start = lower + .086;
  const head = rise ? bar - .029 : top - .081;
  for (const k of each(n)) {
    const left = -r + k * width / n + (k ? .039 : .073);
    const right = -r + (k + 1) * width / n - (k + 1 === n ? .073 : .039);
    for (const u of [left, right]) {
      box(f, u, (start + head) / 2, -.115, .023, head - start, .035, oak);
    }
    for (const y of [start + .012, bar - .048, ...(rise ? [] : [bar + .048, head - .009])]) {
      box(f, (left + right) / 2, y, -.117, right - left, .022, .042, oak);
    }
  }
  if (rise) ring(f, 0, bar, -.148, r - .079, rise - .079, .021, .043, oak);
}

// Square Ionic caps on the loggia. The torus at each end belongs to the
// existing shaft. Its square abacus, backing and inner spiral are separate.
function capital(c: Carving, f: Face, x: number, z: number, foot: number, top: number, r: number) {
  const { m, box, g, roll, leaf } = c;
  const at: Face = (u, h, d = 0) => f(x + r * u, top - .251 + h * r, z + d * r);
  for (const s of both) {
    box(at, s * 1.03, .014, .733, .825, .803, .631, m.stone);
    box(at, s * 1.03, .324, 1.034, .773, .095, .118, m.light);
    const spiral: Vec3[] = each(14).map(i => {
      const theta = i * .599;
      const radius = .235 - .0146 * i;
      return [s * (1.03 + radius * Math.sin(theta)), radius * Math.cos(theta),
        1.029 + .079 * Math.sin(Math.PI * i / 13)];
    });
    roll(at, spiral, .044 * r, m.light, 18);
    box(at, s * 1.352, -.012, .192, .127, .693, .73, m.stone);
  }
  for (const k of each(5)) {
    const u = (k - 2) * .221;
    box(at, u, .141, 1.039, .171, .296, .307, m.stone);
    leaf(at, u, .27, 1.185, Math.PI, .088, .267, .096, m.light);
  }
  box(at, 0, .427, 1.173, 2.903, .105, .441, m.light);
  box(at, 0, .343, 1.191, 2.843, .076, .281, m.gray);
  // The projecting gallery pedestal rises above the shaft's original torus.
  // Set both collars on its real top so they do not show through its face.
  const ledge = f === gallery ? 9.0665 : foot + .507;
  if (f === gallery) {
    box(f, x, ledge + .007, z - .023, .67, .059, .567, m.stone);
    box(f, x, ledge + .038, z - .023, .687, .028, .578, m.light);
  }
  for (const [y, radius, tube] of [[ledge + .057, 1.057, .024], [ledge + .108, .995, .014]]) {
    const collar = new THREE.TorusGeometry(radius * r, tube, 5, 18).rotateX(Math.PI / 2);
    g.add(collar, m.light, f(x, y, z));
  }
}

// The scalloped upper corners of the bow windows are built on the two
// outer glass tangents. Their lower edges curve back to the timber jamb.
function shoulder(c: Carving, f: Face, side: number) {
  const { m, slab, roll } = c;
  const profile: Point[] = [[0, 7.834], [.327, 7.834], [.327, 7.719], [.264, 7.701], [.24, 7.656],
    [.216, 7.565], [.174, 7.499], [.101, 7.439], [.069, 7.43], [.063, 7.366], [0, 7.366]];
  slab(f, profile.map(([x, y]) => [side * x, y]), -.029, .149, m.stone);
  const line: Vec3[] = [[.32, 7.747, .107], [.248, 7.731, .118], [.22, 7.673, .122],
    [.194, 7.578, .123], [.144, 7.511, .117], [.044, 7.451, .109], [.043, 7.373, .095]];
  roll(f, line.map(([x, y, z]) => [side * x, y, z]), .022, m.light);
}

function bows(c: Carving) {
  const { m, box, oak, leaf, escutcheon, balusters, arch } = c;
  const port = relocate(river, portico), pitch = 10.06 / 3;
  const middle = relocate(port, 0, .615);
  glazing(c, middle, 2.463, 4.594, 7.66, 1.139, 3);
  arch(middle, 0, 1.2315, 7.66, 1.139, 8.114);
  balusters(middle, pitch, 8.413, .122, 12);
  for (const s of both) {
    escutcheon(port, s * 1.681, 7.393, .709, .977);
    capital(c, port, s * 1.729, .892, 8.951, 12.16, .249);
    const point = (i: number): Point => {
      const a = i / 5 - .5;
      return [portico + pitch * (s + a), south + 1.152 - 2.12 * a * a];
    };
    for (const j of each(5)) {
      const [x, z] = point(j), [u, d] = point(j + 1), span = Math.hypot(u - x, d - z);
      const f = localFace((x + u) / 2, (z + d) / 2, Math.atan2(d - z, u - x));
      balusters(f, span, 8.409, .179, 3);
      box(f, 0, 8.124, .151, span + .034, .048, .115, m.light);
      box(f, 0, 8.164, .179, span + .046, .024, .069, m.gray);
      if (!j || j === 4) continue;
      if (j !== 2) {
        const dir = j === 1 ? 1 : -1;
        shoulder(c, relocate(f, -dir * span * .5), dir);
      }
      for (const side of both) {
        box(f, side * (span / 2 - .054), 5.742, .066, .024, 2.656, .028, oak);
      }
      for (const y of [6.969, 7.064]) box(f, 0, y, .064, span - .087, .027, .038, oak);
    }
    // Shallow rebates on the exposed soffit of the covered balcony.
    box(port, s * 1.372, 12.124, .639, .067, .043, 1.027, m.stone);
    box(port, 0, 12.118, .639 + s * .486, 2.709, .058, .063, m.stone);
    for (const i of each(3)) {
      leaf(port, s * (.038 + .061 * i), 12.274, 1.444, -s * (1.071 + .294 * i),
        .051, .144 + i * .017, .035, m.light);
    }
  }
  for (const i of [-1, 0, 1]) leaf(port, i * .045, 12.246, 1.449, -.42 * i, .05, .161, .036, m.stone);
  // Return the flat timber fascia around the five upper windows. The glazed
  // middle bay descends to the balcony floor, while the others have sills.
  for (const i of [-2, -1, 0, 1, 2]) {
    const f = relocate(port, pitch * .6 * i, -.062);
    glazing(c, f, i ? 1.18 : 1.269, i ? 9.145 : 8.456, 11.887, 0, 2);
  }
}

function eastLoggia(c: Carving) {
  const { balusters, escutcheon, arch, box, m } = c;
  const span = (east - eastBay) / 3;
  for (const i of each(3)) {
    const u = eastBay + (i + .5) * span, f = relocate(gallery, u);
    arch(f, 0, 1.6125, 7.719, 1.241, 8.119);
    glazing(c, f, 3.225, 4.942, 7.719, 1.241, 3);
    glazing(c, f, 3.881, 9.228, 11.892, 0, 3);
    balusters(f, 3.87, 8.393, .166, 11);
    box(f, 0, 9.283, .105, 3.827, .046, .316, m.stone);
    box(f, 0, 9.316, .116, 3.837, .03, .338, m.light);
  }
  for (const k of each(4)) {
    const u = eastBay + k * span + (k === 0 ? .162 : k === 3 ? -.162 : 0);
    escutcheon(gallery, u, 7.488, .06);
    capital(c, gallery, u, .087, 8.383, 12.167, .224);
  }
  // The east projection is ten metres long, wrapped on both returns.
  const a = 1.967, b = 11.967, depth = 2.152;
  for (const [f, width, n] of [
    [localFace(east + depth / 2, b, 0), depth, 1],
    [localFace(east + depth, (a + b) / 2, -Math.PI / 2), b - a, 3],
    [localFace(east + depth / 2, a, Math.PI), depth, 1],
  ] as const) {
    const pitch = width / n;
    for (const i of each(n)) {
      const bay = relocate(f, (i + .5) * pitch - width / 2);
      for (const [bottom, top] of [[5.202, 7.744], [9.367, 11.962]]) {
        glazing(c, bay, pitch - .452, bottom, top, 0, n === 1 ? 2 : 3);
        balusters(bay, pitch - .376, bottom - .87, .137, n === 1 ? 6 : 10);
      }
    }
  }
}

export function riverCarving(c: Carving) {
  bows(c);
  eastLoggia(c);
}

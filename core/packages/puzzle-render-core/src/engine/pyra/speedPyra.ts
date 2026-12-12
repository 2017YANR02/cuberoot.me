import { Matrix4, Vector3 } from 'three';
import { axes, GRAPHITE, MAGNET, Mold, POM, SEAM, STEEL, TEAL, turn, X, Y } from '../nxn/speedMold';
import { speedPaints, type SpeedAssembly } from '../speedAssembly';
import { triangularShell } from '../speedShell';
import type PyraCube from './PyraCube';
import { EDGE_PAIRS, PYRA_A, vertexAxis } from './pyraGeometry';

// Reference layout: GAN Pyraminx M Enhanced (four spindles, six perforated
// edge shoes, three sets of magnet pairs), and CN114681896B. Dimensions in
// mm are estimates. The two turning planes are exactly those in pyraGeometry.
const R = 20, cut = R / 3, tip = R * 5 / 3, gap = .155;
const dirs = [0, 1, 2, 3].map(vertexAxis);
const up = dirs[0];
const outside = dirs.map(d => d.clone().negate());
type Kind = 'tip' | 'corner' | 'edge';

function shell(m: Mold, kind: Kind) {
  const edge = kind === 'edge', oct = kind === 'corner';
  const axis = edge ? X : up;
  const origin = axis.clone().multiplyScalar(edge ? 2 * R / Math.sqrt(3) : oct ? R : 2 * R);
  const faces = oct ? [...outside, ...dirs] : outside;
  const points = oct ? axes.flatMap(a => [1, -1].map(s => a.clone().multiplyScalar(s * Math.sqrt(3))))
    : dirs.map(d => d.clone().multiplyScalar(3));
  const balls = points.map((d, i) => {
    const r = oct ? (d.dot(up) > 0 ? 1.66 : 3.55) : edge ? (i < 2 ? 1.47 : 2.22) : i ? 1.45 : 1.92;
    const center = origin.clone().addScaledVector(d, (oct ? 2 * cut : cut) - gap - r);
    return { r, center, normal: d.clone().normalize(), touches: (n: Vector3) => n.dot(d) > .9 };
  });
  const paint = outside.slice(edge ? 2 : 1);
  function buildSeat(center: Vector3, ring: Vector3[]) {
    const n = oct ? up : outside[0];
    // Open bearing seat under the cap, with a small turned lead-in.
    let last: number[] = [];
    const seat = [[0, 6.12, 0], [-.22, 5.91, .8], [-.45, 5.85, 1],
      [-5.55, 5.85, 1], [-5.7, 5.65, 0], [-5.7, oct ? 2.61 : 0, 0]];
    // The spindle passes right through the centre, including while the
    // assembly slides off it. Only the socket in the tip has a closed end.
    if (oct) seat.push([-5.88, 2.39, 1], [12.8 - center.dot(n), 2.39, 1]);
    for (const [h, r, side] of seat) {
      const row = ring.map(d => m.vertex(center.clone().addScaledVector(d, r).addScaledVector(n, h),
        n.clone().multiplyScalar(1 - side).addScaledVector(d, -side).normalize(), POM, .44));
      if (last.length) m.link(last, row);
      last = row;
    }
  }
  triangularShell(m, {
    faces, balls, paint, axis, clearance: edge ? 17.7 : oct ? 18.85 : 0, join: R - gap - 1.95,
    opening(n) {
      if (!edge && n === (oct ? up : outside[0])) return { radius: 6.12, seat: buildSeat };
      if (oct && n === outside[0]) return { radius: 2.67 };
    },
  });
}

// Each pair shares the same point on a turning plane. The white retaining lip
// sits just above the sliding pad, with the magnet recessed inside its sleeve.
function contact(m: Mold, p: Vector3, n: Vector3) {
  turn(m, n, POM, [[-.48, 2.31], [-.18, 2.31], [-.1, 2.19], [-.1, 1.94]], 20, p);
  turn(m, n, GRAPHITE, [[-.14, 1.99], [-.109, 1.96], [-.109, 1.67]], 20, p);
  turn(m, n, MAGNET, [[-.23, 1.79], [-.124, 1.69], [-.124, 0]], 20, p);
}

function sideMagnet(m: Mold, a: Vector3, b: Vector3, center: boolean) {
  const height = 19.35;
  const p = a.clone().multiplyScalar(height + cut / 3).addScaledVector(b, cut + height / 3).multiplyScalar(9 / 8);
  contact(m, p, center ? b : b.clone().negate());
}

// A drum built from curved sectors, each with a real through-hole. The outer
// and inner edges land on the same 48 divisions as the turned retaining rings.
function perforatedBand(m: Mold) {
  for (let j = 0; j < 12; j++) {
    let prev: number[] = [];
    for (const [r, hole, bevel, ao] of [[7.36, 0, 1, .62], [7.36, 1.02, 1, .57],
      [7.21, .88, 0, .42], [6.06, .88, 0, .26], [5.95, .98, -1, .36], [5.95, 0, -1, .47]]) {
      const row: number[] = [];
      for (let k = 0; k < 16; k++) {
        const t = (k % 4) * .5 - 1;
        const x = k < 4 ? 1 : k < 8 ? -t : k < 12 ? -1 : t;
        const y = k < 4 ? t : k < 8 ? 1 : k < 12 ? -t : -1;
        const len = Math.hypot(x, y);
        const a = (j + .5) * Math.PI / 6 + (hole ? x * hole / (7.36 * len) : x * Math.PI / 12);
        const out = new Vector3(0, Math.cos(a), Math.sin(a));
        const h = 13.22 + (hole ? y * hole / len : y * 1.25);
        const p = out.clone().multiplyScalar(r).addScaledVector(X, h);
        const n = bevel ? out.multiplyScalar(bevel)
          : X.clone().cross(out).multiplyScalar(-x).addScaledVector(X, -y).normalize();
        row.push(m.vertex(p, n, POM, ao));
      }
      if (prev.length) m.link(prev, row);
      prev = row;
    }
  }
}

// Each end of the exposed ridge has a small white latch just underneath
// the coloured skin. Its flanks continue the two cut planes into the notch.
function latch(m: Mold, n: Vector3) {
  const u = X.clone().projectOnPlane(n).normalize(), v = n.clone().cross(u);
  let prev: number[] = [];
  for (const [h, inset, bevel] of [[17.57, .28, Math.PI], [17.83, 0, 1.57],
    [18.48, 0, 1.24], [18.65, .15, 0]]) {
    const row: number[] = [];
    const left = (3 * (cut + .36) - h) / Math.SQRT2;
    const radius = (6.7 - left) * 2 / 3;
    const center = n.clone().multiplyScalar(h).addScaledVector(u, left + radius);
    for (const s of [-1, 0, 1]) for (let i = 0; i <= 6; i++) {
      const a = Math.PI + s * 2 * Math.PI / 3;
      const b = a + (i - 3) * Math.PI / 9;
      const out = u.clone().multiplyScalar(Math.cos(b)).addScaledVector(v, Math.sin(b));
      const p = center.clone().addScaledVector(u, (radius - 1.12) * Math.cos(a))
        .addScaledVector(v, (radius - 1.12) * Math.sin(a)).addScaledVector(out, .56 - inset);
      const normal = n.clone().multiplyScalar(Math.cos(bevel)).addScaledVector(out, Math.sin(bevel));
      row.push(m.vertex(p, normal, POM, .54));
    }
    if (prev.length) m.link(prev, row);
    if (inset) for (let i = 2; i < row.length; i++) m.triangle(row[0], row[i - 1], row[i]);
    prev = row;
  }
  const slot = n.clone().multiplyScalar(18.53).addScaledVector(u, 3.77);
  turn(m, v, GRAPHITE, [[-.82, 0], [-.82, .17], [-.75, .23], [.75, .23], [.82, .17], [.82, 0]], 10, slot);
}

function edgePiece() {
  const m = new Mold();
  shell(m, 'edge');
  latch(m, outside[2]);
  latch(m, outside[3]);
  sideMagnet(m, dirs[0], dirs[1], false);
  sideMagnet(m, dirs[1], dirs[0], false);
  // Recessed pole, cross braces, annular runner and its flared neck.
  turn(m, X, MAGNET, [[10.42, 0], [10.42, 1.84], [10.52, 1.98]], 24);
  turn(m, X, GRAPHITE, [[10.55, 1.88], [10.35, 1.97], [10.35, 2.16]], 24);
  turn(m, X, POM, [[10.37, 2.11], [10.37, 2.44], [10.58, 2.64], [14.59, 2.64],
    [14.59, 5.83], [14.47, 5.95]], 48);
  turn(m, X, POM, [[11.97, 5.95], [11.59, 6.24], [11.59, 7.04], [11.97, 7.36]], 48);
  perforatedBand(m);
  turn(m, X, POM, [[14.47, 7.36], [14.78, 7.23], [15.18, 6.46], [15.71, 4.43],
    [16.59, 4.43], [17.11, 5.38], [17.9, 5.58]], 48);
  for (let i = 0; i < 4; i++) {
    const n = Y.clone().applyAxisAngle(X, i * Math.PI / 2);
    turn(m, n, POM, [[2.5, .55], [6.11, .55]], 10, X.clone().multiplyScalar(12.12));
  }
  return m.build();
}

function axialPiece(center: boolean) {
  const m = new Mold();
  shell(m, center ? 'corner' : 'tip');
  for (const b of dirs.slice(1)) {
    const radial = b.clone().addScaledVector(up, 1 / 3).normalize();
    contact(m, up.clone().multiplyScalar(tip).addScaledVector(radial, 10.6), center ? up : outside[0]);
    if (center) sideMagnet(m, up, b, true);
  }
  if (center) {
    turn(m, up, POM, [[12.8, 2.21], [12.8, 3.27], [13.1, 3.53], [15.18, 3.53],
      [15.64, 3.96], [16.58, 4.11], [17.45, 5.68], [19.2, 6.41]], 32);
    turn(m, up, GRAPHITE, [[15.18, 3.51], [15.23, 3.73], [15.49, 3.82]], 28);
  }
  return m.build();
}

function cartridge() {
  const m = new Mold();
  turn(m, up, STEEL, [[33.02, 0], [33.02, 2.06], [27.58, 2.06], [27.58, 4.82],
    [27.86, 5.21], [28.27, 5.21], [28.27, 2.35], [36.72, 2.35], [36.85, 2.11], [36.85, 1.32]], 32);
  // Four turns of spring wire seated on the lower washer.
  let prev: number[] = [];
  for (let i = 0; i <= 80; i++) {
    const n = Y.clone().cross(up).normalize().applyAxisAngle(up, i * Math.PI / 10);
    const center = up.clone().multiplyScalar(28.58 + i * .054).addScaledVector(n, 3.73);
    const row: number[] = [];
    for (let j = 0; j < 7; j++) {
      const a = j * Math.PI * 2 / 7;
      const normal = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      row.push(m.vertex(center.clone().addScaledVector(normal, .36), normal, STEEL, .69));
    }
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  turn(m, up, POM, [[33.14, 2.09], [33.14, 5.23], [33.33, 5.48], [33.94, 5.48], [34, 4.91]], 24);
  turn(m, up, TEAL, [[33.89, 4.97], [34.18, 5.53], [36.18, 5.53], [36.58, 5.14],
    [36.58, 3.27], [36.26, 3.02], [34, 3.02]], 12);
  turn(m, up, GRAPHITE, [[34.04, 2.01], [34.04, 2.96], [36.07, 2.96], [36.07, 2.01]], 24);
  turn(m, up, SEAM, [[36.83, 1.56], [36.83, 0]], 6);
  for (let i = 0; i < 3; i++) {
    const p = Y.clone().cross(up).setLength(4.2).applyAxisAngle(up, i * 2 * Math.PI / 3);
    turn(m, up, i ? GRAPHITE : STEEL, [[36.52, .53], [36.63, .45], [36.63, 0]], 10, p);
  }
  return m.build();
}

function core() {
  const m = new Mold();
  const ball: [number, number][] = [];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI * i / 18;
    ball.push([-6.35 * Math.cos(a), 6.35 * Math.sin(a)]);
  }
  turn(m, Y, POM, ball, 32);
  for (const n of dirs) {
    turn(m, n, POM, [[4.42, 3.73], [7.63, 3.73], [8.02, 3.41], [9.42, 3.41], [9.81, 3], [9.81, 1.7]], 24);
    turn(m, n, GRAPHITE, [[9.71, 2.64], [10.25, 2.64], [10.39, 2.48], [10.39, 1.65]], 24);
    turn(m, n, STEEL, [[9.61, 1.74], [26.94, 1.74], [27.36, 1.56], [31.86, 1.56],
      [31.86, 1.93], [32.72, 1.93], [32.72, 0]], 20);
  }
  for (const axis of axes) for (const sign of [-1, 1]) {
    const n = axis.clone().multiplyScalar(sign);
    turn(m, n, POM, [[4.9, 3.35], [7.34, 3.35], [8.35, 2.92], [8.78, 2.56], [8.78, 1.99]], 24);
    turn(m, n, GRAPHITE, [[8.57, 2.13], [8.9, 2.13], [8.9, 1.89]], 20);
    turn(m, n, MAGNET, [[8.7, 1.95], [9.32, 1.95], [9.51, 1.76], [9.51, 0]], 20);
  }
  return m.build();
}

// Home moulds use vertex 0, or edge 0–1. This is the unique proper rotation
// taking that ordered pair into a,b. Two live axial directions also determine
// the spindle frame during face turns, unaffected by a tip or bearing spin.
export function buildSpeedPyra(cube: PyraCube): SpeedAssembly {
  const x = new Vector3(), y = new Vector3(), z = new Vector3();
  function frame(out: Matrix4, a: Vector3, b: Vector3) {
    x.addVectors(a, b).normalize();
    y.subVectors(a, b).normalize();
    z.crossVectors(x, y);
    y.sub(z).normalize();
    z.crossVectors(x, y);
    return out.makeBasis(x, y, z);
  }
  const a = new Vector3(), b = new Vector3();
  const parts: SpeedAssembly['parts'] = [{
    geometry: core(),
    rotation(out) {
      a.copy(dirs[0]).applyQuaternion(cube.corners[0].pivot.quaternion);
      b.copy(dirs[1]).applyQuaternion(cube.corners[1].pivot.quaternion);
      frame(out, a, b);
    },
  }];
  const pieces = { tip: axialPiece(false), corner: axialPiece(true), edge: edgePiece() };
  const adjuster = cartridge();
  function add(kind: Kind, piece: PyraCube['edges'][number], basis: Matrix4, offset: Vector3) {
    const stickers = speedPaints(piece.group);
    const paints = dirs.slice(kind === 'edge' ? 2 : 1).map(d => {
      const face = d.clone().applyMatrix4(basis);
      return stickers.find(s => dirs[s.userData.pyraFace].dot(face) > .99)!;
    });
    parts.push({ geometry: pieces[kind], paints, pivot: piece.pivot, basis, offset });
  }
  for (const [i, n] of dirs.entries()) {
    const basis = frame(new Matrix4(), n, dirs[(i + 1) % 4]);
    add('corner', cube.corners[i], basis, n.clone().multiplyScalar(14));
    add('tip', cube.tips[i], basis, n.clone().multiplyScalar(37));
    parts.push({ geometry: adjuster, pivot: cube.corners[i].pivot, basis, offset: n.clone().multiplyScalar(25.5) });
  }
  for (const [i, [j, k]] of EDGE_PAIRS.entries()) {
    const basis = frame(new Matrix4(), dirs[j], dirs[k]);
    add('edge', cube.edges[i], basis, dirs[j].clone().add(dirs[k]).setLength(22));
  }
  return { units: PYRA_A / (R * Math.sqrt(3)), parts };
}

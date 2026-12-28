import * as THREE from 'three';
import { front as edgeFace, length, localFace } from './space-shanghai-block';
import { both, footprint, pi, roof, wings, type Kit } from './space-shanghai-huaneng-kit';
import type { Vec3 } from './space-state';

const centre = 30.02, field = roof + .089;

function football(k: Kit, x: number, z: number) {
  // Spherical projection of the truncated icosahedron at pitch scale.
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const p = ico.getAttribute('position');
  const onBall = (v: THREE.Vector3): Vec3 =>
    [x + .11 * v.x, field + .109 + .11 * v.y, z + .11 * v.z];
  for (let i = 0; i < p.count; i += 3) {
    const triangle = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(p, i + j));
    const centre = onBall(triangle[0].clone().add(triangle[1]).add(triangle[2]).normalize());
    const tips: Vec3[] = [];
    for (let j = 0; j < 3; j++) {
      const v = triangle[j];
      const near = (n: number) => onBall(v.clone().lerp(triangle[(j + n) % 3], 1 / 3).normalize());
      const a = near(2), b = near(1);
      k.m.graphite.triangle(onBall(v), a, b);
      tips.push(a, b);
    }
    tips.forEach((tip, j) => k.m.ivory.triangle(centre, tip, tips[(j + 1) % 6]));
  }
  ico.dispose();
}

function goal(k: Kit, side: number) {
  const { m } = k;
  const p = (x: number, y: number, z: number): Vec3 => [side * (15.5 + x), field + y, centre + z];
  m.ivory.chain([p(0, 0, -1.5), p(0, 2, -1.5), p(0, 2, 1.5), p(0, 0, 1.5)], .089, 8);
  for (const s of both) {
    const z = s * 1.5;
    m.steel.chain([p(0, 2, z), p(.68, 1.947, z), p(1.204, .069, z), p(0, .069, z)], .061, 6);
    m.net.quad(p(0, 0, z), p(0, 2, z), p(.68, 1.947, z), p(1.204, .069, z), 0, 0, 1, 1.95);
  }
  m.net.quad(p(.68, 1.947, -1.5), p(0, 2, -1.5), p(0, 2, 1.5), p(.68, 1.947, 1.5), 0, 0, 3, .68);
  m.net.quad(p(1.204, .069, -1.5), p(.68, 1.947, -1.5), p(.68, 1.947, 1.5), p(1.204, .069, 1.5), 0, 0, 3, 1.92);
  m.steel.strut(p(1.204, .069, -1.5), p(1.204, .069, 1.5), .062);
}

function markings(k: Kit) {
  const { m, box, drum } = k;
  const line = (x: number, z: number, w: number, d: number) =>
    box(m.ivory, x, field + .004, centre + z, w, .011, d);
  const arc = (x: number, z: number, r: number, a: number, b: number, n: number) => {
    const at = (i: number, rad: number): Vec3 => {
      const t = a + i / n * (b - a);
      return [x + Math.cos(t) * rad, field + .012, centre + z + Math.sin(t) * rad];
    };
    for (let i = 0; i < n; i++) {
      m.ivory.quad(at(i, r - .044), at(i + 1, r - .044), at(i + 1, r + .044), at(i, r + .044));
    }
  };
  line(0, 0, .083, 16.07);
  arc(0, 0, 3, 0, 2 * pi, 48);
  drum(m.ivory, 0, field + .009, centre, .118, .016);
  for (const s of both) {
    const start = s === -1 ? -pi / 2 : pi / 2;
    line(0, 8 * s, 31.078, .084);
    line(15.5 * s, 0, .085, 15.909);
    arc(15.5 * s, 0, 4.815, start, start + pi, 29);
    drum(m.ivory, 10.19 * s, field + .009, centre, .104, .018);
    for (const end of both) {
      const angle = (s === -1 ? 0 : pi) + (s === end ? 0 : -pi / 2);
      arc(15.5 * s, 8 * end, .37, angle, angle + pi / 2, 6);
    }
    goal(k, s);
  }
}

function cage(k: Kit) {
  const { m, box, rect, pane } = k;
  const run = (x1: number, z1: number, x2: number, z2: number, count: number) => {
    const d = Math.hypot(x2 - x1, z2 - z1), f = localFace(x1, z1, Math.atan2(z2 - z1, x2 - x1));
    pane(m.net, f, 0, d, roof, roof + 4.501, 0, 0, 0, d * .65, 2.93);
    for (let i = 0; i < count; i++) {
      rect(m.graphite, f, i / count * d, roof + 2.251, 0, .093, 4.522, .094);
    }
    for (const h of [.211, 1.28, 4.448]) rect(m.graphite, f, d / 2, roof + h, 0, d, .071, .071);
  };
  run(-18.41, 20.2, 18.41, 20.2, 10);
  run(18.41, 20.2, 18.41, 39.84, 5);
  run(18.41, 39.84, -18.41, 39.84, 10);
  run(-18.41, 39.84, -18.41, 24.62, 4);
  run(-18.41, 22.83, -18.41, 20.2, 1);
  box(m.graphite, -18.41, roof + 2.251, 24.62, .098, 4.52, .094);
  box(m.graphite, -18.41, roof + 4.458, 23.734, .098, .115, 1.826);
  for (const s of both) {
    for (const z of [20.2, 39.84]) {
      const x = s * 14.728;
      box(m.steel, x, roof + 4.75, z, .128, 1.551, .153);
      box(m.graphite, x, roof + 5.45, z, 1.47, .41, .231);
      box(m.lamp, x, roof + 5.446, z + (z < centre ? .125 : -.125), 1.33, .312, .059);
    }
  }
  // The small warm-up area on the north wing shares the entrance aisle.
  box(m.turf, -26.56, roof + .029, 21.55, 11.224, .085, 16.782);
  for (const z of [22.739, 27.489, 32.239]) {
    for (const s of both) {
      box(m.graphite, -20.067, roof + .24, z + s * 1.176, .51, .48, .073);
    }
    for (let i = -1; i <= 1; i++) box(m.wood, -20.06 + i * .168, roof + .503, z, .144, .076, 2.859);
    box(m.wood, -20.34, roof + .746, z, .068, .409, 2.816);
  }
}

function mechanicalWing(k: Kit) {
  const { m, box, drum } = k;
  // Four circular condenser fans behind the projecting stone frame.
  const f = localFace(22.851, -5.74, -.061);
  const piece = (mat: typeof m.steel, x: number, y: number, z: number, w: number, h: number, d: number) =>
    k.rect(mat, f, x, roof + y, z, w, h, d);
  for (let j = 0; j < 4; j++) {
    const z = j * 8.57;
    piece(m.graphite, 0, .657, z, 5.32, 1.321, 6.872);
    const [x, , d] = f(0, 0, z);
    drum(m.steel, x, roof + 1.625, d, 2.606, .83, 2.416, 20);
    drum(m.graphite, x, roof + 2.056, d, 2.402, .112, 2.395, 20);
    for (let i = 0; i < 9; i++) {
      const a = i * 2 * pi / 9;
      box(m.steel, x + Math.cos(a) * 1.288, roof + 2.153, d + Math.sin(a) * 1.288, 1.884, .114, .48, a + .156);
    }
    drum(m.steel, x, roof + 2.251, d, .432, .302);
    for (const s of both) for (let i = 0; i < 6; i++) {
      piece(m.steel, s * 2.667, .221 + .185 * i, z, .154, .066, 6.55);
    }
  }
  for (const s of both) {
    for (let i = 0; i <= 4; i++) {
      piece(m.rose, s * 3.759, 2.362, i * 8.57 - 4.27, .66, 4.82, .761);
    }
    for (const h of [1.427, 4.54]) piece(m.rose, s * 3.754, h, 12.855, .681, .62, 35.02);
  }
  for (let i = 0; i <= 4; i++) piece(m.rose, 0, 4.483, i * 8.57 - 4.27, 7.171, .659, .707);
}

export function rooftopPitch(k: Kit) {
  const { g, m, slab, rect } = k;
  slab(m.apron, footprint, roof - .47, .47);
  for (let i = 0; i < wings.length - 1; i++) {
    const a = wings[i], b = wings[i + 1], w = length(a, b);
    const f = edgeFace(a, b);
    rect(m.rose, f, 0, roof + .489, -.174, w, 1.042, .341);
    rect(m.steel, f, 0, roof + 1.032, -.17, w + .025, .079, .399);
  }
  g.add(new THREE.BoxGeometry(36.776, .094, 19.594, 16), m.turf.material, [0, roof + .042, centre]);
  markings(k);
  football(k, 9.105, 34.419);
  cage(k);
  mechanicalWing(k);
}

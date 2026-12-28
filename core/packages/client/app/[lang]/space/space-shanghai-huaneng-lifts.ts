import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { both, lobby, pi, type Kit } from './space-shanghai-huaneng-kit';
import type { Vec3 } from './space-state';

function car(k: Kit, y: number) {
  const { m, box, sign } = k;
  const z = 4.62;
  box(m.black, -3.253, y + .013, z, 2.365, .047, 2.074);
  box(m.sand, -3.351, y + .042, z, 1.918, .028, 1.712);
  box(m.steel, -3.337, y + 2.479, z, 2.426, .147, 2.13);
  box(m.lamp, -3.351, y + 2.392, z, 1.893, .04, 1.563);
  box(m.steel, -4.536, y + 1.235, z, .142, 2.472, 2.131);
  for (const s of both) {
    box(m.sand, -3.356, y + 1.246, z + s * 1.016, 2.376, 2.499, .098);
    box(m.steel, -3.456, y + .932, z + s * .876, 1.667, .07, .078);
    for (const t of both) box(m.steel, -3.456 + t * .651, y + .933, z + s * .919, .056, .061, .151);
    box(m.steel, -2.213, y + 1.193, z + s * .861, .126, 2.428, .31);
  }
  box(m.graphite, -2.707, y + 1.254, z - .951, .474, 1.315, .045);
  // 38 floors above grade, three below, plus a door control.
  for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) {
    box(i === 0 && j === 3 ? m.lamp : m.steel, -2.886 + j * .072, y + .845 + .091 * i, z - .924, .052, .056, .018);
  }
  sign(m.safety, localFace(-2.7, z - .923, 0), '1', 0, y + 1.674, .01, .116, .121);
  box(m.marble, -4.457, y + 1.556, z, .042, 1.424, 1.474);
  box(m.steel, -4.312, y + .915, z, .084, .082, 1.611);
  for (const s of both) box(m.steel, -4.381, y + .914, z + s * .649, .182, .047, .044);
}

// The ground-floor hall has an illuminated barrel vault and geometric
// stone inlay. Upper floors use the flat ceiling and white marble finish.
export function liftHall(k: Kit, y: number) {
  const { g, m, box, rect, sign } = k;
  const ground = y === lobby, stone = ground ? m.sand : m.marble, h = ground ? 3.185 : 2.719;
  const positions = [-4.62, 0, 4.62];
  const base = y + .016;
  box(m.marble, 0, y + .003, 0, 4.203, .025, 15.592);
  for (const s of both) {
    const f = localFace(s * 2.081, 0, s * pi / 2);
    // Each car enclosure is hollow on the aisle side. Only the open cab
    // has a walkable threshold; the remaining pairs meet at their seam.
    box(stone, s * 5.282, y + h / 2, 0, .237, h, 15.481);
    box(m.black, s * 1.962, y + .027, 0, .176, .04, 15.61);
    for (const t of both) {
      box(stone, s * 3.686, y + h / 2, t * 7.713, 3.418, h, .288);
    }
    const intervals = [[-7.72, -5.552], [-3.688, -.932], [.932, 3.688], [5.552, 7.72]];
    for (const [a, b] of intervals) {
      const z = (a + b) / 2;
      box(stone, s * 2.193, y + h / 2, z, .33, h, b - a + .04);
      box(m.black, s * 2.036, y + .106, z, .074, .192, b - a + .017);
      if (!ground) continue;
      for (let i = 1; i <= 5; i++) {
        rect(m.stripe, f, z * s, y + .188 + i * .529, .052, b - a + .014, .018, .012);
      }
      if (Math.abs(z) < 6) {
        box(m.brass, s * 1.983, y + 1.977, z, .14, .38, .19);
        box(m.lamp, s * 1.869, y + 2.129, z, .271, .122, .397);
        for (let j = -1; j <= 1; j++) {
          m.steel.strut(f(z * s + .593 * j, y + 2.793, .068), f(z * s + .593 * j, y + h, .064), .012, 3);
          const p = (i: number): Vec3 => {
            const a = i * pi / 5, r = i % 2 ? .04 : .111;
            return f(z * s + .593 * j + Math.sin(a) * r, y + 2.699 + Math.cos(a) * r, .066);
          };
          for (let i = 0; i < 10; i++) m.brass.triangle(f(z * s + .593 * j, y + 2.699, .066), p(i), p(i + 1));
        }
      }
    }
    for (const z of positions) {
      const u = z * s;
      rect(m.steel, f, u, y + 2.312 + (h - 2.312) / 2, .017, 1.941, h - 2.312, .257);
      const open = ground && s < 0 && z > 4;
      if (!open) rect(m.graphite, f, u, y + 1.148, -.121, 1.507, 2.326, .042);
      for (const j of both) {
        rect(m.steel, f, u + .845 * j, y + 1.151, .031, .213, 2.344, .318);
        if (!open) {
          rect(m.steel, f, u + .372 * j, y + 1.142, -.067, .729, 2.302, .083);
          rect(m.graphite, f, u + .012 * j, y + 1.14, -.027, .011, 2.28, .013);
          rect(m.steel, f, u + .691 * j, y + 1.132, -.013, .042, 2.27, .042);
        }
      }
      rect(m.steel, f, u + 1.128, y + 1.223, .076, .174, .523, .053);
      for (const t of both) rect(m.graphite, f, u + 1.128, y + 1.211 + .074 * t, .104, .082, .084, .029);
      rect(m.black, f, u, y + .031, -.103, 1.466, .054, .235);
      rect(m.graphite, f, u, y + 2.473, .153, .471, .161, .038);
      m.safety.chain([f(u - .062, y + 2.433, .179), f(u, y + 2.511, .179), f(u + .062, y + 2.433, .179)], .024);
    }
    sign(m.black, f, ground ? '1F' : '32F', 6.658 * s, y + 1.568, .062, .481, .274);
  }
  for (const z of positions) {
    box(m.sand, 0, base + .003, z, 3.77, .011, ground ? 3.85 : 1.35);
    if (ground) {
      for (const s of both) for (const t of both) {
        const p: Vec3 = [1.821 * s, base + .012, z + t * 1.862];
        const a: Vec3 = [1.821 * s, p[1], z], b: Vec3 = [0, p[1], p[2]];
        m.graphite.triangle(p, a, b);
      }
    }
  }
  if (ground) {
    car(k, y);
    for (let i = -8; i < 8; i++) {
      const p = (j: number, z: number): Vec3 => [j * .27, y + h + .574 - .009 * j * j, z];
      m.ivory.quad(p(i, -7.84), p(i + 1, -7.84), p(i + 1, 7.84), p(i, 7.84));
    }
    for (let i = -3; i <= 3; i++) {
      const z = 2.073 * i;
      box(m.lamp, 0, y + 3.225, z, .148, .037, .173);
      if (Math.abs(i) < 3) {
        g.add(new THREE.CylinderGeometry(.297, .297, .037, 18).rotateX(pi / 2), m.graphite.material,
          [0, y + 3.518, z + 1.032]);
      }
    }
    g.add(new THREE.CylinderGeometry(.289, .289, 15.69, 18).rotateX(pi / 2), m.steel.material, [0, y + 3.518, 0]);
  } else {
    box(m.ivory, 0, y + h + .067, 0, 4.263, .161, 15.512);
    box(m.steel, 0, y + h - .026, 0, .432, .091, 15.451);
  }
  for (const s of both) {
    if (ground) box(m.lamp, s * 2.016, y + h, 0, .174, .17, 15.631);
    for (let i = -3; i <= 3; i++) {
      const z = i * 2.164;
      box(m.lamp, s * 1.267, y + h + (ground ? .354 : -.023), z, .163, .042, .168);
    }
  }
}

import * as THREE from 'three';
import { front as edgeFace, planPoint, sides, type Plan } from './space-shanghai-block';
import { both, eaves, faces, front, pi, type Kit } from './space-shanghai-huaneng-kit';
import { channels } from './space-shanghai-huaneng-letters';
import type { Vec3 } from './space-state';

// The upper two lanterns have diagonal fins. The red and white aerial
// above the smaller lantern is included in the mapped 188 m silhouette.
function lantern(k: Kit, size: number, lo: number, hi: number, teeth: number) {
  const { m, rect, slab, pane } = k;
  const ring: Plan = Array.from({ length: 8 }, (_, i) => {
    const a = pi * (i + .5) / 4;
    return [Math.sin(a) * size, Math.cos(a) * size];
  });
  slab(m.graphite, ring, hi - .136, .184);
  sides(ring, (a, b, i, span) => {
    const f = edgeFace(a, b), w = span / 2, mid = (lo + hi) / 2, h = hi - lo;
    pane(m.blue, f, -w, w, lo, hi, 0, 71 + 4 * i, 34, 3, 3);
    rect(m.steel, f, 0, lo + .293, .018, span, .362, .109);
    for (const s of both) {
      rect(m.teal, f, s * w / 3, mid, .024, .063, h - .32, .069);
      rect(m.steel, f, 0, mid + s * h / 6, .005, span, .077, .089);
    }
    for (const s of both) {
      const rise = s > 0 ? teeth : teeth * .14;
      const x = s * w;
      rect(m.rose, f, x, mid + teeth / 2, .068, .26, h + teeth + .071, .321);
      m.rose.triangle(f(x, hi - .146, .029), f(x, hi + rise, .029), f(0, hi, .036));
      m.steel.strut(f(x, hi + teeth, .063), f(0, hi + .263, .063), .126);
      m.wash.strut(f(x, hi + teeth, .195), f(0, hi + .263, .185), .073);
    }
    rect(m.wash, f, 0, hi - .084, .116, span - .285, .159, .041);
  });
}

function dishes(k: Kit) {
  const { g, m } = k;
  const spots = [
    [-11.6, 8.4, 1.31], [-8.1, 11.2, 2.05], [-3.9, 11, 1.02], [6.9, 10.8, 1.89],
    [10.8, 7.2, 1.16], [11, 3.7, 1.21], [11.3, -2.4, 2.17], [9.2, -7.4, 1.29],
  ];
  for (const [x, z, r] of spots) {
    const a = -.8 + .04 * x + .028 * z;
    const at = (u: number, v: number, d: number): Vec3 => {
      const w = d * .775 - v * .632;
      return [x + r * (Math.cos(a) * u - Math.sin(a) * w), eaves + 1.1 + r * (1 + v * .775 + d * .632),
        z + r * (Math.sin(a) * u + Math.cos(a) * w)];
    };
    const rim = (i: number) => at(Math.cos(i * pi / 8), Math.sin(i * pi / 8), .286);
    const foot: Vec3 = [x, eaves + .068, z];
    m.steel.strut(foot, at(0, 0, 0), .239, 6);
    for (const s of both) {
      m.graphite.strut([x + s * r * .581, eaves + .072, z], at(0, 0, 0), .152);
    }
    for (let i = 0; i < 16; i++) {
      m.ivory.triangle(at(0, 0, 0), rim(i), rim(i + 1));
      m.steel.strut(rim(i), rim(i + 1), .063);
      if (i % 4 === 0) m.graphite.strut(rim(i), at(0, 0, .899), .041);
    }
    g.add(new THREE.OctahedronGeometry(.131), m.steel.material, at(0, 0, .897));
  }
}

export function crown(k: Kit) {
  const { m, box, rect, drum, slab } = k;
  const y = eaves, top = 162.47;
  for (let j = 0; j < 4; j++) {
    const f = faces[j], next = faces[(j + 1) % 4];
    rect(m.rose, f, 0, y + .339, 18.118, 29.86, .743, .828);
    rect(m.rose, f, 0, y + 4.489, 18.062, 29.74, 4.721, .866);
    rect(m.stripe, f, 0, y + 2.116, 18.112, 29.26, .197, 1.015);
    rect(m.trim, f, 0, y + 6.911, 18.047, 29.53, .194, 1.075);
    rect(m.wash, f, 0, y + 6.935, 18.637, 29.47, .241, .051);
    rect(m.wash, f, 0, y + 2.003, 18.648, 29.42, .193, .053);
    // A deep V beam between paired granite fins; the slots below it are open.
    for (const s of both) {
      const outer = s * 14.401;
      rect(m.rose, f, outer, (top + y) / 2, 17.717, 1.48, top - y + .183, 1.608);
      rect(m.wash, f, s * 14.665, (top + y) / 2, 18.553, .222, top - y, .034);
      const point = (t: number, h: number, z = 18.02) => f(s * (3.91 + t * 10.62), y + h + 5.979 * t, z);
      m.rose.strut(point(0, 6.531), point(1, 6.531), .771, 4, .91);
      m.wash.strut(point(0, 6.524, 18.438), point(1, 6.524, 18.438), .121);
      for (let i = 0; i < 3; i++) {
        const t = (i + 1) / 3;
        const q = f(s * (3.91 + t * 10.62), y + 6.939, 17.911);
        m.steel.strut(q, point(t, 6.32, 17.911), .141);
        if (i) m.steel.strut(q, point(t - 1 / 3, 6.37, 17.911), .112);
      }
    }
    const edge = edgeFace(planPoint(next, -15.12, 18.41), planPoint(f, 15.12, 18.41));
    rect(m.rose, edge, 0, y + .896, -.395, 4.688, 1.906, .845);
    rect(m.trim, edge, 0, y + 1.878, -.37, 4.792, .176, .968);
    for (let i = 0; i <= 7; i++) {
      const h = y + 2.37 + i * 1.409;
      rect(m.steel, edge, 0, h, -.273, 5.073, .159, .242);
    }
    m.graphite.strut(f(14.56, top - .447, 17.118), f(4.1, 158.2, 4.24), .184);
    m.graphite.strut(f(14.56, y + .36, 17.118), f(4.1, 158.2, 4.24), .184);
    drum(m.safety, ...f(14.4, top + .218, 17.72), .139, .338, .159, 8);
  }
  channels(m.ivory, front, '永诚保险', y + 4.535, 18.787, 5.241, 3.838);
  // Service deck. Parabolic dishes and small condenser enclosures sit
  // below the four lintels and are visible from the neighbouring towers.
  slab(m.stripe, [[-6, -6], [6, -6], [6, 6], [-6, 6]], y + .041, 2.51);
  for (let i = 0; i < 3; i++) {
    const x = -10.76 + i * 5.16;
    box(m.steel, x, y + 1.052, -10.469, 4.12, 2.027, 4.68);
    for (let j = -4; j <= 4; j++) box(m.graphite, x + .413 * j, y + 2.102, -10.45, .256, .102, 4.201);
  }
  dishes(k);
  lantern(k, 5.846, y + 2.527, 163.887, 3.515);
  lantern(k, 3.382, 163.919, 175.15, 3.504);
  drum(m.graphite, 0, 175.46, 0, .692, .624, 1.974);
  for (let i = 0; i < 12; i++) {
    const r = .22 - i * .013;
    drum(i % 2 ? m.safety : m.ivory, 0, 176.25 + i, 0, r - .013, 1.014, r, 8);
  }
  drum(m.safety, 0, 187.842, 0, .089, .316, .112, 8);
}

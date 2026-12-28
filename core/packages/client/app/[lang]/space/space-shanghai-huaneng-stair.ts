import { both, lobby, mezz, pi, type Kit } from './space-shanghai-huaneng-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

const bottom = 28.375, run = 9.375, rise = mezz - lobby;
const stair = (x: number, t: number, dy = 0): Vec3 => [x, lobby + t * rise + dy, bottom - run * t];
export const voidPlan: Plan = [[-3.248, 19], [2.381, 19], [2.381, 28.812], [-3.248, 28.812]];

// Individual walkable risers, closed at the sides. The port-side moving
// stair is represented at rest, with a distinct comb plate and rubber return.
function steps(k: Kit, x: number, w: number, moving: boolean) {
  const { m, box } = k, material = moving ? m.graphite : m.russet;
  const n = moving ? 27 : 30;
  const a = x - w / 2, b = x + w / 2;
  for (let i = 0; i < n; i++) {
    const z = bottom - run * i / n, next = z - run / n;
    const y = lobby + rise * i / n, high = y + rise / n;
    material.quad([a, y, z], [b, y, z], [b, high, z], [a, high, z]);
    material.quad([a, high, z], [b, high, z], [b, high, next], [a, high, next]);
    if (moving) {
      box(m.brass, x, high - .008, z - .02, w - .064, .027, .038);
      for (const t of both) box(m.steel, x + t * (w * .5 - .069), high + .004, z - run / n / 2, .071, .014, .319);
    } else {
      box(m.brass, x, high - .011, z - .02, w - .126, .031, .028);
    }
  }
  for (const s of both) {
    const u = x + s * w / 2;
    m.graphite.quad(stair(u, 0, .041), stair(u, 1, .041), [u, lobby, 19], [u, lobby, bottom]);
    if (moving) {
      const f = (t: number, y: number) => stair(u, t, y);
      m.clear.quad(f(0, .143), f(0, .946), f(1, .946), f(1, .143));
      m.steel.strut(f(0, .151), f(1, .151), .142, 4, .247);
      m.graphite.strut(f(0, 1.014), f(1, 1.014), .082, 8);
      for (const t of [0, 1]) {
        const path: Vec3[] = [];
        for (let i = 0; i <= 8; i++) {
          const angle = i * pi / 8;
          const p = f(t, .633 + .381 * Math.cos(angle));
          p[2] += (1 - 2 * t) * Math.sin(angle) * .357;
          path.push(p);
          if (i) m.clear.triangle(f(t, .626), path[i - 1], p);
        }
        m.graphite.chain(path, .082, 6);
      }
    } else {
      const u1 = u - s * .073;
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, [px, py, pz] = stair(u1, t);
        box(m.marble, px, py + .538, pz, .168, 1.146, .167);
        box(m.trim, px, py + 1.109, pz, .237, .114, .235);
        if (i) m.clear.quad(stair(u1, t - 1 / 6, .221), stair(u1, t - 1 / 6, 1.058),
          stair(u1, t, 1.058), stair(u1, t, .221));
      }
      m.marble.strut(stair(u1, 0, 1.122), stair(u1, 1, 1.122), .149);
      m.black.strut(stair(u, 0, .159), stair(u, 1, .159), .118, 4, .192);
    }
  }
}

export function staircase(k: Kit) {
  const { m, box } = k;
  steps(k, .588, 3.036, false);
  steps(k, -2.078, 1.796, true);
  box(m.black, -.359, lobby + 2.593, 19.036, 5.116, 5.202, .117);
  box(m.steel, -2.078, lobby + .023, 28.916, 1.833, .044, 1.095);
  for (let i = -3; i <= 3; i++) box(m.graphite, -2.078, lobby + .046, 28.769 + i * .111, 1.684, .017, .024);
  // Rail around three sides of the landing, open across both upper exits.
  for (const [a, b, n] of [[0, 3, 9], [3, 2, 6], [2, 1, 9]]) {
    const [x, z] = voidPlan[a], [end, far] = voidPlan[b];
    const p = (i: number, y: number): Vec3 => [x + i / n * (end - x), mezz + y, z + i / n * (far - z)];
    for (let i = 0; i < n; i++) {
      m.steel.strut(p(i, -.037), p(i, 1.089), .053, 6);
      m.clear.quad(p(i, .092), p(i, .999), p(i + 1, .999), p(i + 1, .092));
    }
    m.steel.strut(p(0, 1.062), p(n, 1.062), .07, 6);
    m.graphite.strut(p(0, .085), p(n, .085), .052);
  }
  m.steel.strut([2.381, mezz, 19], [2.381, mezz + 1.089, 19], .056, 6);
}

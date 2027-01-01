import type { GardenKit } from './space-shanghai-banks31-laobaidu-tailong-kit';
import { tailongGarden } from './space-shanghai-banks31-laobaidu-tailong-plan';
import type { Plan } from './space-shanghai-block';

const { steps, beds, benches, tables } = tailongGarden;

// Split the joints at every corner of the stepped plan, including the
// narrow east exit between the southern wall and the bank's low wing.
function paving(k: GardenKit) {
  const { frame, bed, box, slab, cream, granite, reveal } = k;
  const floor: Plan = [
    [0, 60.87], [0, 102.73], [13.902, 102.73], [13.902, 109.097],
    [8.357, 118.711], ...steps.slice(3), steps[0], [-39.754, 60.528], [-17.59, 60.87],
  ];
  bed(slab, floor, -.375, .039);
  function rows(axis: 0 | 1, start: number, end: number, pitch: number) {
    const other = 1 - axis;
    for (let t = start; t <= end; t += pitch) {
      const limits: number[] = [];
      for (const [i, p] of floor.entries()) {
        const q = floor[(i + 1) % floor.length];
        if ((p[axis] <= t) === (q[axis] <= t)) continue;
        const s = (t - p[axis]) / (q[axis] - p[axis]);
        limits.push(p[other] + s * (q[other] - p[other]));
      }
      limits.sort((a, b) => a - b);
      for (let i = 0; i < limits.length; i += 2) {
        const centre = (limits[i] + limits[i + 1]) / 2, w = limits[i + 1] - limits[i];
        if (w < .114) continue;
        if (axis === 0) box(granite, frame, t, .034, centre, .02, .009, w);
        else box(granite, frame, centre, .036, t, w, .008, .021);
      }
    }
  }
  rows(0, -44.43, 13.9, 1.041);
  rows(1, 60.27, 118.7, .762);
  // Two shallow threshold steps against the existing .21 m podium.
  for (let i = 0; i < 2; i++) {
    const dx = .968 - .417 * i, y = .111 + .084 * i;
    box(cream, frame, -dx / 2, .038, 81.379, dx, y - .038, 42.76);
    box(reveal, frame, -dx + .049, y - .011, 81.379, .03, .016, 42.76);
    box(cream, frame, 6.939, .038, 102.73 + dx / 2, 13.887, y - .038, dx);
  }
  for (const x of [-2.33, -3.62]) box(cream, frame, x, .038, 80.37, .128, .017, 41.173);
}

function flowerBeds(k: GardenKit) {
  const { frame, tree, box, shrub, red, grass, leaves, cream, reveal, granite } = k;
  for (const [i, [a, b, x, z]] of beds.entries()) {
    const u = (a + x) / 2, v = (b + z) / 2, w = x - a, d = z - b;
    box(reveal, frame, u, .018, v, w - .181, .141, d - .189);
    box(granite, frame, u, .152, v, w - .124, .259, d - .15);
    box(cream, frame, u, .396, v, w, .079, d);
    for (const s of [-1, 1]) {
      box(k.light, frame, u + s * (w / 2 - .042), .366, v, .043, .027, d - .384);
      box(k.light, frame, u, .366, v + s * (d / 2 - .047), w - .386, .027, .053);
    }
    box(leaves, frame, u, .474, v, w - .249, .148, d - .232);
    const n = Math.ceil(Math.max(w, d) / .613);
    for (let j = 0; j < n; j++) {
      const p = (j + .5) / n - .5;
      for (let r = -1; r <= 1; r++) {
        const y = .637 + .086 * Math.cos(j * 3.882 + r);
        const dx = w > d ? p * (w - .403) : r * (w - .681) / 3;
        const dz = w > d ? r * (d - .683) / 3 : p * (d - .438);
        const phase = j * 4.341 + i * .762 + r * 1.57;
        const flowers = i % 2 ? r > 0 || Math.sin(phase) < -.613 : r < 1 && j % 9 < 6;
        shrub(flowers ? red : Math.cos(phase) > .62 ? grass : leaves,
          frame, u + dx, y, v + dz, .474, .302 + .114 * Math.cos(phase), .464);
        if (flowers) shrub(red, frame, u + dx + .137 * Math.sin(phase), y + .28 + .115 * Math.cos(phase),
          v + dz + .143 * Math.cos(phase), .175, .172, .178);
      }
    }
    if (i === 1 || i === 4) continue;
    tree([...frame(u, .587, v), 1.761 + .241 * Math.sin(i), 2.529 + .577 * Math.cos(i), 1.571, 1.373,
      i * .778, i > 2 ? 0 : 2, 40917 + i]);
  }
}

function furniture(k: GardenKit) {
  const { frame, at, box, drum, reveal, slat, cream, granite } = k;
  for (const [u, v] of benches) {
    for (const z of [v - 1.162, v + 1.162]) {
      box(granite, frame, u, .032, z, .493, .363, .348);
      box(reveal, frame, u, .388, z, .61, .058, .14);
      box(reveal, frame, u - .299, .339, z, .068, .497, .068);
    }
    for (let i = -2; i <= 2; i++) box(slat, frame, u + .123 * i, .441, v, .111, .063, 3.043);
    for (let i = 0; i < 2; i++) box(slat, frame, u - .271, .602 + i * .126, v, .063, .113, 3.046);
  }
  for (const [i, [u, v]] of tables.entries()) {
    drum(reveal, frame, u, .029, v, .294, .052);
    drum(reveal, frame, u, .061, v, .058, .685);
    drum(cream, frame, u, .735, v, .443, .059, 18);
    for (let j = 0; j < 3; j++) {
      const f = at(u, v, (j * 2 / 3 + .114 * i) * Math.PI);
      for (const x of [-.188, .188]) {
        reveal.strut(f(x, .035, .561), f(x, .428, .637), .038);
        reveal.strut(f(x, .036, 1.063), f(x, .902, .989), .038);
      }
      for (let r = 0; r < 4; r++) box(slat, f, 0, .428, .635 + .099 * r, .443, .04, .086);
      for (let r = 0; r < 2; r++) box(slat, f, 0, .702 + .113 * r, .968, .437, .094, .041);
    }
  }
}

export function plaza(k: GardenKit) {
  paving(k);
  flowerBeds(k);
  furniture(k);
}

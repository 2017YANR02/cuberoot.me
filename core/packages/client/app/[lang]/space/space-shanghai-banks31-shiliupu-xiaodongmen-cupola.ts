import { front, length, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { cornice } from './space-shanghai-banks31-shiliupu-xiaodongmen-balconies';
import { arch, disk, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

function gable(k: Historic, f: Face, w: number, depth: number) {
  const half = w / 2;
  const pitch = 1.743, eave = 17.271;
  const ridge = eave + pitch;
  box(f, k.pier, 0, (eave + cornice) / 2, -depth / 2, w, eave - cornice, depth);
  for (const s of [-1, 1]) {
    const g = shift(f, s > 0 ? 0 : .002, s > 0 ? 0 : -depth, s > 0 ? 0 : Math.PI);
    k.pier.triangle(g(-half, eave), g(half, eave), g(0, ridge));
    box(g, k.trim, 0, 15.291, .084, w, .157, .216);
    for (const side of [-1, 1]) {
      k.window(g, side * half * .567, 15.643, 1.067, 1.394, 2, false);
      const h = shift(g, side * half, -depth / 2, -side * Math.PI / 2);
      if (s < 0) continue;
      for (let j = 0; j < 3; j++) k.window(h, depth * (j - 1) * .281, 15.716, 1.043, 1.223, 2, false);
    }
    box(g, k.relief, 0, 16.886, .044, .813, 3.119, .131);
    arch(g, k.trim, 18.032, .045, .636, .396, .111, .114);
    for (let j = -2; j <= 2; j++) cap(g, k.trim, j * .115, 18.183, .079, .047, .263, .129);
  }
  const h = shift(f, 0, -depth / 2);
  for (const s of [-1, 1]) {
    const slope = Math.atan2(pitch, half);
    // Tilt the whole plane about the ridge. Longitudinal strips follow
    // the slope exactly rather than stepping upwards at each seam.
    const u = Math.cos(slope), v = Math.sin(slope);
    const face: Face = (x, y, z) => h(x * u + s * y * v, ridge + y * u - s * x * v, z);
    const run = Math.hypot(half, pitch) + .196;
    box(face, k.roof, s * (.5 * run - .027), .056, 0, run + .096, .145, depth + .433);
    for (let i = 0; i <= 13; i++) box(face, k.plinth, s * run / 2, .141, depth * (i / 13 - .5), run, .063, .047);
    for (const t of [-1, 1]) box(face, k.trim, s * run / 2, .026, (depth / 2 + .217) * t, run, .246, .112);
  }
  box(h, k.plinth, 0, ridge + .147, 0, .195, .166, depth + .616);
}

function spire(k: Historic, f: Face) {
  const { relief, trim, plinth } = k;
  const frame: Plan = [[-1.486, .094], [-2.446, -.748], [-2.446, -3.681], [-1.498, -4.657],
    [1.498, -4.657], [2.446, -3.681], [2.446, -.748], [1.486, .094]];
  const points = frame.map(([x, z]) => planPoint(f, x, z));
  k.slab(points, 14.336, 5.261, k.pier);
  const g = shift(f, 0, -2.327);
  for (const [scale, y, h, m] of [[1.043, 15.486, .189, trim], [1.111, 15.641, .204, relief],
    [1.067, 19.306, .194, trim], [1.089, 19.451, .189, relief], [1.141, 19.588, .149, plinth],
    [1.077, 19.716, .136, trim]] as const)
    k.slab(frame.map(([x, d]) => planPoint(g, x * scale, (d + 2.327) * scale)), y, h, m);
  sides(points, (a, b) => {
    const h = front(a, b), span = length(a, b);
    if (span < 2) {
      for (const s of [-1, 1]) {
        const x = s * .327;
        trim.strut(h(x, 15.786, .061), h(x, 19.376, .061), .288, 10);
        relief.strut(h(x, 19.092, .061), h(x, 19.316, .061), .377, 8);
      }
      return;
    }
    box(h, plinth, 0, 17.436, .023, 1.611, 3.036, .061);
    k.window(shift(h, 0, .056), 0, 16.071, 1.172, 1.328, 2, false);
    for (const s of [-1, 1]) {
      box(h, relief, 1.081 * s, 17.459, .087, .313, 3.41, .236);
      const centre = shift(h, s * .497, .101);
      disk(centre, trim, 18.809, .094, .211);
      const festoon = Array.from({ length: 11 }, (_, i) => h(s * i * .092,
        18.834 - .318 * Math.sin(i * Math.PI / 10), .134));
      relief.chain(festoon, .065);
    }
  });
  const hub = g(0, 20.296);
  for (let i = 0; i < frame.length; i++) {
    const p = (j: number) => {
      const [x, d] = frame[j % frame.length];
      return g(x * 1.013, 19.851, (d + 2.327) * 1.013);
    };
    trim.triangle(p(i + 1), p(i), hub);
  }
  for (const [lo, hi, d] of [[20.011, 20.396, 1.117], [20.298, 20.547, .976], [20.462, 20.631, 1.181],
    [20.605, 20.89, .696], [20.868, 21.101, .427], [21.071, 24.134, .089]])
    plinth.strut(g(0, lo), g(0, hi), d, 10);
  for (const [y, r] of [[20.391, .633], [20.621, .723], [20.883, .457], [21.113, .242], [24.105, .064]]) {
    const ring: Plan = Array.from({ length: 10 }, (_, i) => planPoint(g, r * Math.cos(i * Math.PI / 5), r * Math.sin(i * Math.PI / 5)));
    k.slab(ring, y - .033, .071, relief);
  }
}

export function gabledRoof(k: Historic, f: Face) {
  gable(k, shift(f, -7.906, -.461), 7.856, 8.972);
  gable(k, shift(f, 8.739, -.419), 8.671, 8.137);
  spire(k, f);
  const g = shift(f, 0, .497);
  const a = g(-2.244, 14.403), b = g(2.244, 14.403), c = g(0, 15.683);
  k.relief.triangle(a, b, c);
  box(g, k.trim, 0, 14.319, -.117, 4.49, .223, .421);
  for (const s of [-1, 1]) {
    k.trim.strut(g(0, 15.698, .07), g(s * 2.291, 14.513, .07), .216, 4, .291);
    k.relief.strut(g(0, 15.861, .057), g(s * 2.459, 14.601, .057), .136, 4, .389);
  }
  sheet(k.dark, g, 14.548, 14.608, -1.722, 1.722, .047);
  disk(g, k.plinth, 14.91, .034, .237);
  arch(g, k.relief, 14.91, .031, .367, .184, .091, .122, 16, true);
}

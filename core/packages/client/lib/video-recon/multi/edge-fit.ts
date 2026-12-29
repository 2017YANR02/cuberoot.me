import { camera, type Viewpoint } from './camera-fit';
import { EMPTY, type PuzzleGeometry, type Vec3 } from './geometry';
import { add, fields, solve } from './pose-step';
import { SEAM, type Observation } from './pixels';
import { facing, project } from './projection';

interface Edge {
  a: Vec3;
  b: Vec3;
  center: Vec3;
  normal: Vec3;
}

/** Lines through the middle of the physical gaps, in local coordinates.
 * Rounded corners have very short edges and are deliberately omitted. */
export function seamLines(puzzle: PuzzleGeometry): Edge[] {
  const result: Edge[] = [];
  const factor = /^\d/.test(puzzle.id) ? 1 / .875 : puzzle.id === 'minx' ? 1.085 : 1.05;
  const seen = new Set<string>();
  for (const [i, { vertices, center, normal }] of puzzle.slots.entries()) {
    if (puzzle.solved[i] === EMPTY) continue;
    const extend = (v: Vec3): Vec3 => [
      center[0] + factor * (v[0] - center[0]),
      center[1] + factor * (v[1] - center[1]),
      center[2] + factor * (v[2] - center[2]),
    ];
    for (let j = 0; j < vertices.length; j++) {
      const a = extend(vertices[j]), b = extend(vertices[(j + 1) % vertices.length]);
      const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (length < .18) continue;
      const key = a.map((v, d) => Math.round((v + b[d]) * 1000)).join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ a, b, center, normal });
    }
  }
  return result;
}

const steps = fields.map((_, i) => fields.map((__, j) => i === j ? .05 : 0));

/** A nearly solved face has little colour contrast between neighbours.
 * Estimate lens distance by requiring the actual seam to be dark between
 * two visible stickers. Do not count repeated texture outside the puzzle. */
function gridSharpness(lines: Edge[], frame: Observation, view: Viewpoint) {
  const pose = camera(view);
  const { width, height, ink, light } = frame;
  let total = 0, mass = 0;
  for (const { center, normal, a, b } of lines) {
    const cosine = facing(pose, center, normal);
    if (cosine < .1) continue;
    const [x, y] = project(pose, a), [u, v] = project(pose, b);
    const length = Math.hypot(u - x, v - y);
    if (length < 4) continue;
    const wing = Math.min(4, Math.max(1.7, .15 * length));
    const dx = (y - v) * wing / length, dy = (u - x) * wing / length;
    for (let s = 0; s < 3; s++) {
      const t = (s + .9) / 3.8;
      const px = x + (u - x) * t, py = y + (v - y) * t;
      if (px < 5 || px >= width - 5 || py < 5 || py >= height - 5) continue;
      const i = Math.floor(px - dx) + Math.floor(py - dy) * width;
      const j = Math.floor(px + dx) + Math.floor(py + dy) * width;
      const k = Math.floor(px) + Math.floor(py) * width;
      const ridge = (light[i] + light[j]) * .5 - light[k] + .15 * Math.abs(light[i] - light[j]);
      const seam = (ink[k] & 15) === SEAM;
      const between = (ink[i] & 15) < 6 && (ink[j] & 15) < 6 && (seam || ridge > 40);
      const w = Math.min(1, cosine * 2);
      total += w * (Math.min(1, Math.max(0, ridge / 78)) + (seam ? .5 : 0) + Number(between));
      mass += w;
    }
  }
  return mass < 24 ? 0 : total / mass;
}

export function refineGridPerspective(lines: Edge[], frame: Observation, seed: Viewpoint) {
  const initial = refineEdges(lines, frame, seed, 5).view;
  const base = gridSharpness(lines, frame, initial);
  if (base < .24) return seed;
  let best = base, chosen = seed;
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const perspective = seed.perspective + .012 * i;
    if (perspective < .005 || perspective > .155) continue;
    const proposal = { ...seed, perspective };
    const candidate = refineEdges(lines, frame, proposal, 6).view;
    const value = gridSharpness(lines, frame, candidate) - .006 * Math.abs(i);
    if (value > best) { best = value; chosen = proposal; }
  }
  return best > base + .058 ? chosen : seed;
}

/** Point-to-line camera registration. Only the distance normal to a long
 * seam is observed. A saturated hand border or an entirely hidden edge
 * must not determine a displacement. */
export function refineEdges(lines: Edge[], frame: Observation, seed: Viewpoint, passes: number) {
  const { width: w, height: h, ink, light } = frame;
  const system = new Float64Array(42), delta = new Float64Array(6);
  const coeff = new Float64Array(6);
  let view = seed;
  let support = 0;
  for (let pass = 0; pass < passes; pass++) {
    const pose = camera(view);
    const shifted = steps.map(step => camera(add(view, step)));
    system.fill(0);
    support = 0;
    const radius = Math.min(7, Math.max(2, Math.round(pose.scale * (pass < 2 ? .14 : .085))));
    const border = radius + 5;
    for (const { a, b, normal, center } of lines) {
      const visible = facing(pose, center, normal);
      if (visible < .09) continue;
      const [ax, ay] = project(pose, a), [bx, by] = project(pose, b);
      const length = Math.hypot(bx - ax, by - ay);
      if (length < 4) continue;
      const nx = (ay - by) / length, ny = (bx - ax) / length;
      const wing = Math.max(1.45, Math.min(3.9, length * .125));
      const samples = length < 13 ? 1 : length < 32 ? 2 : 4;
      for (let k = 0; k < samples; k++) {
        const t = (k + .8) / (samples + .6), s = 1 - t;
        const point: Vec3 = [s * a[0] + t * b[0], s * a[1] + t * b[1], s * a[2] + t * b[2]];
        const [x, y] = project(pose, point);
        if (x < border || y < border || x >= w - border || y >= h - border) continue;
        let score = 0, distance = 0;
        for (let offset = -radius; offset <= radius; offset++) {
          const u = x + nx * offset, v = y + ny * offset;
          const c = (v | 0) * w + (u | 0);
          const left = ((v - ny * wing) | 0) * w + ((u - nx * wing) | 0);
          const right = ((v + ny * wing) | 0) * w + ((u + nx * wing) | 0);
          const f = ink[left] & 15, g = ink[right] & 15;
          if (f >= SEAM && g >= SEAM) continue;
          const fall = (light[left] + light[right]) * .5 - light[c];
          const contrast = Math.abs(light[left] - light[right]);
          const evidence = Math.max(fall, .36 * contrast) + ((ink[c] & 15) === SEAM ? 24 : 0);
          const projected = (Math.floor(u) + .5 - x) * nx + (Math.floor(v) + .5 - y) * ny;
          const value = evidence / (1 + projected * projected * .052);
          if (value > score) { score = value; distance = projected; }
        }
        if (score < 23) continue;
        const weight = Math.min(1, visible * 2.5) * Math.min(1, score / 112) / (1 + .08 * distance * distance);
        support += weight;
        for (let j = 0; j < 6; j++) {
          const [a, b] = project(shifted[j], point);
          coeff[j] = ((a - x) * nx + (b - y) * ny) * 20;
        }
        for (let i = 0; i < 6; i++) {
          const v = weight * coeff[i];
          for (let j = 0; j < 6; j++) system[7 * i + j] += v * coeff[j];
          system[7 * i + 6] += v * distance;
        }
      }
    }
    if (support < 4) return { view, support };
    for (let i = 0; i < 6; i++) {
      const damp = Math.max(10, support) * (i === 2 ? .036 : .012);
      system[8 * i] += damp;
      system[7 * i + 6] += damp * (seed[fields[i]] - view[fields[i]]) * (i < 3 ? 1 : view.scale) * .35;
    }
    solve(system, delta);
    if (Math.hypot(...delta) < .045) break;
    if (Math.abs(delta[2]) > .1 * view.scale || Math.hypot(...delta) > .25 * view.scale) break;
    view = add(view, delta);
  }
  return { view, support };
}

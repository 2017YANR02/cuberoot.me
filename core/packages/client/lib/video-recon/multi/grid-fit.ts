import { camera, viewpoint, type Viewpoint } from './camera-fit';
import type { Spot } from './corner-observation';
import type { GridFrame, GridRegion } from './grid-observation';
import { nearestCubePose } from './locator-orientation';
import { smoothField } from './pixels';
import { dot, type CameraPose } from './projection';

export interface GridPose extends CameraPose { score: number }
const identity = { right: [1, 0, 0], up: [0, 1, 0], toward: [0, 0, 1] } as const;
export function angleLoss(a: CameraPose, b: CameraPose) {
  return Math.max(0, 3 - dot(a.up, b.up) - dot(a.right, b.right) - dot(a.toward, b.toward));
}

function edgeMaps({ ink, light, width: w, height: h }: GridFrame, side: number) {
  const response = new Uint8Array(ink.length), solid = new Uint8Array(ink.length);
  const axes = [1, w];
  for (let y = 2; y < h - 2; y++) for (let i = w * y + 2, end = i + w - 4; i < end; i++) {
    const code = ink[i], c = code & 15;
    solid[i] = c < 6 ? (code >>> 4) * (c === 0 ? 8 : 17) : 0;
    let gradient = 0;
    for (const k of axes) {
      const a = ink[i - k] & 15, b = ink[i + k] & 15;
      const transition = a !== b ? a < 6 && b < 6 ? 178 : 128 : 0;
      const diff = Math.abs(light[i - k] - light[i + k]);
      const ridge = .5 * (light[i - k] + light[i + k]) - light[i];
      const broad = .5 * (light[i - 2 * k] + light[i + 2 * k]) - light[i];
      gradient = Math.max(gradient, .95 * transition + diff * 1.15, diff * 2.8, ridge * 5.5, broad * 4);
    }
    response[i] = Math.min(255, gradient);
  }
  const r = Math.min(4, Math.max(1, Math.round(side * .016)));
  return {
    edges: smoothField(response, w, 1), soft: smoothField(response, w, r),
    mask: smoothField(solid, w, Math.max(1, r - 1)), solid,
  };
}

/** Match the full grid, its silhouette, and per-sticker colour consistency.
 * The colour on any particular sticker is unknown. A grip change costs
 * nothing here. Temporal alignment, below, resolves that ambiguity later. */
function gridScore(frame: GridFrame, n: number, side: number) {
  const { ink, width: w, height: h } = frame;
  const maps = edgeMaps(frame, side);
  const { mask, solid } = maps;
  const taps = 2 * n;
  const votes = new Float64Array(6), centers = new Float64Array(6);
  return (pose: CameraPose, stage: number) => {
    const { x, y, right, up, toward, scale, perspective: p } = pose;
    const edges = stage === 0 ? maps.soft : maps.edges;
    let occupancy = 0, rim = 0, support = 0, silhouette = 0, total = 0, same = 0, central = 0;
    const depth = p * 1.5;
    for (let k = 0; k < 3; k++) {
      const sign = toward[k] < 0 ? -1 : 1, face = toward[k] * sign - depth;
      if (face < .038) continue;
      const i = (k + 1) % 3, j = (k + 2) % 3;
      const size = 3 * scale;
      const xx = sign * right[k] * 1.5 * scale, yy = -sign * up[k] * 1.5 * scale, zz = 1 - depth * toward[k] * sign;
      const ax = size * right[i], bx = size * right[j], ay = -size * up[i], by = -size * up[j];
      const az = -3 * p * toward[i], bz = -3 * p * toward[j];
      const weight = face + .04;
      const at = (a: number, b: number) => {
        const t = 1 / (zz + az * a + bz * b);
        const px = Math.trunc(x + (xx + ax * a + bx * b) * t), py = Math.trunc(y + (yy + ay * a + by * b) * t);
        return px < 0 || px >= w || py < 0 || py >= h ? -1 : px + py * w;
      };
      total += weight;
      for (let m = 0; m <= n; m++) {
        const a = m / n - .5, s = m === 0 ? -1 : 1;
        const outer = m === 0 || m === n;
        const oa = outer && s * toward[i] < depth, ob = outer && s * toward[j] < depth;
        for (let t = 0; t < taps; t++) {
          const c = (t + .5) / taps - .5;
          const l = at(a, c), r = at(c, a);
          const edge = weight * ((l < 0 ? 0 : edges[l]) + (r < 0 ? 0 : edges[r]));
          if (!outer) support += edge;
          else {
            rim += edge;
            const d = .48 / n * s;
            if (oa) silhouette += weight * ((mask[at(a - d, c)] || 0) - (mask[at(a + d, c)] || 0));
            if (ob) silhouette += weight * ((mask[at(c, a - d)] || 0) - (mask[at(c, a + d)] || 0));
          }
        }
      }
      centers.fill(0);
      let fill = 0, consistent = 0;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const f = (a + .5) / n - .5, g = (b + .5) / n - .5;
        const mid = a > 0 && b > 0 && a < n - 1 && b < n - 1;
        votes.fill(0);
        let visited = 0, winner = 0;
        for (let t = 0; t < 5; t++) {
          const d = t === 4 ? 0 : .305 / n;
          const index = at(f + (t & 1 ? d : -d), g + (t & 2 ? d : -d));
          if (index < 0) continue;
          const color = ink[index] & 15;
          if (color >= 6) continue;
          const v = solid[index];
          votes[color] += v;
          if (votes[color] > winner) winner = votes[color];
          if (mid) centers[color] += v;
          visited += v;
        }
        fill += visited;
        consistent += winner - (visited - winner) * 1.4;
      }
      occupancy += weight * fill / (5 * n * n);
      same += weight * consistent / (5 * n * n);
      central += weight * Math.max(...centers) / (5 * (n - 2) * (n - 2));
    }
    const k = 1 / (total * 255);
    return 1.12 * (rim * k / (4 * taps)) + (.55 + .4 * stage) * (support * k / (2 * taps * (n - 1)))
      + .62 * (silhouette * k / (2 * taps)) + .18 * occupancy * k + .26 * same * k + .09 * central * k + .14 * (total - 1);
  };
}

const parameters = ['x', 'y', 'scale', 'yaw', 'pitch', 'roll'] as const satisfies readonly (keyof Viewpoint)[];
function optimize(score: ReturnType<typeof gridScore>, prior: CameraPose, side: number, initial: CameraPose) {
  let pose = nearestCubePose(initial, identity);
  const view = viewpoint(pose), reference = nearestCubePose(prior, pose);
  function evaluate(p: CameraPose, stage: number) {
    const d = ((p.x - prior.x) ** 2 + (p.y - prior.y) ** 2) / (side ** 2);
    const size = p.scale * 3 / side - 1;
    return score(p, stage) - .47 * (2.5 * d + 2.8 * size * size + .115 * angleLoss(p, reference));
  }
  for (const h of [.055, .035, .022, .014, .007, .004]) {
    const stage = h > .025 ? 0 : h > .01 ? 1 : 2;
    const steps = [side * h, side * h, .47 * side * h, 1.45 * h, 1.45 * h, 1.35 * h];
    let best = evaluate(pose, stage);
    for (let i = 0; i < parameters.length; i++) {
      const k = parameters[i], value = view[k];
      let chosen = value;
      for (let sign = -1; sign <= 1; sign += 2) {
        view[k] = value + sign * steps[i];
        const candidate = camera(view), valueHere = evaluate(candidate, stage);
        if (valueHere > best) { best = valueHere; chosen = view[k]; pose = candidate; }
      }
      view[k] = chosen;
    }
  }
  return { ...pose, score: score(pose, 2) };
}

function center(frame: GridFrame, spot: Spot, scale: number) {
  const { width: w, height: h, ink } = frame;
  let { x, y } = spot;
  for (let step = 0; step < 2; step++) {
    let sum = 0, sx = 0, sy = 0;
    for (let j = Math.max(0, Math.floor(y - .83 * scale)); j < Math.min(h, y + .83 * scale); j += 2) {
      for (let i = Math.max(0, Math.floor(x - .83 * scale)); i < Math.min(w, x + .83 * scale); i += 2) {
        const v = ink[i + j * w], c = v & 15;
        if (c > 5) continue;
        const mass = (v >>> 4) * (c === 0 ? .1 : c === 1 ? .78 : 1);
        sum += mass; sx += i * mass; sy += j * mass;
      }
    }
    if (sum > 30) { x = sx / sum; y = sy / sum; }
  }
  return { x, y };
}

export function fitGrid(
  frame: GridFrame, n: number, spot: Spot, region: GridRegion | undefined, side: number, count = 6,
) {
  const seed = region?.pose;
  const { x, y } = center(frame, spot, side);
  const score = gridScore(frame, n, side);
  const near = seed && Math.hypot(seed.x - x, seed.y - y) < side * .5 && seed.confidence;
  // The pose head is most useful for the local axes. A common size prior
  // helps under hand occlusion. A face-on candidate represents the limiting
  // case where two of the three normally visible faces disappear.
  const size = { perspective: .014, scale: side / 3 };
  const prior = { ...(seed ?? identity), ...size, x: near ? seed.x * .75 + x * .25 : x, y: near ? seed.y * .75 + y * .25 : y };
  const candidates: GridPose[] = [];
  for (const offset of [-.14, 0, .14]) {
    for (const pitch of [20, 40, 60]) for (const yaw of [-24, 2, 24]) for (const roll of [-16, 0, 16]) {
      const p = camera({ ...size, x: prior.x, y: prior.y + offset * side,
        yaw: yaw * .01745, pitch: pitch * .01745, roll: roll * .01745 });
      candidates.push({ ...p, score: score(p, 0) });
    }
  }
  const list: CameraPose[] = [prior];
  // Learned sub-pixel registration is another proposal. Keep all geometric
  // alternatives when a thumb or an adjacent slice contaminates the patch.
  const refined = region?.refined;
  if (refined && Math.hypot(refined.x - x, refined.y - y) < side * .5) list.push({ ...refined, perspective: size.perspective });
  for (const p of candidates.sort((a, b) => b.score - a.score)) {
    if (list.some(q => angleLoss(p, q) < .12 && Math.hypot(p.x - q.x, p.y - q.y) < .12 * side)) continue;
    list.push(p);
    if (list.length > count + Number(!!refined)) break;
  }
  return list.map(p => optimize(score, { ...p, x: prior.x, y: prior.y }, side, p)).sort((a, b) => b.score - a.score);
}

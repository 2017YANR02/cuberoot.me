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

// The common one-pixel blur uses exactly the same zero padding and
// truncation between passes as smoothField.
function box3(field: Uint8Array, width: number) {
  if (width < 3 || field.length < 3 * width) return smoothField(field, width, 1);
  const n = field.length;
  const temp = new Uint8Array(n), dest = new Uint8Array(n);
  for (let row = 0; row < n; row += width) {
    const end = row + width - 1;
    temp[row] = (field[row] + field[row+1] + 1) / 3;
    for (let i = row + 1; i < end; i++) temp[i] = (field[i - 1] + field[i] + field[i + 1] + 1) / 3;
    temp[end] = (field[end-1] + field[end] + 1) / 3;
  }
  for (let i = 0; i < width; i++) dest[i] = (temp[i] + temp[i + width] + 1) / 3;
  for (let i = width; i < n - width; i++) dest[i] = (temp[i - width] + temp[i] + temp[i + width] + 1) / 3;
  for (let i = n - width; i < n; i++) dest[i] = (temp[i - width] + temp[i] + 1) / 3;
  return dest;
}

function edgeMaps({ ink, light, width: w, height: h }: GridFrame, side: number) {
  const response = new Uint8Array(ink.length), solid = new Uint8Array(ink.length);
  for (let y = 2; y < h - 2; y++) for (let i = w * y + 2, end = i + w - 4; i < end; i++) {
    const code = ink[i], c = code & 15;
    solid[i] = c < 6 ? (code >>> 4) * (c === 0 ? 8 : 17) : 0;
    const a = ink[i - 1] & 15, b = ink[i + 1] & 15, d = ink[i - w] & 15, e = ink[i + w] & 15;
    const u = light[i - 1], v = light[i + 1], q = light[i - w], p = light[i + w];
    const dx = Math.abs(u - v), dy = Math.abs(q - p);
    const ridge = (Math.max(u + v, q + p) * .5 - light[i]) * 5.5;
    const broad = (Math.max(light[i - 2] + light[i + 2], light[i - 2 * w] + light[i + 2 * w]) * .5 - light[i]) * 4;
    const tx = a !== b ? a < 6 && b < 6 ? 178 : 128 : 0;
    const ty = d !== e ? d < 6 && e < 6 ? 178 : 128 : 0;
    const gradient = Math.max(.95 * tx + dx * 1.15, .95 * ty + dy * 1.15, Math.max(dx, dy) * 2.8, ridge, broad);
    response[i] = Math.min(255, gradient);
  }
  const r = Math.min(4, Math.max(1, Math.round(side * .016)));
  const edges = box3(response, w);
  return {
    edges, soft: r === 1 ? edges : smoothField(response, w, r),
    mask: r <= 2 ? box3(solid, w) : smoothField(solid, w, r - 1), solid,
  };
}

const refinement = [.055, .035, .022, .014, .007, .004];
const shift = refinement.reduce((a, b) => a + b, 0);
const scaleStep = .47, silhouetteStep = .48, seedOffset = .14, perspective = .014;

// Keep source coordinates for all projections, including the rounding step.
// A probe's longest vector is on the far side of the silhouette. The
// largest possible detector-local displacement is the sum of local steps.
function supportWindow(frame: GridFrame, n: number, side: number, prior: CameraPose, refined?: CameraPose) {
  const { width: w, height: h } = frame;
  const drift = shift * side, sizeDrift = scaleStep * drift;
  const length = Math.hypot(1.5, 1.5, 1.5 + 3 * silhouetteStep / n);
  const extent = (p: CameraPose) => {
    const norm = Math.max(1, Math.hypot(...p.up), Math.hypot(...p.right), Math.hypot(...p.toward));
    const reach = length * norm;
    return reach * perspective < 1
      ? drift + reach * (Math.abs(p.scale) + sizeDrift) / (1 - perspective * reach)
      : Infinity;
  };
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  function include(p: CameraPose, span: number) {
    const radius = extent(p) + 8; // edge filter 2, blur 4, integer rounding 1
    x0 = Math.min(x0, p.x - radius); x1 = Math.max(x1, p.x + radius);
    y0 = Math.min(y0, p.y - radius - span); y1 = Math.max(y1, p.y + radius + span);
  }
  include(prior, seedOffset * side);
  if (refined) include(refined, 0);
  const dx = Math.max(0, Math.floor(x0)), dy = Math.max(0, Math.floor(y0));
  const width = Math.min(w, Math.ceil(x1)) - dx, height = Math.min(h, Math.ceil(y1)) - dy;
  if (!(width > 0 && height > 0 && width * height < w * h * .9)) return { frame, dx: 0, dy: 0 };
  const ink = new Uint8Array(width * height), light = new Uint8Array(width * height);
  for (let i = 0; i < height; i++) {
    const q = dx + (dy + i) * w;
    ink.set(frame.ink.subarray(q, q + width), i * width);
    light.set(frame.light.subarray(q, q + width), i * width);
  }
  return { frame: { ...frame, width, height, ink, light }, dx, dy };
}

/** Match the full grid, its silhouette, and per-sticker colour consistency.
 * The colour on any particular sticker is unknown. A grip change costs
 * nothing here. Temporal alignment, below, resolves that ambiguity later. */
function gridScore(full: GridFrame, n: number, side: number, prior: CameraPose, refined?: CameraPose) {
  const { frame, dx, dy } = supportWindow(full, n, side, prior, refined);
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
        const px = Math.trunc(x + (xx + ax * a + bx * b) * t) - dx, py = Math.trunc(y + (yy + ay * a + by * b) * t) - dy;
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
            const d = silhouetteStep / n * s;
            if (oa) silhouette += weight * ((mask[at(a - d, c)] || 0) - (mask[at(a + d, c)] || 0));
            if (ob) silhouette += weight * ((mask[at(c, a - d)] || 0) - (mask[at(c, a + d)] || 0));
          }
        }
      }
      centers[0] = centers[1] = centers[2] = centers[3] = centers[4] = centers[5] = 0;
      let fill = 0, consistent = 0;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const f = (a + .5) / n - .5, g = (b + .5) / n - .5;
        const mid = a > 0 && b > 0 && a < n - 1 && b < n - 1;
        votes[0] = votes[1] = votes[2] = votes[3] = votes[4] = votes[5] = 0;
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
      central += weight * Math.max(centers[0], centers[1], centers[2], centers[3], centers[4], centers[5]) / (5 * (n - 2) * (n - 2));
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
  for (const h of refinement) {
    const stage = h > .025 ? 0 : h > .01 ? 1 : 2;
    const steps = [side * h, side * h, scaleStep * side * h, 1.45 * h, 1.45 * h, 1.35 * h];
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
  const near = seed && Math.hypot(seed.x - x, seed.y - y) < side * .5 && seed.confidence;
  // The pose head is most useful for the local axes. A common size prior
  // helps under hand occlusion. A face-on candidate represents the limiting
  // case where two of the three normally visible faces disappear.
  const size = { perspective, scale: side / 3 };
  const prior = { ...(seed ?? identity), ...size, x: near ? seed.x * .75 + x * .25 : x, y: near ? seed.y * .75 + y * .25 : y };
  const refined = region?.refined;
  const useRefined = refined && Math.hypot(refined.x - x, refined.y - y) < side * .5 ? refined : undefined;
  const score = gridScore(frame, n, side, prior, useRefined);
  const candidates: GridPose[] = [];
  for (const offset of [-seedOffset, 0, seedOffset]) {
    for (const pitch of [20, 40, 60]) for (const yaw of [-24, 2, 24]) for (const roll of [-16, 0, 16]) {
      const p = camera({ ...size, x: prior.x, y: prior.y + offset * side,
        yaw: yaw * .01745, pitch: pitch * .01745, roll: roll * .01745 });
      candidates.push({ ...p, score: score(p, 0) });
    }
  }
  const list: CameraPose[] = [prior];
  // Learned sub-pixel registration is another proposal. Keep all geometric
  // alternatives when a thumb or an adjacent slice contaminates the patch.
  if (useRefined) list.push({ ...useRefined, perspective: size.perspective });
  for (const p of candidates.sort((a, b) => b.score - a.score)) {
    if (list.some(q => angleLoss(p, q) < .12 && Math.hypot(p.x - q.x, p.y - q.y) < .12 * side)) continue;
    list.push(p);
    if (list.length > count + Number(!!refined)) break;
  }
  return list.map(p => optimize(score, { ...p, x: prior.x, y: prior.y }, side, p)).sort((a, b) => b.score - a.score);
}

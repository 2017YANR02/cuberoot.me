import type { PuzzleGeometry, Vec3 } from './geometry';
import { angleLoss } from './grid-fit';
import type { GridEvidence } from './grid-readout';
import { dot, facing, project, type CameraPose } from './projection';

/** Rotate about the camera axes instead of differentiating yaw and roll
 * close to a face-on view. Both can change by pi at the pole. */
function perturb(p: CameraPose, k: number, d: number): CameraPose {
  if (k < 3) {
    const key = k === 0 ? 'x' : k === 1 ? 'y' : 'scale';
    return { ...p, [key]: p[key] + d };
  }
  const a = k === 3 ? 'right' : 'toward', b = k === 4 ? 'right' : 'up';
  const u = p[a], v = p[b], c = Math.cos(d), s = Math.sin(d);
  const first: Vec3 = [c * u[0] + s * v[0], c * u[1] + s * v[1], c * u[2] + s * v[2]];
  const second: Vec3 = [c * v[0] - s * u[0], c * v[1] - s * u[1], c * v[2] - s * u[2]];
  return { ...p, [a]: first, [b]: second };
}

export interface LayerPose {
  pose: CameraPose;
  fit: number;
  score: number;
  mass: number;
}

export function layerSampler(puzzle: PuzzleGeometry) {
  const n = Number(puzzle.id[0]), size = n * n, pitch = 3 / n;
  const group = (a: number) => a === 0 ? 0 : a === n - 1 ? 2 : 1;
  const slots = puzzle.slots.map(({ normal, center }, i) => {
    const u = group(i % n), v = group(Math.floor(i / n) % n);
    const index = 9 * Math.floor(i / size) + u + 3 * v;
    const weight = u === 1 && v === 1 ? 2 / (n - 2) ** 2 : u === 1 || v === 1 ? 1.45 / (n - 2) : 1;
    const axis = normal.findIndex(x => x);
    const taps: Vec3[] = [];
    // The fit sees only the middle. Reserve a ring near the rim of each
    // tile for independent checks against alternative state sequences.
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
      if (!a && !b) continue;
      const point: [number, number, number] = [...center];
      point[(axis + 1) % 3] += .345 * pitch * a;
      point[(axis + 2) % 3] += .345 * pitch * b;
      taps.push(point);
    }
    return { center, normal, index, weight, taps };
  });

  function refine(row: GridEvidence, state: Uint8Array): LayerPose {
    const { pose: seed, frame: { width: w, height: h, ink } } = row;
    const side = 3 * seed.scale;
    let hit = 0, mass = 0;
    function evaluate(p: CameraPose) {
      const { right, up, toward, scale, x, y, perspective } = p;
      hit = 0; mass = 0;
      for (let f = 0; f < 6; f++) {
        const angle = dot(toward, slots[f * size].normal) - perspective * 1.5;
        if (angle < .04) continue;
        const gain = Math.min(1, 1.75 * angle);
        for (let k = f * size; k < (f + 1) * size; k++) {
          const { center, index, weight } = slots[k];
          const z = scale / (1 - perspective * dot(toward, center));
          const i = (x + z * dot(right, center)) | 0;
          const j = (y - z * dot(up, center)) | 0;
          if (i <= 0 || j <= 0 || i >= w - 1 || j >= h - 1) continue;
          const idx = i + w * j, label = state[index];
          let observed = 0, correct = 0;
          for (let s = 0; s < 5; s++) {
            const code = ink[idx + (s === 0 ? 0 : s === 1 ? 1 : s === 2 ? -1 : s === 3 ? w : -w)];
            const c = code & 15;
            if (c > 5) continue;
            const v = (3 + (code >>> 4)) / 90;
            observed += v;
            if (c === label) correct += v;
          }
          hit += gain * weight * correct;
          mass += gain * weight * observed;
        }
      }
      const shift = ((p.x - seed.x) ** 2 + (p.y - seed.y) ** 2) / (side * side);
      const sizeError = (p.scale / seed.scale - 1) ** 2;
      return (hit - .60 * mass) / (5 + .45 * mass)
        - 1.55 * shift - 2 * sizeError - .16 * angleLoss(p, seed);
    }
    let pose = seed, score = evaluate(seed);
    for (const step of [.094, .053, .028, .014]) for (let k = 0; k < 6; k++) {
      const initial = pose;
      const d = step * (k < 2 ? side : k === 2 ? .24 * side : k === 3 ? 2.2 : 1.75);
      for (let sign = -1; sign <= 1; sign += 2) {
        const p = perturb(initial, k, d * sign);
        const q = evaluate(p);
        if (q > score) { score = q; pose = p; }
      }
    }
    evaluate(pose);
    return { pose, score, mass, fit: hit / Math.max(.01, mass) };
  }

  function probe(row: GridEvidence, pose: CameraPose) {
    const { ink, width: w, height: h } = row.frame;
    const votes = new Float32Array(6 * 54), counts = new Float32Array(54);
    let visible = 0, mass = 0;
    for (const { center, normal, taps, index, weight } of slots) {
      const angle = facing(pose, center, normal);
      if (angle < .045 || index % 9 === 4) continue;
      const gain = Math.min(1, 1.75 * angle) * weight / taps.length;
      const [x0, y0] = project(pose, center);
      for (const point of taps) {
        const [x, y] = project(pose, point);
        const i = Math.floor(x), j = Math.floor(y);
        if (i < 0 || i >= w || j < 0 || j >= h) continue;
        const dx = Math.abs(i - Math.floor(x0)), dy = Math.abs(j - Math.floor(y0));
        if (dx + dy < 2) continue;
        visible += gain;
        const code = ink[i + j * w], c = code & 15;
        if (c >= 6) continue;
        const v = gain * (3 + (code >>> 4)) / 18;
        votes[6 * index + c] += v;
        counts[index] += v;
        mass += v;
      }
    }
    return { votes, counts, visible, mass };
  }

  // Before a wide turn, an entire interior strip can be displaced even
  // though the corner colours exactly match the proposed outer turn.
  const centers = slots.filter(slot => slot.index % 9 === 4);
  function mismatchedCenters(row: GridEvidence, pose: CameraPose) {
    const { ink, width: w, height: h } = row.frame;
    let mismatched = 0;
    for (const { center, normal, index } of centers) {
      if (facing(pose, center, normal) < .13) continue;
      const [x, y] = project(pose, center);
      const u = Math.floor(x), v = Math.floor(y);
      if (u < 2 || v < 2 || u >= w - 2 || v >= h - 2) continue;
      const k = u + w * v;
      let known = 0, wrong = 0;
      for (const j of [0, 1, -1, w, -w, 2, -2, 2 * w, -2 * w]) {
        const code = ink[k + j], label = code & 15;
        if (label > 5 || code < 64) continue;
        if (label !== Math.floor(index / 9)) wrong++;
        known++;
      }
      if (wrong >= 4 && wrong >= .85 * known) mismatched++;
    }
    return mismatched >= n - 2;
  }
  return { refine, probe, mismatchedCenters };
}

export type LayerSampler = ReturnType<typeof layerSampler>;
export type LayerProbe = ReturnType<LayerSampler['probe']>;
export function support(probe: LayerProbe, state: Uint8Array) {
  let hit = 0;
  for (let i = 0; i < state.length; i++) hit += probe.votes[6 * i + state[i]];
  return hit;
}

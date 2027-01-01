import { viewpoint } from './camera-fit';
import { evidenceOf, fixedReadout, samplingCaps } from './evidence';
import { angleLoss, fitGrid } from './grid-fit';
import { locateGrid, type GridFrame, type GridRegion } from './grid-observation';
import { openField, refineOpeningPose, type OpeningModel } from './grid-open-votes';
import { cubePoseVariants } from './locator-orientation';
import type { Track } from './motion';
import { imageChange } from './pixels';
import { dot, type CameraPose } from './projection';

function side(r: GridRegion) {
  return r.pose ? 3 * r.pose.scale : r.size * .74;
}

/** Before reduction the visible faces have many colour boundaries. A large
 * bright shirt, mat or timer must not outweigh a small, scrambled cube. */
function texture(f: GridFrame, x: number, y: number, width: number) {
  const counts = new Float64Array(6);
  let value = 0, border = 0;
  for (let j = 0; j < 12; j++) {
    const q = Math.floor(y + ((j + .5) / 12 - .5) * width);
    if (q < 0 || q >= f.height) continue;
    let last = 15, prior = 0;
    for (let k = 0; k < 12; k++) {
      const p = Math.floor(x + ((k + .5) / 12 - .5) * width);
      if (p < 0 || p >= f.width) continue;
      const code = f.ink[q * f.width + p], c = code & 15;
      if (c < 6) {
        const a = (code >>> 4) / 15;
        counts[c] += a;
        if (last < 6 && c !== last) border += Math.min(prior, a);
        prior = a;
      }
      last = c;
    }
  }
  for (const v of counts) value += Math.min(.15, v / 144);
  return value + .63 * border / 144;
}

type OpeningCue = 'after-hold' | 'sustained-motion';

function locateOpening(frames: GridFrame[], cue: OpeningCue) {
  const loc = locateGrid(frames);
  const regions: GridRegion[] = frames.map((f, i) => {
    let best = loc.seeds[i], value = -1;
    for (const t of f.candidates) {
      if (!t.pose) continue;
      const size = side(t);
      const score = .42 * t.confidence + .6 * texture(f, t.x, t.y, size)
        + .3 * texture(f, t.x, t.y, .7 * size) + Math.min(.15, size / f.width * .7);
      if (score > value) { best = t; value = score; }
    }
    return best ?? { ...loc.spots[i], confidence: 0 };
  });
  // Competition captures often include the scramble before the solve. The
  // first visible movement is therefore not necessarily the first solve
  // turn. Keep candidate starts after a real stationary hold so the supplied
  // scramble is matched at the solve opening instead of at the scramble.
  const starts: number[] = [];
  let quiet = 0, moving = false;
  const limit = cue === 'sustained-motion' ? Math.min(frames.length, 62) : frames.length;
  for (let i = 1; i < limit; i++) {
    const r = regions[i - 1];
    const change = imageChange(frames[i - 1], frames[i], { ...r, size: .8 * side(r) });
    if (cue === 'sustained-motion') {
      // A pickup can start with a finger crossing the crop. A second
      // observation separates sustained movement from a one-frame spike.
      if (moving && change > .2) {
        starts.push(Math.max(0, i - 4));
        break;
      }
      moving = change > .2;
      continue;
    }
    if (change < .12) {
      quiet++;
      continue;
    }
    if (change > .2 && quiet >= 8) starts.push(Math.max(0, i - 4));
    quiet = 0;
  }
  // Keep every stationary-to-moving candidate. A solve can contain many
  // brief pauses, and trimming to the latest candidates can discard the
  // actual opening before state evidence has a chance to score it.
  if (!starts.length && cue === 'sustained-motion') return;
  return { loc, regions, index: starts[0] ?? 0, indices: starts };
}

/** Prefer a moving, colourful patch near the previous detection over a
 * stale logo, even if the logo has higher detector confidence. */
export function follow(frames: GridFrame[], regions: GridRegion[], begin: number, size: number) {
  for (let i = begin + 1; i < frames.length; i++) {
    const prev = regions[i - 1], f = frames[i];
    const dist = (u: number, v: number) => Math.hypot(u - prev.x, v - prev.y) / size;
    let x = prev.x, y = prev.y, best = -Infinity;
    const test = (u: number, v: number) => {
      const score = texture(f, u, v, size * .75) - .1 * Math.min(2, dist(u, v));
      if (score > best) { best = score; x = u; y = v; }
    };
    for (let p = -6; p <= 6; p++) for (let q = -6; q <= 6; q++) test(prev.x + p * .14 * size, prev.y + q * .14 * size);
    for (const t of f.candidates) if (dist(t.x, t.y) < 1.4) test(t.x, t.y);
    let selected: GridRegion | undefined, vote = .06;
    for (const t of f.candidates) {
      if (!t.pose) continue;
      const q = side(t) / size;
      if (q < .43 || q > 1.45) continue;
      const d = Math.hypot(t.x - x, t.y - y) / size;
      const score = t.confidence + .30 * texture(f, t.x, t.y, .82 * size) - 1.35 * d - .23 * Math.abs(Math.log(q / .85));
      if (score > vote) { selected = t; vote = score; }
    }
    regions[i] = selected ?? { x, y, size: .87 * size, confidence: 0 };
  }
}

export function openTrack(frame: GridFrame, pose: CameraPose): Track {
  return { frame, pose, view: viewpoint(pose), motion: 0, fit: 0 };
}

/** Coarse physical colour correspondence. Keep all 24 rigid orientations.
 * A fifth or seventh layer cannot be aligned using the face centres alone. */
function initialPoses(model: OpeningModel, frame: GridFrame, state: Uint8Array, proposals: CameraPose[]) {
  const { centers, normals, n } = model, size = n * n;
  const { ink, width, height } = frame;
  function vote(p: CameraPose) {
    let score = 0;
    for (let f = 0; f < 6; f++) {
      const cosine = dot(normals[f], p.toward) - 1.5 * p.perspective;
      if (cosine < .09) continue;
      let hits = 0;
      for (let i = f * size, end = i + size; i < end; i++) {
        const pt = centers[i], k = p.scale / (1 - p.perspective * dot(pt, p.toward));
        const x = Math.floor(p.x + k * dot(pt, p.right)), y = Math.floor(p.y - k * dot(pt, p.up));
        if (x < 0 || x >= width || y < 0 || y >= height) continue;
        const code = ink[y * width + x], label = code & 15;
        if (label < 6) hits += (code >>> 4) * (label === state[i] ? .75 : -.25);
      }
      score += Math.min(1, .1 + 1.4 * cosine) * hits;
    }
    return score;
  }
  const scores = [];
  for (const p of proposals) {
    for (const t of [1, 1.16, 1.32]) for (const dx of [0, -.075, .075]) for (const dy of [0, -.075, .075]) {
      const q = { ...p, perspective: .014, scale: p.scale * t, x: p.x + p.scale * 3 * dx, y: p.y + p.scale * 3 * dy };
      for (const pose of cubePoseVariants(q)) scores.push({ pose, score: vote(pose) });
    }
  }
  const selected: CameraPose[] = [];
  for (const { pose: p } of scores.sort((a, b) => b.score - a.score)) {
    if (selected.length >= 8) break;
    if (selected.some(q => angleLoss(q, p) < .01 && Math.hypot(q.x - p.x, q.y - p.y) < p.scale * .14
      && Math.abs(q.scale - p.scale) < p.scale * .095)) continue;
    selected.push(p);
  }
  return selected;
}

export interface OpenAnchor {
  index: number;
  pose: CameraPose;
  regions: GridRegion[];
  typical: number;
  weight: number;
  agreement: number;
  state: Uint8Array;
}

export function openAnchor(frames: GridFrame[], model: OpeningModel, state: Uint8Array, cue: OpeningCue = 'after-hold') {
  const opening = locateOpening(frames, cue);
  if (!opening) return;
  const { loc, regions } = opening;
  const { n, puzzle } = model;
  const caps = samplingCaps(puzzle), pattern = model.pattern(state);
  let best: OpenAnchor | undefined;
  const indices = opening.indices?.length ? opening.indices : [opening.index];
  for (const candidate of indices) for (const d of [0, 4, 8, 1, 12, 18, 26]) {
    const i = Math.max(0, candidate - d), r = regions[i], frame = frames[i];
    if (!r.pose || side(r) < n * 3.3 || !(loc.typical > 0)) continue;
    const field = openField(frame, r, Math.max(r.size, side(r)));
    const score = model.register(field, pattern, .34);
    const seeds: CameraPose[] = [r.pose];
    if (r.refined) seeds.push(r.refined);
    seeds.push(...fitGrid(frame, n, loc.spots[i], r, loc.typical));
    for (const p of initialPoses(model, frame, state, seeds)) {
      const { pose } = refineOpeningPose(p, score);
      const read = fixedReadout(puzzle, caps, openTrack(frame, pose));
      const evidence = evidenceOf(state, read);
      const weight = evidence.mass * (evidence.agreement - .42) / (n * n);
      if (weight <= (best?.weight ?? .27) || evidence.agreement < .67 || evidence.coverage < .32) continue;
      // Reject a setup already contradicted by a visible turn on the table.
      const gains = new Float64Array(model.actions.length);
      model.observe(read)(state, gains);
      if (Math.max(...gains) > .095 * n * n) continue;
      best = { index: i, pose, state, regions, weight, typical: pose.scale * 2.7, agreement: evidence.agreement };
    }
    if ((best?.weight ?? 0) > .52) break;
  }
  if (!best || best.index + 8 >= frames.length) return;
  follow(frames, regions, best.index, best.pose.scale * 3);
  return best;
}

/** Restart an overlapping window at an already registered pose. Callers
 * must supply the state and camera in the same coordinate frame. */
export function openAnchorFrom(frames: GridFrame[], pose: CameraPose, state: Uint8Array): OpenAnchor {
  const size = pose.scale * 3;
  const regions: GridRegion[] = [{ x: pose.x, y: pose.y, size, confidence: 1 }];
  follow(frames, regions, 0, size);
  return { index: 0, pose, state, regions, weight: 1, typical: size * .9, agreement: 1 };
}

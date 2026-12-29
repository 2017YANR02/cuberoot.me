import { nearestFtoPose, simulatorFrame, vertexFrame } from './fto-pose-frame';
import { cameraShifts } from './fto-flow';
import { createGridFit } from './fto-pose-lines';
import { clamp, readFto, type FtoFrame, type FtoReading } from './fto-observation';
import { dot, type CameraPose } from './projection';
import type { CubePoseEstimate } from './locator-pose-estimator';

export interface FtoTrack extends FtoReading {
  time: number;
  pose: CubePoseEstimate;
  fit: number;
  motion: number;
}

type Proposal = { pose: CubePoseEstimate; fit: number; score: number; total: number; previous?: Proposal };

function difference(a: CameraPose, b: CameraPose) {
  const q = nearestFtoPose(a, b);
  const trace = dot(q.right,b.right) + dot(q.up,b.up) + dot(q.toward,b.toward);
  const angle = Math.acos(clamp((trace-1)/2, -1, 1));
  const shift = Math.hypot(a.x-b.x, a.y-b.y) * 2 / (a.scale+b.scale);
  const zoom = Math.abs(Math.log(a.scale/b.scale));
  return { angle, shift, zoom };
}

function cost(a: CameraPose, b: CameraPose) {
  const { angle, shift, zoom } = difference(a,b);
  return Math.min(1.4, .7*angle + .5*shift + 1.3*zoom);
}

/** Bidirectional image registration with periodic independent detections.
 * A turning layer may carry the strongest edges, so keep both propagation
 * directions until the trajectory is supported by the subsequent frames. */
export function traceFto(frames: FtoFrame[], progress: (part: number) => void): FtoTrack[] | undefined {
  const n = frames.length;
  const fit = createGridFit();
  const proposals = frames.map(() => [] as Proposal[]);
  const seeds = frames.flatMap((frame,i) => frame.seed && frame.seed.confidence > .25 ? [i] : []);
  if (!seeds.length) return;
  const scale = seeds.map(i => frames[i].seed!.scale).sort((a,b) => a-b)[seeds.length >> 1];
  const shifts = cameraShifts(frames, scale);
  function predict(p: CubePoseEstimate, i: number, dir: number) {
    const delta = shifts?.[dir > 0 ? i : i+1];
    return delta ? { ...p, x: p.x + dir * delta.x, y: p.y + dir * delta.y } : p;
  }
  function refine(index: number, initial: CubePoseEstimate) {
    const frame = frames[index];
    const {quality, ...rest} = fit(frame, vertexFrame(initial));
    const pose = simulatorFrame(rest);
    const zoom = Math.log(pose.scale / scale);
    const score = quality - .38*zoom*zoom;
    const candidate: Proposal = { pose, fit: quality, score, total: 0 };
    proposals[index].push(candidate);
    return candidate;
  }
  for (const i of seeds) refine(i, frames[i].seed!);
  for (const dir of [1,-1]) {
    let last: Proposal | undefined;
    for (let j = 0; j < n; j++) {
      if (!(j % 8)) progress((dir > 0 ? 0 : .45) + .44*j/n);
      const i = dir > 0 ? j : n-1-j;
      const seed = frames[i].seed && proposals[i][0];
      if (!last) { if (seed) last = seed; continue; }
      const next: Proposal = refine(i, predict(last.pose, i, dir));
      last = seed && seed.score > next.score - .025 ? seed : next;
    }
  }
  // During a fast regrip a finger or moving cap can attract both grid
  // optimisations. Prefer fits with readable sticker interiors and bridge
  // weak frames directly from a nearby clear frame on either side.
  function validate(i: number, item: Proposal) {
    item.total = readFto(frames[i], item.pose).total;
    item.score -= .012 * Math.max(0, 14 - item.total);
  }
  const local = proposals.map((items, i) => {
    for (const p of items) validate(i, p);
    return items.reduce<Proposal | undefined>((a, b) => a && a.score > b.score ? a : b, undefined);
  });
  for (const [i, item] of local.entries()) {
    if (item && (item.total >= 11 || item.fit >= .365)) continue;
    for (const dir of [1,-1]) for (let d = 1; d <= 12; d++) {
      const anchor = local[i + dir*d];
      if (!anchor || anchor.total < 13 || anchor.fit < .33) continue;
      validate(i, refine(i, anchor.pose));
      break;
    }
  }
  let best: Proposal | undefined;
  for (let i = 0; i < n; i++) {
    if (!proposals[i].length) return;
    best = undefined;
    for (const current of proposals[i]) {
      if (i) {
        let max = -Infinity;
        for (const prior of proposals[i-1]) {
          const value = prior.score - cost(current.pose, predict(prior.pose, i, 1));
          if (value > max) { current.previous = prior; max = value; }
        }
        current.score += max;
      }
      if (!best || current.score > best.score) best = current;
    }
  }
  const selected: Proposal[] = [];
  for (let p = best; p; p = p.previous) selected.push(p);
  selected.reverse();
  const track: FtoTrack[] = [];
  for (let i = 0; i < n; i++) {
    const item = selected[i], before = track[i-1];
    const pose = before ? nearestFtoPose(item.pose, before.pose) : item.pose;
    const read = readFto(frames[i], pose);
    let change = 0, seen = 0;
    if (before) for (let k = 0; k < 72; k++) {
      const v = Math.min(read.weight[k], before.weight[k]);
      seen += v;
      if (read.ink[k] !== before.ink[k]) change += v;
    }
    track.push({...read, time:frames[i].time, pose, fit:item.fit, motion:change/Math.max(5,seen)});
  }
  progress(1);
  return track;
}

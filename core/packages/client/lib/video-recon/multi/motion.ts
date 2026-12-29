import type { PuzzleGeometry } from './geometry';
import { buildSurfaces, camera, extrapolate, followPose, locateSolved, type Viewpoint } from './camera-fit';
import { imageChange, SEAM, type Observation, type Region } from './pixels';
import type { CameraPose } from './projection';
import { flowPoints, trackFlow } from './optical-flow';
import { refineEdges, refineGridPerspective, seamLines } from './edge-fit';

export interface Track {
  frame: Observation;
  view: Viewpoint;
  pose: CameraPose;
  fit: number;
  motion: number;
}
export interface Interval {
  /** A possible turn of a face pointing directly away from the camera. */
  hidden?: true;
  /** Inclusive sampled endpoints. */
  from: number;
  to: number;
  /** Maximum change is between peak-1 and peak. */
  peak: number;
}

function regionAt(frames: Observation[], index: number) {
  for (let d = 0; d < 6; d++) {
    const r = frames[index + d]?.region ?? frames[index - d]?.region;
    if (r && r.confidence > .26) return r;
  }
}

function localChange(a: Observation, b: Observation, area: Region) {
  // A global shift of a sticker or a tiny camera wobble should not split
  // a turn. Look for pixels whose colour leaves their local neighbourhood.
  const w = a.width, h = a.height;
  const radius = Math.max(1, Math.round(area.size * .018));
  const x0 = Math.max(radius, Math.floor(area.x - area.size * .5));
  const x1 = Math.min(w - radius, Math.ceil(area.x + area.size * .5));
  const y0 = Math.max(radius, Math.floor(area.y - area.size * .5));
  const y1 = Math.min(h - radius, Math.ceil(area.y + area.size * .5));
  const inc = Math.max(1, Math.floor(area.size / 110));
  const offsets = [radius, -radius, radius * w, -radius * w, radius * w - radius, radius * w + radius, -radius * w - radius, -radius * w + radius];
  let total = 0, changed = 0;
  for (let y = y0; y < y1; y += inc) for (let x = x0; x < x1; x += inc) {
    const i = y * w + x, c = a.ink[i] & 15, d = b.ink[i] & 15;
    if (c >= SEAM && d >= SEAM) continue;
    total++;
    if (c === d) continue;
    let lost = c < SEAM, gained = d < SEAM;
    for (const offset of offsets) {
      if ((b.ink[i + offset] & 15) === c) lost = false;
      if ((a.ink[i + offset] & 15) === d) gained = false;
      if (!lost && !gained) break;
    }
    changed += (+lost + +gained) * .5;
  }
  return changed / Math.max(1, total);
}

export type TrackingMode = 'edges' | 'flow' | 'stable';
export function traceVideo(
  puzzle: PuzzleGeometry, frames: Observation[], onProgress: (f: number) => void, mode: TrackingMode = 'edges',
) {
  const model = buildSurfaces(puzzle);
  const last = frames.length - 1;
  const track: Track[] = [];
  const terminal = frames[last];
  terminal.region ??= regionAt(frames, last);
  const end = locateSolved(model, terminal);
  let anchor = last, finish = end;
  // The solver may set the puzzle down or move a hand over it immediately
  // after the last turn. Retain the strongest late solved view.
  if (end.score < .38 || end.alignment < .58) {
    // A camera timer can retain two seconds of hand motion after release.
    // Search farther only if the first probes lacked a usable solved view.
    for (let i = last - 3; i >= 2; i -= 5) {
      const age = terminal.time - frames[i].time;
      if (age > 2.5 || (age >= .7 && finish.score >= .38 && finish.alignment >= .58)) break;
      const frame = frames[i];
      frame.region ??= regionAt(frames, i);
      const candidate = locateSolved(model, frame);
      if (candidate.score + candidate.alignment * .33 > finish.score + finish.alignment * .33 + .09) {
        anchor = i; finish = candidate;
      }
    }
  }
  let reference = finish.view;
  const points = flowPoints(puzzle);
  const lines = seamLines(puzzle);
  if (mode === 'edges' && /^[4567]/.test(puzzle.id) && finish.score > .32) {
    reference = refineGridPerspective(lines, frames[anchor], reference);
    finish = { ...finish, view: reference };
  }
  for (let i = anchor; i >= 0; i--) {
    const frame = frames[i];
    const previous = track[i + 1]?.view ?? reference;
    const predicted = extrapolate(previous, track[i + 2]?.view ?? previous, mode === 'stable' ? -.22 : -.52);
    const flow = i < anchor && mode !== 'stable' ? trackFlow(points, frames[i + 1], frame, previous, predicted) : undefined;
    const fit = i === anchor ? finish : followPose(model, frame, flow ?? predicted, false, reference, !!flow);
    const view = mode === 'edges' && puzzle.id !== 'sq1' && puzzle.id !== '222' && fit.alignment < 1.25
      ? refineEdges(lines, frame, fit.view, i === anchor ? 5 : 3).view : fit.view;
    track[i] = { frame, view, pose: camera(view), fit: fit.alignment, motion: 0 };
    // Keep the physical scale constrained while following slow handheld drift.
    if (i === anchor) reference = view;
    else if (fit.alignment > .72) reference = extrapolate(reference, view, .016);
    if ((i & 15) === 0) onProgress(1 - i / Math.max(1, anchor));
  }
  for (let i = anchor + 1; i <= last; i++) {
    const frame = frames[i];
    const fit = followPose(model, frame, track[i - 1].view, true, finish.view);
    track[i] = { frame, view: fit.view, pose: camera(fit.view), fit: fit.alignment, motion: 0 };
  }
  for (let i = 1; i < track.length; i++) {
    const { view, frame } = track[i];
    const area = { x: view.x, y: view.y, size: view.scale * 4.8, confidence: 1 };
    const previous = frames[i - 1];
    track[i].motion = localChange(previous, frame, area) + imageChange(previous, frame, area) * .28;
  }
  return { track, anchor, finishScore: finish.score };
}

export function percentile(values: number[], fraction: number) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.floor(fraction * (sorted.length - 1))];
}

/** An inner slice can move much less of the image than a wide turn.
 * For a steady camera with a clearly separated low-motion population,
 * find the actual pauses. If two turns touch without pausing, look for
 * the grid becoming square again between them. Leave handheld clips to
 * the local peak detector and the variable-duration search. */
export function settledIntervals(track: Track[], last: number): Interval[] | undefined {
  if (last < 90) return;
  const span = track.slice(0, last + 1);
  const motion = span.map(row => row.motion);
  const baseline = percentile(motion, .12);
  const focus = percentile(span.map(row => row.fit), .89);
  if (focus < 1.05 || baseline > .012 || percentile(motion, .7) < Math.max(.036, 6 * baseline)) return;
  const threshold = Math.max(.012, Math.min(.026, 2.6 * baseline));
  const runs = [];
  for (let i = 1; i <= last;) {
    if (motion[i] < threshold) { i++; continue; }
    const from = i - 1;
    while (i <= last && motion[i] >= threshold) i++;
    if (i - 1 - from >= 2) runs.push({ from, to: i - 1 });
  }
  if (runs.length < 9) return;
  const width = percentile(runs.map(r => r.to - r.from), .5);
  if (width < 3 || width > 18) return;
  const min = Math.max(2, Math.floor(width * .58));
  const intervals: Interval[] = [];
  function record(from: number, to: number) {
    let peak = from + 1;
    for (let i = peak + 1; i <= to; i++) if (motion[i] > motion[peak]) peak = i;
    intervals.push({ from, to, peak });
  }
  for (const run of runs) {
    let { from } = run;
    const { to } = run;
    if (to - from >= 1.45 * width) {
      const count = Math.max(2, Math.round((to - from) / width));
      if (count > 7) return;
      const gap = (to - from) / count;
      for (let i = 1; i < count; i++) {
        const want = run.from + gap * i;
        let best = -Infinity, chosen = -1;
        for (let j = from + min; j <= to - min * (count - i); j++) {
          const value = track[j].fit - .013 * (j - want) ** 2;
          if (value > best) { best = value; chosen = j; }
        }
        if (chosen >= 0 && track[chosen].fit > focus - .08) {
          record(from, chosen);
          from = chosen;
        }
      }
    }
    record(from, to);
  }
  return intervals;
}

/** In a steady take a fast wide flick may temporarily look like a camera
 * pan. Use neighbouring views only if nearly the entire track agrees on a
 * narrow range. Do not smooth a hand-held trajectory into a static one. */
export function steadyCamera(track: Track[]) {
  const keys = ['x', 'y', 'scale', 'yaw', 'pitch', 'roll'] as const;
  const center = { ...track[0].view };
  for (const key of keys) center[key] = percentile(track.map(row => row.view[key]), .5);
  const size = center.scale;
  const radius = { x: size * .033, y: size * .033, scale: size * .022, yaw: .019, pitch: .019, roll: .019 };
  const near = track.filter(({ view }) => keys.every(key => Math.abs(view[key] - center[key]) < 4.5 * radius[key]));
  if (near.length < track.length * .84) return false;
  const original = track.map(t => t.view);
  for (let i = 0; i < track.length; i++) {
    const view = { ...original[i] };
    const window = original.slice(Math.max(0, i - 9), i + 10);
    for (const key of keys) {
      const change = percentile(window.map(v => v[key]), .5) - center[key];
      view[key] = center[key] + .65 * Math.max(-radius[key], Math.min(radius[key], change));
    }
    track[i].view = view;
    track[i].pose = camera(view);
  }
  return true;
}

/** Propose a cut at a valley between independent motion peaks. The move
 * search can retain the same state through a false peak. */
export function proposeIntervals(track: Track[], last = track.length - 1): Interval[] {
  const raw = track.slice(0, last + 1).map(row => row.motion);
  if (raw.length < 3) return [];
  const quiet = percentile(raw.slice(1), .12);
  const curve = raw.map((value, i) => i ? value * .74 + (raw[i - 1] || quiet) * .13 + (raw[i + 1] ?? quiet) * .13 : quiet);
  const peaks: number[] = [];
  const minProminence = Math.min(.025, Math.max(.0036, quiet * .13));
  for (let i = 1; i < last; i++) {
    if (curve[i] < curve[i - 1] || curve[i] <= curve[i + 1] || curve[i] < quiet + minProminence) continue;
    while (peaks.length) {
      const p = peaks.at(-1)!;
      let trough = curve[p];
      for (let j = p + 1; j < i; j++) trough = Math.min(trough, curve[j]);
      const prominence = Math.min(curve[i], curve[p]) - trough;
      if (i - p >= 3 && prominence > Math.max(minProminence, .125 * (Math.min(curve[i], curve[p]) - quiet))) break;
      if (curve[i] <= curve[p]) break;
      peaks.pop();
    }
    if (peaks.length) {
      const p = peaks.at(-1)!;
      let trough = curve[p];
      for (let j = p + 1; j < i; j++) trough = Math.min(trough, curve[j]);
      if (i - p < 3 || Math.min(curve[i], curve[p]) - trough <= Math.max(minProminence, .125 * (Math.min(curve[i], curve[p]) - quiet))) continue;
    }
    peaks.push(i);
  }
  const limits = [0];
  for (let k = 1; k < peaks.length; k++) {
    const a = peaks[k - 1], b = peaks[k];
    let cut = a, minimum = Infinity;
    for (let i = a; i < b; i++) {
      const value = (raw[i] + raw[i + 1]) * .5 + .003 * Math.abs(i + .5 - .5 * (a + b))
        - .045 * track[i].fit;
      if (value < minimum) { minimum = value; cut = i; }
    }
    limits.push(cut);
  }
  limits.push(last);
  return peaks.map((peak, k) => {
    const limit = quiet + .17 * (curve[peak] - quiet);
    let from = peak - 1, to = peak;
    while (from > limits[k] && raw[from] > limit && track[peak].frame.time - track[from].frame.time < .42) from--;
    while (to < limits[k + 1] && raw[to + 1] > limit && track[to].frame.time - track[peak].frame.time < .42) to++;
    if (from - limits[k] === 1) from--;
    if (limits[k + 1] - to === 1) to++;
    return { from, to, peak };
  });
}

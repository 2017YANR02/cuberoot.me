import type { ObserveCube } from './cube-preview';
import type { Vec3 } from './geometry';
import { angleLoss, fitGrid, type GridPose } from './grid-fit';
import { locateGrid, type GridFrame } from './grid-observation';
import { locateFinishedCubes } from './locator-finish';
import { cubePoseVariants } from './locator-orientation';
import { dot, project } from './projection';

const faces: readonly Vec3[] = [
  [0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1],
];

interface Candidate {
  pose: GridPose;
  centerScore: number;
  mass: number;
}
interface Node extends Candidate {
  score: number;
  previous?: Node;
}

/** In the reduced stage all centre stickers on a face should travel
 * together. Score each orientation against all interior cells without
 * assuming a particular top colour or the location of the solver. */
function orientation(p: GridPose, frame: GridFrame, n: number, solved = false) {
  const votes = new Float64Array(36);
  let total = 0;
  for (let f = 0; f < 6; f++) {
    const normal = faces[f], cosine = dot(normal, p.toward);
    if (cosine < .05) continue;
    const k = normal.findIndex(x => x !== 0);
    const point: [number, number, number] = [0, 0, 0];
    point[k] = normal[k] * 1.5;
    for (let a = 1; a < n - 1; a++) for (let b = 1; b < n - 1; b++) {
      point[(k + 1) % 3] = 3 * ((a + .5) / n - .5);
      point[(k + 2) % 3] = 3 * ((b + .5) / n - .5);
      const [x, y] = project(p, point);
      if (x < 0 || y < 0 || x >= frame.width || y >= frame.height) continue;
      const code = frame.ink[Math.floor(x) + Math.floor(y) * frame.width], c = code & 15;
      if (c >= 6) continue;
      const w = (code >>> 4) / 15 * Math.min(1, 1.8 * cosine);
      votes[f * 6 + c] += w;
      total += w;
    }
  }
  const count = (n - 2) ** 2;
  const result: Candidate[] = [];
  for (const pose of solved ? [p] : cubePoseVariants(p)) {
    let score = -.5 * total;
    for (let f = 0; f < 6; f++) {
      const v = faces[f];
      const x = dot(v, p.right), y = dot(v, p.up), z = dot(v, p.toward);
      for (let c = 0; c < 6; c++) {
        const t = faces[c];
        if (dot(t, pose.right) * x + dot(t, pose.up) * y + dot(t, pose.toward) * z > .99) {
          score += votes[f * 6 + c];
          break;
        }
      }
    }
    result.push({ pose, centerScore: score / count, mass: total / count });
  }
  return result;
}

/** A second solved cube can be left on the mat throughout a solve. Its
 * outer stickers must not make the solver's cube appear solved. Compare
 * the visible border to earlier images at exactly the same pixels. */
function movingBorder(frames: GridFrame[], i: number, p: GridPose, n: number) {
  const { ink, width, height } = frames[i];
  const previous = [0, Math.floor(i / 3), Math.floor(2 * i / 3)].map(k => frames[k].ink);
  const same = [0, 0, 0];
  let hit = 0, miss = 0;
  for (let f = 0; f < faces.length; f++) {
    const normal = faces[f];
    if (dot(normal, p.toward) - 1.5 * p.perspective < .1) continue;
    const k = normal.findIndex(x => x !== 0);
    const point: [number, number, number] = [0, 0, 0];
    point[k] = normal[k] * 1.5;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      if (a && b && a < n - 1 && b < n - 1) continue;
      point[(k + 1) % 3] = 3 * ((a + .5) / n - .5);
      point[(k + 2) % 3] = 3 * ((b + .5) / n - .5);
      const [x, y] = project(p, point);
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const j = Math.floor(x) + Math.floor(y) * width, color = ink[j] & 15;
      if (color !== f) { if (color < 6) miss++; continue; }
      hit++;
      for (let t = 0; t < previous.length; t++) if ((previous[t][j] & 15) === color) same[t]++;
    }
  }
  return hit >= n * 2 && hit >= 8 * miss && Math.min(...same) < .83 * hit;
}

export interface GridTrack extends Candidate { frame: GridFrame }
export function gridTrajectory(
  frames: GridFrame[], order: number, progress: (fraction: number) => void,
  location = locateGrid(frames), observe?: ObserveCube,
) {
  const { typical, spots, seeds } = location;
  if (typical < 20 || seeds.filter(Boolean).length < frames.length * .32) return;
  // Search only the terminal verifier's 55-frame window.
  const solved = frames.map((frame, i) => i >= Math.max(3, frames.length - 55) ? locateFinishedCubes(frame, order) : []);
  let paths: Node[] = [];
  for (let i = 0; i < frames.length; i++) {
    const next: Node[] = [];
    const candidates = fitGrid(frames[i], order, spots[i], seeds[i], typical);
    const options = candidates.flatMap(p => orientation(p, frames[i], order));
    // The adjacent faces establish canonical axes. Keep the raw pose
    // beside every grid fit. Require support in another nearby frame to
    // rule out a transient matching pair of strips during a turn.
    for (const { pose, confidence } of solved[i]) {
      const edge = 3 * pose.scale, size = Math.abs(Math.log(edge / typical));
      if (size > .65) continue;
      let offset = Infinity;
      for (let j = Math.max(0, i - 4); j < i; j++) {
        offset = Math.min(offset, Math.hypot(pose.x - spots[j].x, pose.y - spots[j].y) / edge);
      }
      if (offset > 1.1) continue;
      const stable = solved.slice(Math.max(0, i - 2), i + 3).some((others) =>
        others.some(({ pose: q }) => q !== pose && Math.hypot(pose.x - q.x, pose.y - q.y) < .75 * edge
          && Math.abs(Math.log(q.scale / pose.scale)) < .26 && angleLoss(pose, q) < .5));
      if (!stable) continue;
      // Rank on the local grid score scale with preference for the
      // active object's recent position and physical side length.
      const score = .9 * candidates[0].score + .65 * confidence - .48 * offset * offset - .4 * size;
      const [current] = orientation({ ...pose, score }, frames[i], order, true);
      if (!current.mass || current.centerScore < .34 * current.mass || !movingBorder(frames, i, current.pose, order)) continue;
      options.push(current);
    }
    for (const current of options) {
      const p = current.pose;
      let score = 0, previous: Node | undefined;
      for (const node of paths) {
        const before = node.pose;
        const d = ((p.x - before.x) ** 2 + (p.y - before.y) ** 2) / (p.scale ** 2);
        const value = node.score - angleLoss(current.pose, before) - .03 * d;
        if (!previous || value > score) { score = value; previous = node; }
      }
      next.push({ ...current, score: score + current.centerScore + .85 * p.score, previous });
    }
    paths = next.sort((a, b) => b.score - a.score).slice(0, 48);
    if (paths.length) observe?.(frames[i].time, frames[i].width, paths[0].pose);
    if (!(i & 3)) progress((i + 1) / frames.length);
  }
  const track: GridTrack[] = [];
  for (let node: Node | undefined = paths[0]; node; node = node.previous) {
    const { pose, centerScore, mass } = node;
    track.push({ pose, centerScore, mass, frame: frames[frames.length - 1 - track.length] });
  }
  return track.reverse();
}

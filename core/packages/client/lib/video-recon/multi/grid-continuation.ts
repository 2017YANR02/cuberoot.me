import { evidenceOf, fixedReadout, samplingCaps } from './evidence';
import type { PuzzleGeometry, Vec3 } from './geometry';
import type { GridFrame, locateGrid } from './grid-observation';
import { openTrack } from './grid-open-locate';
import { cameraSearch } from './grid-open-search';
import { openingModel } from './grid-open-votes';
import { sweepGrid } from './grid-sweep';
import { cross, normalize, type CameraPose } from './projection';

type Location = ReturnType<typeof locateGrid>;

function blend(a: CameraPose, b: CameraPose, t: number): CameraPose {
  const mix = (u: number, v: number) => u + t * (v - u);
  const vector = (u: Vec3, v: Vec3) => normalize([mix(u[0], v[0]), mix(u[1], v[1]), mix(u[2], v[2])]);
  const toward = vector(a.toward, b.toward);
  // A quick cube rotation can make the two interpolated up vectors nearly
  // opposite. Their cross product then has no direction and would poison
  // every projected sticker in the continuation. Keep the last valid camera
  // basis in that singular case, while still blending position and scale.
  const candidate = cross(vector(a.up, b.up), toward);
  const length = Math.hypot(candidate[0], candidate[1], candidate[2]);
  const right = length > 1e-4 ? normalize(candidate) : normalize(a.right);
  return {
    right, up: cross(toward, right), toward,
    x: mix(a.x, b.x), y: mix(a.y, b.y), scale: mix(a.scale, b.scale),
    perspective: mix(a.perspective, b.perspective),
  };
}

export interface GridCheckpoint {
  index: number;
  pose: CameraPose;
  state: Uint8Array;
}

/** Estimate the camera from an observed checkpoint, then discard the
 * preliminary layer decisions. The second pass scores intermediate turn
 * angles using the original image, with no setup or notation as input. */
export function continueGrid(
  puzzle: PuzzleGeometry, frames: GridFrame[], location: Location, checkpoint: GridCheckpoint,
  alternatives: CameraPose[], steady: boolean, progress: (value: number) => void, whiteWeight = steady ? 1 : .25,
) {
  const { index, pose, state } = checkpoint;
  const { typical, spots, seeds } = location;
  // The pose search visits pictures by index. Leave their timestamps
  // and lazy colour maps intact when traversing the film backwards.
  const reverse = frames.slice(0, index + 1).reverse();
  const regions = reverse.map((_, k) => seeds[index - k] ?? { ...spots[index - k], size: typical, confidence: 0 });
  const origin = { index: 0, pose, state, regions, typical: typical * (steady ? 1.06 : 1.01), weight: 1, agreement: 1 };
  const model = openingModel(puzzle);
  const camera = cameraSearch(reverse, model, origin, true, p => progress(.67 * p), {
    steady, regrip: !steady, whiteWeight, alternatives,
  });
  const raw = camera.path.map(p => p.pose).reverse();
  const poses = steady ? raw.map((p, i) => {
    const current = { ...p, scale: Math.max(p.scale, .97 * typical / 3) };
    return i && i < index ? blend(current, blend(raw[i - 1], raw[i + 1], .5), .25) : current;
  }) : raw;
  const sweep = sweepGrid(puzzle, frames, poses, state, p => progress(.67 + .33 * p));
  const caps = samplingCaps(puzzle);
  const points = sweep.path.map(({ index: i, state, action, next, gain }) => {
    const pose = poses[i];
    const read = fixedReadout(puzzle, caps, openTrack(frames[i], pose));
    const { agreement, coverage, mass } = evidenceOf(state, read);
    const shift = Math.hypot(pose.x - regions[index - i].x, pose.y - regions[index - i].y) / typical;
    return { index: i, pose, state, action, to: next?.index ?? i, gain, agreement, coverage, mass, shift };
  });
  return { points, poses, candidates: sweep.candidates + camera.candidates };
}
export type GridContinuation = ReturnType<typeof continueGrid>;
export type GridPoint = GridContinuation['points'][number];

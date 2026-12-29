import { camera, viewpoint } from './camera-fit';
import { applyTurn, type PuzzleGeometry, type Turn, type Vec3 } from './geometry';
import { percentile, proposeIntervals, steadyCamera, type Track } from './motion';
import { rotate, type CameraPose } from './projection';
import { sq1Yaw } from './sq1-grip';

function rotatedPose(pose: CameraPose, grip?: Turn) {
  if (!grip) return pose;
  const { axis, radians } = grip.spins[0];
  const turn = (v: Vec3) => rotate(v, axis, radians);
  return { ...pose, up: turn(pose.up), right: turn(pose.right), toward: turn(pose.toward) };
}

/** A solve can begin with the solver overturning the puzzle. The waist
 * cut then leans the other way and a solved colour state can be upside
 * down. A whole-object impulse and a stationary viewpoint let us try this
 * second chart. A visible x2 or z2 still has to win the image search. */
export function flippedSquare(puzzle: PuzzleGeometry, source: Track[], anchor: number) {
  const intervals = proposeIntervals(source, anchor);
  if (puzzle.id !== 'sq1' || intervals.length < 2) return;
  const first = intervals[0];
  if (source[first.peak].motion < .42 || first.to - first.from < 2 ||
    source[first.peak].motion < percentile(intervals.map(span => source[span.peak].motion), .5) * 1.25) return;
  const track = source.map(row => ({ ...row }));
  if (!steadyCamera(track)) return;
  const end = track[anchor].pose;
  // Project the same solved surface in each of the four valid slot charts.
  const choices = [undefined, ...puzzle.turns.filter(t => t.rotation)].map(grip => {
    const { yaw, pitch, roll } = viewpoint(rotatedPose(end, grip));
    return { grip, loss: (yaw - sq1Yaw(1)) ** 2 + (pitch - .5) ** 2 + roll ** 2 };
  }).sort((a, b) => a.loss - b.loss);
  if (choices[0].loss > 1.35) return;
  const { grip } = choices[0];
  for (let i = 0; i < track.length; i++) {
    const view = viewpoint(rotatedPose(track[i].pose, grip));
    // During the entire flip project the starting chart about the physical
    // X or Z axis. The ending chart takes over on its first stationary frame.
    if (i < first.to) view.yaw -= sq1Yaw(1);
    track[i].pose = camera(view);
    track[i].view = view;
  }
  const turns = puzzle.turns.map((t): Turn => {
    if (t.rotation && t.setupOnly) {
      const axis: Vec3 = t.token === 'x2' ? [1, 0, 0] : [0, 0, 1];
      return { ...t, setupOnly: false, spins: [{ ...t.spins[0], axis }] };
    }
    return t;
  });
  const projected = {
    ...puzzle, turns, solved: grip ? applyTurn(puzzle.solved, grip) : puzzle.solved,
  };
  return { track, intervals, projected, finalGrip: grip?.token };
}

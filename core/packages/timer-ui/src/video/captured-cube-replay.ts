import { axisAngle, slerp, preparedTransition, span, type DisplayPose, type DisplayPhase, type Quaternion, type V3 } from './cube-replay-motion';

export interface CapturedCubeReplay {
  moves: string[][];
  rows: { frame: number; pose: DisplayPose<number>; phases: DisplayPhase<number>[] }[];
  views: Record<string, Quaternion>;
}

type State = DisplayPose['state'];
type Transition = ReturnType<typeof preparedTransition<State>>;
type Anchor = { frame: number; pose: DisplayPose; transition?: Transition };
const linear = (time: number) => time;

// Filter only small, rapid changes in the measured whole-cube orientation.
function stableRotation(previous: Anchor | undefined, next: Quaternion, frame: number): Quaternion {
  if (!previous) return next;
  const dt = frame - previous.frame;
  if (dt <= 0 || dt > 150) return next;
  const from = previous.pose.rotation;
  const dot = Math.abs(from.reduce((value, part, i) => value + part * next[i], 0));
  const degrees = 2 * Math.acos(Math.min(1, dot)) * 180 / Math.PI;
  const follow = Math.min(1, Math.max(0, (degrees - 2) / 6));
  return slerp(from, next, 1 - (1 - follow) * Math.exp(-dt / 110));
}

function sampleAt(rows: Anchor[], frame: number) {
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (rows[mid].frame < frame) lo = mid + 1;
    else hi = mid;
  }
  const after = rows[lo], before = rows[lo - 1];
  if (!before || after?.frame === frame) return after?.pose;
  if (!after) return before.pose;
  return after.transition!.sample((frame - before.frame) / (after.frame - before.frame), linear);
}

function angularDistance(a: Quaternion, b: Quaternion) {
  const dot = Math.abs(a.reduce((sum, component, i) => sum + component * b[i], 0));
  return 2 * Math.acos(Math.min(1, dot)) * 180 / Math.PI;
}

// A flat cube can admit a different camera fit for one frame. Bridge that
// frame only when both neighboring measurements agree and no turn committed.
function confirmedRotation(rows: CapturedCubeReplay['rows'], index: number) {
  const current = rows[index], before = rows[index - 1], after = rows[index + 1];
  const rotation = current.pose.rotation;
  if (!before || !after || current.pose.state !== before.pose.state || current.pose.state !== after.pose.state
    || after.frame - before.frame > 110 || after.frame <= before.frame) return rotation;
  const left = before.pose.rotation, right = after.pose.rotation;
  const neighbors = angularDistance(left, right);
  if (Math.min(angularDistance(left, rotation), angularDistance(right, rotation)) < Math.max(8, neighbors * 2)) return rotation;
  return slerp(left, right, (current.frame - before.frame) / (after.frame - before.frame));
}

/** Expand state references and prepare legal turns once, outside the animation loop. */
export function capturedCubeSampler(replay: CapturedCubeReplay) {
  const states = replay.moves.map(moves => ({ moves }));
  const rows: Anchor[] = [];
  for (const [index, row] of replay.rows.entries()) {
    const previous = rows.at(-1);
    const pose = { ...row.pose, rotation: stableRotation(previous, confirmedRotation(replay.rows, index), row.frame), state: states[row.pose.state] };
    const phases = row.phases.map(phase => ({ ...phase, state: states[phase.state] }));
    rows.push({ frame: row.frame, pose, transition: previous && preparedTransition(previous.pose, pose, phases) });
  }
  return (frame: number) => sampleAt(rows, frame);
}

export interface MeasuredCubePose { rotation_vector: V3; axis: number; angles: V3 }

/** While native search is pending, draw only accepted measurements and the supplied starting state. */
export function measuredCubeSampler(scramble: string) {
  const state = { moves: scramble.replaceAll('’', "'").trim().split(/\s+/).filter(Boolean) };
  const rows: Anchor[] = [];
  return {
    append(timestamp: number, measured: MeasuredCubePose) {
      const frame = Math.round(timestamp * 1000);
      const previous = rows.at(-1);
      if (previous && frame <= previous.frame) return;
      const pose = { rotation: stableRotation(previous, axisAngle(measured.rotation_vector), frame), axis: measured.axis, angles: measured.angles, state };
      let transition: Transition | undefined;
      if (previous) {
        const from = previous.pose;
        const flat: V3 = [0, 0, 0];
        const phases: DisplayPhase<State>[] = from.axis === pose.axis
          ? [{ axis: pose.axis, start: from.angles, end: pose.angles, state }]
          : [{ axis: from.axis, start: from.angles, end: flat, state }, { axis: pose.axis, start: flat, end: pose.angles, state }];
        transition = preparedTransition(from, pose, phases.filter(phase => span(phase) > 1e-8));
      }
      rows.push({ frame, pose, transition });
    },
    sample: (frame: number) => sampleAt(rows, frame),
  };
}

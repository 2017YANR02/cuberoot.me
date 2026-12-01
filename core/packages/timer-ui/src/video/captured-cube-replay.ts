import { axisAngle, preparedTransition, span, type DisplayPose, type DisplayPhase, type Quaternion, type V3 } from './cube-replay-motion';

export interface CapturedCubeReplay {
  moves: string[][];
  rows: { frame: number; pose: DisplayPose<number>; phases: DisplayPhase<number>[] }[];
  views: Record<string, Quaternion>;
}

type State = DisplayPose['state'];
type Transition = ReturnType<typeof preparedTransition<State>>;
type Anchor = { frame: number; pose: DisplayPose; transition?: Transition };
const linear = (time: number) => time;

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

/** Expand state references and prepare legal turns once, outside the animation loop. */
export function capturedCubeSampler(replay: CapturedCubeReplay) {
  const states = replay.moves.map(moves => ({ moves }));
  const rows: Anchor[] = [];
  for (const row of replay.rows) {
    const pose = { ...row.pose, state: states[row.pose.state] };
    const previous = rows.at(-1);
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
      const pose = { rotation: axisAngle(measured.rotation_vector), axis: measured.axis, angles: measured.angles, state };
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

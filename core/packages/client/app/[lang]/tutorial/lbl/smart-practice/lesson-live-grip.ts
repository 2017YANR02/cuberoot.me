import {
  nearestCubeOrientation, quatAngleTo, quatInverse, quatMul, quatNormalize, type Quat,
} from '@cuberoot/shared/smart-cube/orientation';

type Sample = { quat: Quat; at: number };
type Axis = 'x' | 'y' | 'z';
type Turn = { quat: Quat; axis?: Axis };
type Hold = { turn: Turn; steadyFrom: Sample; steadySamples: number; deadline?: number };
export type GripTrackingUpdate = 'turn' | 'resumed';

const RAD = Math.PI / 180;
const RESUME_STABILITY = 8 * RAD;
const MAX_PACKET_GAP_MS = 350;
const HEADING_TOLERANCE = 12 * RAD;
const HEADING_RECOVERY_TOLERANCE = 30 * RAD;
const GRID_TOLERANCE = 24 * RAD;
const HOLD_TOLERANCE = 6 * RAD;
const MIN_AXIS_ALIGNMENT = 0.5;
const MIN_RECOVERY_AXIS_ALIGNMENT = 0.34;
const HOLD_MS = 140;
const FAST_HOLD_MS = 40;
const STEADY_ANGLE = 3 * RAD;
const APPROACH_GAP_MS = 100;

// Cyclic permutations preserve handedness and put the candidate axis on Y.
function inAxisFrame(q: Quat, axis: Axis): Quat {
  if (axis === 'x') return { w: q.w, x: q.z, y: q.x, z: q.y };
  if (axis === 'z') return { w: q.w, x: q.y, y: q.z, z: q.x };
  return q;
}

function axisQuarter({ w, x, y, z }: Quat): { quarter: number; aligned: boolean } | undefined {
  const alignment = 1 - 2 * (x * x + z * z);
  if (alignment < MIN_RECOVERY_AXIS_ALIGNMENT) return undefined;
  const twist = Math.atan2(2 * w * y, w * w - y * y);
  const quarter = Math.round(twist / (Math.PI / 2));
  const angle = quarter * Math.PI / 2;
  const error = Math.abs(twist - angle);
  if (!quarter || error > HEADING_RECOVERY_TOLERANCE) return undefined;
  // One transverse face can tilt away during the turn. Use the projected
  // bearing as corroboration when hand tilt biases the axial twist.
  const front = Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
  const frontError = Math.abs(Math.atan2(Math.sin(front - angle), Math.cos(front - angle)));
  if (frontError > HEADING_RECOVERY_TOLERANCE) return undefined;
  return {
    quarter: Math.abs(quarter) === 2 ? 2 : quarter,
    aligned: alignment >= MIN_AXIS_ALIGNMENT && Math.min(error, frontError) <= HEADING_TOLERANCE,
  };
}

function classifyTurn(delta: Quat, measuredDelta: Quat): Turn | undefined {
  // No candidate can be closer than 90° minus the recovery tolerance.
  if (Math.abs(delta.w) > Math.cos((Math.PI / 2 - HEADING_RECOVERY_TOLERANCE) / 2)) return undefined;
  let turn: Turn | undefined;
  for (const axis of ['x', 'y', 'z'] as const) {
    const nominal = axisQuarter(inAxisFrame(delta, axis));
    if (!nominal) continue;
    const measured = axisQuarter(inAxisFrame(measuredDelta, axis));
    if (nominal.quarter !== measured?.quarter || !(nominal.aligned || measured.aligned)) continue;
    if (turn) return undefined; // Two plausible axes: wait for the gesture to resolve.
    const halfAngle = nominal.quarter * Math.PI / 4;
    turn = { axis, quat: { w: Math.cos(halfAngle), x: 0, y: 0, z: 0, [axis]: Math.sin(halfAngle) } };
  }
  if (turn) return turn;
  // A sparse stream may skip an intermediate grip in a compound rotation.
  // Never let the looser grid tolerance promote a partial single-axis turn.
  const nearest = nearestCubeOrientation(delta);
  if (nearest.angleRad > GRID_TOLERANCE) return undefined;
  const { x, y, z } = nearest.quat;
  return [x, y, z].filter(value => Math.abs(value) > 1e-4).length > 1 ? { quat: nearest.quat } : undefined;
}

function headingChange(from: Quat, to: Quat, axis?: Axis): number {
  if (!axis) return quatAngleTo(from, to);
  const diff = quatMul(to, quatInverse(from));
  return 2 * Math.atan2(Math.abs(diff[axis]), Math.abs(diff.w));
}

// A movement-triggered stream can go silent on the very first packet at
// the endpoint. Two recent approach samples distinguish that from a spike.
function reachedOnApproach(before: Sample | undefined, last: Sample | undefined, sample: Sample, target: Quat): boolean {
  if (!before || !last || last.at - before.at > APPROACH_GAP_MS || sample.at - last.at > APPROACH_GAP_MS) return false;
  const lastError = quatAngleTo(last.quat, target);
  return quatAngleTo(sample.quat, target) <= STEADY_ANGLE
    && lastError >= HEADING_TOLERANCE && lastError <= HEADING_RECOVERY_TOLERANCE
    && quatAngleTo(before.quat, target) >= lastError + HEADING_TOLERANCE
    && quatAngleTo(before.quat, last.quat) <= Math.PI / 4;
}

/** Compose confirmed quarter/half turns onto the last reliable grip for AlgPlayer. */
export class LessonLiveGrip {
  readonly orientation: { current: Quat | null } = { current: null };
  private latest?: Sample;
  private previous?: Sample;
  private measuredGrip?: Quat;
  private hold?: Hold;
  private interrupted = false;
  private resumedPose?: Quat;

  reset(sample?: Sample) {
    this.orientation.current = sample?.quat ?? null;
    this.interrupted = false;
    this.latest = sample;
    this.previous = undefined;
    this.measuredGrip = sample?.quat;
    this.hold = undefined;
    this.resumedPose = undefined;
  }

  interrupt() {
    this.interrupted = Boolean(this.orientation.current);
    this.latest = undefined;
    this.previous = undefined;
    this.hold = undefined;
    this.resumedPose = undefined;
  }

  observe(sample: Sample): GripTrackingUpdate | undefined {
    const settled = this.orientation.current;
    if (!settled || !this.measuredGrip) return undefined;
    const last = this.latest;
    const before = this.previous;
    this.previous = last;
    this.latest = sample;
    const gap = last ? sample.at - last.at : Infinity;
    if (this.interrupted) {
      if (!last || gap > MAX_PACKET_GAP_MS || quatAngleTo(last.quat, sample.quat) > RESUME_STABILITY) return undefined;
      this.interrupted = false;
      this.resumedPose = sample.quat;
      return 'resumed';
    }
    if (this.resumedPose) {
      // A pose reached while disconnected cannot establish a new front by itself.
      if (quatAngleTo(settled, sample.quat) > HEADING_TOLERANCE
        && quatAngleTo(this.resumedPose, sample.quat) < Math.PI / 2 - HEADING_TOLERANCE) return undefined;
      this.resumedPose = undefined;
    }

    // Both poses share the calibration frame. Advance the displayed pose by an
    // exact turn so a partial inspection or an imprecise endpoint cannot shift the grid.
    const delta = quatNormalize(quatMul(sample.quat, quatInverse(settled)));
    const measuredDelta = quatNormalize(quatMul(sample.quat, quatInverse(this.measuredGrip)));
    const turn = classifyTurn(delta, measuredDelta);
    if (!turn) {
      this.hold = undefined;
      return undefined;
    }
    const hold = this.hold;
    if (!hold || !last || gap > MAX_PACKET_GAP_MS || quatAngleTo(turn.quat, hold.turn.quat) > HOLD_TOLERANCE) {
      this.hold = { turn, steadyFrom: sample, steadySamples: 1 };
      if (reachedOnApproach(before, last, sample, quatMul(turn.quat, settled))) this.hold.deadline = sample.at + HOLD_MS;
    } else if (headingChange(hold.steadyFrom.quat, sample.quat, turn.axis) <= STEADY_ANGLE) {
      hold.steadySamples++;
      hold.deadline ??= hold.steadyFrom.at + HOLD_MS;
      if (hold.steadySamples >= 3 && sample.at - hold.steadyFrom.at >= FAST_HOLD_MS) hold.deadline = sample.at;
    } else {
      // A short burst can end just as the cube reaches the target. Restart
      // the wait on movement and cancel it entirely if passing beyond it.
      const target = quatMul(turn.quat, settled);
      const approaching = headingChange(target, sample.quat, turn.axis) < headingChange(target, last.quat, turn.axis);
      hold.deadline = approaching ? last.at + HOLD_MS : undefined;
      hold.steadyFrom = sample;
      hold.steadySamples = 1;
    }
    return this.settle(sample.at);
  }

  deadline(): number | undefined {
    return this.hold?.deadline;
  }

  settle(at: number): GripTrackingUpdate | undefined {
    const { hold, latest } = this;
    const settled = this.orientation.current;
    const deadline = this.deadline();
    if (!hold || !latest || !settled || deadline === undefined || at < deadline) return undefined;
    this.hold = undefined;
    if (at - latest.at > MAX_PACKET_GAP_MS) return undefined;
    this.orientation.current = quatNormalize(quatMul(hold.turn.quat, settled));
    this.measuredGrip = latest.quat;
    return 'turn';
  }
}

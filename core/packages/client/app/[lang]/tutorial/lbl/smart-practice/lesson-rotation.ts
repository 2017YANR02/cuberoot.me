import {
  applyOrientation, calibrate, mirrorForBrand, quatAngleTo, quatInverse, quatLength, quatMul, QUAT_IDENTITY, sensorBasisForBrand, type Quat,
} from '@cuberoot/shared/smart-cube/orientation';
import { initialPoseRotation, notationQuaternion } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { PRACTICE_GRIP } from './lesson-guide';
import { LessonLiveGrip, type GripTrackingUpdate } from './lesson-live-grip';

type RotationStep = { pose: string; rotation: string };
type Sample = { quat: Quat; at: number };

/** Opt-in, 30-second capture for replaying hardware reports from the local dev server's browser log. */
function startLocalGripTrace(reference: Sample, start: number) {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined'
    || window.location.hostname !== '127.0.0.1' || new URLSearchParams(window.location.search).get('gripTrace') !== '1') return;
  const frames: [number, string | undefined, Quat, Quat | null][] = [];
  const flush = () => {
    if (frames.length) console.info('[LBL grip trace]', JSON.stringify(frames.splice(0)));
  };
  console.info('[LBL grip reference]', JSON.stringify(reference.quat));
  const timer = window.setTimeout(flush, 30000);
  return {
    record(time: number, brand: string | undefined, raw: Quat, settled: Quat | null) {
      if (time - start >= 30000) return;
      frames.push([Math.round(time - start), brand, raw, settled]);
      if (frames.length === 40) flush();
    },
    stop() { window.clearTimeout(timer); flush(); },
  };
}

const CALIBRATION_SAMPLE_MAX_AGE_MS = 1500;
const SAME_GRIP_ANGLE = 1e-4;
// Stay clear of the 45° boundary between adjacent cube grips.
const GRIP_CORRECTION_ANGLE = 55 * Math.PI / 180;
const GRIP_CORRECTION_HOLD_MS = 200;
const START_GRIP = notationQuaternion(PRACTICE_GRIP);
const uprightGrips = ['', 'y', 'y2', "y'"].map(turn => {
  const notation = `${PRACTICE_GRIP} ${turn}`.trim();
  return { notation, quat: notationQuaternion(notation) };
});

/** Keeps BLE samples off the render path. A settled target is reported once per step. */
export class LessonRotationTracker {
  private readonly grip = new LessonLiveGrip();
  readonly liveOrientation = this.grip.orientation;
  private latest?: Sample;
  private gripUpdate?: GripTrackingUpdate;
  private reference?: Quat;
  private gripCandidate?: { pose: string; rotation: string; since: number };
  private readonly listeners = new Set<() => void>();
  private localTrace?: ReturnType<typeof startLocalGripTrace>;

  getGrip = () => this.liveOrientation.current;
  subscribeGrip = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private notifyGrip() {
    for (const listener of this.listeners) listener();
  }

  calibrateGrip(at: number): boolean {
    const sample = this.latest;
    if (!sample || at - sample.at > CALIBRATION_SAMPLE_MAX_AGE_MS) return false;
    this.setReference(sample);
    this.localTrace = startLocalGripTrace(sample, at);
    return true;
  }

  reset() {
    this.latest = undefined;
    this.setReference(undefined);
  }

  private setReference(sample?: Sample) {
    this.localTrace?.stop();
    this.localTrace = undefined;
    this.reference = sample ? calibrate(sample.quat) : undefined;
    this.grip.reset(sample && { quat: START_GRIP, at: sample.at });
    this.gripCandidate = undefined;
    this.gripUpdate = undefined;
    this.notifyGrip();
  }

  interrupt() {
    this.localTrace?.stop();
    this.localTrace = undefined;
    this.latest = undefined;
    this.gripUpdate = undefined;
    this.gripCandidate = undefined;
    this.grip.interrupt();
  }

  takeGripUpdate(): GripTrackingUpdate | undefined {
    const update = this.gripUpdate;
    this.gripUpdate = undefined;
    return update;
  }

  uprightGrip(): string | undefined {
    const current = this.liveOrientation.current;
    return current ? uprightGrips.find(grip => quatAngleTo(grip.quat, current) < SAME_GRIP_ANGLE)?.notation : undefined;
  }

  private acceptGripUpdate(update: GripTrackingUpdate | undefined, step?: RotationStep): boolean {
    if (!update) return false;
    this.gripUpdate = update;
    if (update !== 'turn') return false;
    this.notifyGrip();
    return matchesLessonRotation(this.getGrip(), step);
  }

  private rotationToGrip(pose: string): string | undefined {
    const current = this.liveOrientation.current;
    if (!this.reference || !current) return undefined;
    // Whole-cube notation applies in the viewer's frame, before the current pose.
    const correction = quatMul(notationQuaternion(pose), quatInverse(current));
    if (quatAngleTo(correction, QUAT_IDENTITY) < GRIP_CORRECTION_ANGLE) return undefined;
    return initialPoseRotation([{ tMs: 0, q: correction, frame: 'scramble' }]) || undefined;
  }

  gripCorrection(pose: string | undefined, at: number): string | undefined {
    const sample = this.latest;
    const rotation = pose && sample && at - sample.at <= CALIBRATION_SAMPLE_MAX_AGE_MS ? this.rotationToGrip(pose) : undefined;
    if (!pose || !rotation) {
      this.gripCandidate = undefined;
      return undefined;
    }
    const candidate = this.gripCandidate;
    if (candidate?.pose !== pose || candidate.rotation !== rotation) {
      this.gripCandidate = { pose, rotation, since: at };
      return undefined;
    }
    return at - candidate.since >= GRIP_CORRECTION_HOLD_MS ? rotation : undefined;
  }

  observe(quat: Quat, at: number, step: RotationStep | undefined, brand: string | undefined): boolean {
    const norm = quatLength(quat);
    if (!Number.isFinite(norm) || norm < 0.5 || norm > 1.5) return false;
    this.latest = { quat, at };
    if (!this.reference) {
      this.setReference(this.latest);
      return false;
    }
    const relative = applyOrientation(quat, this.reference, { basis: sensorBasisForBrand(brand), mirror: mirrorForBrand(brand) });
    const measured = quatMul(START_GRIP, relative);
    const confirmed = this.acceptGripUpdate(this.grip.observe({ quat: measured, at }), step);
    this.localTrace?.record(at, brand, quat, this.getGrip());
    return confirmed;
  }

  confirmationAt(): number | undefined { return this.grip.deadline(); }

  confirm(step: RotationStep | undefined, at: number): boolean {
    return this.acceptGripUpdate(this.grip.settle(at), step);
  }
}

/** A step can become active after the user has already reached its target grip. */
export function matchesLessonRotation(grip: Quat | null, step?: RotationStep): boolean {
  return Boolean(grip && step?.rotation && quatAngleTo(grip, notationQuaternion(step.pose)) < SAME_GRIP_ANGLE);
}

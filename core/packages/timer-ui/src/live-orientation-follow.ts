import { ORIENTATION_TAU_MS, slerpTowards, type Quat } from '@cuberoot/shared/smart-cube/orientation';

/** Cascade two short spherical filters so each incoming packet changes the
 * displayed velocity gradually. Explicit time constants keep the single-stage
 * response used for slice turns, calibration and remote playback. */
export class LiveOrientationFollow {
  private intermediate: Quat | null = null;
  private displayed: Quat | null = null;

  update(target: Quat, dtMs: number, tauMs?: number): Quat {
    if (!this.displayed || !this.intermediate || tauMs !== undefined) {
      this.displayed = this.displayed ? slerpTowards(this.displayed, target, dtMs, tauMs) : target;
      this.intermediate = this.displayed;
    } else {
      const stageMs = ORIENTATION_TAU_MS * 0.65;
      this.intermediate = slerpTowards(this.intermediate, target, dtMs, stageMs);
      this.displayed = slerpTowards(this.displayed, this.intermediate, dtMs, stageMs);
    }
    return this.displayed;
  }
}

import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from 'three';

export const STEP_METRES = Math.PI / 4.63;
const idleSpeed = .05;

// One phase for weight transfer, shoe contacts, arm swing and the eye.
// Distance is the horizontal displacement *after* collision resolution.
// Long strides at running speeds avoid multiplying the head frequency by
// both the sprint key and the speed control.
export class WalkGait {
  private time?: number;
  private previousSteps = .72;
  private grounded = true;
  private intensity = 0;
  private stepOffset = 0;
  private running = 0;
  private position = new Vector3();
  private orientation = new Quaternion();
  distance = 0;
  contact = false;
  phase = (this.previousSteps + .5) * Math.PI;
  swing = 0;
  lateral = 0;
  rise = 0;
  roll = 0;
  pitch = 0;

  // Called only for accepted ground movement. Orbit, respawns, falls
  // and water transitions must never be treated as single stair treads.
  stepHeight(delta: number) {
    const height = Math.abs(delta);
    if (height >= .025 && height <= .25) {
      this.stepOffset = MathUtils.clamp(this.stepOffset - delta, -.22, .15);
    }
  }

  advance(time: number, travelled: number, grounded: boolean, steady: boolean) {
    const elapsed = this.time === undefined ? 1/60 : (time-this.time)/1000;
    const dt = Number.isFinite(time) ? MathUtils.clamp(elapsed, 0, .1) : 0;
    if (dt) this.time = time;
    // A real change of level remains gradual even with cosmetic bob disabled.
    if (this.stepOffset) {
      this.stepOffset = grounded ? MathUtils.damp(this.stepOffset, 0, 12, dt) : 0;
      if (Math.abs(this.stepOffset) < .0005) this.stepOffset = 0;
    }
    // Ignore residual sliding against walls below the same threshold as
    // the body movement. It must not accumulate a footfall while standing.
    this.distance = grounded && dt > 0 && travelled > idleSpeed*dt && travelled < 1.6 ? travelled : 0;
    const speed = this.distance ? this.distance/dt : 0;
    const run = MathUtils.smoothstep(speed, 2.3, 5.8);
    if (grounded && !this.grounded) {
      // The landing already has its own sound. Plant the next foot now so
      // a near-complete pre-jump step cannot sound again a frame later.
      this.previousSteps = Math.floor(this.previousSteps) + 1;
      this.swing = 0;
    }
    this.grounded = grounded;
    const steps = this.previousSteps + Math.min(this.distance / STEP_METRES, dt*(2.1 + 1.15*run));
    this.contact = Math.floor(steps) !== Math.floor(this.previousSteps);
    this.previousSteps = steps;
    const phase = steps * Math.PI;
    this.phase = phase + Math.PI/2;
    const target = MathUtils.smoothstep(speed, idleSpeed, 1.35);
    const ease = target ? 14 : 18;
    this.swing = MathUtils.damp(this.swing, target, ease, dt);
    this.running = MathUtils.damp(this.running, run, 9, dt);
    const active = grounded && !steady;
    this.intensity = active ? MathUtils.damp(this.intensity, target, ease, dt) : 0;
    // Snapping small increments during acceleration would suppress slow
    // movement on high-refresh displays, where each increment is smaller.
    if (!target) {
      if (this.intensity < .002) this.intensity = 0;
      if (this.swing < .002) this.swing = 0;
    }
    // The head is lowest just after heel strike and highest over the
    // supporting foot. The pelvis shifts once per pair of steps, while
    // the eyes partially compensate for the pitch impulse at contact.
    const side = Math.sin(phase-.18);
    const strut = Math.cos(2*phase-.30);
    const gain = this.intensity;
    this.lateral = gain * side * (.023 - .006*this.running);
    this.rise = -gain * strut * (.019 + .013*this.running);
    this.roll = -gain * side * (.0046 + .002*this.running);
    this.pitch = gain * Math.sin(2*phase-.57) * (.0028 + .0014*this.running);
  }

  // Preserve the step phase without counting time away as a long frame.
  suspend() { this.time = undefined; this.stepOffset = 0; }

  get settling() { return !!this.stepOffset || this.distance === 0 && (this.intensity > 0 || this.swing > 0); }

  // Keep the checked eye, orbit target and save location invariant. Even a
  // failed draw may not leak a roll into the next movement or photo.
  render(camera: PerspectiveCamera, draw: () => void) {
    if (!this.intensity && !this.stepOffset) { draw(); return; }
    this.position.copy(camera.position);
    this.orientation.copy(camera.quaternion);
    try {
      camera.translateX(this.lateral);
      camera.position.y += this.rise + this.stepOffset;
      camera.rotateX(this.pitch);
      camera.rotateZ(this.roll);
      camera.updateMatrixWorld();
      draw();
    } finally {
      camera.position.copy(this.position);
      camera.quaternion.copy(this.orientation);
      camera.updateMatrixWorld();
    }
  }
}

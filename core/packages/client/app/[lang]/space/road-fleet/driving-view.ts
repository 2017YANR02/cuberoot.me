import { MathUtils } from 'three';

// The centre of the wheelbase travels at an angle to the rear axle.
// Ease that contribution out at walking speed so turning the steering
// wheel at a stop cannot swing a wall-constrained camera.
export function chaseHeading(yaw: number, speed: number, steer: number, steady: boolean) {
  return steady ? yaw : yaw + Math.atan(.5 * Math.tan(steer)) * MathUtils.smoothstep(Math.abs(speed), .15, 2);
}

// Keep the last rolling direction through braking, P and barrier contact.
// Use actual motion, never the pedal (opposite throttle brakes first).
export function backingView(previous: boolean, speed: number) {
  return Math.abs(speed) > .08 ? speed < 0 : previous;
}

// Aim slightly right to bring the interior mirror into the driver's view.
// The U9's left seat puts its mirror farther off-axis than the central 6R seat.
export function mirrorGlance(tractor: boolean, aspect: number, look: number) {
  // Yield to a manual head turn before the existing side-window stops.
  const aim = (tractor ? .41 : .79) * (1 - .55 * MathUtils.smoothstep(aspect, .55, 1.65));
  return aim * (1 - MathUtils.smoothstep(Math.abs(look), 0, 1.9));
}

// Drivetrain direction remains immediate for the mirrors. The eye follows
// a critically damped step, retaining velocity when a manoeuvre is aborted.
export class ReverseLook {
  amount = 0;
  private velocity = 0;
  private target = 0;
  get moving() { return this.amount !== this.target; }
  reset(amount = 0) { this.velocity = 0; this.amount = this.target = amount; }
  advance(backing: boolean, steady: boolean, exterior: boolean, dt: number, restricted = false) {
    this.target = steady ? 0 : restricted ? (backing ? .72 : .28) : Number(backing);
    if (!this.moving && !this.velocity) return this.amount;
    const h = MathUtils.clamp(dt, 0, .05);
    const omega = exterior ? 4 : 12;
    const error = this.amount - this.target;
    const decay = Math.exp(-omega * h);
    const drift = (this.velocity + omega * error) * h;
    this.amount = MathUtils.clamp(this.target + (error + drift) * decay, 0, 1);
    this.velocity = (this.velocity - omega * drift) * decay;
    if (Math.abs(this.amount - this.target) < .0005 && Math.abs(this.velocity) < .003) {
      this.amount = this.target;
      this.velocity = 0;
    }
    return this.amount;
  }
}

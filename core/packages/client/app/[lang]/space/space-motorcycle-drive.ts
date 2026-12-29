/** Local dimensions in metres. Geometry, swept collision and steering use one datum. */
export const motorcycleSize = { width: 1.04, length: 2.18, wheelbase: 1.418, radius: .313 } as const;
const { wheelbase, radius } = motorcycleSize;
const ratios = [14.46, 10.46, 8.21, 6.86, 5.84, 5.05];
const wheelRPM = 60 / (2 * Math.PI * radius);
const idle = 1250;
const gravity = 9.81;
const pushSpeed = .85;
const maxBank = .625;
const fullLock = .62;
const lateralShare = .75;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const approach = (x: number, target: number, rate: number, dt: number) =>
  x + (target - x) * (1 - Math.exp(-rate * dt));
// Estimated street tyre grip. Limit lateral load, then share the remaining
// friction circle with torque and braking. Grade and air resistance act separately.
const grip = (wet: number, slope: number) => (.96 - .4 * clamp(wet, 0, 1)) * gravity * Math.cos(slope);
const steeringLimit = (speed: number, traction: number) =>
  Math.min(fullLock, Math.atan2(lateralShare * traction * wheelbase, speed ** 2));
const longitudinal = (traction: number, lateral: number) =>
  Math.sqrt(Math.max(0, traction ** 2 - Math.min(lateralShare * traction, Math.abs(lateral)) ** 2));

type Motion = {
  speed: number; target: number; brake: boolean; pedal: number;
  slope: number; wet: number; dt: number;
};
type TourRoad = { length: number; sample(at: number, kind: 'motorcycle', shift: number): { yaw: number } };
// Anchor samples to the road so the peak of a short bend cannot move in
// and out of the braking plan as the bike advances. Only read new sections.
const interval = .25;
const profiles = new WeakMap<TourRoad, Float32Array>();

/**
 * Automatic street twin. SI units through the entire drivetrain, including
 * the coast and stop states. Reverse is pushing the bike in neutral.
 */
export class MotorcycleDrive {
  gear = 0;
  rpm = idle;
  bank = 0;
  dive = 0;
  load = 0;
  private shift = 0;
  private lastSpeed = 0;
  /** Signed m/s after contact resolution, including neutral pushback. */
  get speed() { return this.lastSpeed; }

  reset() {
    this.gear = this.bank = this.dive = this.shift = this.lastSpeed = this.load = 0;
    this.rpm = idle;
  }

  /** Follow the selected speed without accelerating through a gear cut. */
  accelerate(speed: number, target: number, brake: boolean, pedal: number, slope: number, dt: number,
             traction = grip(0, slope)) {
    if (brake) target = 0;
    if (speed === target) return speed;
    if (target < 0 || speed < 0) {
      return speed + clamp(target - speed, -dt * 1.25, dt * 2.4);
    }
    const effort = pedal > 0 ? Math.max(.2, pedal) : 1;
    const ratio = ratios[Math.max(0, this.gear - 1)] / ratios[0];
    const rolling = .2 + .00125 * speed * speed + gravity * Math.sin(slope);
    if (target > speed) {
      const torque = .84 + .16 * Math.sin(Math.PI * clamp((this.rpm - idle) / 5800, 0, 1));
      const drive = Math.min(traction, (2.2 + 4.15 * ratio) * torque * effort);
      // A gear cut can finish partway through a slow frame.
      return clamp(speed + (drive - rolling) * Math.max(0, dt - this.shift), speed, target);
    }
    // Retain some engine braking on steep descents. Both brakes and coast
    // act for the entire frame, including during gear changes.
    // The speed governor must still reach a lower limit on a downhill
    // bridge approach. Ask the brakes to counter the pull of the slope.
    const drag = brake ? 2.8 + 5.65 * effort : target > 0 ? 2.8 - Math.min(0, rolling) : .84 + .31 * ratio;
    return Math.max(target, speed - Math.max(.5, Math.min(traction, drag) + rolling) * dt);
  }

  /** Bound lateral acceleration even if the bars were at full lock at launch. */
  steer(angle: number, side: number, gain: number, speed: number, dt: number, traction = grip(0, 0)) {
    const lock = steeringLimit(speed, traction);
    const requested = clamp(.555 * gain * side / (1 + .051 * speed ** 2), -lock, lock);
    return clamp(approach(angle, requested, 10.4, dt), -lock, lock);
  }

  step({ speed, target, brake, pedal, slope, wet, dt, angle, side, gain }:
       Motion & { angle: number; side: number; gain: number }) {
    // Bound the lateral load over the frame. The bars can turn furthest
    // at the slower end, while the faster end needs the most tyre force.
    const traction = grip(wet, slope);
    const straight = this.accelerate(speed, target, brake, pedal, slope, dt, traction);
    const low = Math.min(Math.abs(speed), Math.abs(straight));
    const high = Math.max(Math.abs(speed), Math.abs(straight));
    const lock = Math.max(Math.abs(angle), Math.abs(this.steer(angle, side, gain, low, dt, traction)));
    const available = longitudinal(traction, high ** 2 * Math.tan(lock) / wheelbase);
    const next = this.accelerate(speed, target, brake, pedal, slope, dt, available);
    // Simpson's rule keeps key-down and release arcs stable at low FPS.
    const mean = (speed + next) / 2;
    const middle = this.steer(angle, side, gain, mean, dt / 2, traction);
    const steer = this.steer(angle, side, gain, next, dt, traction);
    const tangent = (Math.tan(angle) + 4 * Math.tan(middle) + Math.tan(steer)) / 6;
    const limit = Math.tan(steeringLimit(mean, traction));
    const distance = dt * mean;
    return { speed: next, steer, distance, yaw: distance * clamp(tangent, -limit, limit) / wheelbase };
  }

  tour({ speed, target, brake, pedal, slope, wet, dt, road, at }:
       Motion & { road: TourRoad; at: number }) {
    const traction = grip(wet, slope);
    let profile = profiles.get(road);
    if (!profile) {
      profile = new Float32Array(Math.ceil(road.length / interval)).fill(-1);
      profiles.set(road, profile);
    }
    // Plan for 2 m/s² deceleration to the next bend or the end. Sample in
    // short arcs so an S bend cannot hide behind a small net yaw change.
    let limitSquared = Math.min(target ** 2, 4 * Math.max(0, road.length - at));
    const horizon = Math.min(road.length, at + speed ** 2 / 4 + 2.4 + speed * dt);
    let curvature = 0;
    for (let i = Math.floor(at / interval); i * interval < horizon; ++i) {
      const start = i * interval;
      if (profile[i] < 0) {
        const end = Math.min(road.length, start + interval);
        const delta = road.sample(end, 'motorcycle', 0).yaw - road.sample(start, 'motorcycle', 0).yaw;
        profile[i] = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) / (end - start);
      }
      const bend = profile[i], ahead = start - at;
      // Keep margin for curvature changes between samples and a slow frame.
      if (bend > 0) limitSquared = Math.min(limitSquared,
        .65 * traction / bend + 4 * Math.max(0, ahead - 1.2 - speed * dt));
      if (ahead <= speed * dt) curvature = Math.max(curvature, bend);
    }
    const limit = Math.sqrt(limitSquared);
    const available = longitudinal(traction, speed ** 2 * curvature);
    const next = this.accelerate(speed, limit, brake, pedal, slope, dt, available);
    return { speed: next, distance: dt * (speed + next) / 2, braking: brake || target > 0 && next < speed };
  }

  // Use the arc already travelled to recover the front-wheel angle.
  routeSteer(distance: number, yaw: number) {
    return distance > 0 ? clamp(Math.atan2(wheelbase * yaw, distance), -fullLock, fullLock) : 0;
  }

  // Called with the actual speed *after* collisions, for free riding and tours.
  update(speed: number, steering: number, throttle: boolean, brake: boolean, dt: number) {
    this.shift = Math.max(0, this.shift - dt);
    const shaft = Math.max(0, speed) * wheelRPM;
    const previous = this.gear;
    if (speed < .08) this.gear = 0;
    else if (!this.gear) this.gear = 1;
    else if (!this.shift) {
      const rpm = shaft * ratios[this.gear - 1];
      if (rpm > 4900 && this.gear < ratios.length) ++this.gear;
      else if (rpm < 2450 && this.gear > 1) --this.gear;
    }
    if (!this.gear) this.shift = 0;
    else if (previous && previous !== this.gear) this.shift = .105;
    const acceleration = dt > 0 ? (speed - this.lastSpeed) / dt : 0;
    this.lastSpeed = speed;
    const drive = this.gear && throttle && !brake && !this.shift;
    this.load = approach(this.load, drive ? .42 + .58 * clamp(acceleration / 4, 0, 1) : 0, 15, dt);
    const clutch = idle + 920 * this.load;
    const revs = Math.max(clutch, shaft * (ratios[this.gear - 1] ?? 0));
    this.rpm = approach(this.rpm, Math.min(revs, 9000), 19, dt);
    // Keep the bike upright at pushing speed. Limit the damped result too
    // so a collision cannot leave the stationary rider leaning into a turn.
    if (speed <= pushSpeed) this.bank = 0;
    else {
      const lateral = speed ** 2 * Math.tan(steering) / wheelbase;
      const balance = Math.min(1, (speed - pushSpeed) / (3 - pushSpeed));
      const lean = balance * clamp(Math.atan2(lateral, gravity), -maxBank, maxBank);
      this.bank = clamp(approach(this.bank, lean, 7.6, dt), -maxBank * balance, maxBank * balance);
    }
    this.dive = approach(this.dive, clamp(-acceleration / gravity, -.48, .82), 11, dt);
  }
}

import { specs, type FleetModel } from './kit';
import { steeringCurvature } from './wheel-roll';

type DriveInput = {
  /** Signed demand and steering in [-1, 1], service brake in [0, 1]. */
  throttle: number; steering: number; brake: number;
  /** Optional route request in radians at the front axle, before the speed limit. */
  steeringAngle?: number;
  /** Uphill radians, road wetness in [0, 1], speed governor in m/s. */
  slope: number; wet: number; limit: number;
};

const g = 9.81, halfDensity = 1.225 / 2, radPerRpm = Math.PI / 30;
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const damp = (x: number, target: number, rate: number, dt: number) =>
  x + (target - x) * -Math.expm1(-rate * dt);

// BYD's Abu Dhabi U9 Xtreme release: 4 x 555 kW, 30,000 rpm, 1,217 PS/t.
// The reducer matches the animated shafts. Infer effective road drag at the
// measured one-way peak, so reaching it still takes power, time and distance.
const evMass = 2480 + 75;
// Published peak recovery exceeds 700 kW. Allow a conservative 700 kW at
// the battery, fading out near rest. No second braking force is added.
const maxRecovery = 700_000;
export const rearBallastKg = 900;
const evTop = 503.17 / 3.6;
const evShaft = 8.16 / specs.u9x.axles[0].radius;
const evPower = 4 * 555_000 * .95;
const evRolling = .013, evDownforce = .48;
// Estimate a voltage-limited power taper near redline. This gives an
// effective CdA of about 1 m² and fits the record's 7 km straight.
const evAtRedline = evPower * .82;
const evDrag = (evAtRedline / evTop - evRolling * evMass * g) / (halfDensity * evTop ** 2)
  - evRolling * evDownforce;
// Estimated 10,500 rpm base speed separates the torque and power regions.
const evForce = evPower * evShaft / (10_500 * radPerRpm);
function motorForce(speed: number) {
  const taper = clamp((speed / evTop - .95) / .05, 0, 1);
  const power = evPower + taper * (evAtRedline - evPower);
  return Math.min(evForce, power / Math.max(.01, speed));
}

// Deere JD1448, 6R 185, AutoPowr 50 km/h. Estimate fuel and operator mass,
// rotational inertia, tyre grip, steering and suspension for road driving.
const dieselTop = 50 / 3.6, idle = 850;
const dieselPower = 172_000 * .86;
const cruiseRpm = (speed: number) => clamp(1630 * speed / dieselTop, idle, 1900);
function autoPowrForce(rpm: number, speed: number) {
  // Ramp in transport IPM. Peak torque is specified at 1,600 rpm, peak
  // power at 1,900. The hydro-mechanical launch range limits drawbar pull.
  const boost = clamp((speed * 3.6 - 15) / 5, 0, 1);
  const torque = (866 + 75 * boost) * (1 - .35 * clamp((1600 - rpm) / (1600 - idle), 0, 1));
  const watts = Math.min(torque * rpm * radPerRpm, 150_000 + 22_000 * boost);
  // Estimate the low-ratio tractive limit from the 6R 185 DLG 2208-0035
  // drawbar point (98 kW at 7.3 km/h, 1413 rpm). The rig was ballasted.
  return Math.min(55_500 * torque / 866, .86 * watts / Math.max(.01, speed));
}

// On the stand the pedal sets a fraction of available torque. The gauges
// show wheel power relative to rated output, just as they do on the road.
export function benchPower(model: FleetModel, speed: number, rpm: number, pedal: number) {
  if (pedal <= 0) return 0;
  const ev = model === 'u9x';
  const force = ev ? motorForce(speed) : autoPowrForce(rpm, speed);
  return pedal * force * speed / (ev ? evPower : dieselPower);
}

/** Signed longitudinal motion in metres, positive steering and yaw to the left.
 * The caller owns the world pose and clips travel at a barrier. */
export class FleetDrive {
  /** Fraction of available contact force used, for tyre noise and instruments. */
  gripUse = 0;
  sideUse = 0;
  private speed = 0;
  private steer = 0;
  private effort = 0;
  private pedalInput = 0;
  private hold = 0;
  private revs = 0;
  private shaft = 0;
  private output = 0;
  private lean = 0;
  private trim = 0;

  constructor(readonly model: FleetModel, readonly rearWeight = false) { this.reset(); }

  get rpm() { return this.revs; }
  get phase() { return this.shaft; }
  get power() { return this.output; }
  get pedal() { return this.pedalInput; }
  get roll() { return this.lean; }
  get pitch() { return this.trim; }
  // HCS isolates the tractor cab within a short damper stroke. Road and
  // test track share the same response without rotating the wheel contacts.
  get bodyPitch() { return this.trim * (this.model==='tractor' ? .15 : 1); }
  get bodyRoll() { return this.lean * (this.model==='tractor' ? .15 : 1); }
  get gear() {
    if (!this.speed) return 'P';
    if (this.speed < 0) return 'R';
    return this.model === 'u9x' ? 'D' : 'F';
  }

  reset(speed = 0) {
    this.speed = speed;
    this.gripUse = this.sideUse = 0;
    this.pedalInput = 0;
    this.steer = this.effort = this.hold = this.shaft = this.output = this.lean = this.trim = 0;
    this.revs = this.model === 'u9x' ? Math.abs(speed) * evShaft / radPerRpm : cruiseRpm(Math.abs(speed));
  }

  // A wall stops translation, not the steering rack or the diesel crank.
  // Roll the EV reducer back by only the rejected part of this substep.
  stopAtBarrier(rejectedDistance: number) {
    this.gripUse = this.sideUse = 0;
    this.speed = this.effort = this.hold = this.output = this.pedalInput = 0;
    if (this.model === 'u9x') {
      this.shaft += rejectedDistance * evShaft;
      this.revs = 0;
    }
  }

  step(dt: number, input: DriveInput) {
    let distance = 0, yaw = 0;
    const ev = this.model === 'u9x';
    const { wheelbase, steeringRatio, handwheelRate } = specs[this.model];
    // Extra cast iron translates with the tractor but does not rotate with
    // the driveline. Service brakes do not grow with ballast mass either.
    // Option 896A has eight 43 kg suitcase weights on a 110 kg carrier.
    const bare = ev ? evMass : 7900 + 300 + 110 + 8 * 43;
    const mass = bare + (!ev && this.rearWeight ? rearBallastKg : 0);
    const rotating = bare * (ev ? .04 : .10);
    const inertia = mass + rotating;
    const wet = clamp(input.wet, 0, 1);
    const mu = ev ? 1.39 - .66 * wet : .72 - .28 * wet;
    const normal = mass * g * Math.cos(input.slope);
    const grade = mass * g * Math.sin(input.slope);
    const throttle = clamp(input.throttle, -1, 1);
    const steering = clamp(input.steering, -1, 1);
    const brake = clamp(input.brake, 0, 1);
    const limit = Math.max(0, input.limit);

    // Integrate the entire frame, including any stop and gear interlock.
    // Short steps also let steering and propulsion share the same tyre load.
    const count = Number.isFinite(dt) && dt > 0 ? Math.ceil(dt * 240) : 0;
    const h = count ? dt / count : 0;
    const maxSteerStep = handwheelRate * h / steeringRatio;
    for (let i = 0; i < count; ++i) {
      const speed = Math.abs(this.speed);
      const opposing = this.speed * throttle < 0;
      const pedal = Math.max(brake, opposing ? Math.abs(throttle) : 0);
      // Only a held direction change needs an interlock. A fresh request
      // from park or a return to the original direction can move at once.
      if (opposing) this.hold = Math.sign(throttle) * .35;
      else if (this.hold * throttle <= 0) this.hold = 0;
      const demand = pedal || this.hold ? 0 : Math.abs(throttle);
      // The same accelerator operates in both gears. Keep driver input
      // independent of wheel power, which vanishes at rest and on the limiter.
      this.pedalInput = demand - pedal;
      if (!speed) this.hold = Math.sign(this.hold) * Math.max(0, Math.abs(this.hold) - h);
      const dir = Math.sign(this.speed) || (demand ? Math.sign(throttle) : 0);
      const top = Math.min(limit, dir < 0 ? (ev ? 8 : 4) : ev ? evTop : dieselTop);

      const pressure = halfDensity * speed ** 2;
      const load = normal + (ev ? evDownforce * pressure : 0);
      // Approximate progressive contact loss on standing water, shared
      // between cornering, braking and propulsion. This is a game curve,
      // not a manufacturer wet-speed rating.
      const excess = ev ? Math.max(0, speed / (100 / 3.6) - 1) : 0;
      const grip = mu * load / (1 + wet * excess * excess);
      const resistance = dir * grade + pressure * (ev ? evDrag : 4.1)
        + load * (ev ? evRolling : .024) * (1 + .18 * wet);
      const available = ev ? motorForce(speed) : autoPowrForce(this.revs, speed);
      // Store signed effort. A stalled uphill launch can change direction
      // without ever moving or passing through the braking interlock.
      // Ramp up to the requested torque and respect reductions immediately.
      const initialEffort = clamp(dir * this.effort, 0, demand);
      const effort = damp(initialEffort, demand, ev ? 18 : 4.5, h);
      this.effort = dir * effort;
      const requested = (initialEffort + effort) / 2;
      const drive = requested * available * (dir < 0 ? (ev ? .24 : .85) : 1);
      // Keep lift-off drag through the first millimetres of pedal travel.
      // Otherwise a light tap releases the regenerative/engine brake.
      const coast = bare * (ev ? 1.05 : .82) * Math.max(0, 1 - demand / .025);
      const braking = coast + pedal * ((ev ? bare * 15 : 46_700) - coast);
      // The speed governor can shed torque or brake. Lowering the limit in
      // motion cannot discard momentum, and an uphill grade still costs power.
      const governor = Math.max(-3.5 * mass, resistance + inertia * (top - speed) / h);
      // Wheel torque / radius also has to accelerate the rotating parts.
      // The tyre only transmits the remainder to the road. Apply the grip
      // limit to that contact force before solving F = ma for the chassis.
      const wheelForce = Math.min(drive - braking, governor);
      const requestedForce = wheelForce - rotating * (wheelForce - resistance) / inertia;

      // Use an upper bound on speed through this entire step. A lock computed
      // from the starting speed alone can exceed the limit under acceleration.
      const fastest = speed + Math.max(0, Math.min(grip, requestedForce) - resistance) / mass * h;
      const lateralLimit = Math.min(.85 * grip / mass, ev ? 12 : 3.4);
      const lock = Math.atan(1 / Math.hypot(1 / Math.tan(specs[this.model].lock),
        fastest ** 2 / (lateralLimit * wheelbase)));
      const previous = this.steer;
      const target = clamp(input.steeringAngle ?? steering * lock, -lock, lock);
      const change = damp(previous, target, ev ? 10 : 5, h) - previous;
      // Large parking inputs are limited by the driver's hands. The tyre
      // limit still takes priority if speed rises or grip suddenly falls.
      this.steer = clamp(previous + clamp(change, -maxSteerStep, maxSteerStep), -lock, lock);
      const curvature = steeringCurvature(this.model, clamp((previous + this.steer) / 2, -lock, lock));
      const lateral = fastest ** 2 * curvature;
      const traction = Math.sqrt(Math.max(0, grip ** 2 - (mass * lateral) ** 2));
      // Two motors per axle. The lighter axle loses grip as load shifts.
      // The other axle gets half the motor torque and spins up half the
      // rotating inertia. Solve both limits together for contact force.
      let ceiling = traction;
      if (ev && requestedForce > 0) {
        const shift = traction / load * .45 / wheelbase + rotating / (2 * mass);
        const motorPair = .5 * available * (dir < 0 ? .24 : 1);
        ceiling = Math.min(traction, (motorPair + .5 * traction + shift * resistance) / (1 + shift));
      }
      const force = clamp(requestedForce, -traction, ceiling);
      const acceleration = (force - resistance) / mass;
      const next = Math.max(0, speed + acceleration * h);
      const movingTime = next ? h : speed ? speed / -acceleration : 0;
      const travel = dir * (speed + next) * movingTime / 2;
      this.speed = next ? dir * next : 0;
      this.sideUse = next && grip > 0 ? Math.min(1, Math.abs(mass * lateral) / grip) : 0;
      this.gripUse = next && grip > 0 ? Math.min(1, Math.sqrt((force / grip) ** 2 + this.sideUse ** 2)) : 0;
      distance += travel;
      yaw += travel * curvature;

      // Read shaft work along the rolling direction, also in reverse.
      // A negative value is battery recovery relative to maxRecovery.
      const shaftForce = force + rotating * acceleration;
      this.output = ev && shaftForce < 0 && next > 0
        ? -Math.min(1, -shaftForce * next * .85 / maxRecovery) * Math.min(1, next / 2)
        : clamp(shaftForce * next / (ev ? evPower : dieselPower), 0, 1);
      if (ev) {
        this.revs = next * evShaft / radPerRpm;
        this.shaft -= travel * evShaft;
      } else {
        // AutoPowr backs off to 1,630 rpm at 50 km/h under light load.
        // Keep the diesel and its PTO turning forward, including in reverse.
        const base = cruiseRpm(next);
        const pulling = effort * clamp((top - next) * 2, 0, 1);
        const target = base + (1900 - base) * Math.max(pulling, clamp((this.output - .4) / .6, 0, 1));
        const rpm = damp(this.revs, target, 4.5, h);
        this.shaft += (this.revs + rpm) * .5 * radPerRpm * h;
        this.revs = rpm;
      }
      // Body angles relative to the road, in vehicle-local Three.js axes.
      const fore = dir * (next - speed) / h;
      this.lean = damp(this.lean, -lateral / g * (ev ? .023 : .12), ev ? 12 : 6, h);
      this.trim = damp(this.trim, fore / g * (ev ? .015 : .075), ev ? 14 : 7, h);
    }
    return { speed: this.speed, distance, yaw, steer: this.steer };
  }
}

import { FleetDrive } from './drive';
import { Slalom } from './slalom';
import { fleetFootprint } from './footprint';
import { wheelRoll, type FleetModel, type VehiclePose } from './kit';
import { advanceWheels } from './wheel-roll';

type Controls = { throttle: number; steering: number; brake: number; wet: number };
const finish = 12_000, rear = 100, end = finish + 100, halfWidth = 16;

/** Independent straight-line and handling trials. Times are seconds, lengths metres and
 * speeds m/s except for the sprint target printed on the instruments. */
export class TestRun {
  readonly drive: FleetDrive;
  readonly course?: Slalom;
  readonly wheels = wheelRoll();
  readonly pose: VehiclePose = {
    wheels:this.wheels,
    metres: 0, steer: 0, speed: 0, rpm: 0, brake: false, pedal: 0, time: 0, phase: 0,
    open: 0, lift: 0, lights: false, exterior: true, gear: 'P', power: 0,
  };
  readonly targetKmh: 100 | 30;
  x = 0;
  z = 0;
  yaw = 0;
  elapsed = 0;
  sprint: number | null = null;
  time400: number | null = null;
  time1000: number | null = null;
  finishTime: number | null = null;
  topSpeed = 0;
  brakeDistance: number | null = null;
  brakeSpeed = 0;
  autoBrake = false;
  blocked = false;

  private readonly halfLength: number;
  private readonly halfBody: number;
  private readonly halfWheelbase: number;
  private stoppingFrom = 0;
  private stoppingTravel = 0;
  private stopAssisted = false;

  constructor(readonly model: FleetModel, withBallast = false, handling = false) {
    this.drive = new FleetDrive(model, model === 'tractor' && withBallast);
    this.targetKmh = model === 'u9x' ? 100 : 30;
    const footprint = fleetFootprint(model);
    // Allow for the mirrors outside the nominal body width.
    this.halfBody = footprint.width / 2 + (model === 'u9x' ? .14 : .22);
    this.halfLength = Math.max(footprint.length / 2, this.drive.rearWeight ? 3.06 : 0) + .05;
    this.halfWheelbase = footprint.wheelbase / 2;
    if (handling) this.course = new Slalom(model, this.drive.rearWeight, this.halfLength, this.halfBody);
    this.reset();
  }

  reset() {
    this.drive.reset();
    this.course?.reset();
    Object.assign(this.wheels,wheelRoll());
    this.x = this.z = this.yaw = this.elapsed = this.topSpeed = 0;
    this.sprint = this.time400 = this.time1000 = this.finishTime = this.brakeDistance = null;
    this.brakeSpeed = this.stoppingFrom = this.stoppingTravel = 0;
    this.autoBrake = this.blocked = this.stopAssisted = false;
    const p = this.pose;
    p.metres = p.time = p.speed = p.steer = p.power = p.pedal = p.phase = 0;
    p.gear = this.drive.gear;
    p.rpm = this.drive.rpm;
    p.pitch = p.roll = 0;
    p.brake = false;
  }

  get status() {
    if (this.blocked) return 'blocked';
    if (!this.elapsed && !this.pose.speed) return 'ready';
    if (!this.pose.speed) return this.finishTime !== null ? 'finished' : 'stopped';
    return this.pose.brake ? 'braking' : 'running';
  }

  private fits(x: number, z: number, yaw: number) {
    const s = Math.abs(Math.sin(yaw)), c = Math.abs(Math.cos(yaw));
    const span = c * this.halfLength + s * this.halfBody;
    return Math.abs(x) + s * this.halfLength + c * this.halfBody <= halfWidth
      && z + span <= rear && z - span >= -end;
  }

  // Clip the swept footprint to its last legal pose. Neither the odometer
  // nor the timing gates see the rejected part of a collision step.
  private move(distance: number, turn: number) {
    // As in city driving, the centre moves at an angle to the rear axle's
    // heading. Turn and distance both change sign when backing up.
    const offset = this.halfWheelbase * turn / distance;
    const mid = this.yaw + turn / 2 + Math.asin(Math.max(-1, Math.min(1, offset)));
    const dx = -Math.sin(mid) * distance, dz = -Math.cos(mid) * distance;
    let fraction = 1;
    this.blocked = !this.fits(this.x + dx, this.z + dz, this.yaw + turn);
    if (this.blocked) {
      let high = 1;
      fraction = 0;
      for (let i = 0; i < 12; i++) {
        const t = (fraction + high) / 2;
        if (this.fits(this.x + dx * t, this.z + dz * t, this.yaw + turn * t)) fraction = t;
        else high = t;
      }
      this.drive.stopAtBarrier(distance * (1 - fraction));
    }
    this.x += dx * fraction;
    this.z += dz * fraction;
    this.yaw += turn * fraction;
    this.pose.metres += distance * fraction;
    advanceWheels(this.wheels,this.model,distance*fraction,turn*fraction);
    return fraction;
  }

  step(dt: number, input: Controls) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const p = this.pose;
    const count = Math.ceil(dt * 240), h = dt / count;
    if (this.course) this.course.wet = input.wet > 0;
    const command = { ...input, slope: 0, limit: Infinity };
    const wet = Math.min(1, Math.max(0, input.wet));
    for (let i = 0; i < count; i++) {
      const startX = this.x, startZ = this.z, speed = p.speed, v = Math.abs(speed);
      // A full-speed U9X needs more than the 100 m runoff. Follow a
      // stopping-speed envelope through the finish, with extra braking
      // above it. Changing direction immediately frees the other end.
      const outbound = Math.cos(this.yaw) * (speed || input.throttle) >= 0;
      const room = outbound ? finish + 35 + this.z : rear - 15 - this.z;
      // Reserve enough road even if rain starts at maximum speed. Apply
      // v² = 2as to the low-speed segment (5 m/s² below 150 km/h) and
      // the high-speed wet segment (3 m/s²) of the same stopping curve.
      const d = Math.max(0, room);
      const work = this.model === 'u9x'
        ? 3 * d + 2 * Math.min(d, (150 / 3.6) ** 2 / 10)
        : (3.6 - 1.4 * wet) * d;
      command.limit = Math.sqrt(2 * work);
      const excess = v - command.limit;
      const governed = excess >= 0;
      // Keep the warning and brake lights steady while tracking the speed envelope.
      // The 0.05 m/s release margin must not affect controls or measured stops.
      this.autoBrake = governed || (this.model === 'u9x' && this.autoBrake && excess > -.05);
      command.brake = Math.max(input.brake, Math.min(1, excess));
      // When full braking alone cannot keep up, progressively limit steering
      // to half lock. At most half of the 85% lateral grip budget then goes
      // into cornering, leaving over 90% longitudinal grip for FleetDrive.
      const lock = 1 - .5 * Math.max(0, Math.min(1, excess - 1));
      command.steering = Math.max(-lock, Math.min(lock, input.steering));
      const manual = input.brake > 0 || speed * input.throttle < 0;
      // The optional training limiter selects only a lower speed ceiling.
      // The same tyres must still accelerate, turn and slow the actual mass.
      if (this.course?.limiter) command.limit = Math.min(command.limit, this.course.pace / 3.6);
      const frame = this.drive.step(h, command);
      const fraction = frame.distance ? this.move(frame.distance, frame.yaw) : 0;
      p.speed = this.blocked ? 0 : frame.speed;
      p.steer = frame.steer;
      p.brake = this.blocked || this.autoBrake || manual;
      // Automatic intervention does not move the driver's foot.
      p.pedal = this.blocked ? -1 : this.model === 'u9x' && this.autoBrake && !manual
        ? Math.abs(input.throttle) : this.drive.pedal;
      // Backing up behind the start line is free. A reverse U-turn across
      // the line still starts the straight, and handling counts either gear.
      const launch = this.course ? frame.distance !== 0 : fraction > 0 && (frame.distance > 0 || this.z < 0);
      if (this.finishTime === null && (this.elapsed || launch)) {
        // FleetDrive integrates constant acceleration in each substep. v² is
        // linear in distance, even when braking to rest before the step ends.
        const speedAt = (f: number) => Math.sign(frame.distance) *
          Math.sqrt((1 - f) * speed ** 2 + f * frame.speed ** 2);
        let scored = fraction;
        if (this.z < startZ) {
          // A wall beyond a gate cannot stretch the time taken to reach it.
          const at = (metres: number) => fraction * ((startZ + metres) / (startZ - this.z));
          const timeAt = (f: number) => this.elapsed + 2 * f * frame.distance / (speed + speedAt(f));
          if (startZ > -400 && this.z <= -400) this.time400 ??= timeAt(at(400));
          if (startZ > -1000 && this.z <= -1000) this.time1000 ??= timeAt(at(1000));
          if (!this.course && startZ > -finish && this.z <= -finish) {
            scored = at(finish);
            this.finishTime = timeAt(scored);
          }
        }
        const last = scored === 1 ? frame.speed : speedAt(scored);
        this.topSpeed = Math.max(this.topSpeed, last);
        const target = this.targetKmh / 3.6;
        if (this.sprint === null && speed < target && last >= target) {
          this.sprint = this.elapsed + h * (target - speed) / (frame.speed - speed);
        }
        this.elapsed = this.finishTime ?? this.elapsed + h;
      }

      if (this.course) {
        const lateral = frame.yaw * speed / h;
        this.course.step(startX, startZ, this, p.speed, lateral, this.elapsed, h, p.time + i * h);
        if (this.course.result !== null) this.finishTime = this.elapsed = this.course.result;
      }

      // Publish only completed, uninterrupted driver stops. Hitting a wall
      // or relying on the runoff governor never improves the brake result.
      // Keep a single pedal press disqualified even if the governor later
      // releases before the driver comes to a complete stop.
      this.stopAssisted = manual && (this.stopAssisted || governed || this.blocked);
      if (manual && v && !this.stopAssisted) {
        if (!this.stoppingFrom) this.stoppingFrom = v;
        this.stoppingTravel += Math.abs(frame.distance);
        if (!p.speed) {
          this.brakeDistance = this.stoppingTravel;
          this.brakeSpeed = this.stoppingFrom;
        }
      } else this.stoppingFrom = this.stoppingTravel = 0;
    }
    p.time += dt;
    p.gear = this.drive.gear;
    p.rpm = this.drive.rpm;
    p.phase = this.drive.phase;
    p.power = this.drive.power;
    p.pitch = this.drive.bodyPitch;
    p.roll = this.drive.bodyRoll;
  }
}

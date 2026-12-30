import { expect, it } from 'vitest';
import { FleetDrive } from '@/app/[lang]/space/road-fleet/drive';
import { fleetFootprint } from '@/app/[lang]/space/road-fleet/footprint';
import { specs, type FleetModel } from '@/app/[lang]/space/road-fleet/kit';
import { TestRun } from '@/app/[lang]/space/road-fleet/run';

const full = { throttle: 1, steering: 0, brake: 0, slope: 0, wet: 0, limit: Infinity };
const models = ['u9x', 'tractor'] as const;

it('builds speed over a straight and settles into the AutoPowr economy range', () => {
  const ev = new FleetDrive('u9x');
  const start = ev.step(2, full);
  const run = ev.step(50, full);
  expect(start.distance).toBeLessThan(start.speed * 2);
  expect(start.distance + run.distance).toBeLessThanOrEqual(7000);
  expect(run.speed * 3.6).toBeCloseTo(503.17, 1);
  const peak = ev.step(30, full);
  expect(peak.speed).toBeLessThanOrEqual(503.17 / 3.6);
  expect(peak.speed * 3.6).toBeCloseTo(503.17, 2);
  const wheelRpm = peak.speed * 60 / (2 * Math.PI * specs.u9x.axles[0].radius);
  expect(ev.rpm).toBeCloseTo(wheelRpm * 8.16);
  expect(ev.rpm).toBeLessThanOrEqual(30_000);
  const tractor = new FleetDrive('tractor');
  expect(tractor.step(2, full).speed).toBeLessThan(start.speed);
  const pulling = tractor.rpm;
  expect(tractor.step(10, full).speed).toBe(50 / 3.6);
  expect(tractor.rpm).toBeLessThan(pulling);
  expect(Math.round(tractor.rpm)).toBe(1630);
});

it('follows the specified wheel lock at walking speed and limits lateral load at speed', () => {
  for (const model of models) {
    const { lock, wheelbase } = specs[model];
    const drive = new FleetDrive(model);
    const turn = { ...full, steering: 1, limit: .5 };
    drive.step(4, turn);
    const slow = drive.step(1, turn);
    expect(slow.steer).toBeCloseTo(lock, 3);
    // The measured arc belongs to the chassis centre, half a wheelbase
    // ahead of the rear axle's circular path.
    const radius = Math.hypot(wheelbase / Math.tan(lock), wheelbase / 2);
    expect(slow.distance / slow.yaw).toBeCloseTo(radius, 2);
    turn.limit = (model === 'u9x' ? 100 : 50) / 3.6;
    drive.reset(turn.limit);
    drive.step(4, turn);
    const fast = drive.step(1, turn);
    expect(fast.steer).toBeLessThan(slow.steer);
    expect(Math.sign(fast.yaw)).toBe(1);
    const lateralG = fast.speed ** 2 * fast.yaw / fast.distance / 9.81;
    expect(lateralG).toBeLessThanOrEqual(model === 'u9x' ? 1.25 : .35);
  }
});

function manoeuvre(model: FleetModel, hz: number) {
  const drive = new FleetDrive(model);
  let speed = 0, distance = 0, yaw = 0;
  for (const section of [{ steering: 1 }, { steering: -.45, slope: .1 }, { wet: 1 }, { brake: 1 }]) {
    const input = { ...full, ...section };
    for (let i = 0; i < hz * 2; i++) {
      const frame = drive.step(1 / hz, input);
      speed = frame.speed;
      distance += frame.distance;
      yaw += frame.yaw;
    }
  }
  return { speed, distance, yaw };
}

it('preserves the driven arc across long frames and high frequency collision steps', () => {
  for (const model of models) {
    const reference = manoeuvre(model, 1000);
    for (const hz of [.5, 10, 120]) {
      const frame = manoeuvre(model, hz);
      expect(Math.abs(frame.speed - reference.speed)).toBeLessThan(.02);
      expect(Math.abs(frame.distance - reference.distance)).toBeLessThan(.1);
      expect(Math.abs(frame.yaw - reference.yaw) * 180 / Math.PI).toBeLessThan(.25);
    }
  }
});

it('limits braking by road grip and slows progressively when the governor changes', () => {
  for (const model of models) {
    const drive = new FleetDrive(model);
    const speed = (model === 'u9x' ? 100 : 50) / 3.6;
    const [dry, wet] = [0, 1].map(wet => {
      drive.reset(speed);
      const stop = drive.step(5, { ...full, brake: 1, wet });
      expect(stop.speed).toBe(0);
      return stop.distance;
    });
    expect(Math.sign(dry)).toBe(1);
    expect(dry).toBeLessThan(wet);
    expect(speed ** 2 / (2 * dry * 9.81)).toBeLessThan(model === 'u9x' ? 1.6 : .8);
    drive.reset(10);
    const slow = { ...full, limit: 5 };
    const slowing = drive.step(.1, slow).speed;
    expect(slowing).toBeLessThan(10);
    expect(slow.limit).toBeLessThan(slowing);
    expect(drive.step(5, slow).speed).toBe(5);
  }
});

it('holds on a wet descent before backing uphill and clears body motion after impact', () => {
  const reverse = { ...full, throttle: -1, steering: 1, wet: 1, slope: -.22 };
  for (const model of models) {
    const drive = new FleetDrive(model);
    drive.reset(1);
    for (let i = 0; i < 100 && drive.gear !== 'P'; i++) drive.step(.02, reverse);
    expect(drive.gear).toBe('P');
    expect(drive.step(.2, reverse).distance).toBe(0);
    const back = drive.step(2, reverse);
    expect(drive.gear).toBe('R');
    expect(Math.sign(back.distance)).toBe(-1);
    expect(Math.sign(back.yaw)).toBe(-1);
    expect(back.steer).toBeLessThanOrEqual(specs[model].lock);
    drive.reset();
    expect([drive.phase, drive.pitch, drive.roll, drive.power]).toEqual([0, 0, 0, 0]);
    expect(drive.step(1, { ...reverse, brake: 1, steering: 0 }).distance).toBe(0);
    expect(drive.phase * 30 / Math.PI).toBeCloseTo(drive.rpm);
  }
});

it('does not carry stalled uphill torque into reverse or surge on a nearly closed pedal', () => {
  for (const model of models) {
    const drive = new FleetDrive(model);
    const reverse = { ...full, slope: .22, throttle: -1 };
    expect(drive.step(5, { ...reverse, throttle: .1 }).distance).toBe(0);
    const fresh = new FleetDrive(model).step(.02, reverse);
    expect(fresh.speed).toBeLessThan(0);
    expect(drive.step(.02, reverse).speed).toBeCloseTo(fresh.speed, 3);

    const [lift, feather] = [0, .0001].map(throttle => {
      drive.reset();
      const start = drive.step(1, full);
      return drive.step(.05, { ...full, throttle }).speed - start.speed;
    });
    expect(lift).toBeLessThan(0);
    expect(feather).toBeCloseTo(lift, 3);
  }
});

it('keeps steering against the wall so a trapped rear corner can back out', () => {
  for (const model of models) {
    const run = new TestRun(model, model === 'tractor');
    // Start parallel to the left wall with about 4 cm of mirror clearance.
    run.x = model === 'u9x' ? -14.8 : -14.48;
    run.step(3, { ...full, steering: -1 });
    expect(run.status).toBe('blocked');
    expect(run.pose.steer).toBeCloseTo(-specs[model].lock, 3);
    const contact = run.z;
    run.step(1.5, { ...full, throttle: 0 });
    run.step(2, { ...full, throttle: -1, steering: -1 });
    run.step(1.5, { ...full, throttle: 0 });
    run.step(2, { ...full, throttle: -1 });
    expect(run.pose.gear).toBe('R');
    expect(run.z - contact).toBeGreaterThan(5);
  }
});

it('times the actual run, measures an uninterrupted stop and rejects wall impacts as braking', () => {
  for (const model of models) {
    const run = new TestRun(model);
    run.step(2, { ...full, throttle: 0 });
    expect(run.elapsed).toBe(0);
    const target = (model === 'u9x' ? 100 : 30) / 3.6;
    let previous = 0;
    for (let i = 0; i < 100 && run.pose.speed < target; i++) {
      previous = run.elapsed;
      run.step(.1, full);
    }
    expect(target).toBeLessThanOrEqual(run.pose.speed);
    expect(previous).toBeLessThan(run.sprint!);
    expect(run.sprint).toBeLessThanOrEqual(run.elapsed);
    run.step(model === 'u9x' ? 16 : 80, full);
    expect(run.sprint).toBeLessThan(run.time400!);
    expect(run.time400).toBeLessThan(run.time1000!);
    expect(run.time1000).toBeLessThan(run.elapsed);
    const { speed, metres } = run.pose;
    run.step(15, { ...full, brake: 1 });
    expect(run.status).toBe('stopped');
    expect(run.brakeSpeed).toBe(speed);
    expect(run.brakeDistance).toBeCloseTo(run.pose.metres - metres);
    expect(run.pose.metres).toBeCloseTo(-run.z);

    const measured = run.brakeDistance;
    run.step(10, full);
    run.step(10, { ...full, steering: 1 });
    expect(run.status).toBe('blocked');
    expect(run.pose.speed).toBe(0);
    expect(run.brakeDistance).toBe(measured);
    const { length, width } = fleetFootprint(model);
    const extent = Math.abs(Math.cos(run.yaw)) * width / 2 + Math.abs(Math.sin(run.yaw)) * length / 2;
    expect(Math.abs(run.x) + extent).toBeLessThanOrEqual(16);
    const contact = Math.abs(run.x);
    run.step(1, { ...full, throttle: -1 });
    expect(run.pose.gear).toBe('R');
    expect(Math.abs(run.x)).toBeLessThan(contact);
  }
});

it('blends lift-off and service braking continuously and accounts for energy flowing back', () => {
  for (const model of models) {
    const drive = new FleetDrive(model);
    const speeds = [0, .01, .2, 1].map(brake => {
      drive.reset(model === 'u9x' ? 30 : 12);
      const { speed } = drive.step(.1, { ...full, throttle: 0, brake });
      if (model === 'u9x') {
        expect(drive.power).toBeLessThan(0);
        expect(drive.power).toBeGreaterThanOrEqual(-1);
      } else expect(drive.power).toBe(0);
      return speed;
    });
    for (let i = 1; i < speeds.length; i++) expect(speeds[i]).toBeLessThan(speeds[i - 1]);
    drive.reset();
    drive.step(.8, { ...full, throttle: -1 });
    expect(drive.gear).toBe('R');
    expect(drive.power).toBeGreaterThan(0);
  }
});

it('keeps the U9X brake warning and lights steady through the automatic stop', () => {
  const run = new TestRun('u9x');
  let changes = 0, mismatches = 0;
  for (let i = 0; i < 150 * 60 && run.status !== 'finished'; i++) {
    const before = run.autoBrake;
    run.step(1 / 60, full);
    if (before !== run.autoBrake) changes++;
    if (run.autoBrake !== run.pose.brake || run.pose.pedal !== 1) mismatches++;
  }
  expect(run.status).toBe('finished');
  expect(changes).toBe(1);
  expect(mismatches).toBe(0);
});

it('reserves stopping distance on the wet strip even if rain starts after top speed', () => {
  const dry = new TestRun('u9x'), wet = new TestRun('u9x');
  dry.step(54, full);
  wet.step(54, { ...full, wet: 1 });
  expect(wet.topSpeed).toBeLessThan(dry.topSpeed * .75);
  for (const run of [dry,wet]) {
    run.step(145, { ...full, wet: 1 });
    expect(run.status).toBe('finished');
    expect(-run.z).toBeGreaterThan(12_000);
    expect(-run.z).toBeLessThan(12_097);
    expect(run.brakeDistance).toBeNull();
  }
});

it('adds translational inertia without upgrading the brakes when hitching a weight', () => {
  const [light, laden] = [false,true].map(weight => {
    const run = new TestRun('tractor',weight);
    run.step(15,full);
    expect(run.pose.speed * 3.6).toBeCloseTo(50);
    run.step(6,{ ...full, brake: 1 });
    return run;
  });
  expect(laden.sprint!).toBeGreaterThan(light.sprint!);
  expect(laden.brakeDistance!).toBeGreaterThan(light.brakeDistance!);
});

it('uses the tyre contact limit on a wet road with either tractor payload', () => {
  const speed = 50 / 3.6;
  // At full grip, F = ma uses translating mass. Wet tyres and rolling
  // resistance alone give this range, with drag shortening it slightly.
  const noDrag = speed ** 2 / (2 * 9.81 * (.44 + .024 * 1.18));
  const [light, laden] = [false, true].map(weight => {
    const drive = new FleetDrive('tractor', weight);
    drive.reset(speed);
    const wetBrake = { ...full, throttle: 0, wet: 1, brake: 1 };
    const first = drive.step(1 / 60, wetBrake);
    expect(drive.gripUse).toBeCloseTo(1, 5);
    const stop = drive.step(4, wetBrake);
    expect(stop.speed).toBe(0);
    const distance = first.distance + stop.distance;
    expect(distance).toBeLessThan(noDrag);
    expect(distance).toBeGreaterThan(noDrag - .2);
    return distance;
  });
  // The same aerodynamic drag slows the lighter tractor slightly more.
  expect(laden).toBeGreaterThan(light);
});

it('lets the driver take the cones at speed but scores only gates cleared by the whole car', () => {
  const run = new TestRun('u9x', false, true);
  const course = run.course!;
  while (-run.z < 51 && run.elapsed < 10) run.step(.02, full);
  expect(course.passed).toBe(0);
  run.step(.2, full);
  expect(course.passed).toBe(1);
  course.limiter = false;
  run.step(2.6, full);
  expect(course.next).toBe(2);
  expect(course.hits).toBe(1);
  expect(course.passed).toBe(1);
  expect(run.pose.speed * 3.6).toBeGreaterThan(140);
  const v = run.pose.speed;
  course.limiter = true;
  run.step(.1, full);
  expect(run.pose.speed).toBeLessThan(v);
  expect(run.pose.speed).toBeGreaterThan(v - .7);
  run.reset();
  expect(course.hits + course.passed + course.next).toBe(0);
  expect(course.cones.every(c => c.impact === null)).toBe(true);
});

it('allows a missed stop to be corrected in reverse, then latches the first stationary finish', () => {
  const run = new TestRun('tractor', true, true);
  const course = run.course!;
  while (-run.z < course.distance + 1 && run.elapsed < 60) run.step(.1, full);
  expect(course.inside).toBe(true);
  expect(run.finishTime).toBeNull();
  run.step(3, { ...full, brake: 1 });
  expect(course.inside).toBe(false);
  expect(run.finishTime).toBeNull();
  while (-run.z > course.distance + 1 && run.elapsed < 70) run.step(.05, { ...full, throttle: -1 });
  run.step(2, { ...full, throttle: 0, brake: 1 });
  expect(course.inside).toBe(true);
  expect(course.passed).toBe(2);
  expect(course.hits).toBe(6);
  const result = run.finishTime;
  expect(result).not.toBeNull();
  run.step(5, full);
  expect(run.elapsed).toBe(result);
  expect(run.finishTime).toBe(result);
});

import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { TravelMotion } from '@/app/[lang]/space/space-travel-motion';
import { ShanghaiTerrain, WATER_LEVEL } from '@/app/[lang]/space/space-shanghai-terrain';
import { GRAVITY, WalkJump } from '@/app/[lang]/space/space-walk-jump';

const room = { style: 'modern', obstacles: [] } as const;
const speed = 9.6;
const range = speed * 2 * Math.sqrt(2 * .7 / GRAVITY);
const waterEntry = speed * Math.sqrt(-2 * WATER_LEVEL / GRAVITY);

it('applies the same ground impulse at rest and during the first steps towards a rail', () => {
  const desired = new Vector3(2.64,0,-3.52);
  for (const hz of [30,60,144]) {
    const motion = new TravelMotion();
    for (let i=0;i<=4;i++) {
      expect(motion.takeoff(desired).distanceTo(desired)).toBeLessThan(1e-8);
      motion.advance(desired,1/hz,false);
    }
  }
});

it('keeps run and sideways inertia without instant sprint, diagonal gain or reversal', () => {
  const motion = new TravelMotion();
  const sprint = new Vector3(0,0,-speed);
  expect(motion.takeoff(sprint).length()).toBeCloseTo(4.4);
  expect(motion.takeoff(new Vector3(.4,0,0)).x).toBeCloseTo(.4);
  motion.velocity.set(3,0,0);
  expect(motion.takeoff(sprint).x).toBe(3);
  expect(motion.takeoff(sprint).length()).toBeCloseTo(4.4);
  motion.velocity.set(0,0,-7);
  for (const request of [sprint,new Vector3(),new Vector3(0,0,2.2)])
    expect(motion.takeoff(request).z).toBe(-7);
});

it('keeps the sideways push after a right-angle turn off the world axes', () => {
  const motion = new TravelMotion();
  const forward = new Vector3(.6,0,-.8);
  motion.velocity.copy(forward);
  // The new heading is perpendicular, even when its projection rounds below zero.
  const launch = motion.takeoff(new Vector3(1.76,0,1.32));
  expect(launch.dot(forward)).toBeCloseTo(1,10);
  expect(launch.dot(new Vector3(.8,0,.6))).toBeCloseTo(Math.sqrt(2.2**2-1),10);
});

// A surveyed deck over a water polygon, with gaps in the paving.
function shore(level: (x: number, z: number) => number) {
  const points: [number,number][] = [[-3,-3],[15,-3],[15,15],[-3,15]];
  const terrain = new ShanghaiTerrain([], [], [{ id: 'test', kind: 'water', points }]);
  terrain.addPaving(points, level);
  return terrain;
}

function land(jump: WalkJump, dt: number) {
  for (let i = 0; i < 2/dt && !jump.landed; i++) jump.advance(dt);
  expect(jump.landed).toBe(true);
  const end = jump.advance(0);
  expect(jump.advance(dt)).toEqual(end);
  return end;
}

it.each([.25, 1/60, 1/144])('lands on the last diagonal tread before a drop at dt=%s', dt => {
  for (const lower of [-.18, -Infinity]) {
    const terrain = shore((x,z) => .6*x + .8*z < range + .003 ? 0 : lower);
    const jump = new WalkJump([0,0,0], room, terrain, undefined, {x:.6*speed, z:.8*speed});
    const [x,y,z] = land(jump, dt);
    expect(x).toBeCloseTo(.6*range, 8);
    expect(z).toBeCloseTo(.8*range, 8);
    expect(y).toBe(0);
    expect(jump.splash).toBeUndefined();
  }
});

it.each([1/30, 1/144])('loses only the wall-normal speed on the way into a narrow inlet at dt=%s', dt => {
  const terrain = new ShanghaiTerrain([], [], [{ id: 'way/71118583', kind: 'water',
    points: [[0,1495],[3.4,1495],[3.4,1505],[0,1505]] }]);
  terrain.addPaving([[3.4,1495],[6,1495],[6,1505],[3.4,1505]], () => .5);
  const jump = WalkJump.stepOff([-.05,.5,1500], [.01,.5,1500], room, terrain, undefined,
    {x:8, z:2}, {x:1, z:0})!;
  // Free flight up to contact, then slide along the stone and lit cap.
  expect(jump.advance(.3)[0]).toBeCloseTo(2.41, 6);
  const [x,y,z] = land(jump, dt);
  const seconds = Math.sqrt(2*(.5-WATER_LEVEL)/GRAVITY);
  expect(x).toBeCloseTo(3.4-.39-.24, 6);
  expect(y).toBe(WATER_LEVEL);
  expect(z).toBeCloseTo(1500+2*seconds, 6);
  expect(jump.splash?.[0]).toBeCloseTo(0, 6);
  expect(jump.splash?.[1]).toBeCloseTo(-GRAVITY*seconds, 6);
  expect(jump.splash?.[2]).toBeCloseTo(2, 6);
});

it('enters the water before a low opposite bank and keeps the impact velocity', () => {
  const terrain = shore(x => x < 0 ? 0 : x > waterEntry + .004 ? -.73 : -Infinity);
  for (const dt of [.25, 1/144]) {
    const fall = WalkJump.stepOff([-.04,0,0], [0,0,0], room, terrain, undefined, {x:speed,z:0})!;
    const [x,y] = land(fall, dt);
    expect(x).toBeCloseTo(waterEntry, 8);
    expect(y).toBe(WATER_LEVEL);
    expect(fall.splash).toEqual([speed, expect.closeTo(-Math.sqrt(-2 * GRAVITY * WATER_LEVEL), 8), 0]);
  }
});

it('only lands on the rising bank once the feet are above its footprint', () => {
  const edge = waterEntry - .004;
  const terrain = shore(x => x < 0 ? 0 : x >= edge ? -.49 : -Infinity);
  const fall = WalkJump.stepOff([-.04,0,0], [0,0,0], room, terrain, undefined, {x:speed,z:0})!;
  const [x,y] = land(fall, .25);
  expect(x).toBeCloseTo(edge, 5);
  expect(terrain.footLevel(x, 0)).toBe(y);
  expect(fall.splash).toBeUndefined();
});

it('stops a full-speed jump at a thin rail beyond vaulting range', () => {
  const terrain = shore(x => x > 2.015 && x < 2.05 ? 1.16 : 0);
  const jump = new WalkJump([0,0,0], room, terrain, undefined, {x:speed,z:0});
  const [x,y] = land(jump, .25);
  expect(x).toBeCloseTo(2, 6);
  expect(y).toBe(0);
});

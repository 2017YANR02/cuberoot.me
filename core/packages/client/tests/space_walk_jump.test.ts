import { expect, it } from 'vitest';
import { ShanghaiTerrain, WATER_LEVEL } from '@/app/[lang]/space/space-shanghai-terrain';
import { GRAVITY, WalkJump } from '@/app/[lang]/space/space-walk-jump';

const room = { style: 'modern', obstacles: [] } as const;
const speed = 9.6;
const range = speed * 2 * Math.sqrt(2 * .7 / GRAVITY);
const waterEntry = speed * Math.sqrt(-2 * WATER_LEVEL / GRAVITY);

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

import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { BundJourney, bundRoads, vehicleSize } from '@/app/[lang]/space/space-bund-journey';
import { MotorcycleDrive, motorcycleSize } from '@/app/[lang]/space/space-motorcycle-drive';
import type { ShanghaiData } from '@/app/[lang]/space/space-shanghai';
import { shanghaiRoadElevations } from '@/app/[lang]/space/space-shanghai-bridges';
import { ShanghaiTerrain } from '@/app/[lang]/space/space-shanghai-terrain';

const map: ShanghaiData = JSON.parse(readFileSync(new URL('../public/assets/space/shanghai-v1/huangpu.json', import.meta.url), 'utf8'));
const heights = shanghaiRoadElevations(map.roads);
const roads = bundRoads(map.roads, heights)!;
const shoreline = new Vector3(-3725.800535644798, -.73, 9295.686123079357);
const riverYaw = -.34733693655897446;
const riverHeading = new Vector3(-Math.sin(riverYaw), 0, -Math.cos(riverYaw));

it('keeps all six gears and the same displayed speed across slow, fast and uneven frames', () => {
  // Each sequence spans 200 ms, including the 100 ms frame cap of the scene.
  for (const frames of [[.1, .1], Array<number>(24).fill(1 / 120), [.1, .05, 1 / 24, 1 / 120]]) {
    const bike = new MotorcycleDrive();
    const gears = [bike.gear];
    let speed = 0;
    function ride(seconds: number, brake: boolean) {
      for (let i = 0; i < seconds * 5; i++) {
        for (const dt of frames) {
          speed = bike.accelerate(speed, brake ? 0 : 34, brake, 1, 0, dt);
          bike.update(speed, 0, !brake, brake, dt);
          if (bike.gear !== gears.at(-1)) gears.push(bike.gear);
        }
      }
    }
    ride(8, false);
    expect(Math.round(speed * 3.6)).toBe(108);
    ride(4, false);
    expect(speed).toBe(34);
    ride(4, true);
    expect(speed).toBe(0);
    expect(gears).toEqual([0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]);
  }
});

it('brakes during a gear cut and coasts to rest even on the steepest descent', () => {
  const bike = new MotorcycleDrive();
  bike.update(10, 0, true, false, .1);
  bike.update(12, 0, true, false, .1);
  expect(bike.gear).toBe(2);
  expect(bike.accelerate(12, 34, false, 1, 0, .1)).toBe(12);
  expect(Math.round(bike.accelerate(12, 34, true, 1, 0, .1) * 3.6)).toBe(40);
  let speed = 2;
  for (let i = 0; i < 50; i++) {
    speed = bike.accelerate(speed, 0, false, 0, -.22, .1);
    bike.update(speed, 0, false, false, .1);
  }
  expect(speed).toBe(0);
  expect(bike.gear).toBe(0);
});

it('keeps the rider upright after a sudden stop and while pushing in neutral', () => {
  const bike = new MotorcycleDrive();
  for (const side of [-1, 1]) {
    const angle = bike.steer(0, side, 1, 10, 1);
    bike.update(10, angle, true, false, 1);
    expect(Math.round(bike.bank * 180 / Math.PI)).toBe(side * 33);
    bike.update(0, angle, false, false, 1 / 60);
    expect(bike.bank).toBe(0);
    bike.update(-.85, side * .55, false, false, .1);
    expect(bike.gear).toBe(0);
    expect(bike.bank).toBe(0);
  }
});

it('shares wet and dry tyre grip between turning and braking at city speed', () => {
  const terrain = new ShanghaiTerrain([], [], []);
  const base = new Vector3(22000, -.73, 0);
  const stop = (wet: number, turning: boolean) => {
    const ride = new BundJourney(roads, 'motorcycle', base, terrain, new Vector3(0, 0, -1), base.y);
    ride.wet = wet;
    const throttle = new Set(['forward']), brake = new Set(['back']);
    if (turning) { throttle.add('left'); brake.add('left'); }
    for (let i = 0; i < 100; i++) ride.tick(.1, throttle, false);
    expect(ride.instruments.speed).toBe(79);
    const from = ride.odometer, bank = ride.rotation.z;
    for (let i = 0; i < 100 && !ride.stopped; i++) ride.tick(.1, brake, false);
    expect(ride.stopped).toBe(true);
    return { distance: ride.odometer - from, bank };
  };
  const dry = stop(0, false), dryTurn = stop(0, true);
  const wet = stop(1, false), wetTurn = stop(1, true);
  expect(dryTurn.distance).toBeGreaterThan(dry.distance);
  expect(wet.distance).toBeGreaterThan(dry.distance);
  expect(wetTurn.distance).toBeGreaterThan(wet.distance);
  expect(wetTurn.bank).toBeLessThan(dryTurn.bank);
  expect(wetTurn.bank).toBeGreaterThan(0);
});

it('balances the rider on the actual arc and slows before the downhill return bend', () => {
  const bike = new MotorcycleDrive();
  const radius = 50, speed = 8.33;
  const steer = bike.routeSteer(speed / 60, speed / 60 / radius);
  for (let i = 0; i < 120; i++) bike.update(speed, steer, true, false, 1 / 60);
  expect(bike.bank).toBeCloseTo(Math.atan2(speed ** 2 / radius, 9.81), 5);

  const keys = new Set<string>();
  for (const wet of [0, 1]) {
    const ride = new BundJourney(roads, 'motorcycle', roads.bund[0].nodes.at(-1)!.p);
    ride.speedScale = 2;
    ride.wet = wet;
    ride.action('auto');
    let peak = 0, ended = false;
    for (let i = 0; i < 7500 && !ended; i++) {
      const yaw = ride.rotation.y;
      const frame = ride.tick(1 / 60, keys, false);
      const change = ride.rotation.y - yaw;
      const rate = 60 * Math.atan2(Math.sin(change), Math.cos(change));
      if (i) peak = Math.max(peak, frame.speed * Math.abs(rate));
      ended = !!frame.info?.end;
    }
    expect(ended).toBe(true);
    expect(peak).toBeGreaterThan(2);
    expect(peak).toBeLessThanOrEqual((wet ? .42 : .72) * 9.81);
  }
});

it('keeps a clear pose on vehicle changes and finds a way out at the West Bund shoreline', () => {
  const terrain = new ShanghaiTerrain(map.roads, heights, map.polygons);
  const clear = terrain.roadStart(shoreline, riverYaw, vehicleSize.car)!;
  const forward = new Set(['forward']);
  for (const [from, to] of [['bike', 'motorcycle'], ['motorcycle', 'car'], ['car', 'bike']] as const) {
    const ride = new BundJourney(roads, from, shoreline, terrain, riverHeading, shoreline.y);
    ride.base.copy(clear.position);
    ride.rotation.set(0, clear.yaw, 0);
    ride.change(to);
    expect(ride.base).toEqual(clear.position);
    expect(ride.rotation.y).toBe(clear.yaw);
    ride.change(from);
    ride.base.copy(shoreline);
    ride.rotation.set(0, riverYaw, 0);
    ride.change(to);
    for (let i = 0; i < 120 && ride.odometer < 4; i++) ride.tick(1 / 60, forward, false);
    expect(Math.floor(ride.odometer)).toBe(4);
  }
});

it('can back out of the old West Bund shoreline pose without driving into the river', () => {
  const terrain = new ShanghaiTerrain(map.roads, heights, map.polygons);
  const ride = new BundJourney(roads, 'bike', shoreline, terrain, riverHeading, shoreline.y);
  ride.change('motorcycle');
  // Exercise an already stranded vehicle independently of new spawn checks.
  ride.base.copy(shoreline);
  ride.rotation.set(0, riverYaw, 0);
  const forward = new Set(['forward']), back = new Set(['back']);
  expect(ride.tick(.1, forward, false).info?.blocked).toBe('front');
  for (let i = 0; i < 30; i++) ride.tick(.1, back, false);
  expect(ride.instruments.gear).toBe('R');
  expect(Math.round(ride.odometer * 100)).toBe(-226);
  for (let i = 0; i < 30; i++) ride.tick(.1, forward, false);
  expect(ride.instruments.gear).toBe('P');
  const front = ride.base.clone().addScaledVector(riverHeading, motorcycleSize.wheelbase / 2);
  expect(terrain.waterAt(front.x, front.z)).toBe(false);
});

it('brakes downhill before a held back key starts pushing in reverse', () => {
  const terrain = new ShanghaiTerrain([], [], []);
  terrain.addPaving([[21990, -50], [22010, -50], [22010, 10], [21990, 10]], (_, z) => -.73 + Math.tan(.22) * z);
  const base = new Vector3(22000, -.73, 0);
  const ride = new BundJourney(roads, 'motorcycle', base, terrain, new Vector3(0, 0, -1), base.y);
  ride.speedScale = .5;
  const forward = new Set(['forward']), back = new Set(['back']);
  for (let i = 0; i < 20; i++) ride.tick(.1, forward, false);
  const start = ride.odometer;
  for (let i = 0; i < 20; i++) ride.tick(.1, back, false);
  expect(ride.instruments.gear).toBe('P');
  expect(Math.round((ride.odometer - start) * 100)).toBe(919);
  ride.tick(.1, back, false);
  expect(ride.instruments.gear).toBe('R');
});

it('turns and unwinds at the same rate when 100 ms and 8 ms frames sample different handlebar angles', () => {
  const terrain = new ShanghaiTerrain([], [], []);
  const base = new Vector3(22000, -.73, 0);
  for (const fps of [10, 120]) {
    const ride = new BundJourney(roads, 'motorcycle', base, terrain, new Vector3(0, 0, -1), base.y);
    ride.speedScale = .5;
    const forward = new Set(['forward']), left = new Set(['forward', 'left']);
    for (let i = 0; i < 6 * fps; i++) ride.tick(1 / fps, forward, false);
    const start = ride.odometer;
    for (let i = 0; i < .4 * fps; i++) ride.tick(1 / fps, left, false);
    const yaw = ride.rotation.y;
    expect(Math.round((ride.odometer - start) / yaw * 10)).toBe(240);
    for (let i = 0; i < .6 * fps; i++) ride.tick(1 / fps, forward, false);
    expect(Math.round((ride.rotation.y - yaw) * 18000 / Math.PI)).toBe(325);
  }
});

it('keeps both axles level until a tyre reaches the ramp and rejects an occupied vehicle swap', () => {
  const terrain = new ShanghaiTerrain([], [], []);
  const origin = new Vector3(), forward = new Vector3(0,0,-1);
  terrain.vehicleStart = position => ({ position:position.clone(), yaw:0 });
  terrain.floor = (_x,z) => .10 * Math.max(0,-z - 1.5);
  for (const model of ['u9x','tractor'] as const) {
    const ride = new BundJourney(roads,'car',origin,terrain,forward,0,model);
    ride.tick(1,new Set(),false);
    expect(ride.rotation.x).toBe(0);
    ride.base.z = -1.5;
    ride.tick(1,new Set(),false);
    expect(Math.tan(ride.rotation.x)).toBeCloseTo(.05,5);
    expect(ride.base.y).toBeCloseTo((model==='u9x'?2.9:2.765) * .025,5);
  }
  const bike = new BundJourney(roads,'motorcycle',origin,terrain,forward,0);
  bike.blockedByTraffic = obstacle => obstacle.size.width > 2;
  expect(bike.change('car','tractor')).toBe(false);
  expect(bike.kind).toBe('motorcycle');
  expect(bike.occupied).toBe(false);
});

it('keeps a held road brake independent of reverse, cancels cruise and lets suspension settle', () => {
  const terrain = new ShanghaiTerrain([], [], []);
  terrain.vehicleStart = position => ({ position:position.clone(), yaw:0 });
  terrain.floor = () => 0;
  for (const mode of ['bike','motorcycle','cybercab','tractor','u9x'] as const) {
    const bike=mode==='bike'||mode==='motorcycle';
    const ride = new BundJourney(roads,bike?mode:'car',new Vector3(),terrain,new Vector3(0,0,-1),0,bike?'cybercab':mode);
    const empty=new Set<string>();
    ride.action('auto');
    for(let i=0;i<40;i++) ride.tick(.05,empty,false);
    const speed=ride.obstacle.speed!;
    expect(speed).toBeGreaterThan(1);
    const braking=new Set(['forward','brake']);
    const first=ride.tick(.05,braking,false);
    expect(first.brake).toBe(true);
    expect(first.speed).toBeGreaterThan(0);
    expect(first.speed).toBeLessThan(speed);
    for(let i=0;i<60;i++) ride.tick(.05,braking,false);
    expect(ride.obstacle.speed).toBe(0);
    for(let i=0;i<60;i++) if (!ride.tick(.05,empty,false).moving) break;
    expect(ride.tick(.05,empty,false).moving).toBe(false);
    if (mode==='u9x'||mode==='tractor') expect(Math.abs(ride.roadPose(true,false,false).pitch!)).toBeLessThan(.00005);
    const back=new Set(['back']);
    for(let i=0;i<12;i++) ride.tick(.05,back,false);
    expect(ride.obstacle.speed).toBeLessThan(0);
    for(let i=0;i<36;i++) ride.tick(.05,new Set(['brake']),false);
    expect(ride.obstacle.speed).toBe(0);
  }
});

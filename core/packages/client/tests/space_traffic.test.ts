import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fleetFootprint } from '@/app/[lang]/space/road-fleet/footprint';
import { shanghaiRoadElevations, type ShanghaiRoad } from '@/app/[lang]/space/space-shanghai-bridges';
import { buildShanghaiPedestrianBikeRoutes, ShanghaiPedestrianBikeAI } from '@/app/[lang]/space/space-shanghai-pedestrian-bike-ai';
import { ShanghaiTraffic, shanghaiTrafficTracks } from '@/app/[lang]/space/space-shanghai-traffic';
import { streetCrossings, trafficSignalPhase } from '@/app/[lang]/space/space-shanghai-traffic-junctions';

const road: ShanghaiRoad = { id: 1, kind: 'secondary', width: 6, bridge: false, oneway: 1, points: [[0,0],[0,50],[0,110]] };
const path: ShanghaiRoad = { id: 2, kind: 'footway', width: 2, bridge: false, oneway: 1, points: [[-30,50],[0,50],[35,50]] };
const material = () => new THREE.MeshStandardMaterial();

describe('Shanghai street traffic', () => {
  const map: { roads: ShanghaiRoad[] } = JSON.parse(readFileSync('public/assets/space/shanghai-v1/huangpu.json', 'utf8'));

  it('links the Nanjing East pavement to a single two-carriageway crossing, with opposing phases', () => {
    const roads = map.roads.filter(r => [178412507, 178412509, 1068447135, 40301368].includes(r.id!));
    const heights = shanghaiRoadElevations(roads), tracks = shanghaiTrafficTracks(roads, heights);
    const crossings = streetCrossings(roads, heights, tracks);
    const { routes } = buildShanghaiPedestrianBikeRoutes(roads, [], heights, crossings);
    const crossing = routes.findIndex(r => r.id === '178412509:1');
    expect(routes.some(r => r.id.startsWith('178412507:') && r.next.includes(crossing))).toBe(true);
    expect(routes[crossing].gates).toHaveLength(1);
    const gate = routes[crossing].gates[0];
    expect(gate.end - gate.line).toBeGreaterThan(15);
    const stops = tracks.flatMap(t => t.stops);
    expect(stops).toHaveLength(2);
    for (let t = 0; t < gate.signal.cycle; t++) if (trafficSignalPhase(gate.signal, t) === 'green') {
      expect(stops.every(s => trafficSignalPhase(s.signal, t) === 'red')).toBe(true);
    }
    const stacked = [road, { ...path, layer: 1, bridge: true }];
    expect(streetCrossings(stacked, shanghaiRoadElevations(stacked), shanghaiTrafficTracks(stacked)).size).toBe(0);
  });

  it('follows the incoming Qiantan Avenue light when the outgoing way is listed first', () => {
    const roads = map.roads.filter(r => [243575119, 532671518, 1224020833, 1224020834].includes(r.id!));
    const traffic = new ShanghaiTraffic(roads, material, false);
    const crossings = streetCrossings(roads, shanghaiRoadElevations(roads), traffic.tracks);
    const walk = crossings.get(roads.findIndex(r => r.id === 532671518))!.get(2)!.signal;
    const drive = traffic.tracks.find(t => roads[t.road].id === 1224020834)!.stops[0].signal;
    for (let t = 0; t < walk.cycle; t++) if (trafficSignalPhase(walk, t) === 'green') {
      expect(trafficSignalPhase(drive, t)).toBe('red');
    }
    traffic.dispose();
  });

  it('leaves a one-way block and recirculates from the approach after a short dead end', () => {
    const traffic = new ShanghaiTraffic([
      { ...road, points: [[0,-110],[0,0]] },
      { ...road, id: 2, points: [[0,0],[20,0]] },
      { ...road, id: 3, points: [[20,0],[20,15],[0,15],[0,0]] },
      { ...road, id: 4, points: [[0,0],[-20,0]] },
    ], material, false);
    const car = traffic.nearestCar(new THREE.Vector3(0, 0, -80))!;
    const visited = new Set<number>();
    for (let frame = 1; frame <= 640; frame++) {
      traffic.update(frame / 10);
      visited.add(car.track);
      if (car.position.z < -100) break;
    }
    expect([...visited]).toEqual([0, 1, 2, 3]);
    expect(car.position.z).toBeLessThan(-100);
    expect(car.visibility).toBeLessThan(.1);
    traffic.dispose();
  });

  it('only dwells at a bus stop ahead of the initial position', () => {
    const traffic = new ShanghaiTraffic([{ ...road, points: [[0,0],[0,1224]] }], material, false);
    const first = traffic.nearestCar(new THREE.Vector3())!;
    const last = traffic.nearestCar(new THREE.Vector3(0, 0, 1173))!;
    expect([first.kind, last.kind]).toEqual(['bus', 'bus']);
    expect(last.distance).toBeGreaterThan(last.busStop);
    const start = last.distance;
    traffic.update(.1);
    expect(last.distance).toBeGreaterThan(start);
    for (let frame = 2; frame <= 760; frame++) traffic.update(frame / 10);
    expect(first.distance).toBeCloseTo(first.busStop);
    expect(first.speed).toBe(0);
    for (let frame = 761; frame <= 790; frame++) traffic.update(frame / 10);
    expect(first.distance).toBeGreaterThan(first.busStop);
    traffic.dispose();
  });

  it.each(['u9x', 'tractor'] as const)('keeps bumper clearance for a driven and parked %s beside a rider', model => {
    const traffic = new ShanghaiTraffic([road], material, false);
    const car = traffic.nearestCar(new THREE.Vector3(0, 0, 28))!;
    const center = car.position.clone().addScaledVector(car.direction, 16);
    const vehicle = { center, yaw: Math.PI, size: fleetFootprint(model) };
    const rider = { center: center.clone().add(new THREE.Vector3(1.8, 0, -8)), yaw: Math.PI, size: { width: .72, length: 2.58 } };
    for (let i = 1; i <= 50; i++) traffic.update(i / 10, rider.center, undefined, undefined, [rider, vehicle]);
    const gap = () => center.z - car.position.z - (car.length + vehicle.size.length) / 2;
    expect(gap()).toBeCloseTo(.9);
    expect(car.speed).toBe(0);
    for (let i = 51; i <= 60; i++) traffic.update(i / 10, center, undefined, undefined, [vehicle]);
    expect(gap()).toBeCloseTo(.9);
    expect(car.visibility).toBe(1);
    expect(traffic.blocked(vehicle)).toBe(false);
    traffic.dispose();
  });

  it('stops short of a sideways tractor, separates decks and lets an overlapping driver back away', () => {
    const traffic = new ShanghaiTraffic([road], material, false);
    const car = traffic.nearestCar(new THREE.Vector3(0, 0, 28))!;
    const size = fleetFootprint('tractor'), yaw = Math.PI / 2;
    const center = car.position.clone().add(new THREE.Vector3(2.65, 0, 16));
    for (let i = 1; i <= 50; i++) traffic.update(i / 10, center, undefined, undefined, [{ center, yaw, size }]);
    expect(center.z - car.position.z - (car.length + size.width) / 2).toBeCloseTo(.9);
    const from = center.clone().add(new THREE.Vector3(0, 0, -1.2));
    const pose = (dy: number, dz: number) => ({ center: from.clone().add(new THREE.Vector3(0, dy, dz)), yaw, size });
    expect(traffic.blocked(pose(0, 0))).toBe(true);
    expect(traffic.blocked(pose(0, -.1), from)).toBe(true);
    expect(traffic.blocked(pose(0, .1), from)).toBe(false);
    expect(traffic.blocked(pose(6, 0))).toBe(false);
    traffic.dispose();
  });

  it('rejects first contact when a turning tractor swings its tail toward a car', () => {
    const traffic = new ShanghaiTraffic([road], material, false);
    const car = traffic.nearestCar(new THREE.Vector3(0, 0, 28))!;
    const size = fleetFootprint('tractor');
    const from = car.position.clone().add(new THREE.Vector3((size.width + car.width) / 2 + .001, 0, .75));
    const center = from.clone().add(new THREE.Vector3(.023, 0, .138));
    expect(traffic.blocked({ center: from, yaw: Math.PI, size })).toBe(false);
    expect(traffic.blocked({ center, yaw: Math.PI + .016, size }, from, Math.PI)).toBe(true);
    traffic.dispose();
  });

  it('waits to merge for a fast car approaching from behind and releases the lane when it stops', () => {
    const traffic = new ShanghaiTraffic([{ ...road, width: 7.4, points: [[0, 0], [0, 350]] }], material, false);
    // Queue two same-lane cars with a clear passing lane beside them.
    const car = traffic.nearestCar(new THREE.Vector3(0, 0, 165))!;
    const leader = traffic.nearestCar(new THREE.Vector3(0, 0, 314))!;
    leader.distance = car.distance + 16;
    leader.speed = car.laneChangeCooldown = 0;
    const center = car.position.clone().setX(-car.position.x).addScaledVector(car.direction, -35);
    const vehicle = { center, yaw: Math.PI, size: fleetFootprint('u9x') };
    const original = car.lane;
    traffic.update(.1, center, undefined, undefined, [{ ...vehicle, speed: 34 }]);
    expect(car.lane).toBe(original);
    traffic.update(.2, undefined, undefined, undefined, [vehicle]);
    expect(car.lane).not.toBe(original);
    traffic.dispose();
  });

  it('brakes before a zebra, survives dropped frames, releases on green and disposes exactly once', () => {
    const terrain = { roads: [road, path], footLevel: () => -.64 };
    const traffic = new ShanghaiTraffic(terrain.roads, material, false);
    expect(traffic.root.children).toHaveLength(7);
    traffic.activatePedestrians(terrain, material, false);
    traffic.activatePedestrians(terrain, material, false);
    expect(traffic.root.children).toHaveLength(8);
    const eye = new THREE.Vector3(-12, 1, 35);
    traffic.update(0, undefined, eye);
    const car = traffic.nearestCar(eye)!;
    for (let i = 1; i <= 80; i++) traffic.update(i / 10, undefined, eye);
    expect(car.position.z + car.length / 2).toBeCloseTo(48);
    expect(car.speed).toBe(0);
    traffic.update(42, undefined, eye);
    expect(car.speed).toBe(0);
    const meshes: THREE.InstancedMesh[] = [];
    traffic.root.traverse(o => { if (o instanceof THREE.InstancedMesh) meshes.push(o); });
    const matrices = meshes.map(m => Array.from(m.instanceMatrix.array));
    const versions = meshes.map(m => m.instanceMatrix.version);
    traffic.update(42, undefined, eye.clone().addScalar(.1));
    expect(meshes.map(m => Array.from(m.instanceMatrix.array))).toEqual(matrices);
    expect(meshes.map(m => m.instanceMatrix.version)).toEqual(versions);
    for (let i = 1; i <= 280; i++) traffic.update(42 + i / 10, undefined, eye);
    expect(car.position.z).toBeGreaterThan(50);
    let released = 0;
    for (const m of meshes) {
      m.addEventListener('dispose', () => released++);
      m.geometry.addEventListener('dispose', () => released++);
    }
    traffic.dispose();
    traffic.dispose();
    traffic.update(100, undefined, eye);
    expect(traffic.root.children).toHaveLength(0);
    expect(released).toBe(2 * meshes.length);
  });

  it('keeps the walker at the stop line without reversing, and checks the shared floor before moving', () => {
    let blocked = false;
    const ai = new ShanghaiPedestrianBikeAI([path], material, {
      seed: 1, terrain: { footLevel: () => blocked ? null : -.485 },
      junctions: [{ x: 0, z: 50, radius: 3, cycleSeconds: 50, walkSeconds: 1 }],
    });
    const eye = new THREE.Vector3(-12, 1, 34);
    ai.update(0, eye);
    const actor = ai.actors[0];
    for (let i = 1; i <= 120; i++) {
      const before = actor.position.x;
      ai.update(i / 10, eye);
      expect(actor.position.x).toBeGreaterThanOrEqual(before);
    }
    expect(actor.waiting).toBe(true);
    expect(actor.position.x).toBeCloseTo(-3.36);
    expect(actor.position.y).toBeCloseTo(-.485);
    const previous = actor.position.clone();
    ai.update(12, eye);
    expect(actor.position).toEqual(previous);
    blocked = true;
    ai.update(50, eye);
    expect(actor.position).toEqual(previous);
    blocked = false;
    ai.update(50.1, eye);
    expect(actor.position.x).toBeGreaterThan(previous.x);
    expect(actor.position.x - previous.x).toBeLessThan(.2);
    ai.dispose();
  });

  it('keeps riders off stairs and pedestrian-only paths, stopping for cars on their own deck', () => {
    const cycleway = { ...path, kind: 'cycleway' };
    const ai = new ShanghaiPedestrianBikeAI([cycleway, { ...path, kind: 'steps' }, { ...path, kind: 'pedestrian', width: 6 }],
      material, { seed: 1, maxPedestrians: 0 });
    expect(ai.routes.map(r => r.kind)).toEqual(['bike', 'pedestrian']);
    const bike = ai.actors[0], start = bike.position.clone();
    const car = { position: start.clone(), direction: new THREE.Vector3(0, 0, 1), length: 4.7, speed: 0 };
    ai.update(.1, undefined, undefined, [car]);
    expect(bike.position).toEqual(start);
    car.position.z += 5;
    car.speed = -4;
    ai.update(.2, undefined, undefined, [car]);
    expect(bike.position).toEqual(start);
    car.position.y += 6;
    ai.update(.3, undefined, undefined, [car]);
    expect(bike.position.x - start.x).toBeGreaterThan(.3);
    ai.dispose();
  });

  it('lets opposing cyclists pass on a two-metre path without overlapping or stopping each other', () => {
    const ai = new ShanghaiPedestrianBikeAI([{ ...path, kind: 'cycleway', oneway: 0, points: [[-50,0],[50,0]] }],
      material, { seed: 0, maxBikes: 2 });
    const left = ai.actors.find(a => a.tangent.x > 0)!, right = ai.actors.find(a => a.tangent.x < 0)!;
    expect(left.position.x).toBeLessThan(right.position.x);
    let gap = Infinity;
    for (let frame = 1; frame <= 80; frame++) {
      ai.update(frame / 10);
      gap = Math.min(gap, left.position.distanceTo(right.position));
    }
    expect(gap).toBeGreaterThan(.85);
    expect(left.position.x).toBeGreaterThan(right.position.x);
    ai.dispose();
  });
});

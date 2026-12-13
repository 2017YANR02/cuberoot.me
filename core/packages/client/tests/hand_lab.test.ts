import { expect, it } from 'vitest';
import { Group, MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import {
  cameraParsers, choices, cubeMm, initialPlan, mirrorCm, mirrorSetup, monitorAspect, moves, positionCm,
  recordingMove, recordingMoves, reflectPlan, shot, slots, verticalFov, type Placement,
} from '@/app/[lang]/sim/hand/cameraPlan';
import { captureFinger } from '@/app/[lang]/sim/hand/editKinematics';
import { editParsers, neutral, sampleTrack, type Frame } from '@/app/[lang]/sim/hand/editTrack';
import { strokeLimits } from '@/app/[lang]/sim/engine/hands/distalContact';

function finger() {
  const palm = new Group(), meta = new Group(), root = new Group(), mid = new Group(), tip = new Group();
  palm.add(meta); meta.add(root); root.add(mid); mid.add(tip);
  palm.rotation.set(.5, -.2, 1.1);
  root.position.set(140, 0, 0);
  mid.position.set(100, 0, 0);
  tip.position.set(60, 0, 0);
  meta.rotation.set(.12, -.16, .03);
  root.rotation.set(0, -.7, -.2, 'YZX');
  mid.rotation.y = -1;
  tip.rotation.y = -.55;
  const chain = captureFinger({ meta, root, mid, tip, rootBase: new Quaternion(), segLens: [100, 60, 53] },
    'index', true, new Vector3(43, 2, -14));
  return { chain, mid, tip };
}

it('moves the bend plane about the actual contact instead of the fingertip center', () => {
  const { chain, mid, tip } = finger();
  const { angles } = chain.swivel(neutral, .18, true);
  const pose = chain.sample(angles);
  expect(pose.mid.distanceTo(chain.original.mid)).toBeGreaterThan(5);
  expect(pose.pin.distanceTo(chain.original.pin)).toBeLessThan(1e-6);
  chain.apply(angles);
  expect(mid.getWorldPosition(new Vector3()).distanceTo(pose.mid)).toBeLessThan(1e-6);
  expect(tip.localToWorld(new Vector3(43, 2, -14)).distanceTo(pose.pin)).toBeLessThan(1e-6);
});

it('preserves contact, bone lengths and hinge stops during direct and unreachable drags', () => {
  const { chain, mid, tip } = finger();
  const start = chain.original;
  const goal = start.mid.clone().add(new Vector3(0, -9, 0));
  const result = chain.drag(neutral, 'mid', goal, true);
  const pose = chain.sample(result.angles);
  expect(pose.mid.distanceTo(goal)).toBeLessThan(.1);
  expect(pose.pin.distanceTo(start.pin)).toBeLessThan(.12);
  const blocked = chain.drag(neutral, 'mid', start.mid.clone().add(new Vector3(0, 9, 0)), true);
  expect(blocked.limited).toBe(true);
  expect(chain.sample(blocked.angles).pin.distanceTo(start.pin)).toBeLessThan(.12);
  const far = chain.drag(result.angles, 'end', new Vector3(-2000, 400, 800), false);
  expect(far.limited).toBe(true);
  const end = chain.sample(far.angles);
  expect(end.root.distanceTo(end.mid)).toBeCloseTo(100);
  expect(end.mid.distanceTo(end.tip)).toBeCloseTo(60);
  expect(end.tip.distanceTo(end.end)).toBeCloseTo(53);
  chain.apply(far.angles);
  const limits = strokeLimits('index', true);
  for (const [joint, [lo, hi]] of [[mid, limits.middle], [tip, limits.distal]] as const) {
    expect(-joint.rotation.y).toBeCloseTo(MathUtils.clamp(-joint.rotation.y, lo, hi));
  }
});

it('turns a hinge in one-degree increments without adding sideways rotation or sliding the pin', () => {
  const { chain } = finger();
  const degree = Math.PI / 180;
  const { angles } = chain.rotate(neutral, 'mid', 1, degree, true);
  expect(angles[5]).toBeCloseTo(degree, 5);
  expect(chain.sample(angles).pin.distanceTo(chain.original.pin)).toBeLessThan(.12);
  expect(chain.rotate(angles, 'mid', 2, degree, true).angles).toEqual(angles);
});

it('round trips keyed adjustments without leaking across fingers, hands or moves', () => {
  const keys: Frame[] = [ { track: 'tLL1', time: 500, angles: [0, 0, .11234, 0, 0, 0, 0], pinned: true },
    { track: 'tLL1', time: 1000, angles: [0, 0, .2, 0, 0, 0, 0], pinned: true } ];
  const decoded = editParsers.frames.parse(editParsers.frames.serialize(keys));
  expect(decoded).toEqual(keys);
  const { angles, project } = sampleTrack(keys, 'tLL1', 750);
  expect(angles[2]).toBeCloseTo(.15617);
  const { chain } = finger();
  const p = chain.sample(chain.interpolate(angles, project));
  expect(p.pin.distanceTo(chain.original.pin)).toBeLessThan(.12);
  expect(p.mid.distanceTo(chain.original.mid)).toBeGreaterThan(1);
  expect(sampleTrack(keys, 'tLL1', 1000).angles).toEqual(keys[1].angles);
  for (const track of ['tRL1', 'tLR1', 'tLL2', 'pLL1']) expect(sampleTrack(keys, track, 500).angles).toEqual(neutral);
  expect(editParsers.frames.parse('tLL1.0.0.0.NaN.0.0.0.0')).toBeNull();
});

it('records each left-right pair once while keeping wrist direction, wide layers and finger tricks', () => {
  expect(['L', "L'", 'Lw2', "U'", "U2'", 'F', "M'", "x'"].map(recordingMove))
    .toEqual(["R'", 'R', "Rw2'", 'U', 'U2', "F'", "M'", "x'"]);
  const recordings = recordingMoves.flatMap(move => choices(move).map(trick => shot(move, trick).key));
  expect(new Set(recordings).size).toBe(50);
  for (const move of moves) {
    for (const trick of choices(move)) {
      const take = shot(move, trick), source = shot(take.recording, trick);
      expect(recordings).toContain(source.key);
      expect(source.trick).toBe(trick);
      if (move === source.move) continue;
      expect(source.mirror).toBe(move);
      expect(take.axis).toBe(source.axis);
      // L and R' turn about +X in the same signed direction at opposite depths.
      expect(take.dir).toBe(source.axis === 'x' ? source.dir : -source.dir);
      expect(take.quarters).toBe(source.quarters);
      expect(take.layers).toEqual(source.axis === 'x' ? source.layers.map(n => 2 - n).reverse() : source.layers);
      if (source.driver.kind === 'flick' && take.driver.kind === 'flick') {
        expect(take.driver.hand).not.toBe(source.driver.hand);
        expect(take.driver.finger).toBe(source.driver.finger);
        expect(take.driver.finger2).toBe(source.driver.finger2);
      }
    }
  }
});

it('keeps the first two phones from old links, and shares only A and B with a separate mirror switch', () => {
  const { cams } = cameraParsers;
  expect(slots).toEqual(['A', 'B']);
  expect(cameraParsers.mirror.defaultValue).toBe(false);
  expect(cameraParsers.mirror.parse('true')).toBe(true);
  const plan = cams.parse('-12,44,31,-8,76,36,-65,14,34')!;
  const mirrored = reflectPlan(plan);
  expect(cams.serialize(mirrored)).toBe('12,44,31,8,76,36');
  expect(reflectPlan(mirrored)).toEqual(plan);
  expect(positionCm([0, 0, 30])).toEqual([0, 0, 30]);
  expect(positionCm([90, 0, 30])[0]).toBeCloseTo(30);
  expect(initialPlan(shot("U'", 'middle'))).toEqual(reflectPlan(initialPlan(shot('U', 'middle'))));
  expect(cams.parse('-12,44,31,-8,76,36')).toEqual(plan);
  expect(cams.parse('-12,44,31,-8,76')).toBeNull();
  expect(cams.parse('-12,44,31,-8,91,36')).toBeNull();
  expect(cams.parse('-12,44,31,-8,76,36,-65,91,34')).toBeNull();
});

it('reflects the cube center into phone A through an upright mirror on the suggested side', () => {
  for (const move of moves) {
    const take = shot(move, 'auto');
    const [a] = initialPlan(take);
    const { center, normal } = mirrorSetup(a, take);
    expect(normal.y).toBe(0);
    const incoming = center.clone().normalize();
    const outgoing = new Vector3(...positionCm(a)).sub(center).normalize();
    expect(incoming.reflect(normal).distanceTo(outgoing)).toBeLessThan(1e-8);
    const source = shot(take.recording, take.trick);
    if (source.move !== move) {
      const reference = mirrorSetup(initialPlan(source)[0], source);
      expect(center.x, move).toBeCloseTo(-reference.center.x);
      expect(center.z, move).toBeCloseTo(reference.center.z);
    }
  }
});

it('keeps the mirror and the cube in frame on A including steep saved views', () => {
  const take = shot("F'", 'auto');
  const views: Placement[] = [initialPlan(take)[0], [-5, 63, 31], [90, -80, 22], [0, 85, 22], [0, 0, 58]];
  for (const a of views) {
    const { center, normal, direction, up, fov } = mirrorSetup(a, take);
    const eye = new PerspectiveCamera(verticalFov(fov), monitorAspect, .1, 200);
    eye.position.set(...positionCm(a));
    eye.up.copy(up);
    eye.lookAt(eye.position.clone().add(direction));
    eye.updateMatrixWorld();
    const tangent = new Vector3(normal.z, 0, -normal.x);
    const inFrame = (p: Vector3) => {
      p.project(eye);
      expect(Math.max(Math.abs(p.x), Math.abs(p.y)), a.join(',')).toBeLessThan(1);
    };
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const edge = center.clone().addScaledVector(tangent, x * mirrorCm.width / 2);
      edge.y += y * mirrorCm.height / 2;
      inFrame(edge);
      for (const z of [-1, 1]) inFrame(new Vector3(x, y, z).multiplyScalar(cubeMm / 20));
    }
  }
});

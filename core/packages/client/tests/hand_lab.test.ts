import { expect, it } from 'vitest';
import { Group, MathUtils, Quaternion, Vector3 } from 'three';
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

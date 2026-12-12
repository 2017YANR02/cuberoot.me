import { TurningSlabs } from '@/app/[lang]/sim/engine/hands/fourLayerContact';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { measureIndexContact, readDiagnosticPieces } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { FACE, STICKER_CORNER_RADIUS, STICKER_INNER } from '@cuberoot/puzzle-render-core/engine/define';
import { jointSkinContour } from './handKnuckleStrain';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import HandsRig, { gripQuat, type HandDiagnosticFrame, type HandsCubeLike } from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand, type ManoHandData } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { FingerSurfaceSampler, FingerObstacle, FINGER_NAMES, type SkinTriangle } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { segmentAxialRotation, type FingerName, type HandModel } from '@/app/[lang]/sim/engine/hands/handModel';
import type { FingerAnnotation } from '@/lib/alg-finger-marks';
import { homeLeft } from '@/app/[lang]/sim/engine/hands/handPoses';
import { fingerChannels } from '@/app/[lang]/sim/engine/hands/markedFingerMotion';
import { MARKED_FINGER_PROFILES } from '@/app/[lang]/sim/engine/hands/markedFingerPoses';

const files = {
  R: fileURLToPath(new URL('../public/sim/hands/mano/right.mano.json', import.meta.url)),
  L: fileURLToPath(new URL('../public/sim/hands/mano/left.mano.json', import.meta.url)),
};
vi.mock('@/app/[lang]/sim/engine/hands/handModelMano', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handModelMano')>(),
  loadManoHand: async (side: 1 | -1, material: THREE.Material) =>
    buildManoHand(JSON.parse(readFileSync(files[side === -1 ? 'R' : 'L'], 'utf8')) as ManoHandData, side, material),
}));
vi.mock('@/app/[lang]/sim/engine/hands/handModel', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handModel')>(), makeSkinDetailTexture: () => new THREE.Texture(),
}));
vi.mock('@/app/[lang]/sim/engine/hands/bakeHandTexture', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/bakeHandTexture')>(),
  bakeHandTextures: async () => ({ albedo: new THREE.Texture(), bump: new THREE.Texture(), rough: new THREE.Texture() }),
}));
vi.mock('@/app/[lang]/sim/engine/hands/handSkeleton', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handSkeleton')>(), addHandSkeleton: vi.fn(),
}));
const rigs: HandsRig[] = [];
afterEach(() => { for (const rig of rigs) rig.dispose(); rigs.length = 0; });

function nailPoints(model: HandModel, finger: FingerName): THREE.Vector3[] {
  const mesh = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === finger)!;
  const position = mesh.geometry.getAttribute('position');
  return Array.from({ length: position.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
}

function nailTriangles(model: HandModel, finger: FingerName, points = nailPoints(model, finger)): SkinTriangle[] {
  const mesh = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === finger)!;
  const index = mesh.geometry.index!, faces: SkinTriangle[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const triangle = new THREE.Triangle(points[index.getX(i)], points[index.getX(i + 1)], points[index.getX(i + 2)]);
    faces.push({ triangle, box: new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]) });
  }
  return faces;
}

function contacts(model: HandModel, sampler: FingerSurfaceSampler, finger: FingerName, nail = false) {
  const mesh = nail ? model.nailMeshes!.find(mesh => mesh.userData.nail.finger === finger)!
    : model.meshes.find(mesh => (mesh as THREE.SkinnedMesh).isSkinnedMesh)!;
  const position = mesh.geometry.getAttribute('position'), normal = mesh.geometry.getAttribute('normal');
  const candidates = nail ? nailPoints(model, finger).map((point, vertex) => ({ point, vertex, pad: normal.getZ(vertex) < -.5 }))
    : sampler.samplePoints(finger);
  return candidates.filter(p => p.pad).map(({ point, vertex }) => {
    const n = new THREE.Vector3().fromBufferAttribute(position, vertex).add(new THREE.Vector3().fromBufferAttribute(normal, vertex));
    if (!nail) (mesh as THREE.SkinnedMesh).applyBoneTransform(vertex, n);
    return { point, vertex, normal: n.applyMatrix4(mesh.matrixWorld).sub(point).normalize() };
  });
}

function contactDistance(model: HandModel, sampler: FingerSurfaceSampler, finger: FingerName, nail: boolean, target: THREE.Vector3, normal: THREE.Vector3, facingLimit = -.9): number {
  const mesh = nail ? model.nailMeshes!.find(mesh => mesh.userData.nail.finger === finger)!
    : model.meshes.find(mesh => (mesh as THREE.SkinnedMesh).isSkinnedMesh)!;
  const points = new Map(contacts(model, sampler, finger, nail).map(p => [p.vertex, p]));
  const index = mesh.geometry.index!, triangle = new THREE.Triangle(), closest = new THREE.Vector3(), weights = new THREE.Vector3();
  let distance = Infinity;
  for (let i = 0; i < index.count; i += 3) {
    const a = points.get(index.getX(i)), b = points.get(index.getX(i + 1)), c = points.get(index.getX(i + 2));
    if (!a || !b || !c) continue;
    // The closest point can face away even when a nearby vertex on the
    // same dorsal surface faces the sticker, especially at a nail edge.
    for (const vertex of [a, b, c]) {
      if (vertex.normal.dot(normal) < facingLimit) distance = Math.min(distance, vertex.point.distanceTo(target));
    }
    triangle.set(a.point, b.point, c.point).closestPointToPoint(target, closest);
    triangle.getBarycoord(closest, weights);
    const facing = a.normal.clone().multiplyScalar(weights.x).addScaledVector(b.normal, weights.y).addScaledVector(c.normal, weights.z).normalize();
    if (facing.dot(normal) < facingLimit) distance = Math.min(distance, closest.distanceTo(target));
  }
  return distance;
}

// Exact union of the moving two-layer slab and the stationary third layer.
function penetration(points: readonly THREE.Vector3[], axis: 'y' | 'z', angle: number): number {
  const inverse = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(axis === 'y' ? 0 : 0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0), angle);
  let worst = -Infinity;
  for (const p of points) {
    const q = p.clone().applyQuaternion(inverse);
    const moving = axis === 'y' ? Math.min(96 - Math.abs(q.x), 64 - Math.abs(p.y - 32), 96 - Math.abs(q.z))
      : Math.min(96 - Math.abs(q.x), 96 - Math.abs(q.y), 64 - Math.abs(p.z - 32));
    const fixed = axis === 'y' ? Math.min(96 - Math.abs(p.x), 32 - Math.abs(p.y + 64), 96 - Math.abs(p.z))
      : Math.min(96 - Math.abs(p.x), 96 - Math.abs(p.y), 32 - Math.abs(p.z + 64));
    worst = Math.max(worst, moving, fixed);
  }
  return worst;
}

const cases = [
  { name: 'middle pad B5 to L', annotation: { finger: 'middle' }, axis: 'y', dir: -1, grip: 'halfDown', hand: 'L', finger: 'middle', end: 90 },
  { name: 'middle nail L3 to B', annotation: { finger: 'middle', contact: 'nail' }, axis: 'y', dir: 1, grip: 'down', hand: 'L', finger: 'middle', end: 75 },
  { name: 'lower thumb pushes U5 with the index on D8', annotation: { finger: 'thumb' }, axis: 'z', dir: 1, grip: 'down', hand: 'R', finger: 'thumb', end: 90 },
  { name: 'upper thumb pushes U5 with the index on D8', annotation: { finger: 'thumb' }, axis: 'z', dir: 1, grip: 'up', hand: 'R', finger: 'thumb', end: 90 },
] as const;
const opposite = (side: 'L' | 'R'): 'L' | 'R' => side === 'L' ? 'R' : 'L';
const verifiedCases = cases.flatMap(spec => {
  const direct = { ...spec, mirrored: false };
  if (spec.name.startsWith('lower')) return [direct];
  return [direct, { ...direct, mirrored: true, hand: opposite(spec.hand),
    name: 'mirror ' + spec.name, dir: -spec.dir as 1 | -1 }];
});

it.each(MARKED_FINGER_PROFILES.filter(p => p.side === 'L' && p.finger === 'middle' && p.axis === 'y' && !p.singleUpper && !p.opposingPinch && p.id !== 'middle-nail-back-wide'))(
  '$id seats the hand on the driven row before the index clears and the middle finger engages', profile => {
    const home = homeLeft().fingers;
    const neutral = FINGER_NAMES.flatMap(name => fingerChannels(home[name]));
    const approach = profile.handApproach!;
    const height = Math.min(...approach.map(row => row[2]));
    const seated = approach.findIndex(row => row[2] === height);
    expect(height).toBeLessThan(0);
    expect(seated).toBeGreaterThan(0);
    expect(approach[0][2]).toBeCloseTo(0, 9);
    for (const [i, row] of approach.entries()) {
      expect([row[1], ...row.slice(3, 7)]).toEqual([0, 0, 0, 0, 0]);
      expect(row.at(-1)).toBe(row[2]);
      expect(row[2]).toBeLessThanOrEqual(approach[Math.max(0, i - 1)][2]);
      if (i <= seated) {
        row.slice(7, 57).forEach((angle, j) => expect(angle).toBeCloseTo(neutral[j], 10));
      }
    }
    const indexSet = approach[seated + 1];
    expect(indexSet.slice(17, 27)).not.toEqual(neutral.slice(10, 20));
    expect(indexSet.slice(27, 37)).toEqual(neutral.slice(20, 30));
    for (const row of [...approach.slice(seated + 1), ...profile.handTurn!]) {
      expect(row[2]).toBe(height);
      expect(row.slice(17, 27)).toEqual(indexSet.slice(17, 27));
      expect(row.slice(37, 47)).toEqual(indexSet.slice(37, 47));
    }
    for (const row of [...approach, ...profile.handTurn!, ...profile.handReturn!]) {
      expect(row.slice(7, 17)).toEqual(neutral.slice(0, 10));
      expect(row.slice(47, 57)).toEqual(neutral.slice(40));
    }
    expect(profile.handReturn!.at(-1)!.slice(7, 57)).toEqual(neutral);
  },
);

it('seats the back-wide thumb from a stationary down grip', () => {
  const p = MARKED_FINGER_PROFILES.find(profile => profile.id === 'middle-nail-back-wide')!;
  const home = homeLeft().fingers;
  for (const row of [...p.handApproach!, ...p.handTurn!, ...p.handReturn!]) {
    expect(row.slice(1, 7)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(row.at(-1)).toBe(0);
    expect(row.slice(17, 27)).toEqual(fingerChannels(home.index));
  }
  const thumb = (row: readonly number[]) => row.slice(7, 17);
  const seated = thumb(p.handApproach!.at(-1)!);
  expect(seated).not.toEqual(fingerChannels(home.thumb));
  for (const row of p.handTurn!) expect(thumb(row)).toEqual(seated);
  expect(thumb(p.handReturn!.at(-1)!)).toEqual(fingerChannels(home.thumb));
});

describe.skipIf(!existsSync(files.R) || !existsSync(files.L))('marked MANO gestures', () => {
  it('uses the left home F′ finger path for the closing wide f′', async () => {
    // Step eleven leaves the left hand in home grip. Compare at equal layer
    // angles and preparation / return times, including the actual hand bones.
    const run = async (layers: number[]) => {
      const rig = new HandsRig(); rigs.push(rig);
      const groups = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
      const cube = { order: 3, table: { groups: { x: groups(), y: groups(), z: groups() } } };
      rig.attachCube(cube); rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      const samples: number[][] = [];
      const sample = (dt: number) => {
        rig.tick(dt);
        const hand = frame.models.L;
        samples.push([hand.group, ...FINGER_NAMES.flatMap(name => {
          const f = hand.fingers[name];
          return [f.root, f.mid, f.tip];
        })].flatMap(b => [...b.position.toArray(), ...b.quaternion.toArray()]));
      };
      sample(0);
      expect(rig.prepareTwist('z', layers, -1)).toBe(true);
      for (let i = 0; i < 50; i++) sample(10);
      expect(rig.prepareTwist('z', layers, -1)).toBe(false);
      for (let i = 1; i <= 180; i++) {
        for (const layer of layers) cube.table.groups.z[layer].angle = -i * Math.PI / 360;
        sample(4);
      }
      expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand: 'L', finger: 'index', style: 'topPush' });
      for (const layer of layers) cube.table.groups.z[layer].angle = 0;
      for (let i = 0; i < 60; i++) sample(10);
      return samples;
    };
    expect(await run([1, 2])).toEqual(await run([2]));
  });

  it.each([
    { grip: 'half', dir: -1, marked: true },
    { grip: 'halfDown', dir: -1, marked: true },
    { grip: 'halfDown', dir: 1, marked: false },
    { grip: 'halfDown', dir: -1, marked: false },
  ] as const)('seats the right $grip thumb on B6 for an upper wide turn (dir $dir, marked $marked)', async ({ grip, dir, marked }) => {
    const rig = new HandsRig(); rigs.push(rig);
    const layers = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
    const groups = { x: layers(), y: layers(), z: layers() };
    rig.attachCube({ order: 3, table: { groups } }); rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    rig.setGrips(gripQuat(grip), gripQuat('home'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(f => { frame = f; }); rig.tick(0);
    const right = new FingerSurfaceSampler(frame.models.R);
    const faces = [FACE.B, FACE.F].flatMap(face => [-64, 0, 64].map((y, row) => ({
      initial: (face === FACE.B ? 2 : 20) + row * 3, faces: [face],
      matrix: new THREE.Matrix4().makeTranslation(64, y, face === FACE.B ? -64 : 64),
    })));
    const palm = frame.models.R.group, home = palm.position.clone(), orientation = palm.quaternion.clone().normalize();
    const fingers = frame.models.R.fingers;
    const ring = fingers.ring.root.quaternion.clone(), pinky = fingers.pinky.root.quaternion.clone();
    const check = (turn: boolean) => {
      const pieces = turn ? faces.filter(p => p.matrix.elements[13] === -64) : faces;
      expect(palm.position.x).toBeCloseTo(home.x, 7);
      expect(palm.position.z).toBeCloseTo(home.z, 7);
      expect(palm.quaternion.clone().normalize().angleTo(orientation)).toBeLessThan(1e-6);
      if (turn) expect(home.y - palm.position.y).toBeCloseTo(35.6, 6);
      expect(fingers.ring.root.quaternion.angleTo(ring)).toBeLessThan(THREE.MathUtils.degToRad(6));
      expect(fingers.pinky.root.quaternion.angleTo(pinky)).toBeLessThan(THREE.MathUtils.degToRad(2));
      const index = new FingerObstacle([...right.sample('index'), ...nailTriangles(frame.models.R, 'index')]);
      expect(index.intersections([...right.sample('middle'), ...nailTriangles(frame.models.R, 'middle')])).toBe(0);
      for (const finger of FINGER_NAMES) {
        const points = [...right.samplePoints(finger).map(p => p.point), ...nailPoints(frame.models.R, finger)];
        expect(penetration(points, 'y', groups.y[2].angle), finger + ' sliding clearance').toBeLessThanOrEqual(.1);
      }
      for (const [name, sign, slot] of [['thumb', -1, 'B6'], ['middle', 1, 'F8']] as const) {
        const points = right.samplePoints(name);
        // A sliding pad can cross the plastic seam between two stickers.
        const gaps = points.filter(p => p.pad && Math.abs(p.point.x) <= 96 && Math.abs(p.point.y) <= 96)
          .map(p => sign * p.point.z - 96).filter(gap => gap >= 0);
        expect(Math.min(...gaps), name + ' sliding pad').toBeLessThanOrEqual(2.5);
        if (turn) {
          const pad = measureIndexContact(points, pieces).contacts.find(c => c.currentSlot === slot);
          expect(pad, name + ' on ' + slot).toBeDefined();
          if (!marked && name === 'thumb') expect(pad!.gapU).toBeLessThan(.5);
        }
      }
    };
    const prepare = () => rig.prepareTwist('y', [1, 2], dir, 1, false, undefined, false, marked ? { finger: 'middle' } : undefined);
    expect(prepare()).toBe(true);
    for (let i = 0; i < 45; i++) { rig.tick(5); check(false); }
    rig.prepareTwist('x', [2], 1);
    for (let i = 0; i < 140; i++) { rig.tick(5); check(false); }
    expect(frame.models.R.group.position.distanceTo(home)).toBeLessThan(.001);
    expect(prepare()).toBe(true);
    for (let i = 0; i < 110; i++) { rig.tick(5); check(false); }
    expect(prepare()).toBe(false);
    for (let degree = 1; degree <= 90; degree++) {
      groups.y[1].angle = groups.y[2].angle = dir * THREE.MathUtils.degToRad(degree); rig.tick(0); check(true);
    }
    groups.y[1].angle = groups.y[2].angle = 0;
    for (let i = 0; i < 200; i++) { rig.tick(5); check(false); }
    expect(frame.models.R.group.position.distanceTo(home)).toBeLessThan(.001);
  });

  it.each([
    { move: 'u', dir: 1, driver: 'L', support: 'R', from: 'F3', brace: 'F8' },
    { move: 'u′', dir: -1, driver: 'R', support: 'L', from: 'F5', brace: 'F6' },
  ] as const)('pulls italic $move from $from while the other thumb braces $brace', async ({ dir, driver, support, from, brace }) => {
    const rig = new HandsRig(), cube = new Cube(3, false, { useStackKernel: false }); rigs.push(rig);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } } }); rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      // The preceding lesson may have rendered a different wrist pose before the seek.
      rig.setGrips(gripQuat('down'), gripQuat('up')); rig.tick(0, false, false);
      rig.updateMatrixWorld(true);
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; }); rig.tick(0, false, false);
      const sides = ['L', 'R'] as const;
      const pads = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
      const anchors = sides.flatMap(side => {
        const model = frame.models[side], ring = model.fingers.ring;
        return [model.group, ring.root, ring.mid, ring.tip].map(bone => {
          bone.updateWorldMatrix(true, false);
          return { bone, start: bone.matrixWorld.clone() };
        });
      });
      const checkAnchors = () => {
        for (const { bone, start } of anchors) {
          bone.updateWorldMatrix(true, false);
          expect(Math.max(...bone.matrixWorld.elements.map((v, i) => Math.abs(v - start.elements[i])))).toBeLessThan(1e-6);
        }
      };
      const heights = () => sides.flatMap(side => (['index', 'middle'] as const).map(name => {
        const finger = frame.models[side].fingers[name];
        return finger.tip.localToWorld(finger.tipOffset!.clone()).y;
      }));
      const entry = heights();
      const prepare = () => rig.prepareTwist('y', [1, 2], dir, 1, false, undefined, false, { finger: 'thumb' });
      for (let i = 0; i < 180 && prepare(); i++) {
        expect(rig.getMarkedMotionProblem()).toBeNull();
        rig.tick(1000 / 60, false, false);
        checkAnchors();
      }
      expect(prepare()).toBe(false);
      expect(frame.marked).toMatchObject({ hand: driver, finger: 'thumb', contact: 'pad', releaseDegrees: 30 });
      const groups = cube.table.groups.y.slice(1), slabs = new TurningSlabs();
      const thumb = frame.models[driver].fingers.thumb;
      let previousTip: THREE.Quaternion | undefined, releaseJoint: THREE.Quaternion | undefined;
      const checkReleaseRoll = () => {
        const tip = thumb.tip.getWorldQuaternion(new THREE.Quaternion());
        releaseJoint ??= thumb.tip.quaternion.clone().invert();
        // Measure twist along the distal bone, independently of its normal hinge flexion.
        const jointRoll = segmentAxialRotation(releaseJoint.clone().multiply(thumb.tip.quaternion), thumb.tipOffset!);
        expect(jointRoll).not.toBeNull();
        expect(Math.abs(THREE.MathUtils.radToDeg(jointRoll!))).toBeLessThan(.01);
        if (previousTip) {
          const stepRoll = segmentAxialRotation(previousTip.invert().multiply(tip), thumb.tipOffset!);
          expect(stepRoll).not.toBeNull();
          expect(Math.abs(THREE.MathUtils.radToDeg(stepRoll!))).toBeLessThan(.3);
        }
        previousTip = tip;
      };
      for (const g of groups) g.drag();
      for (let degrees = 0; degrees <= 90; degrees += .5) {
        for (const g of groups) g.angle = dir * THREE.MathUtils.degToRad(degrees);
        rig.tick(0, false, false); checkAnchors();
        if (degrees >= 30) checkReleaseRoll();
        heights().forEach((height, i) => {
          expect(height - entry[i]).toBeGreaterThan(0);
          expect(height - entry[i]).toBeLessThan(8);
        });
        const pieces = readDiagnosticPieces(cube);
        const checkSupport = (side: 'L' | 'R', finger: 'ring' | 'thumb', slot: string) => {
          const contact = measureIndexContact(pads[side].samplePoints(finger), pieces);
          expect(contact.contacts.map(c => c.stickerId), side + ' ' + finger + ' at ' + degrees).toContain(slot);
        };
        checkSupport(support, 'thumb', brace); checkSupport('R', 'ring', 'B6'); checkSupport('L', 'ring', 'B8');
        const driving = measureIndexContact(pads[driver].samplePoints('thumb'), pieces);
        if (degrees <= 30) expect(driving.contacts.map(c => c.stickerId), 'drive at ' + degrees).toContain(from);
        if (degrees >= 38) expect(driving.contacts.map(c => c.stickerId)).not.toContain(from);
        slabs.set({ axis: 'y', layers: [1, 2], angle: groups[0].angle }, 3);
        const skinAndNail = [...pads[driver].samplePoints('thumb').map(p => p.point), ...nailPoints(frame.models[driver], 'thumb')];
        expect(Math.max(...skinAndNail.map(p => slabs.cubeletDepth(p))), driver + ' thumb at ' + degrees).toBeLessThan(.1);
        const index = new FingerObstacle(pads[driver].sampleWithNail('index'));
        expect(index.intersections(pads[driver].sampleWithNail('thumb')), driver + ' thumb/index at ' + degrees).toBe(0);
      }
      for (const g of groups) g.drop();
      for (let i = 0; i < 160; i++) {
        rig.tick(8, false, false);
        checkAnchors();
        checkReleaseRoll();
      }
      expect(frame.marked).toBeFalsy();
      expect(frame.grips).toEqual({ L: 'home', R: 'home' });
    } finally { cube.dispose(); }
  });

  it.each([-1, 1] as const)('drives a back-wide quarter with the mirrored middle nail in direction %i', async dir => {
    const driver = dir < 0 ? 'R' : 'L';
    const rig = new HandsRig(), cube = new Cube(3); rigs.push(rig);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister }); rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      rig.setGrips(gripQuat(driver === 'R' ? 'down' : 'home'), gripQuat(driver === 'L' ? 'down' : 'home'));
      rig.tick(0);
      const finger = frame.models[driver].fingers.middle;
      const orientation = () => finger.tip.getWorldQuaternion(new THREE.Quaternion());
      const down = orientation();
      const index = frame.models[driver].fingers.index;
      const braceBones = [...(index.meta ? [index.meta] : []), index.root, index.mid, index.tip]
        .map(bone => ({ bone, rotation: bone.quaternion.clone(), position: bone.position.clone() }));
      const sameDownGrip = () => {
        for (const { bone, rotation, position } of braceBones) {
          expect(bone.quaternion.angleTo(rotation)).toBeLessThan(1e-6);
          expect(bone.position.distanceTo(position)).toBeLessThan(1e-6);
        }
      };
      const thumbContour = jointSkinContour(frame.models[driver], 'thumb', 'tip');
      const checkThumbSkin = () => {
        const { fold, minAreaRatio } = thumbContour();
        expect(fold).toBeLessThan(16);
        expect(minAreaRatio).toBeGreaterThan(.73);
      };
      const downWrist = frame.models[driver].group.position.clone();
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      rig.tick(0);
      const support = opposite(driver), wrist = frame.models[support].group;
      const origin = wrist.position.clone(), rotation = wrist.quaternion.clone();
      const resting = frame.models[support].fingers;
      const fixedBones = [resting.thumb, resting.middle, resting.ring, resting.pinky]
        .flatMap(f => [f.root, f.mid, f.tip]).map(bone => ({ bone, original: bone.quaternion.clone() }));
      const indexTip = () => resting.index.tip.localToWorld(resting.index.tipOffset!.clone());
      const originalIndex = indexTip();
      const model = frame.models[driver], surface = new FingerSurfaceSampler(model);
      const checkSupport = () => {
        expect(frame.grips[support]).toBe('home');
        for (const { bone, original } of fixedBones) expect(bone.quaternion.angleTo(original)).toBeLessThan(1e-4);
        expect(wrist.position.distanceTo(origin)).toBeLessThan(1e-6);
        expect(wrist.quaternion.angleTo(rotation)).toBeLessThan(1e-6);
      };
      const checkBraceClearance = () => {
        if (!frame.marked) return;
        if (frame.grips[driver] === 'down' && !rig.isRegripping) {
          sameDownGrip();
          checkThumbSkin();
          expect(model.group.position.distanceTo(downWrist)).toBeLessThan(1e-6);
        }
        const pieces = readDiagnosticPieces(cube);
        for (const digit of ['index', 'thumb'] as const) {
          const nail = nailPoints(model, digit).map((point, vertex) => ({ point, vertex, pad: false }));
          const contact = measureIndexContact([...surface.samplePoints(digit), ...nail], pieces);
          expect(contact.penetration.depthU, digit).toBeLessThan(.1);
        }
      };
      const prepare = () => rig.prepareTwist('z', [0, 1], dir, 1, false, undefined, false, { finger: 'middle', contact: 'nail' });
      for (let i = 0; i < 300 && prepare(); i++) {
        rig.tick(8, false, false);
        checkSupport();
        checkBraceClearance();
        const obstacle = new FingerObstacle(surface.sampleWithNail('index'));
        expect(obstacle.intersections(surface.sampleWithNail('middle')), 'preparation at ' + i * 8 + ' ms').toBe(0);
      }
      expect(prepare(), String(rig.getMarkedMotionProblem())).toBe(false);
      expect(frame.marked).toMatchObject({ hand: driver, finger: 'middle', contact: 'nail' });
      expect(frame.grips).toEqual(driver === 'R' ? { L: 'home', R: 'down' } : { L: 'down', R: 'home' });
      const profile = MARKED_FINGER_PROFILES.find(p => p.id === frame.marked!.profile)!;
      const start = new THREE.Vector3(...(driver === 'R' ? profile.mirroredStart! : profile.start));
      const normal = new THREE.Vector3(-dir, 0, 0);
      start.applyAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
      const thumbnail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'thumb')!;
      const positions = thumbnail.geometry.getAttribute('position');
      // Corresponding outer and inner plate vertices give the dorsal direction even on the curved rim.
      const nailDorsal = new THREE.Vector3().fromBufferAttribute(positions, 0)
        .sub(new THREE.Vector3().fromBufferAttribute(positions, thumbnail.geometry.userData.nailPlateVertexCount)).normalize();
      const anchor = (digit: 'thumb' | 'index') => {
        const sticker = digit === 'thumb' ? (driver === 'R' ? 'D2' : 'D0') : (driver === 'R' ? 'U8' : 'U6');
        const pieces = readDiagnosticPieces(cube);
        const contact = measureIndexContact(surface.samplePoints(digit), pieces);
        expect(contact.penetration.depthU).toBeLessThan(.1);
        const seated = contact.contacts.find(c => c.stickerId === sticker);
        expect(seated?.gapU, sticker).toBeLessThan(1.5);
        if (digit === 'thumb') {
          const outward = new THREE.Vector3(...seated!.normalCube);
          expect(Math.hypot(...seated!.uvU), sticker).toBeLessThan(25);
          expect(surface.vertexNormal(digit, seated!.witnessVertex, new THREE.Matrix4())!.dot(outward)).toBeLessThan(-.9);
          expect(nailDorsal.clone().transformDirection(thumbnail.matrixWorld).dot(outward)).toBeGreaterThan(.9);
          const nail = nailPoints(model, digit).map((point, vertex) => ({ point, vertex, pad: true }));
          expect(measureIndexContact(nail, pieces).nearest?.distanceToRectangleU).toBeGreaterThan(12);
        }
        return new THREE.Vector3(...seated!.pointCube);
      };
      const planted = { thumb: anchor('thumb'), index: anchor('index') };
      const lifted = indexTip();
      expect(lifted.y).toBeGreaterThan(originalIndex.y);
      expect(lifted.distanceTo(originalIndex)).toBeLessThan(8);
      const groups = z.slice(0, 2), axis = new THREE.Vector3(0, 0, -1);
      const seated = orientation();
      let previous = seated, totalRoll = 0;
      for (const group of groups) group.drag();
      for (let degrees = 0; degrees <= 90; degrees += .5) {
        const angle = dir * THREE.MathUtils.degToRad(Math.max(.0001, degrees));
        for (const group of groups) group.angle = angle;
        rig.tick(8, false, false);
        checkSupport();
        expect(indexTip().distanceTo(lifted)).toBeLessThan(.1);
        sameDownGrip();
        checkThumbSkin();
        expect(model.group.position.distanceTo(downWrist)).toBeLessThan(1e-6);
        for (const digit of ['index', 'thumb'] as const) expect(anchor(digit).distanceTo(planted[digit])).toBeLessThan(.1);
        const current = orientation();
        totalRoll += Math.abs(segmentAxialRotation(previous.clone().invert().multiply(current), finger.tipOffset!) ?? Infinity);
        previous = current;
        expect(THREE.MathUtils.radToDeg(down.angleTo(current))).toBeLessThan(16);
        if (degrees <= 34) {
          expect(THREE.MathUtils.radToDeg(seated.angleTo(current))).toBeLessThan(1);
          const gap = contactDistance(model, surface, 'middle', true, start.clone().applyAxisAngle(axis, angle),
            normal.clone().applyAxisAngle(axis, angle), degrees === 0 ? -.9 : -.55);
          expect(gap, 'nail at ' + degrees).toBeLessThan(3);
        }
        const points = nailPoints(model, 'middle').map((point, vertex) => ({ point, vertex, pad: true }));
        const pieces = readDiagnosticPieces(cube);
        if (degrees === 0) expect(measureIndexContact(points, pieces).contacts.map(c => c.stickerId))
          .toContain(driver === 'R' ? 'R1' : 'L1');
        if (degrees >= 42) expect(measureIndexContact(points, pieces).contacts).toHaveLength(0);
        const active = surface.sampleWithNail('middle');
        for (const neighbor of ['index', 'ring'] as const) {
          expect(new FingerObstacle(surface.sampleWithNail(neighbor)).intersections(active), neighbor + ' at ' + degrees).toBe(0);
        }
        for (const name of ['thumb', 'middle', 'ring'] as const) {
          const nail = name === 'middle' ? points : nailPoints(model, name).map((point, vertex) => ({ point, vertex, pad: true }));
          const depth = measureIndexContact([...surface.samplePoints(name), ...nail], pieces).penetration.depthU;
          expect(depth, name + ' at ' + degrees).toBeLessThan(.1);
        }
      }
      expect(THREE.MathUtils.radToDeg(totalRoll)).toBeLessThan(2);
      for (const group of groups) group.drop();
      for (let i = 0; i < 300; i++) {
        rig.tick(8, false, false);
        checkSupport();
        checkBraceClearance();
        const index = new FingerObstacle(surface.sampleWithNail('index'));
        expect(index.intersections(surface.sampleWithNail('middle')), 'middle return at ' + i * 8 + ' ms').toBe(0);
        if (!rig.finishingPlayback && !rig.isRegripping && !frame.marked && frame.grips[driver] === 'home') break;
      }
      expect(frame.marked).toBeFalsy();
      expect(frame.grips).toEqual({ L: 'home', R: 'home' });
    } finally { cube.dispose(); }
  });

  it.each([-1, 1] as const)('drives the marked back-wide turn with the middle pad in direction %i', async dir => {
    const driver = dir < 0 ? 'R' : 'L', sticker = dir < 0 ? 'D5' : 'D3';
    const rig = new HandsRig(), cube = new Cube(3); rigs.push(rig);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister }); rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      const prepare = () => rig.prepareTwist('z', [0, 1], dir, 1, false, undefined, false, { finger: 'middle' });
      for (let i = 0; i < 300 && prepare(); i++) rig.tick(8, false, false);
      expect(prepare()).toBe(false);
      expect(frame.grips[driver]).toBe('up');
      const model = frame.models[driver], skin = new FingerSurfaceSampler(model);
      const sample = () => {
        const pieces = readDiagnosticPieces(cube);
        const pad = measureIndexContact(skin.samplePoints('middle'), pieces);
        const nail = measureIndexContact(nailPoints(model, 'middle').map((point, vertex) => ({ point, vertex, pad: true })), pieces);
        expect(Math.max(pad.penetration.depthU, nail.penetration.depthU)).toBeLessThanOrEqual(.1);
        return { pad, nail };
      };
      const groups = cube.table.groups.z.slice(0, 2);
      for (const group of groups) group.drag();
      for (let angle = 0; angle <= 90; angle += .5) {
        for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(Math.max(.0001, angle));
        rig.tick(8, false, false);
        expect(frame.marked).toMatchObject({ hand: driver, finger: 'middle', contact: 'pad' });
        const { pad, nail } = sample();
        expect(nail.contacts).toHaveLength(0);
        if (angle <= 30) expect(pad.contacts.map(c => c.stickerId), 'drive at ' + angle).toContain(sticker);
        if (angle >= 32) expect(pad.contacts, 'release at ' + angle).toHaveLength(0);
      }
      for (const group of groups) group.drop();
      for (let i = 0; i < 300; i++) {
        rig.tick(8, false, false);
        sample();
        if (!frame.marked && frame.grips[driver] === 'home' && !rig.isReachRetreating) break;
      }
      expect(frame.marked).toBeFalsy();
      expect(frame.grips).toEqual({ R: 'home', L: 'home' });
    } finally { cube.dispose(); }
  });

  it.each([
    ['L', 'home'], ['L', 'up'], ['R', 'home'], ['R', 'up'],
  ] as const)('pulls italic back-wide with the %s thumb from %s grip', async (driver, entry) => {
    const brace = opposite(driver), dir = driver === 'L' ? -1 : 1;
    const sticker = driver === 'L' ? 'U3' : 'U5';
    const rig = new HandsRig(), cube = new Cube(3); rigs.push(rig);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister }); rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(driver === 'R' ? entry : 'home'), gripQuat(driver === 'L' ? entry : 'home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; }); rig.tick(0, false, false);
      const support = frame.models[brace], { thumb, ring } = support.fingers;
      const fixed = [support.group, thumb.root, thumb.mid, thumb.tip, ring.root, ring.mid, ring.tip]
        .map(bone => ({ bone, start: bone.matrixWorld.clone() }));
      const free = (['index', 'middle', 'pinky'] as const).map(name => {
        const joint = support.fingers[name], tip = () => joint.tip.localToWorld(joint.tipOffset!.clone());
        return { joint, tip, start: tip(), middle: joint.mid.quaternion.clone(), distal: joint.tip.quaternion.clone() };
      });
      const checkBrace = () => {
        for (const { bone, start } of fixed) expect(bone.matrixWorld.elements).toEqual(start.elements);
        for (const { joint, middle, distal } of free) {
          expect(joint.mid.quaternion.angleTo(middle)).toBeLessThan(1e-6);
          expect(joint.tip.quaternion.angleTo(distal)).toBeLessThan(1e-6);
        }
      };
      const prepare = () => rig.prepareTwist('z', [0, 1], dir, 1, false, undefined, false, { finger: 'thumb' });
      for (let i = 0; i < 300 && prepare(); i++) { rig.tick(8, false, false); checkBrace(); }
      expect(prepare()).toBe(false);
      expect(frame.marked).toMatchObject({ hand: driver, finger: 'thumb', contact: 'pad' });
      expect(frame.grips).toEqual({ [driver]: 'up', [brace]: 'home' });
      const drivingSurface = new FingerSurfaceSampler(frame.models[driver]);
      const groups = cube.table.groups.z.slice(0, 2);
      for (const g of groups) g.drag();
      for (let degrees = 0; degrees <= 90; degrees++) {
        for (const g of groups) g.angle = dir * THREE.MathUtils.degToRad(Math.max(.0001, degrees));
        rig.tick(8, false, false);
        checkBrace();
        for (const { tip, start } of free) {
          const point = tip();
          expect(point.y).toBeGreaterThan(start.y);
          expect(point.distanceTo(start)).toBeLessThan(6);
        }
        const pieces = readDiagnosticPieces(cube);
        const drivenStickers = measureIndexContact(drivingSurface.samplePoints('thumb'), pieces).contacts.map(c => c.stickerId);
        if (degrees <= 30) expect(drivenStickers, 'drive at ' + degrees).toContain(sticker);
        if (degrees >= 38) expect(drivenStickers).not.toContain(sticker);
      }
      for (const g of groups) g.drop();
      for (let i = 0; i < 250; i++) { rig.tick(8, false, false); checkBrace(); }
      for (const { tip, start } of free) expect(tip().distanceTo(start)).toBeLessThan(1e-6);
      expect(frame.marked).toBeFalsy();
      expect(frame.grips).toEqual({ [driver]: entry, [brace]: 'home' });
    } finally { cube.dispose(); }
  });

  it.each([
    { move: 'd', dir: -1, driver: 'R', sticker: 'F5' },
    { move: 'd′', dir: 1, driver: 'L', sticker: 'F3' },
  ] as const)('pushes italic $move from $sticker with the $driver thumb', async ({ dir, driver, sticker }) => {
    const rig = new HandsRig(), cube = new Cube(3); rigs.push(rig);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; }); rig.tick(0, false, false);
      const prepare = () => rig.prepareTwist('y', [0, 1], dir, 1, false, undefined, false, { finger: 'thumb' });
      for (let i = 0; i < 250 && prepare(); i++) rig.tick(8, false, false);
      expect(prepare()).toBe(false);
      expect(frame.marked).toMatchObject({ hand: driver, finger: 'thumb', contact: 'pad' });
      const surface = new FingerSurfaceSampler(frame.models[driver]);
      const groups = y.slice(0, 2);
      for (const group of groups) group.drag();
      for (let degrees = 0; degrees <= 90; degrees++) {
        for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(Math.max(.0001, degrees));
        rig.tick(8, false, false);
        const measurement = measureIndexContact(surface.samplePoints('thumb'), readDiagnosticPieces(cube));
        expect(measurement.contacts.map(c => c.stickerId), 'thumb at ' + degrees).toContain(sticker);
        expect(new FingerObstacle(surface.sampleWithNail('index')).intersections(surface.sampleWithNail('thumb'))).toBe(0);
      }
      for (const group of groups) group.drop();
      for (let i = 0; i < 250 && frame.marked; i++) rig.tick(8, false, false);
      expect(frame.marked).toBeFalsy();
      expect(frame.grips).toEqual({ L: 'home', R: 'home' });
    } finally { cube.dispose(); }
  });

  it.each(verifiedCases)('$name keeps the calibrated contacts and clears the puzzle', async spec => {
    const rig = new HandsRig(); rigs.push(rig);
    const layers = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
    const cube: HandsCubeLike = { order: 3, table: { groups: { x: layers(), y: layers(), z: layers() } } };
    rig.attachCube(cube); rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    rig.setGrips(gripQuat(spec.mirrored ? 'home' : spec.grip), gripQuat(spec.mirrored ? spec.grip : 'home'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(f => { frame = f; }); rig.tick(0);
    const surfaces = { R: new FingerSurfaceSampler(frame.models.R), L: new FingerSurfaceSampler(frame.models.L) };
    const prepare = () => rig.prepareTwist(spec.axis, [1, 2], spec.dir, 1, false, undefined, false, spec.annotation as FingerAnnotation);
    const supportSide = spec.mirrored ? 'L' : 'R', middleSide = opposite(supportSide);
    const flipX = (x: number) => spec.mirrored ? -x : x;
    const indexPadCenter = () => {
      const pad = surfaces[middleSide].samplePoints('index').filter(sample => sample.pad);
      return pad.reduce((sum, sample) => sum.add(sample.point), new THREE.Vector3()).divideScalar(pad.length);
    };
    // Include the skin shared by the palm and finger roots in the down-grip
    // comparison. A frozen skeleton alone can still show a pinched knuckle.
    const skinPoints = (mesh: THREE.SkinnedMesh) => {
      const positions = mesh.geometry.getAttribute('position');
      return Array.from({ length: positions.count }, (_, i) => {
        const point = new THREE.Vector3().fromBufferAttribute(positions, i);
        return mesh.applyBoneTransform(i, point).applyMatrix4(mesh.matrixWorld);
      });
    };
    const supportModel = frame.models[supportSide];
    supportModel.group.updateMatrixWorld(true);
    const downSkin = spec.grip === 'down' && spec.finger === 'middle'
      ? skinPoints(supportModel.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh)! as THREE.SkinnedMesh) : undefined;
    const startingWristFlex = frame.hands[supportSide].finalPose!.wrist!.flex;
    const restingIndex = spec.grip === 'halfDown' ? indexPadCenter() : null;
    const upperIndex = spec.grip === 'up' ? new THREE.Vector3(
      ...MARKED_FINGER_PROFILES.find(p => p.id === 'thumb-pad-wide')!.supportContacts!.index!.point) : null;
    if (upperIndex) upperIndex.x = flipX(upperIndex.x);
    let upperWrist: { position: THREE.Vector3; orientation: THREE.Quaternion; bend: number } | undefined;
    const downNormal = new THREE.Vector3(0, -1, 0);
    const worst = { penetration: -Infinity, phase: '' }, collisions: string[] = [];
    const check = (phase: string, angle: number, crossings: boolean) => {
      if (spec.grip === 'halfDown' && phase.startsWith('turn')) {
        for (const [name, face, z] of [['thumb', FACE.B, -64], ['middle', FACE.F, 64]] as const) {
          const piece = { initial: (z < 0 ? 2 : 20) - (spec.mirrored ? 2 : 0), faces: [face], matrix: new THREE.Matrix4().makeTranslation(flipX(64), -64, z) };
          expect(measureIndexContact(surfaces[supportSide].samplePoints(name), [piece]).contacts, phase + ' right ' + name).not.toHaveLength(0);
        }
      }
      if (upperIndex) {
        expect(frame.grips[supportSide]).toBe('up');
        if (frame.marked) {
          const palm = frame.models[supportSide].group;
          upperWrist ??= { position: palm.position.clone(), orientation: palm.quaternion.clone(), bend: frame.hands[supportSide].wristBend! };
          expect(palm.position.distanceTo(upperWrist.position)).toBeLessThan(1e-7);
          expect(palm.quaternion.equals(upperWrist.orientation)).toBe(true);
          expect(frame.hands[supportSide].wristBend).toBeCloseTo(upperWrist.bend, 8);
        }
        expect(contactDistance(frame.models[supportSide], surfaces[supportSide], 'index', false, upperIndex, downNormal),
          `right index on the same D8 point at ${phase}`).toBeLessThan(2);
      }
      if (restingIndex) {
        // Include setup and recovery: the index can travel with the wrist even
        // when every local joint is locked throughout the actual turn.
        expect(indexPadCenter().distanceTo(restingIndex), `left index excursion at ${phase}`).toBeLessThan(60);
      }
      // The full skin check below already includes every finger vertex.
      const all = (['L', 'R'] as const).flatMap(side => {
        frame.models[side].group.updateWorldMatrix(true, true);
        return FINGER_NAMES.map(finger => {
          const points = nailPoints(frame.models[side], finger);
          const triangles = crossings ? [...surfaces[side].sample(finger), ...nailTriangles(frame.models[side], finger, points)] : [];
          const bounds = new THREE.Box3();
          for (const face of triangles) bounds.union(face.box);
          return { side, finger, points, triangles, bounds };
        });
      });
      for (const side of ['L', 'R'] as const) {
        const mesh = frame.models[side].meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh)! as THREE.SkinnedMesh;
        const points = skinPoints(mesh);
        if (downSkin && side === supportSide) {
          const displacement = Math.max(...points.map((p, i) => p.distanceTo(downSkin[i])));
          expect(displacement, phase + ' holds the incoming down grip').toBeLessThan(1e-5);
        }
        const depth = penetration(points, spec.axis, angle);
        if (depth > worst.penetration) { worst.penetration = depth; worst.phase = `${phase} ${side}.skin`; }
      }
      for (const { side, finger, points } of all) {
        const depth = penetration(points, spec.axis, angle);
        if (depth > worst.penetration) { worst.penetration = depth; worst.phase = `${phase} ${side}.${finger}`; }
      }
      if (crossings) {
        for (let i = 0; i < all.length; i++) {
          let obstacle: FingerObstacle | undefined;
          for (let j = i + 1; j < all.length; j++) {
            if (!all[i].bounds.intersectsBox(all[j].bounds)) continue;
            obstacle ??= new FingerObstacle(all[i].triangles);
            if (obstacle.intersections(all[j].triangles)) {
              collisions.push(`${phase} ${all[i].side}.${all[i].finger}/${all[j].side}.${all[j].finger}`);
            }
          }
        }
      }
    };
    expect(prepare()).toBe(true);
    // Include the real home frame before preparation in the rigid slide comparison.
    const slideSamples: { y: number; bones: THREE.Matrix4[]; bend: number }[] = [];
    for (let i = 0; i <= 130; i++) {
      rig.tick(i === 0 ? 0 : 4);
      const seatingNail = spec.end === 75 && i >= 115 && i <= 122;
      check(`prepare ${i}`, 0, i % 5 === 0 || seatingNail);
      if (spec.finger === 'middle' && i * 4 <= 120) {
        const hand = frame.models[middleSide];
        const bones = [hand.group, ...Object.values(hand.fingers).flatMap(f => [f.meta, f.root, f.mid, f.tip])]
          .filter(b => !!b).map(b => b.matrixWorld.clone());
        slideSamples.push({ y: hand.group.position.y, bones, bend: frame.hands[middleSide].wristBend! });
      }
    }
    if (slideSamples.length) {
      const start = slideSamples[0];
      expect(start.y - slideSamples.at(-1)!.y).toBeCloseTo(35.6, 6);
      for (const [i, sample] of slideSamples.entries()) {
        expect(sample.y).toBeLessThanOrEqual(slideSamples[Math.max(0, i - 1)].y);
        expect(sample.bend).toBeCloseTo(start.bend, 9);
        for (const [j, bone] of sample.bones.entries()) {
          const translated = start.bones[j].clone();
          translated.elements[13] += sample.y - start.y;
          const error = Math.max(...bone.elements.map((entry, k) => Math.abs(entry - translated.elements[k])));
          expect(error, 'bone follows the vertical slide rigidly').toBeLessThan(1e-8);
        }
      }
    }
    expect(rig.getMarkedMotionProblem()).toBeNull();
    expect(prepare(), JSON.stringify(rig.getMarkedMotionProblem())).toBe(false);
    expect(frame.marked).toMatchObject({ hand: spec.hand, finger: spec.finger, contact: (spec.annotation as FingerAnnotation).contact ?? 'pad' });
    const profile = MARKED_FINGER_PROFILES.find(p => p.id === frame.marked!.profile)!;
    const transform = (v: readonly [number, number, number]) => new THREE.Vector3(v[0] * (spec.mirrored ? -1 : 1), v[1], v[2]);
    const contactReport = { nailAt24_25: 0, largestNailGap: 0, thumbDepthAt55: 0 };
    const contactSamples = (angle: number) => {
      const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, spec.axis === 'y' ? -1 : 0, spec.axis === 'z' ? -1 : 0), angle);
      const start = spec.mirrored && profile.mirroredStart ? new THREE.Vector3(...profile.mirroredStart) : transform(profile.start);
      const target = start.clone().applyQuaternion(rotation);
      const normal = transform(profile.normal).applyQuaternion(rotation);
      const active = frame.models[spec.hand], surface = surfaces[spec.hand];
      if (profile.nailTransfer) {
        const degrees = Math.abs(THREE.MathUtils.radToDeg(angle));
        const [start, transfer, end] = profile.nailTransfer;
        const rolling = degrees > start && degrees < end;
        const patch = (rolling ? [false, true] : [degrees >= transfer])
          .flatMap(nail => contacts(active, surface, spec.finger, nail));
        const inverse = rotation.clone().invert();
        const gap = Math.min(Infinity, ...patch.filter(({ normal: n }) => rolling || n.dot(normal) < -.85)
          .map(({point}) => point.clone().applyQuaternion(inverse))
          .filter(p => flipX(p.x) > -94 && flipX(p.x) < -34 && Math.abs(p.y) < 30)
          .map(p => Math.abs(p.z + 96)));
        expect(gap, `B5 ${rolling ? 'roll' : degrees >= transfer ? 'nail' : 'pad'} at ${degrees}°`).toBeLessThan(rolling ? 4 : 3);
      } else if (spec.finger === 'thumb') {
        const index = new FingerObstacle([...surface.sample('index'), ...nailTriangles(active, 'index')]);
        expect(index.intersections([...surface.sample('thumb'), ...nailTriangles(active, 'thumb')]),
          `thumb and index surfaces at ${angle}`).toBe(0);
        const inverse = rotation.clone().invert();
        const distances = contacts(active, surface, 'thumb').filter(p => p.normal.dot(normal) < -.90)
          .map(p => p.point.clone().applyQuaternion(inverse))
          .filter(p => flipX(p.x) > 33 && flipX(p.x) < 95 && Math.abs(p.z) < 30)
          .map(p => Math.abs(96 - p.y));
        expect(Math.min(...distances), `thumb pad over moving U5 at ${angle}`).toBeLessThan(3);
        const anchor = transform(profile.supportContacts!.index!.point);
        expect(contactDistance(active, surface, 'index', false, anchor, new THREE.Vector3(0, -1, 0)))
          .toBeLessThan(2);
      } else {
        // The curved middle nail rocks onto its dorsal edge and back as the
        // palm stays in home orientation. Track the same physical L3 point
        // against the nail triangles, with square-on contact at both ends.
        const degrees = Math.abs(THREE.MathUtils.radToDeg(angle));
        const facingLimit = degrees < 1e-6 || degrees >= 75 - 1e-6 ? -.90 : -.55;
        const distance = contactDistance(active, surface, spec.finger, true, target, normal, facingLimit);
        contactReport.largestNailGap = Math.max(contactReport.largestNailGap, distance);
        if (Math.abs(degrees - 24.25) < 1e-6) contactReport.nailAt24_25 = distance;
        expect(distance, `contact at ${angle}`).toBeLessThan(3);
      }
      // The block and contact both travel toward the declared adjacent face.
      if (angle !== 0) expect(target.clone().sub(start).dot(transform(profile.destination))).toBeGreaterThan(0);
      if (spec.finger === 'middle') for (const [finger, z] of [['thumb', 96], ['ring', -96]] as const) {
        const anchor = profile.supportContacts![finger]!;
        const current = contacts(frame.models[spec.hand], surfaces[spec.hand], finger).find(p => p.vertex === anchor.vertex)!;
        expect(current, `${finger} distal-pad material point`).toBeDefined();
        // F6/B8 span [-96,-32] on both in-plane axes; retain 1U edge clearance.
        expect(Math.abs(current.point.x)).toBeGreaterThan(33);
        expect(Math.abs(current.point.x)).toBeLessThan(95);
        expect(current.point.y).toBeGreaterThan(-95);
        expect(current.point.y).toBeLessThan(-33);
        if (finger === 'ring') {
          // The distal pad seats on the colored, rounded B8 face.
          const flat = STICKER_INNER / 2 - STICKER_CORNER_RADIUS;
          const dx = Math.max(0, Math.abs(flipX(current.point.x) + 64) - flat);
          const dy = Math.max(0, Math.abs(current.point.y + 64) - flat);
          expect(Math.hypot(dx, dy)).toBeLessThan(STICKER_CORNER_RADIUS);
          expect(Math.abs(current.point.z - z)).toBeLessThan(.5);
        }
        // Skin deforms as the distal pad rolls; the same stationary point on
        // the sticker must remain covered by the distal pad throughout.
        const held = transform(anchor.point); held.z = z;
        expect(contactDistance(frame.models[spec.hand], surfaces[spec.hand], finger, false,
          held, new THREE.Vector3(0, 0, Math.sign(z)), -.94), `${finger} fixed sticker contact at ${angle}`).toBeLessThan(3.2);
      }
    };
    contactSamples(0);
    const palms = { R: frame.models.R.group.matrixWorld.clone(), L: frame.models.L.group.matrixWorld.clone() };
    const heldJoints = FINGER_NAMES.filter(name => name !== spec.finger).flatMap(name => {
      const finger = frame.models[spec.hand].fingers[name];
      return [finger.meta, finger.root, finger.mid, finger.tip].filter(joint => !!joint).map(joint => [joint, joint.quaternion.clone()] as const);
    });
    const nailFinger = frame.models[spec.hand].fingers[spec.finger];
    const nailLinks = [nailFinger.meta, nailFinger.root, nailFinger.mid, nailFinger.tip].filter(link => !!link);
    let released: THREE.Quaternion[] | undefined;
    for (let degrees = .25; degrees <= 90; degrees += .25) {
      const angle = spec.dir * degrees * Math.PI / 180;
      cube.table.groups[spec.axis][1].angle = angle; cube.table.groups[spec.axis][2].angle = angle;
      rig.tick(0); check(`turn ${degrees}`, angle, degrees % 2 === 0 || spec.finger === 'middle' && degrees >= 57 && degrees <= 63);
      if (degrees <= spec.end) contactSamples(angle);
      if (spec.end === 75 && degrees === 75) released = nailLinks.map(link => link.quaternion.clone());
      if (released && degrees > 75) {
        nailLinks.forEach((link, i) => expect(link.quaternion.angleTo(released![i]),
          'released nail holds its 75° pose as the layer coasts').toBeLessThan(1e-6));
      }
      if (spec.grip === 'up' && degrees === 55) {
        const points = surfaces[supportSide].samplePoints('thumb').map(sample => sample.point);
        contactReport.thumbDepthAt55 = penetration([...points, ...nailPoints(frame.models[supportSide], 'thumb')], spec.axis, angle);
      }
      if (spec.grip === 'halfDown') {
        expect(frame.hands[supportSide].finalPose!.wrist!.flex).toBeCloseTo(startingWristFlex, 2);
      } else if (spec.finger === 'thumb') {
        expect(frame.hands[supportSide].wristBend!, `right wrist at ${degrees}° of the turn`).toBeLessThan(THREE.MathUtils.degToRad(65));
      }
      for (const side of ['L', 'R'] as const) {
        expect(frame.models[side].group.matrixWorld.elements).toEqual(palms[side].elements);
      }
      for (const [joint, orientation] of heldJoints) expect(joint.quaternion.angleTo(orientation)).toBeLessThan(1e-6);
    }
    cube.table.groups[spec.axis][1].angle = 0; cube.table.groups[spec.axis][2].angle = 0;
    // Playback can notice the commit while preparing the next token, before
    // the next rendered tick. That frame must still display the 90° endpoint.
    rig.prepareTwist('x', [2], 1);
    rig.tick(16);
    if (spec.end === 90) {
      contactSamples(spec.dir * Math.PI / 2);
    } else {
      const backFaceGap = Math.min(...nailPoints(frame.models[middleSide], 'middle').map(point => -96 - point.z));
      expect(backFaceGap, 'nail has lifted from the rear sticker before recovery').toBeGreaterThan(2);
    }
    const activeHand = frame.models[spec.hand];
    const joints = Object.values(activeHand.fingers).flatMap(finger => [finger.root, finger.mid, finger.tip]);
    const previous = joints.map(joint => joint.quaternion.clone());
    let fastest = 0;
    for (let i = 0; frame.marked && i < 1500; i++) {
      rig.tick(1);
      check(`return ${i}`, 0, i % 5 === 0);
      for (let joint = 0; joint < joints.length; joint++) {
        const rotation = joints[joint].quaternion;
        fastest = Math.max(fastest, rotation.angleTo(previous[joint]));
        previous[joint].copy(rotation);
      }
    }
    expect(frame.marked).toBeUndefined();
    if (spec.finger === 'thumb') expect(frame.grips[supportSide]).toBe(spec.grip);
    // Bounded per-millisecond increments catch a visible snap even when
    // every pose along the return stays clear of the puzzle.
    expect(fastest, 'maximum local joint rotation in a 1 ms return sample').toBeLessThan(.022);
    if (process.env.MARKED_REPORT) console.log(spec.name, JSON.stringify({ worst, collisions, contactReport }));
    expect(collisions.slice(0, 8)).toEqual([]);
    expect(worst.penetration, worst.phase).toBeLessThanOrEqual(.1);
    if (spec.grip === 'halfDown' && !spec.mirrored) {
      const index = frame.models[supportSide].fingers.index.root;
      const previous = index.quaternion.clone();
      rig.prepareTwist('x', [2], 1);
      for (let degrees = 1; degrees <= 35; degrees++) {
        cube.table.groups.x[2].angle = THREE.MathUtils.degToRad(degrees);
        rig.tick(0);
        expect(index.quaternion.angleTo(previous), `right index leaving half grip at ${degrees}°`)
          .toBeLessThan(THREE.MathUtils.degToRad(.95));
        previous.copy(index.quaternion);
      }
      expect(frame.active).toMatchObject({ axis: 'x', cls: 'high', gesture: { kind: 'weld', hands: ['R'] } });
    }
  }, 40000);
});

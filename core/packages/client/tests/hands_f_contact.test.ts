import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { fingerShaftSpan, fingerSkeletonContained, indexShaftProfile, indexSkeletonContained, firstWebContour, jointSkinContour, knuckleStrain } from './handKnuckleStrain';
import HandsRig, { gripQuat, type HandsCubeLike } from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand, type ManoHandData } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { IndexSkinSampler, measureIndexContact, type FingerPoint } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { fingerBearing } from '@/app/[lang]/sim/engine/hands/strokeGeometry';
import { measureFinalHandPose } from '@/app/[lang]/sim/engine/hands/finalHandPose';
import { segmentAxialRotation, type FingerName, type HandModel } from '@/app/[lang]/sim/engine/hands/handModel';
import { FingerSurfaceSampler, FingerObstacle, FINGER_NAMES } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import type Cube from '@/app/[lang]/sim/engine/nxn/cube';

import { frontDownPose } from '@/app/[lang]/sim/engine/hands/frontDownMotion';
import { alignFrontIndex, easeFingerKnuckle } from '@/app/[lang]/sim/engine/hands/frontKnuckle';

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
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handModel')>(),
  makeSkinDetailTexture: () => new THREE.Texture(),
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

// Rotating front slab and stationary rear slab cover all 27 ideal cubie boxes.
function penetration(points: FingerPoint[], angle: number): number {
  let worst = -Infinity;
  const c = Math.cos(angle), s = Math.sin(angle);
  for (const { point: p } of points) {
    const x = p.x * c - p.y * s, y = p.x * s + p.y * c;
    worst = Math.max(worst,
      Math.min(96 - Math.abs(x), 96 - Math.abs(y), 32 - Math.abs(p.z - 64)),
      Math.min(96 - Math.abs(p.x), 96 - Math.abs(p.y), 64 - Math.abs(p.z + 32)));
  }
  return worst;
}

// Contact uses the outward nail surface; clearance uses the complete nail mesh.
function sampleNail(model: HandModel, name: FingerName) {
  const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!;
  nail.updateWorldMatrix(true, false);
  const positions = nail.geometry.getAttribute('position');
  const normals = nail.geometry.getAttribute('normal');
  return Array.from({ length: positions.count }, (_, vertex) => ({
    vertex, pad: normals.getZ(vertex) < -.5,
    point: new THREE.Vector3().fromBufferAttribute(positions, vertex).applyMatrix4(nail.matrixWorld),
  }));
}

// Capture the bracing thumb and the saddle between its base and the index.
// Work in mesh space so a whole-hand reorientation cannot masquerade as slip.
function fixedFrontGrip(model: HandModel) {
  const mesh = model.meshes[0] as THREE.SkinnedMesh;
  const { thumb, index } = model.fingers;
  const local = (joint: THREE.Object3D) => mesh.worldToLocal(joint.getWorldPosition(new THREE.Vector3()));
  const base = local(index.meta!), along = local(index.root).sub(base);
  const length = along.length();
  along.normalize();
  const across = local(thumb.mid).sub(base);
  across.addScaledVector(along, -across.dot(along)).normalize();
  const normal = along.clone().cross(across);
  const indices = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  const points = new Map<number, THREE.Vector3>();
  const support = new Map<number, THREE.Vector3>();
  const delta = new THREE.Vector3();
  let saddleCount = 0;
  for (let i = 0; i < indices.count; i++) {
    const p = mesh.getVertexPosition(i, new THREE.Vector3());
    delta.subVectors(p, base).divideScalar(length);
    const x = delta.dot(along), y = delta.dot(across);
    let thumbWeight = 0, supportWeight = 0;
    for (let k = 0; k < 4; k++) {
      const name = mesh.skeleton.bones[indices.getComponent(i, k)].name;
      if (name.startsWith('thumb-')) thumbWeight += weights.getComponent(i, k);
      if (name.startsWith('ring-') || name.startsWith('pinky-')) supportWeight += weights.getComponent(i, k);
    }
    const saddle = x > .20 && x < .67 && y > .33 && y < .75 && Math.abs(delta.dot(normal)) < .36;
    if (supportWeight > .8) support.set(i, p);
    if (saddle && thumbWeight < .5) saddleCount++;
    if (saddle || thumbWeight >= .25) points.set(i, p);
  }
  expect(support.size).toBeGreaterThan(0);
  expect(saddleCount).toBeGreaterThan(10);
  const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'thumb')!;
  const joints = [thumb.root, thumb.mid, thumb.tip, nail];
  const inPalm = () => new THREE.Matrix4().copy(mesh.matrixWorld).invert();
  const rest = joints.map(joint => inPalm().multiply(joint.matrixWorld));
  return () => {
    let drift = 0;
    for (const [i, p] of points) drift = Math.max(drift, mesh.getVertexPosition(i, delta).distanceTo(p));
    expect(drift, 'fixed thumb and first web in palm space').toBeLessThan(1e-7);
    let supportDrift = 0;
    for (const [i, p] of support) supportDrift = Math.max(supportDrift, mesh.getVertexPosition(i, delta).distanceTo(p));
    expect(supportDrift, 'bracing ring and little finger skin in palm space').toBeLessThan(.002);
    joints.forEach((joint, i) => {
      const pose = inPalm().multiply(joint.matrixWorld).elements;
      const error = Math.max(...pose.map((value, j) => Math.abs(value - rest[i].elements[j])));
      expect(error, 'fixed thumb joints and nail').toBeLessThan(1e-7);
    });
  };
}

function nailFaces(model: HandModel, name: FingerName) {
  const points = sampleNail(model, name);
  const index = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!.geometry.index!;
  return Array.from({ length: index.count / 3 }, (_, face) => {
    const a = points[index.getX(face * 3)].point, b = points[index.getX(face * 3 + 1)].point;
    const c = points[index.getX(face * 3 + 2)].point;
    return { triangle: new THREE.Triangle(a, b, c), box: new THREE.Box3().setFromPoints([a, b, c]) };
  });
}

// Adjacent MANO triangles on the creases found in F playback. The last
// patch on each hand spans the knuckle that folds during the pad-to-nail roll.
// Each tuple lists an oriented shared edge and its two opposite vertices.
function indexFoldAngles(model: HandModel, side: 'R' | 'L') {
  const patches = side === 'R' ? [[77, 195, 196, 322], [65, 64, 363, 63], [248, 4712, 250, 4714]]
    : [[72, 194, 323, 193], [266, 242, 241, 265], [4709, 251, 250, 4716]];
  const mesh = model.meshes[0] as THREE.SkinnedMesh;
  const positions = mesh.geometry.getAttribute('position');
  const points = Array.from({ length: 4 }, () => new THREE.Vector3());
  const edge = new THREE.Vector3(), first = new THREE.Vector3(), second = new THREE.Vector3();
  return () => patches.map(vertices => {
    vertices.forEach((vertex, i) => mesh.applyBoneTransform(vertex, points[i].fromBufferAttribute(positions, vertex)));
    edge.subVectors(points[1], points[0]);
    first.crossVectors(edge, points[2].sub(points[0]));
    second.crossVectors(points[3].sub(points[0]), edge);
    return THREE.MathUtils.radToDeg(first.angleTo(second));
  });
}

// Most finger pairs are far apart. Build the triangle hierarchy only for
// overlapping world-space bounds, including both the skin and nail.
function posedFinger(surface: FingerSurfaceSampler, model: HandModel, name: FingerName) {
  const skin = surface.sample(name);
  const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!;
  if (!nail.geometry.boundingBox) nail.geometry.computeBoundingBox();
  const box = nail.geometry.boundingBox!.clone().applyMatrix4(nail.matrixWorld);
  for (const face of skin) box.union(face.box);
  // Snapshot the nail as well: the passive hand is sampled in four distinct grips.
  const faces = skin.concat(nailFaces(model, name));
  let obstacle: FingerObstacle | undefined;
  return { box, faces, obstacle: () => obstacle ??= new FingerObstacle(faces) };
}

it('uses the outer U2 middle stroke and release after seating on the front sticker', () => {
  const home = [.3, .4, .1, 0, 0, 0, 0, 0];
  const front = (angle: number, returning = 0) => frontDownPose('middle', angle, true, returning, home, undefined, true);
  const upper = (angle: number, returning = 0) => frontDownPose('middle', angle, true, returning, home, 'outer');
  expect(front(65)).not.toEqual(front(35));
  for (let angle = 120; angle <= 180; angle += .5) expect(front(angle)).toEqual(upper(angle));
  for (const progress of [0, .2, .4, .65, .85, 1]) expect(front(180, progress)).toEqual(upper(180, progress));
  front(180, 1).forEach((value, i) => expect(value).toBeCloseTo(home[i], 12));
});

describe.skipIf(!existsSync(files.R) || !existsSync(files.L))('F-layer MANO contact with fixed palm', () => {
  it('rests both index pads on the upper front corners in a double down grip', async () => {
    const rig = new HandsRig(); rigs.push(rig);
    const layers = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
    rig.attachCube({ order: 3, table: { groups: { x: layers(), y: layers(), z: layers() } } });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    rig.setGrips(gripQuat('down'), gripQuat('down'));
    let models!: Record<'R' | 'L', HandModel>;
    rig.subscribeDiagnostics(frame => { models = frame.models; });
    rig.tick(16);
    const cube = new THREE.Object3D() as unknown as Cube;
    for (const side of ['L', 'R'] as const) {
      const right = side === 'R';
      const points = new IndexSkinSampler(models[side]).sample(cube);
      const sticker = { initial: right ? 26 : 24, faces: [3],
        matrix: new THREE.Matrix4().makeTranslation(right ? 64 : -64, 64, 64) };
      const contact = measureIndexContact(points, [sticker]);
      const pad = contact.contacts.find(c => c.stickerId === (right ? 'U8' : 'U6'));
      expect(pad?.gapU).toBeLessThan(1);
      expect(penetration(points, 0)).toBeLessThanOrEqual(.1);
    }
  });

  it('preserves the MCP, PIP and distal frame when sharing roll at a flexed knuckle', () => {
    const model = buildManoHand(JSON.parse(readFileSync(files.R, 'utf8')), -1, new THREE.MeshStandardMaterial());
    const finger = model.fingers.index;
    finger.root.quaternion.copy(finger.rootBase).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.8, -1.2, .52, 'YZX')));
    finger.mid.rotation.set(0, -.65, 0);
    const centers = [finger.root, finger.mid, finger.tip].map(joint => joint.getWorldPosition(new THREE.Vector3()));
    const distal = finger.tip.getWorldQuaternion(new THREE.Quaternion());
    const localAxial = () => segmentAxialRotation(finger.rootBase.clone().invert().multiply(finger.root.quaternion), finger.mid.position)!;
    const before = Math.abs(localAxial());
    easeFingerKnuckle(finger, 1);
    expect(Math.abs(localAxial())).toBeLessThan(before);
    const grip = { curl: [0, 0, 0] as [number, number, number], splay: 0, twist: .6 };
    const gripFrame = finger.rootBase.clone().multiply(new THREE.Quaternion().setFromEuler(
      new THREE.Euler(grip.twist * model.side, 0, 0, 'YZX')));
    const gripRoll = () => Math.abs(segmentAxialRotation(gripFrame.clone().invert().multiply(finger.root.quaternion), finger.mid.position)!);
    const beforeAlignment = gripRoll();
    // This artificial pose has already used the PIP hinge allowance.
    expect(Math.abs(alignFrontIndex(finger, grip, model.side, 1))).toBeGreaterThan(.1);
    expect(gripRoll()).toBeCloseTo(beforeAlignment, 8);
    for (const [i, joint] of [finger.root, finger.mid, finger.tip].entries()) {
      expect(joint.getWorldPosition(new THREE.Vector3()).distanceTo(centers[i])).toBeLessThan(1e-8);
    }
    expect(finger.tip.getWorldQuaternion(new THREE.Quaternion()).angleTo(distal)).toBeLessThan(1e-6);

    finger.mid.rotation.set(0, -.65, 0);
    const tip = finger.tip.getWorldPosition(new THREE.Vector3()), nailFrame = finger.tip.getWorldQuaternion(new THREE.Quaternion());
    alignFrontIndex(finger, grip, model.side, 1);
    expect(gripRoll()).toBeLessThan(beforeAlignment);
    expect(finger.tip.getWorldPosition(new THREE.Vector3()).distanceTo(tip)).toBeLessThan(1e-8);
    expect(finger.tip.getWorldQuaternion(new THREE.Quaternion()).angleTo(nailFrame)).toBeLessThan(1e-6);
  });
  it('continues a fast manual F2 across 90° from a partially reached pose', async () => {
    const rig = new HandsRig(); rigs.push(rig);
    const layers = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
    const cube: HandsCubeLike = { order: 3, table: { groups: { x: layers(), y: layers(), z: layers() } } };
    rig.attachCube(cube); rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let model!: HandModel;
    rig.subscribeDiagnostics(frame => { model = frame.models.R; });
    cube.table.groups.z[2].angle = Math.PI / 2;
    rig.tick(35);
    const finger = model.fingers.index;
    const tip = finger.tip.getWorldPosition(new THREE.Vector3());
    const knuckle = finger.root.quaternion.clone();
    cube.table.groups.z[2].angle += .0001;
    rig.tick(0);
    expect(finger.root.quaternion.angleTo(knuckle)).toBeLessThan(.001);
    expect(finger.tip.getWorldPosition(new THREE.Vector3()).distanceTo(tip)).toBeLessThan(.1);
  });
  it.each((['R', 'L'] as const).flatMap(side => (['home', 'down'] as const).flatMap(grip => [1, 2].map(quarters => ({ side, grip, quarters })))))('$side $grip contact and finger separation for $quarters quarters', async ({ side, grip, quarters }) => {
    const rig = new HandsRig(); rigs.push(rig);
    const layers = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
    const cube: HandsCubeLike = { order: 3, table: { groups: { x: layers(), y: layers(), z: layers() } } };
    rig.attachCube(cube); rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    rig.setGrips(gripQuat(side === 'R' ? grip : 'half'), gripQuat(side === 'L' ? grip : 'half'));
    let models!: Record<'R' | 'L', HandModel>;
    rig.subscribeDiagnostics(frame => { models = frame.models; });
    const sign = side === 'R' ? 1 : -1;
    rig.prepareTwist('z', [2], sign, quarters);
    rig.tick(0);
    const sampler = new IndexSkinSampler(models[side]);
    const coordinateFrame = new THREE.Object3D() as unknown as Cube;
    const sample = () => sampler.sample(coordinateFrame);
    const surfaces = { R: new FingerSurfaceSampler(models.R), L: new FingerSurfaceSampler(models.L) };
    const workingGrip = quarters === 2 ? 'down' : grip;
    const moving = quarters === 2 ? ['index', 'middle'] as const : ['index'] as const;
    const other = side === 'R' ? 'L' : 'R';
    // The selected F gesture must also clear the passive hand in every grip.
    const supporting: ReturnType<typeof posedFinger>[] = [];
    for (const supportGrip of ['home', 'up', 'down', 'half'] as const) {
      rig.setGrips(gripQuat(side === 'R' ? grip : supportGrip), gripQuat(side === 'L' ? grip : supportGrip));
      rig.tick(0);
      supporting.push(...FINGER_NAMES.map(name => posedFinger(surfaces[other], models[other], name)));
    }
    rig.setGrips(gripQuat(side === 'R' ? grip : 'half'), gripQuat(side === 'L' ? grip : 'half'));
    rig.prepareTwist('z', [2], sign, quarters);
    rig.tick(0);
    // The contact trace is relative to the seated palm.
    while (rig.isRegripping) rig.tick(8);
    rig.prepareTwist('z', [2], sign, quarters);
    rig.tick(0);
    const strain = moving.map(name => knuckleStrain(models[side], name));
    const indexSpan = grip === 'home' && quarters === 1 ? fingerShaftSpan(models[side], 'index') : undefined;
    const clearanceShape = quarters === 2 || workingGrip === 'home' ? {
      root: jointSkinContour(models[side], 'index', 'root'),
      pip: jointSkinContour(models[side], 'index', 'mid'),
      contained: indexSkeletonContained(models[side]),
    } : null;
    const homeF = side === 'R' && workingGrip === 'home' && quarters === 1;
    const homeFrontSkin = homeF ? jointSkinContour(models[side], 'index', 'root') : undefined;
    const folds = workingGrip === 'home' && quarters === 1 ? indexFoldAngles(models[side], side) : null;
    const shaftProfile = workingGrip === 'home' ? indexShaftProfile(models[side]) : null;
    const supportSkin = workingGrip === 'home' ? {
      middle: jointSkinContour(models[side], 'middle', 'root'),
      contained: fingerSkeletonContained(models[side], 'middle'),
    } : null;
    const gripFold = folds?.().at(-1) ?? 0;
    const checkFingers = (phase: string, withdrawing = false) => {
      if (indexSpan) expect(indexSpan(), phase + ' proximal index skin length').toBeLessThanOrEqual(1.001);
      if (folds) {
        const angles = folds();
        for (const angle of angles) expect(angle, phase + ' index skin fold').toBeLessThan(95);
        expect(angles.at(-1)! - gripFold, phase + ' added knuckle fold').toBeLessThan(30.1);
      }
      const homeReturn = workingGrip === 'home' && withdrawing;
      for (const sample of strain) {
        const { min, max } = sample();
        expect(min, phase + ' knuckle compression').toBeGreaterThan(.30);
        if (homeReturn) expect(max, phase + ' returning knuckle stretch').toBeLessThanOrEqual(quarters === 1 ? 1.50 : 1.92);
        expect(max, phase + ' knuckle stretch').toBeLessThan(workingGrip === 'home' ? 2.1 : 3.2);
      }
      for (const name of moving) {
        const finger = models[side].fingers[name];
        if (name === 'index') {
          const q = finger.mid.quaternion;
          const hingeSwing = 2 * Math.atan2(Math.hypot(q.x, q.z), Math.hypot(q.w, q.y));
          expect(THREE.MathUtils.radToDeg(hingeSwing), phase + ' PIP off-hinge swing')
            .toBeLessThan(homeReturn && quarters === 1 ? 3 : 10.5);
        }
        const local = finger.rootBase.clone().invert().multiply(finger.root.quaternion);
        const angles = new THREE.Euler().setFromQuaternion(local, 'YZX');
        const axial = segmentAxialRotation(local, finger.mid.position);
        expect(axial, phase + ' defined MCP axis').not.toBeNull();
        expect(Math.abs(THREE.MathUtils.radToDeg(axial!)), phase + ' ' + name + ' MCP axial roll').toBeLessThan(29);
        expect(Math.abs(THREE.MathUtils.radToDeg(angles.x)), phase + ' ' + name + ' MCP twist').toBeLessThan(31);
        expect(Math.abs(THREE.MathUtils.radToDeg(angles.y)), phase + ' ' + name + ' MCP flexion').toBeLessThan(90);
        expect(Math.abs(THREE.MathUtils.radToDeg(angles.z)), phase + ' MCP splay').toBeLessThan(homeReturn ? 8 : 30);
        if (homeReturn) expect(Math.abs(THREE.MathUtils.radToDeg(axial!)), phase + ' return axial roll').toBeLessThan(12);
      }
      const posed = Object.fromEntries(FINGER_NAMES.map(name => [name, posedFinger(surfaces[side], models[side], name)]));
      for (const name of moving) {
        for (const fixed of FINGER_NAMES) {
          if (fixed === name || (name === 'middle' && fixed === 'index')) continue;
          if (!posed[fixed].box.intersectsBox(posed[name].box)) continue;
          expect(posed[fixed].obstacle().intersections(posed[name].faces), `${phase}: ${name}/${fixed}`).toBe(0);
        }
        for (const fixed of supporting) {
          if (fixed.box.intersectsBox(posed[name].box)) {
            expect(fixed.obstacle().intersections(posed[name].faces), `${phase}: ${name}/support`).toBe(0);
          }
        }
      }
    };
    const checkMiddle = (angle: number, phase: string) => {
      if (workingGrip !== 'down' || quarters !== 2) return;
      const middle = [...surfaces[side].samplePoints('middle'), ...sampleNail(models[side], 'middle')];
      expect(penetration(middle, angle), phase + ' middle/cube').toBeLessThanOrEqual(.1);
    };
    const checkSeatedThumb = quarters === 2 ? fixedFrontGrip(models[side]) : undefined;
    const palm = models[side].group.matrixWorld.clone();
    let worst = -Infinity;
    for (let i = 0; i < 100; i++) {
      rig.tick(4);
      if (homeFrontSkin) {
        const root = homeFrontSkin();
        expect(root.fold, 'preparing index MCP crease').toBeLessThan(11);
        expect(root.stretch, 'preparing index MCP stretch').toBeLessThan(1.58);
      }
      checkSeatedThumb?.();
      checkMiddle(0, `prepare ${i}`);
      expect(penetration(sampleNail(models[side], 'index'), 0), `prepare nail ${i}`).toBeLessThanOrEqual(.1);
      worst = Math.max(worst, penetration(sample(), 0));
      if (i % 5 === 0) checkFingers(`prepare ${i}`);
    }
    expect(rig.isReachPreparing).toBe(false);
    if (grip === 'down' && quarters === 1) {
      const { root, mid, tip } = models[side].fingers.index;
      const flexion = (joint: THREE.Object3D) =>
        Math.abs(THREE.MathUtils.radToDeg(new THREE.Euler().setFromQuaternion(joint.quaternion, 'YZX').y));
      expect(flexion(root), 'prepared index knuckle').toBeLessThan(32);
      expect(flexion(mid), 'prepared index middle hinge').toBeGreaterThan(36);
      expect(flexion(tip), 'prepared index distal hinge').toBeGreaterThan(10);
    }
    if (homeF) {
      const { mid, tip } = models.R.fingers.index;
      const bend = (joint: THREE.Object3D) => THREE.MathUtils.radToDeg(-2 * Math.atan2(joint.quaternion.y, joint.quaternion.w));
      expect(bend(mid), 'U8 seated PIP flexion').toBeGreaterThan(6);
      expect(bend(tip), 'U8 seated DIP flexion').toBeLessThan(39);
    }
    const handSpace = palm.clone().invert();
    const relayPlanes = quarters === 2 ? moving.map(name => {
      const start = fingerBearing(models[side], name, handSpace);
      return { name, normal: start.distal.cross(start.pad).normalize() };
    }) : [];
    const checkPadPlanes = (degrees: number) => {
      for (const { name, normal } of relayPlanes) {
        const { pad } = fingerBearing(models[side], name, handSpace);
        expect(Math.abs(normal.dot(pad)), `${side} ${name} pad at ${degrees}°`)
          .toBeLessThan(Math.sin(THREE.MathUtils.degToRad(3)));
      }
    };
    const sid = side === 'R' ? 'U8' : 'U6';
    const depthSamples: number[][] = [[], []];
    const knuckleZ: number[] = [], surfaceZ: number[] = [];
    let crown: number[] = [];
    const tip = models[side].fingers.index.tip, tipPosition = new THREE.Vector3();
    // The forward reach rolls onto the nail earlier. Check both surfaces
    // at the handoff, including the original timing for the low grip.
    const nailHandoff = quarters === 2 ? 40 : workingGrip === 'home' ? 30 : 60;
    const padRelease = quarters === 2 ? 40.3 : workingGrip === 'home' ? 45 : 75;
    const bracing = ['middle', 'ring', 'pinky'] as const;
    const startZ = bracing.map(name => [models[side].fingers[name].root, models[side].fingers[name].mid]
      .map(bone => bone.getWorldPosition(new THREE.Vector3()).z));
    const firstStroke = Array.from({ length: 721 }, (_, i) => i / 8);
    // Include the two observer frames at the nail roll and the start of unloading.
    if (quarters === 2) {
      firstStroke.push(40.3, 47.8);
      firstStroke.sort((a, b) => a - b);
    }
    let padGapAtUnload = 0;
    for (const degrees of firstStroke) {
      const angle = sign * degrees * Math.PI / 180;
      cube.table.groups.z[2].angle = angle; rig.tick(0);
      const points = sample();
      if (workingGrip === 'home') {
        // The index base used to buckle around 50–65 degrees while the
        // fingertip still made perfect contact. Check the surface separately.
        if (clearanceShape && shaftProfile && Number.isInteger(degrees)) {
          const profile = shaftProfile();
          expect(profile.hollow, `index shaft hollow at ${degrees}°`).toBeLessThan(.018);
          expect(profile.bulge, `index shaft bulge at ${degrees}°`).toBeLessThan(.05);
          expect(profile.depth, `inside of index base at ${degrees}°`).toBeGreaterThan(.08);
          expect(clearanceShape.contained(), `index inside skin at ${degrees}°`).toBe(true);
          const root = clearanceShape.root();
          expect(root.fold, `index MCP fold at ${degrees}°`).toBeLessThan(45);
          expect(root.minAreaRatio, `index MCP collapse at ${degrees}°`).toBeGreaterThan(.30);
        }
        // In both F′ views the distal joint stays flexed through the push, even
        // as the contact rolls from the pad onto the nail. Check the posed bones.
        if (degrees % 5 === 0) {
          // The web must not pull the skin off the bracing knuckle as
          // the index separates from the middle finger late in the turn.
          const support = supportSkin!.middle();
          expect(support.fold, `middle MCP fold at ${degrees}°`).toBeLessThan(45);
          expect(support.minAreaRatio, `middle MCP collapse at ${degrees}°`).toBeGreaterThan(.4);
          expect(supportSkin!.contained(), `middle finger inside skin at ${degrees}°`).toBe(true);
          const index = measureFinalHandPose(models[side], 0, null).fingers.index;
          // Track the same material points on the exposed MCP throughout
          // the push. The skeleton alone can move under a stationary web.
          const pivot = new THREE.Vector3(...index.centers[1]);
          if (degrees === 0) {
            const length = models[side].fingers.index.segLens[0];
            crown = points.flatMap(({ point }, i) => point.distanceTo(pivot) < .45 * length
              && sign * (point.x - pivot.x) > .06 * length && point.y > pivot.y - .16 * length ? [i] : []);
            expect(crown.length).toBeGreaterThan(0);
          }
          knuckleZ.push(pivot.z);
          surfaceZ.push(crown.reduce((sum, i) => sum + points[i].point.z, 0) / crown.length);
          expect(index.distal.flex, `DIP at ${degrees}°`).toBeGreaterThan(20);
          expect(index.middle.flex, `PIP at ${degrees}°`).toBeGreaterThan(30);
          if (degrees === 45) {
            // The index leads. Both ends of each bracing proximal
            // phalanx follow towards F, less as we approach the pinky.
            for (const joint of [0, 1]) {
              const z = bracing.map((name, i) => {
                const finger = models[side].fingers[name];
                return (joint ? finger.mid : finger.root).getWorldPosition(new THREE.Vector3()).z - startZ[i][joint];
              });
              expect(z[0]).toBeLessThan(35);
              expect(z[0]).toBeGreaterThan(z[1]);
              expect(z[1]).toBeGreaterThan(z[2]);
              expect(z[2]).toBeGreaterThan(.5);
            }
            // A distinct middle hinge and a flexed distal link at mid-push.
            expect(Math.abs(index.middle.flex - 59), 'mid-push PIP error in degrees').toBeLessThan(4);
            expect(Math.abs(index.distal.flex - 41), 'mid-push DIP error in degrees').toBeLessThan(4);
          }
        }
        const depth = tip.getWorldPosition(tipPosition).z;
        if (degrees >= 18 && degrees <= 42) depthSamples[0].push(depth);
        if (degrees >= 58 && degrees <= (homeF ? 70 : 82)) depthSamples[1].push(depth);
      }
      if (degrees % .25 === 0) {
        checkPadPlanes(degrees);
        checkFingers(`turn ${degrees}`);
      }
      checkMiddle(angle, `turn ${degrees}`);
      const matrix = new THREE.Matrix4().makeRotationZ(-angle)
        .multiply(new THREE.Matrix4().makeTranslation(sign * 64, 64, 64));
      const nailSkin = sampleNail(models[side], 'index');
      expect(penetration(nailSkin, angle), `turn nail ${degrees}`).toBeLessThanOrEqual(.1);
      const sticker = [{ initial: side === 'R' ? 26 : 24, matrix, faces: [3] }];
      if (degrees === nailHandoff) expect(measureIndexContact(points, sticker, 28).contacts.some(c => c.stickerId === sid),
        sid + ' pad at nail handoff').toBe(true);
      // By the end of the rollover window the facing nail surface alone
      // carries the sticker. A nearby palmar vertex must not mask a missed nail.
      if (degrees >= padRelease) expect(measureIndexContact(points, sticker, 28).contacts.some(c => c.stickerId === sid),
        sid + ' pad has rolled off at ' + degrees).toBe(false);
      if (quarters === 2 && (degrees === 43 || degrees === 47.8 || degrees === 60)) {
        const gap = measureIndexContact(points, sticker, 28).nearest!.gapU;
        if (degrees === 43) padGapAtUnload = gap;
        if (degrees === 47.8) expect(gap - padGapAtUnload, 'pad already withdrawing').toBeGreaterThan(1);
        if (degrees === 60) {
          expect(gap - padGapAtUnload, 'pad clear for the relay').toBeGreaterThan(2);
          expect(gap - padGapAtUnload, 'limited pad withdrawal').toBeLessThan(3.6);
        }
      }
      const contact = measureIndexContact(degrees < nailHandoff ? points : nailSkin, sticker, 28);
      if (!homeF || degrees <= 70 || degrees >= 75)
        expect(contact.contacts.some(c => c.stickerId === sid), `${sid} at ${degrees} degrees: ${JSON.stringify(contact.nearest)}`).toBe(!homeF || degrees <= 70);
      worst = Math.max(worst, penetration(points, angle));
      expect(penetration(points, angle), `index/cube at ${degrees}`).toBeLessThanOrEqual(.1);
      expect(models[side].group.matrixWorld.elements).toEqual(palm.elements);
    }
    if (workingGrip === 'home') {
      for (const trace of [knuckleZ, surfaceZ]) {
        expect(trace[9] - trace[0], 'MCP towards F by mid-turn').toBeGreaterThan(145);
        expect(trace.at(-1)! - trace[0], 'MCP towards F by release').toBeGreaterThan(165);
        for (let i = 1; i < trace.length; i++)
          expect(trace[i] - trace[i - 1], 'MCP reversing towards B').toBeGreaterThan(-.25);
      }
      // Z is tangent to this sticker throughout an F turn. Excess travel
      // catches a reversal even when every frame still touches the sticker.
      for (const [phase, depths] of depthSamples.entries()) {
        const travel = depths.slice(1).reduce((sum, z, i) => sum + Math.abs(z - depths[i]), 0);
        const net = Math.abs(depths.at(-1)! - depths[0]);
        expect(travel - net, phase === 0 ? 'pad backtracking' : 'nail backtracking').toBeLessThan(phase === 0 ? 11 : 2);
      }
    }
    // Second quarter releases the index while F2 / F2-prime continues moving.
    const index = models[side].fingers.index;
    const fingertip = index.tipOffset ?? new THREE.Vector3(index.segLens[2], 0, 0);
    const readTip = () => tip.localToWorld(tipPosition.copy(fingertip)).applyMatrix4(handSpace);
    const handoffTip = readTip().clone();
    const fingerLength = index.segLens.reduce((a, b) => a + b, 0);
    const distalAtHandoff = tip.quaternion.clone();
    const middleJointAtHandoff = models[side].fingers.index.mid.quaternion.clone();
    for (let degrees = 90.125; degrees <= quarters * 90; degrees += .125) {
      const angle = sign * degrees * Math.PI / 180;
      cube.table.groups.z[2].angle = angle; rig.tick(0);
      expect(penetration(sampleNail(models[side], 'index'), angle), `withdraw nail ${degrees}`).toBeLessThanOrEqual(.1);
      worst = Math.max(worst, penetration(sample(), angle));
      if (degrees % .25 === 0) {
        checkPadPlanes(degrees);
        checkFingers(`withdraw ${degrees}`, true);
      }
      // Limit travel from the handoff as the middle passes the parked index.
      const tipTravel = handoffTip.distanceTo(readTip()) / fingerLength;
      expect(tipTravel, 'compact low index clearance').toBeLessThan(.22);
      if (degrees >= 120) {
        if (clearanceShape && Number.isInteger(degrees)) {
          const knuckle = clearanceShape.root();
          expect(knuckle.stretch, 'index MCP skin during clearance').toBeLessThan(1.48);
          expect(knuckle.fold, 'index MCP crease during clearance').toBeLessThan(65);
          expect(clearanceShape.pip().stretch, 'index PIP skin during clearance').toBeLessThan(1.40);
          expect(clearanceShape.contained(), 'index bone leaving the cleared finger').toBe(true);
        }
        // The fingertip hinge does most of the clearing. Bound both ends so
        // the lead finger neither stays straight nor curls deep into the palm.
        const pipTravel = THREE.MathUtils.radToDeg(middleJointAtHandoff.angleTo(index.mid.quaternion));
        const dipTravel = THREE.MathUtils.radToDeg(distalAtHandoff.angleTo(tip.quaternion));
        expect(pipTravel, 'index PIP clearance').toBeGreaterThan(2);
        expect(pipTravel, 'index PIP overcurl').toBeLessThan(8);
        expect(dipTravel, 'index DIP clearance').toBeGreaterThan(14);
        expect(dipTravel, 'index DIP overcurl').toBeLessThan(22);
      }
      if (workingGrip === 'down') {
        const middle = surfaces[side].samplePoints('middle');
        checkMiddle(angle, `relay ${degrees}`);
        // After the first quarter, the original UFL/UFR side sticker faces up.
        const matrix = new THREE.Matrix4().makeRotationZ(-angle)
          .multiply(new THREE.Matrix4().makeTranslation(-sign * 64, 64, 64));
        const sticker = [{ initial: side === 'R' ? 24 : 26, matrix, faces: [side === 'R' ? 0 : 1] }];
        const target = side === 'R' ? 'L2' : 'R0';
        const padLoaded = measureIndexContact(middle, sticker).contacts.some(c => c.stickerId === target);
        if (degrees <= 140) expect(padLoaded, `middle pad on ${target} at ${degrees}°`).toBe(true);
        if (degrees >= 146) expect(padLoaded, `middle pad released at ${degrees}°`).toBe(false);
        if (degrees >= 140) {
          const nail = measureIndexContact(sampleNail(models[side], 'middle'), sticker);
          if (degrees <= 150) expect(nail.contacts.some(c => c.stickerId === target),
            `middle nail on ${target} at ${degrees}°`).toBe(true);
          if (degrees >= 153) expect(nail.contacts).toHaveLength(0);
        }
      }
    }
    cube.table.groups.z[2].angle = 0;
    for (let i = 0; i < 180; i++) {
      rig.tick(4);
      expect(penetration(sampleNail(models[side], 'index'), 0), `return nail ${i}`).toBeLessThanOrEqual(.1);
      worst = Math.max(worst, penetration(sample(), 0));
      checkMiddle(0, `return ${i}`);
      checkFingers(`return ${i}`, true);
    }
    // Ideal sharp boxes are stricter than the rendered rounded body; tolerance is 0.1 U.
    expect(worst).toBeLessThanOrEqual(.1);
  });
  it.each(['R', 'L'] as const)('keeps the %s F2 index bones seated from the nail roll through handoff', async side => {
    const rig = new HandsRig(); rigs.push(rig);
    const layers = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
    const groups = { x: layers(), y: layers(), z: layers() };
    rig.attachCube({ order: 3, table: { groups } });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    const dir = side === 'R' ? 1 : -1;
    let model!: HandModel;
    rig.subscribeDiagnostics(frame => { model = frame.models[side]; });
    rig.tick(0);
    const indexKnuckle = jointSkinContour(model, 'index', 'root');
    const hinges = (['index', 'middle'] as const).map(name => jointSkinContour(model, name, 'mid'));
    const checkHinges = () => {
      for (const measure of hinges) {
        const hinge = measure();
        expect(hinge.fold, 'F2 PIP added crease').toBeLessThan(30);
        expect(hinge.minAreaRatio, 'F2 PIP compressed face').toBeGreaterThan(.40);
      }
    };
    const middleTip = jointSkinContour(model, 'middle', 'tip');
    rig.prepareTwist('z', [2], dir, 2);
    while (rig.isRegripping) rig.tick(8);
    rig.prepareTwist('z', [2], dir, 2);
    rig.tick(0);
    const { addHandSkeleton, makeHandSkeletonMats } = await vi.importActual<
      typeof import('@/app/[lang]/sim/engine/hands/handSkeleton')>('@/app/[lang]/sim/engine/hands/handSkeleton');
    addHandSkeleton(model, makeHandSkeletonMats(model.side));
    const finger = model.fingers.index;
    const links = [finger.root, finger.mid, finger.tip].map(joint => ({
      joint, line: joint.children.find(node => node.renderOrder === 8)!,
    }));
    const contained = indexSkeletonContained(model);
    const acrossKnuckle = firstWebContour(model);
    const web = firstWebContour(model, 'saddle');
    const checkThumb = fixedFrontGrip(model);
    const palmAxis = finger.root.position.clone().normalize(), posedAxis = new THREE.Vector3();
    const restAxis = palmAxis.clone().applyQuaternion(finger.meta!.quaternion);
    const thumb = model.fingers.thumb.mid, knuckle = new THREE.Vector3(), thumbPoint = new THREE.Vector3();
    const aperture = () => finger.root.getWorldPosition(knuckle).distanceTo(thumb.getWorldPosition(thumbPoint));
    const gripAperture = aperture();
    const checkPalm = (swingLimit: number, foldLimit: number) => {
      const swing = restAxis.angleTo(posedAxis.copy(palmAxis).applyQuaternion(finger.meta!.quaternion));
      expect(THREE.MathUtils.radToDeg(swing), 'index metacarpal swing').toBeLessThan(swingLimit);
      expect(web().stretch, 'first web material stretch').toBeLessThan(1.025);
      const tissue = acrossKnuckle();
      // This wider patch continues across the moving index knuckle.
      expect(tissue.stretch, 'skin across the saddle and moving knuckle').toBeLessThan(1.5);
      expect(tissue.fold, 'added fold between thumb and index').toBeLessThan(foldLimit);
      expect(tissue.minAreaRatio, 'first web triangles collapse').toBeGreaterThan(.16);
    };
    const lengths = links.map(({ line }) => line.localToWorld(new THREE.Vector3(-.5, 0, 0))
      .distanceTo(line.localToWorld(new THREE.Vector3(.5, 0, 0))));
    const checkpoints = new Set([46, 60, 72, 90, 96, 102, 104, 126, 150, 158, 161, 180]);
    for (let angle = 1; angle <= 180; angle++) {
      groups.z[2].angle = dir * THREE.MathUtils.degToRad(angle);
      rig.tick(0);
      checkThumb();
      checkHinges();
      expect(web().stretch, `thumb web at ${angle}°`).toBeLessThan(1.025);
      expect(acrossKnuckle().stretch, `skin toward index knuckle at ${angle}°`).toBeLessThan(1.5);
      expect(aperture() / gripAperture, `knuckle opening at ${angle}°`).toBeLessThan(1.10);
      if (angle >= 40 && angle <= 48) {
        const localAngle = new THREE.Euler(0, 0, 0, 'YZX');
        const rootPose = finger.rootBase.clone().invert().multiply(finger.root.quaternion);
        const rootFlex = -THREE.MathUtils.radToDeg(localAngle.setFromQuaternion(rootPose).y);
        const tipFlex = -THREE.MathUtils.radToDeg(localAngle.setFromQuaternion(finger.tip.quaternion).y);
        expect(tipFlex, 'loaded index DIP').toBeGreaterThan(25);
        expect(tipFlex, 'loaded index DIP overcurl').toBeLessThan(36);
        expect(rootFlex, 'loaded index MCP').toBeLessThan(56);
      }
      if (angle >= 104 && angle <= 107) {
        // Observer frame 33 is at 105.6°. Both hinges take up the flexion
        // while the lead knuckle opens and the middle bears the second stroke.
        const mcp = finger.rootBase.clone().invert().multiply(finger.root.quaternion);
        const local = new THREE.Euler(0, 0, 0, 'YZX');
        const flex = (joint: THREE.Quaternion) => -THREE.MathUtils.radToDeg(local.setFromQuaternion(joint).y);
        expect(flex(mcp), 'clearing index MCP').toBeLessThan(69);
        expect(flex(finger.mid.quaternion), 'clearing index PIP').toBeGreaterThan(40);
        expect(flex(finger.tip.quaternion), 'clearing index DIP').toBeGreaterThan(32);
      }
      if (angle >= 54 && angle <= 66) {
        const tissue = indexKnuckle();
        expect(tissue.fold, 'loaded index MCP crease at ' + angle).toBeLessThan(20);
        expect(tissue.stretch, 'loaded index MCP stretch at ' + angle).toBeLessThan(1.35);
        expect(tissue.minAreaRatio, 'loaded index MCP surface at ' + angle).toBeGreaterThan(.62);
      }
      if (angle === 90) {
        const { fold, minAreaRatio } = indexKnuckle();
        expect(fold, 'index MCP crease at handoff').toBeLessThan(30);
        expect(minAreaRatio, 'index MCP surface pinched at handoff').toBeGreaterThan(.50);
      }
      if (!checkpoints.has(angle)) continue;
      model.updatePalmLinks!(true);
      if (angle >= 96 && angle <= 104) expect(middleTip().fold, 'middle DIP at handoff').toBeLessThan(60);
      if (angle > 90) checkPalm(angle <= 126 ? 21 : 27, angle <= 126 ? 52 : 86);
      expect(contained(), 'index bones inside the skin at ' + angle).toBe(true);
      links.forEach(({ joint, line }, i) => {
        const start = line.localToWorld(new THREE.Vector3(-.5, 0, 0));
        const end = line.localToWorld(new THREE.Vector3(.5, 0, 0));
        expect(start.distanceTo(end)).toBeCloseTo(lengths[i], 8);
        if (angle > 90) expect(start.distanceTo(joint.getWorldPosition(new THREE.Vector3())))
          .toBeLessThan(.02 * lengths[0]);
      });
    }
    const parkedSwing = restAxis.angleTo(posedAxis.copy(palmAxis).applyQuaternion(finger.meta!.quaternion));
    groups.z[2].angle = 0;
    for (let elapsed = 4; elapsed <= 300; elapsed += 4) {
      rig.tick(4);
      checkThumb();
      checkHinges();
      checkPalm(29, 88);
      // Observer frame 62 is 50 ms into the return, after the layer commits.
      if (elapsed === 48 || elapsed === 52) {
        const rotation = finger.rootBase.clone().invert().multiply(finger.root.quaternion);
        const mcp = new THREE.Euler().setFromQuaternion(rotation, 'YZX');
        expect(-THREE.MathUtils.radToDeg(mcp.y), 'returning index MCP flexion').toBeLessThan(61);
        expect(Math.abs(THREE.MathUtils.radToDeg(mcp.z)), 'returning index MCP splay').toBeLessThan(6);
      }
      if (elapsed >= 60 && elapsed <= 100) {
        // Around observer frame 64 the index should already be opening back
        // towards the grip. The middle has finished its return.
        const swing = restAxis.angleTo(posedAxis.copy(palmAxis).applyQuaternion(finger.meta!.quaternion));
        expect(swing, 'returning index metacarpal').toBeLessThan(parkedSwing);
        expect(indexKnuckle().stretch, 'returning index MCP skin').toBeLessThan(1.4);
      }
    }
  });

  it.each([1, 2])('mirrors down-grip F and F-prime for %s quarters, including return', async quarters => {
    const states: { rig: HandsRig; cube: HandsCubeLike; model: HandModel; support: IndexSkinSampler; sign: number }[] = [];
    for (const side of ['R', 'L'] as const) {
      const rig = new HandsRig(); rigs.push(rig);
      const layers = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
      const cube: HandsCubeLike = { order: 3, table: { groups: { x: layers(), y: layers(), z: layers() } } };
      rig.attachCube(cube); rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('down'), gripQuat('down'));
      let model!: HandModel, partner!: HandModel;
      rig.subscribeDiagnostics(frame => { model = frame.models[side]; partner = frame.models[side === 'R' ? 'L' : 'R']; });
      rig.prepareTwist('z', [2], side === 'R' ? 1 : -1, quarters); rig.tick(0);
      states.push({ rig, cube, model, support: new IndexSkinSampler(partner), sign: side === 'R' ? 1 : -1 });
    }
    const check = () => {
      for (const { model } of states) model.group.updateWorldMatrix(true, true);
      for (const name of ['index', 'middle'] as const) {
        for (const joint of ['root', 'mid', 'tip'] as const) {
          const right = states[0].model.fingers[name][joint].getWorldPosition(new THREE.Vector3());
          const left = states[1].model.fingers[name][joint].getWorldPosition(new THREE.Vector3());
          right.x *= -1;
          expect(right.distanceTo(left), `${name}.${joint}`).toBeLessThan(.002);
        }
      }
    };
    const space = new THREE.Object3D() as unknown as Cube;
    for (let degrees = .5; degrees <= quarters * 90; degrees += .5) {
      for (const { rig, cube, sign, support } of states) {
        const angle = sign * degrees * Math.PI / 180;
        cube.table.groups.z[2].angle = angle; rig.tick(4);
        expect(penetration(support.sample(space), angle), `support index at ${degrees}°`).toBeLessThanOrEqual(.1);
      }
      check();
    }
    for (const { cube } of states) cube.table.groups.z[2].angle = 0;
    for (let i = 0; i < 74; i++) { for (const { rig } of states) rig.tick(4); check(); }
  });

});

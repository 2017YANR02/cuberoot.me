import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import * as THREE from 'three';
import HandsRig, { gripQuat, simulateGrips, type HandsCubeLike, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { loadManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { bakeHandTextures } from '@/app/[lang]/sim/engine/hands/bakeHandTexture';
import { WRIST_LOCAL } from '@/app/[lang]/sim/engine/hands/handModel';
import type { FingerJoints, FingerName, HandModel } from '@/app/[lang]/sim/engine/hands/handModel';
import World from '@/app/[lang]/sim/engine/world';
import { SIZE } from '@/app/[lang]/sim/engine/define';
import { homeLeft, homeRight } from '@/app/[lang]/sim/engine/hands/handPoses';
import { findGripMarks } from '@cuberoot/shared/alg-notation';
import { HalfPalmPose } from '@/app/[lang]/sim/engine/hands/halfPalmPose';
import { FingerSurfaceSampler, FINGER_NAMES } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { measureIndexContact, readDiagnosticPieces } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { UContactRecorder } from '@/app/[lang]/sim/engine/hands/uContactRecorder';

// Keep the real animation lifecycle; substitute only asset IO / browser texture creation.
vi.mock('@/app/[lang]/sim/engine/hands/handModelMano', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handModelMano')>(), loadManoHand: vi.fn(),
}));
vi.mock('@/app/[lang]/sim/engine/hands/handModel', async importOriginal => ({
  ...await importOriginal<typeof import('@/app/[lang]/sim/engine/hands/handModel')>(),
  makeSkinDetailTexture: () => new THREE.Texture(),
}));
vi.mock('@/app/[lang]/sim/engine/hands/bakeHandTexture', async importOriginal => ({
  ...await importOriginal<typeof import('@/app/[lang]/sim/engine/hands/bakeHandTexture')>(),
  bakeHandTextures: vi.fn(),
}));
vi.mock('@/app/[lang]/sim/engine/hands/handSkeleton', async importOriginal => ({
  ...await importOriginal<typeof import('@/app/[lang]/sim/engine/hands/handSkeleton')>(),
  addHandSkeleton: vi.fn(),
}));

function hand(side: 1 | -1, material: THREE.Material): HandModel {
  const group = new THREE.Group();
  const fingers = {} as Record<FingerName, FingerJoints>;
  for (const name of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) {
    const root = new THREE.Group(), mid = new THREE.Group(), tip = new THREE.Group();
    group.add(root); root.add(mid); mid.add(tip);
    mid.position.x = 40; tip.position.x = 30;
    fingers[name] = { root, mid, tip, segLens: [40, 30, 20], rootBase: new THREE.Quaternion() };
  }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
  const bone = new THREE.Bone();
  group.add(mesh, bone);
  return { group, side, unitScale: 1, fingers, meshes: [mesh],
    forearm: { bone, bindDir: new THREE.Vector3(-1, 0, 0), bindQuat: new THREE.Quaternion() } };
}
// No renderer reads pixels in these ownership tests.
const texture = () => new THREE.CanvasTexture({ width: 1, height: 1 } as HTMLCanvasElement);
const maps = () => ({ albedo: texture(), bump: texture(), rough: texture() });
const rigs: HandsRig[] = [];
function createRig() {
  const rig = new HandsRig();
  rigs.push(rig);
  const layers = () => Array.from({ length: 3 }, () => ({ angle: 0 }));
  const cube: HandsCubeLike = { order: 3, table: { groups: { x: layers(), y: layers(), z: layers() } } };
  rig.attachCube(cube);
  rig.setEnabled(true);
  return { rig, cube };
}
const ready = (rig: HandsRig) => vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
const haveManoHands = ['right', 'left'].every(name => existsSync(new URL(`../public/sim/hands/mano/${name}.mano.json`, import.meta.url)));

async function useManoHands() {
  const { buildManoHand } = await vi.importActual<typeof import('@/app/[lang]/sim/engine/hands/handModelMano')>('@/app/[lang]/sim/engine/hands/handModelMano');
  vi.mocked(loadManoHand).mockImplementation(async (side, material) => {
    const name = side === -1 ? 'right' : 'left';
    const data = JSON.parse(readFileSync(new URL(`../public/sim/hands/mano/${name}.mano.json`, import.meta.url), 'utf8'));
    return buildManoHand(data, side, material, `${name}.mano.json`);
  });
}

beforeEach(() => {
  vi.mocked(loadManoHand).mockImplementation(async (side, material) => hand(side, material));
  vi.mocked(bakeHandTextures).mockImplementation(async () => maps());
});
afterEach(() => {
  for (const rig of rigs) rig.dispose();
  rigs.length = 0;
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

function observeBasePalm() {
  const frames = new Map<HandModel, {position: THREE.Vector3; quaternion: THREE.Quaternion}>();
  const apply = HalfPalmPose.prototype.apply;
  vi.spyOn(HalfPalmPose.prototype, 'apply').mockImplementation(function(this: HalfPalmPose, weight, winding) {
    const model = (this as unknown as {model: HandModel}).model;
    frames.set(model, {position: model.group.position.clone(), quaternion: model.group.quaternion.clone()});
    apply.call(this, weight, winding);
  });
  return frames;
}

describe('hand playback and loading lifecycle', () => {
  it.each([
    ['x', 2], ['x', 1], ['x', 0], ['y', 2], ['y', 1], ['y', 0], ['z', 2], ['z', 1], ['z', 0],
  ] as const)('keeps the supporting wrist at its grip pose during %s layer %i clearance', async (axis, layer) => {
    const { rig, cube } = createRig();
    await ready(rig);
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(f => { frame = f; });
    for (const degrees of [8, 25, 45, 70, 89]) {
      cube.table.groups[axis][layer].angle = THREE.MathUtils.degToRad(degrees);
      rig.tick(16);
      const gesture = frame.active!.gesture!;
      for (const side of ['L', 'R'] as const) {
        if (gesture.kind === 'weld' ? gesture.hands.includes(side) : gesture.hand === side) continue;
        const home = side === 'R' ? homeRight() : homeLeft();
        expect(frame.models[side].group.position.distanceTo(home.pos)).toBeLessThan(1e-7);
        expect(frame.models[side].group.quaternion.clone().normalize().angleTo(home.quat.clone().normalize())).toBeLessThan(1e-6);
      }
    }
  });

  it('opens the fingers around the cube during a regrip on the unmodified wrist arc', async () => {
    const { rig } = createRig();
    await ready(rig);
    const frames = observeBasePalm();
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(f => { frame = f; });
    rig.regrip('up', 'R');
    const home = homeRight();
    for (let i = 0; i < 18; i++) {
      rig.tick(16);
      const pose = frames.get(frame.models.R)!;
      const rotation = pose.quaternion.clone().multiply(home.quat.clone().invert()).normalize();
      expect(pose.position.distanceTo(home.pos.clone().applyQuaternion(rotation))).toBeLessThan(.002);
    }
  });

  it.each(['x', 'y', 'z'] as const)('holds a whole %s turn continuously and restores one grip at a time', async axis => {
    const {rig, cube} = createRig();
    await ready(rig);
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    const groups = cube.table.groups[axis];
    let last: THREE.Quaternion | undefined;
    for (let degree = 1; degree <= 90; degree++) {
      for (const layer of groups) layer.angle = degree * Math.PI / 180;
      rig.tick(4);
      const current = frame.models.R.group.quaternion.clone().normalize();
      if (last) expect(current.angleTo(last)).toBeLessThan(.02);
      last = current;
    }
    const support = frame.models.L.group.quaternion.clone().normalize();
    for (const layer of groups) layer.angle = 0;
    for (let i = 0; i < 20; i++) {
      const before = frame.models.R.group.quaternion.clone().normalize();
      rig.tick(16);
      expect(before.angleTo(frame.models.R.group.quaternion.clone().normalize())).toBeLessThan(.08);
      expect(frame.models.L.group.quaternion.clone().normalize().angleTo(support)).toBeLessThan(1e-6);
    }
    // The first hand passes halfway while the other still carries the cube.
    expect(frame.models.R.group.quaternion.clone().normalize().angleTo(last!)).toBeGreaterThan(Math.PI / 4);
    for (let i = 0; i < 64 && rig.isRegripping; i++) rig.tick(16);
    expect(rig.isRegripping).toBe(false);
    expect(frame.grips).toEqual({R: 'home', L: 'home'});
    expect(frame.models.L.group.quaternion.clone().normalize().angleTo(homeLeft().quat.clone().normalize())).toBeLessThan(1e-6);
  });
  it('exchanges support mid-turn and lands on the same grips as seeking', async () => {
    const { rig, cube } = createRig();
    await ready(rig);
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    rig.tick(0);
    const layers = [0, 1, 2];
    for (const axis of ['x', 'y', 'z'] as const) for (const dir of [1, -1] as const) {
      const initial = { R: frame.models.R.group.quaternion.clone(), L: frame.models.L.group.quaternion.clone() };
      rig.stageFollowing({ axis, layers, dir, quarters: 1 });
      for (const group of cube.table.groups[axis]) group.angle = dir * Math.PI / 4;
      rig.tick(16, false, false);
      // At the handoff the wrists face opposite ways around the same axis.
      const rotation = (side: 'L' | 'R') => frame.models[side].group.quaternion.clone().multiply(initial[side].clone().invert());
      expect(rotation('L').angleTo(rotation('R'))).toBeCloseTo(Math.PI / 2, 3);
      for (const group of cube.table.groups[axis]) group.angle = dir * Math.PI / 2;
      rig.tick(16, false, false);
      for (const group of cube.table.groups[axis]) group.angle = 0;
      rig.tick(16, false, false);
      const sought = simulateGrips([{ axis, layers, quarters: dir }], 3);
      for (const side of ['L', 'R'] as const) {
        expect(frame.grips[side]).toBe('home');
        expect(rotation(side).angleTo(sought[side])).toBeLessThan(.001);
      }
    }
  });

  it.runIf(haveManoHands)('keeps a supporting grip during formula rotations', async () => {
    await useManoHands();
    const { rig } = createRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      await ready(rig);
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(next => { frame = next; });
      rig.tick(0);
      const skin = { R: new FingerSurfaceSampler(frame.models.R), L: new FingerSurfaceSampler(frame.models.L) };
      for (const axis of ['x', 'y', 'z'] as const) for (const dir of [1, -1] as const) {
        const preview = cube.twister.previewTurn(new TwistAction(axis, dir < 0))!;
        rig.stageFollowing({ axis, dir, layers: [0, 1, 2], quarters: 1 });
        const errors: string[] = [];
        for (let degree = 1; degree <= 90; degree++) {
          preview.seek(degree / 90);
          rig.tick(10, false, false);
          const pieces = readDiagnosticPieces(cube);
          let supported = 0;
          for (const side of ['R', 'L'] as const) {
            let contacts = 0;
            for (const finger of FINGER_NAMES) {
              const info = measureIndexContact(skin[side].samplePoints(finger), pieces);
              if (info.penetration.depthU > 1e-4) errors.push(degree + side + finger + '-' + info.penetration.depthU.toFixed(2));
              if (info.contacts.length) contacts++;
            }
            supported = Math.max(supported, contacts);
          }
          const left = FINGER_NAMES.map(name => skin.L.liveSurface(name));
          for (const r of FINGER_NAMES) {
            const finger = skin.R.liveSurface(r);
            if (left.some(other => finger.crosses(other))) errors.push(degree + 'R' + r);
          }
          if (supported < 2) errors.push('unsupported ' + degree);
        }
        expect(errors, axis + dir).toEqual([]);
        preview.release();
        rig.tick(16, false, false);
      }
    } finally { cube.dispose(); }
  }, 30000);

  it.each([['x', -1, 1, 'down'], ['y', 1, 1, 'up'], ['z', -1, 2, 'halfDown']] as const)(
    'lands a whole %s turn directly in its written grips', async (axis, dir, quarters, grip) => {
      const { rig, cube } = createRig();
      await ready(rig);
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      rig.stageFollowing({ axis, dir, quarters, layers: [0, 1, 2],
        landingGrips: [{ side: 'R', grip }, { side: 'L', grip: 'home' }] });
      const groups = cube.table.groups[axis];
      for (let degree = 1; degree <= 90 * quarters; degree++) {
        for (const group of groups) group.angle = dir * degree * Math.PI / 180;
        rig.tick(4);
      }
      const wrist = frame.models.R.group.quaternion.clone().normalize();
      for (const group of groups) group.angle = 0;
      for (let i = 0; i < 220; i++) {
        rig.tick(16);
        if (axis === 'x') expect(frame.models.R.group.quaternion.clone().normalize().angleTo(wrist)).toBeLessThan(.001);
        if (!rig.isRegripping) break;
      }
      expect(rig.isRegripping).toBe(false);
      expect(frame.grips).toEqual({ R: grip, L: 'home' });
    });

  it.runIf(haveManoHands).each([
    { move: 'y2', handoffs: ['R', 'L', 'R', 'L'] },
    { move: 'y', handoffs: ['R', 'L', 'R'] },
    { move: "y'", handoffs: ['R', 'L', 'R'] },
  ])('alternates support during a whole $move return and bounds the wrist travel', async ({ move, handoffs }) => {
    await useManoHands();
    const { rig } = createRig(), cube = new Cube(3);
    const { x, y, z } = cube.table.groups;
    try {
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      await ready(rig);
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(next => { frame = next; });
      rig.tick(0);
      const sides = ['R', 'L'] as const;
      const skin = { R: new FingerSurfaceSampler(frame.models.R), L: new FingerSurfaceSampler(frame.models.L) };
      const wrists = () => sides.map(side => frame.models[side].group.localToWorld(WRIST_LOCAL.clone()));
      let previous = wrists(), peak = 0;
      const sequence: string[] = [];
      expect(cube.twister.twist(new TwistAction(move), false, false, 60)).toBe(true);
      for (let i = 0; i < 260 && (cube.busy || rig.isRegripping); i++) {
        tweener.update(.96);
        rig.tick(16);
        const next = wrists();
        const distances = next.map((position, hand) => position.distanceTo(previous[hand]));
        peak = Math.max(peak, ...distances);
        if (!cube.busy && rig.isRegripping) {
          const moving = sides.filter((_, hand) => distances[hand] > .1);
          if (moving.length === 1) {
            const driver = moving[0], support = driver === 'R' ? 'L' : 'R';
            const pieces = readDiagnosticPieces(cube);
            let supportingDigits = 0;
            for (const side of sides) {
              for (const finger of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) {
                const contact = measureIndexContact(skin[side].samplePoints(finger), pieces);
                expect(contact.penetration.depthU, `${move} frame ${i}: ${side} ${finger}`).toBe(0);
                if (side === support && contact.contacts.length) supportingDigits++;
              }
            }
            expect(supportingDigits).toBeGreaterThanOrEqual(move === 'y2' ? 1 : 2);
            if (sequence.at(-1) !== driver) {
              expect(measureIndexContact(skin[support].samplePoints('index'), pieces).contacts.length).toBeGreaterThan(0);
              sequence.push(driver);
            }
          }
        }
        previous = next;
      }
      expect(rig.isRegripping || cube.busy).toBe(false);
      expect(sequence).toEqual(handoffs);
      expect(peak).toBeLessThan(48);
    } finally { cube.dispose(); }
  });
  it.each((['R', 'L'] as const).flatMap(side => (['up', 'down'] as const).map(direction => ({ side, direction }))))('half grip follows its specified route from either quaternion representation of home: $side $direction', async ({ side, direction }) => {
    const base = observeBasePalm();
    const normal = createRig(), equivalent = createRig();
    await Promise.all([ready(normal.rig), ready(equivalent.rig)]);
    let a!: HandDiagnosticFrame, b!: HandDiagnosticFrame;
    normal.rig.subscribeDiagnostics(f => { a = f; });
    equivalent.rig.subscribeDiagnostics(f => { b = f; });
    const identity = new THREE.Quaternion(), negativeIdentity = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-1, 0, 0), 2 * Math.PI);
    normal.rig.setGrips(identity, identity);
    equivalent.rig.setGrips(side === 'R' ? negativeIdentity : identity, side === 'L' ? negativeIdentity : identity);
    const grip = direction === 'down' ? 'halfDown' : 'half';
    normal.rig.regrip(grip, side); equivalent.rig.regrip(grip, side);
    for (let i = 0; i < 20; i++) {
      normal.rig.tick(16); equivalent.rig.tick(16);
      const elapsed = Math.min(1, (i + 1) * 16 / 300);
      const progress = elapsed * elapsed * (3 - 2 * elapsed);
      const expected = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-1, 0, 0), (direction === 'down' ? -1 : 1) * Math.PI * progress)
        .multiply((side === 'R' ? homeRight() : homeLeft()).quat).normalize();
      expect(base.get(a.models[side])!.quaternion.normalize().angleTo(expected)).toBeLessThan(1e-6);
      expect(new THREE.Quaternion(...a.hands[side].quaternion).normalize().angleTo(new THREE.Quaternion(...b.hands[side].quaternion).normalize())).toBeLessThan(1e-6);
      expect(a.hands[side].position).toEqual(b.hands[side].position);
    }
    expect(a.grips[side]).toBe(grip);
    expect(a.hands[side].wristAngle).toBe((direction === 'down' ? -1 : 1) * Math.PI);
    expect(a.hands[side].forearmRoll).toBe(0);
  });
  it.each(['R', 'L'] as const)('keeps signed half-turn wrist state through live moves, seeking and loading: %s', async side => {
    for (const direction of [1, -1] as const) {
      const grip = direction > 0 ? 'half' : 'halfDown';
      const marked = createRig(), live = createRig(), seek = createRig();
      const step = { axis: 'x' as const, layers: [side === 'R' ? 2 : 0], quarters: direction * 2 };
      const simulated = simulateGrips([step], 3);
      const byMark = simulateGrips([{ grip, side }], 3);
      expect(simulated.wristAngles).toEqual(byMark.wristAngles);
      // Queue the seek before the model resolves, then verify it survives loading.
      seek.rig.setGrips(simulated.R, simulated.L, simulated.wristAngles);
      await Promise.all([ready(marked.rig), ready(live.rig), ready(seek.rig)]);
      let a!: HandDiagnosticFrame, b!: HandDiagnosticFrame, c!: HandDiagnosticFrame;
      marked.rig.subscribeDiagnostics(f => { a = f; });
      live.rig.subscribeDiagnostics(f => { b = f; });
      seek.rig.subscribeDiagnostics(f => { c = f; });
      marked.rig.regrip(grip, side);
      const layer = live.cube.table.groups.x[step.layers[0]];
      for (let i = 1; i <= 20; i++) { layer.angle = direction * Math.PI * i / 20; live.rig.tick(16); }
      layer.angle = 0;
      for (let i = 0; i < 25; i++) { marked.rig.tick(16); live.rig.tick(16); seek.rig.tick(16); }
      for (const f of [a, b, c]) {
        expect(f.grips[side]).toBe(grip);
        expect(f.hands[side].wristAngle).toBeCloseTo(direction * Math.PI, 8);
        expect(f.hands[side].forearmRoll).toBe(0);
      }
      expect(new THREE.Quaternion(...a.hands[side].quaternion).normalize().angleTo(new THREE.Quaternion(...b.hands[side].quaternion).normalize())).toBeLessThan(1e-6);
      // Switching the two half poses keeps contact orientation and eases the wrist roll.
      marked.rig.regrip(direction > 0 ? 'halfDown' : 'half', side);
      const start = a.hands[side].wristAngle;
      marked.rig.tick(16);
      expect(Math.abs(a.hands[side].wristAngle - start)).toBeLessThan(1);
      expect(a.hands[side].phase).toBe('regripping');
      for (let i = 0; i < 25; i++) marked.rig.tick(16);
      expect(a.hands[side].wristAngle).toBeCloseTo(-direction * Math.PI, 8);
    }
  });

  it.runIf(haveManoHands)('mirrors distinct half-turn palms with bounded wrist flexion and a continuous branch switch', async () => {
    const { buildManoHand } = await vi.importActual<typeof import('@/app/[lang]/sim/engine/hands/handModelMano')>('@/app/[lang]/sim/engine/hands/handModelMano');
    vi.mocked(loadManoHand).mockImplementation(async (side, material) => {
      const name = side === -1 ? 'right' : 'left';
      return buildManoHand(JSON.parse(readFileSync(new URL(`../public/sim/hands/mano/${name}.mano.json`, import.meta.url), 'utf8')), side, material, `${name}.mano.json`);
    });
    const up = createRig(), down = createRig();
    await Promise.all([ready(up.rig), ready(down.rig)]);
    let a!: HandDiagnosticFrame, b!: HandDiagnosticFrame;
    up.rig.subscribeDiagnostics(f => { a = f; }); down.rig.subscribeDiagnostics(f => { b = f; });
    up.rig.regrip('half'); down.rig.regrip('halfDown');
    const checkWrist = (frame: HandDiagnosticFrame, side: 'R' | 'L') => {
      const model = frame.models[side], hand = frame.hands[side];
      const wrist = WRIST_LOCAL.clone().applyQuaternion(model.group.quaternion).add(model.group.position);
      const back = new THREE.Vector3(...hand.elbowPosition!).sub(wrist).normalize();
      const radial = model.radialAxis!.clone().applyQuaternion(model.group.quaternion).normalize();
      const deviation = THREE.MathUtils.radToDeg(Math.asin(back.dot(radial)));
      expect(deviation).toBeGreaterThanOrEqual(-25.00001);
      expect(deviation).toBeLessThanOrEqual(40.00001);
      expect(hand.wristBend!).toBeLessThanOrEqual(THREE.MathUtils.degToRad(80.00001));
    };
    for (let i = 0; i < 60; i++) {
      up.rig.tick(5); down.rig.tick(5);
      for (const frame of [a,b]) for (const side of ['R','L'] as const)
        checkWrist(frame, side);
    }
    // Same landmark basis as the MANO adapter, evaluated on the posed hand.
    // This fixture's world axes coincide with the cube axes (+Z faces F).
    const palmNormal = (frame: HandDiagnosticFrame, side: 'R' | 'L') => {
      const model = frame.models[side];
      const knuckle = (name: 'index' | 'middle' | 'pinky') => model.fingers[name].root.getWorldPosition(new THREE.Vector3());
      const wrist = new THREE.Vector3(...frame.hands[side].finalPose!.wristCenter);
      return knuckle('middle').sub(wrist).cross(knuckle('index').sub(knuckle('pinky')).multiplyScalar(model.side)).normalize();
    };
    for (const frame of [a, b]) {
      const mirrored = palmNormal(frame, 'R');
      mirrored.x *= -1;
      expect(mirrored.distanceTo(palmNormal(frame, 'L'))).toBeLessThan(1e-5);
    }
    for (const side of ['R','L'] as const) {
      const upper = palmNormal(a, side), lower = palmNormal(b, side);
      // ↓↓ winds through the lower grip. From F the seated palm faces
      // farther toward B (−Z); winding does not specify its vertical tilt.
      expect(upper.z - lower.z).toBeGreaterThan(.14);
      expect(upper.y).toBeGreaterThan(0);
      expect(lower.z).toBeLessThan(-.32);
      for (const normal of [upper, lower])
        expect(normal.x * (side === 'R' ? -1 : 1)).toBeGreaterThan(.85);
      for (const frame of [a,b]) {
        checkWrist(frame, side);
        expect(frame.hands[side].forearmRoll).toBe(0);
      }
      // Up may turn the distal fingers in their contact plane; exact material
      // anchors and block faces are checked with real skin in hands_half_palm.
    }
    up.rig.regrip('halfDown');
    let previous = a.hands;
    for(let i=0;i<80;i++) {
      up.rig.tick(5);
      for(const side of ['R','L'] as const) {
        checkWrist(a, side);
        for(const field of ['forearmQuaternion','quaternion'] as const)
          expect(new THREE.Quaternion(...a.hands[side][field]!).normalize().angleTo(new THREE.Quaternion(...previous[side][field]!).normalize())).toBeLessThan(.08);
      }
      previous=a.hands;
    }
    for(const side of ['R','L'] as const)
      expect(new THREE.Quaternion(...a.hands[side].quaternion).normalize().angleTo(new THREE.Quaternion(...b.hands[side].quaternion).normalize())).toBeLessThan(1e-6);
  });

  it.runIf(haveManoHands)(
    'records all four U checkpoints with real MANO skin in every grip pair', async () => {
      await useManoHands();
      const { rig } = createRig();
      const cube = new Cube(3);
      rig.attachCube({ order: cube.order, table: { groups: {
        x: cube.table.groups.x, y: cube.table.groups.y, z: cube.table.groups.z,
      } } });
      await ready(rig);
      const recorder = new UContactRecorder(() => cube);
      recorder.bind(rig); recorder.start();
      try {
        let checked = 0;
        for (const R of ['home', 'up', 'down', 'half', 'halfDown'] as const) {
          for (const L of ['home', 'up', 'down', 'half', 'halfDown'] as const) {
            cube.reset(); rig.setGrips(gripQuat(R), gripQuat(L)); rig.tick(16);
            if (R !== 'home') {
              expect(rig.prepareTwist('y', [2], 1)).toBe(true);
              for (let i = 0; i < 10; i++) rig.tick(40);
              // Upper-grip topPush takes 200 ms plus 210 ms to clear the back edge.
              if (R === 'up') {
                expect(rig.prepareTwist('y', [2], 1)).toBe(true);
                rig.tick(16);
              }
            }
            expect(rig.prepareTwist('y', [2], 1)).toBe(false);
            const layer = cube.table.groups.y[2];
            layer.drag(); layer.angle = Math.PI / 4; rig.tick(16);
            layer.angle = Math.PI / 2; rig.tick(16); layer.drop(); rig.tick(16);
            for (let i = 0; i < 10; i++) rig.tick(90);
            const data = recorder.read(), run = data.records.at(-1)!;
            expect(data.error).toBeNull();
            const leftPush = L === 'home' && (R === 'down' || R === 'half' || R === 'halfDown');
            expect(run.preparedGesture).toMatchObject({ hand: leftPush ? 'L' : 'R', finger: 'index' });
            expect(run.startGrips).toEqual({ R: R === 'up' || leftPush ? R : 'home', L });
            expect(run.status).toBe('complete');
            checked++;
            expect(run.missingCheckpoints).toEqual([]);
            for (const key of ['start', '45deg', '90deg', 'after-return'] as const) {
              const checkpoint = run.checkpoints[key]!;
              expect(checkpoint.measurement.fingerVertices).toBeGreaterThan(100);
              expect(checkpoint.measurement.padVertices).toBeGreaterThan(0);
              expect(Number.isFinite(checkpoint.measurement.nearest!.gapU)).toBe(true);
              expect(Number.isFinite(checkpoint.measurement.penetration.depthU)).toBe(true);
              expect(Number.isFinite(checkpoint.slip!.tangentialDisplacementU)).toBe(true);
            }
          }
        }
        expect(checked).toBe(25);
        expect(recorder.read().records).toHaveLength(20); // Recorder keeps its bounded rolling history.
      } finally { recorder.dispose(); cube.dispose(); }
    },
  );

  it.each((['home', 'up', 'down', 'half'] as const).flatMap(R =>
    (['home', 'up', 'down', 'half'] as const).map(L => ({ R, L })),
  ))('observes the driving index on U in R=$R L=$L without changing any animation frame', async ({ R, L }) => {
    vi.spyOn(performance, 'now').mockReturnValue(1000);
    const observed = createRig(), baseline = createRig();
    await Promise.all([ready(observed.rig), ready(baseline.rig)]);
    const frames: HandDiagnosticFrame[] = [];
    observed.rig.subscribeDiagnostics(frame => { frames.push(frame); });
    for (const pair of [observed, baseline]) {
      pair.rig.setGrips(gripQuat(R), gripQuat(L)); pair.rig.tick(16);
      if (R !== 'home') {
        expect(pair.rig.prepareTwist('y', [2], 1)).toBe(true);
        for (let i = 0; i < 10; i++) pair.rig.tick(40);
        // Upper-grip topPush takes 200 ms plus 210 ms to clear the back edge.
        if (R === 'up') {
          expect(pair.rig.prepareTwist('y', [2], 1)).toBe(true);
          pair.rig.tick(16);
        }
      }
      expect(pair.rig.prepareTwist('y', [2], 1)).toBe(false);
    }
    const prepared = frames.find(frame => frame.event === 'prepare-u')!;
    const leftPush = L === 'home' && (R === 'down' || R === 'half');
    expect(prepared.grips).toEqual({ R: R === 'up' || leftPush ? R : 'home', L });
    expect(prepared.preparedGesture).toEqual({ kind: 'flick', hand: leftPush ? 'L' : 'R', finger: 'index',
      style: leftPush ? 'upPush' : R === 'up' ? 'topPush' : 'indexHook' });
    const transforms = (rig: HandsRig) => {
      const values: number[] = [];
      rig.traverse(object => { values.push(...object.position.toArray(), ...object.quaternion.toArray()); });
      return values;
    };
    for (const angle of [Math.PI / 4, Math.PI / 2, ...Array(10).fill(0)]) {
      for (const pair of [observed, baseline]) {
        pair.cube.table.groups.y[2].angle = angle; pair.rig.tick(90);
      }
      expect(transforms(observed.rig)).toEqual(transforms(baseline.rig));
    }
    expect(frames.filter(frame => frame.event === 'end-u')).toHaveLength(1);
    expect(frames.at(-1)?.hands.R.phase).toBe('stable');
    frames.length = 0;
    // Widening the grip coverage must not admit U2, U', wide turns or other axes.
    observed.rig.prepareTwist('y', [2], 1, 2);
    observed.rig.prepareTwist('y', [2], -1);
    observed.rig.prepareTwist('y', [1, 2], 1);
    observed.rig.prepareTwist('x', [2], 1);
    expect(frames.filter(frame => frame.event === 'prepare-u')).toEqual([]);
  });

  it.each([
    ['R', 'home', 1], ['L', 'home', 1], ['R', 'home', 2], ['L', 'home', 2],
    ['R', 'down', 1], ['L', 'down', 1], ['R', 'down', 2], ['L', 'down', 2],
  ] as const)('%s %s F-layer %s quarters keeps the palm and unused fingers fixed', async (side, grip, quarters) => {
    const { rig, cube } = createRig();
    await ready(rig);
    // Use a non-home supporting hand to exercise independent gesture selection.
    rig.setGrips(gripQuat(side === 'R' ? grip : 'half'), gripQuat(side === 'L' ? grip : 'half'));
    let models!: Record<'R' | 'L', HandModel>;
    rig.subscribeDiagnostics(frame => { models = frame.models; });
    rig.tick(16);
    const sign = side === 'R' ? 1 : -1;
    const selected = new Set<FingerName>(quarters === 2 ? ['index', 'middle'] : ['index']);
    const transforms = (includeMoving: boolean) => {
      const values: number[] = [];
      for (const s of ['R', 'L'] as const) {
        const m = models[s];
        m.group.updateWorldMatrix(true, true);
        values.push(...m.group.matrixWorld.elements);
        for (const name of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) {
          if (!includeMoving && s === side && selected.has(name)) continue;
          for (const joint of [m.fingers[name].root, m.fingers[name].mid, m.fingers[name].tip]) values.push(...joint.matrixWorld.elements);
        }
      }
      return values;
    };
    rig.prepareTwist('z', [2], sign, quarters);
    rig.tick(0);
    for (let i = 0; i < 40 && rig.prepareTwist('z', [2], sign, quarters); i++) rig.tick(25);
    expect(rig.prepareTwist('z', [2], sign, quarters)).toBe(false);
    const fixed = transforms(false), before = transforms(true);
    for (const progress of [.01, .25, .5, .75, 1]) {
      cube.table.groups.z[2].angle = sign * quarters * Math.PI / 2 * progress;
      rig.tick(16);
      expect(transforms(false)).toEqual(fixed);
    }
    expect(transforms(true)).not.toEqual(before);
  });

  it.each(([-1, 1] as const).flatMap(dir =>
    [1, 2].flatMap(quarters => [false, true].map(prepared => ({ dir, quarters, prepared }))),
  ))('keeps both D-layer thumbs fixed across grips (dir=$dir, quarters=$quarters, prepared=$prepared)', async ({ dir, quarters, prepared }) => {
    const { rig, cube } = createRig();
    await ready(rig);
    let models!: Record<'R' | 'L', HandModel>;
    rig.subscribeDiagnostics(frame => { models = frame.models; });
    const transforms = (name: FingerName) => (['R', 'L'] as const).flatMap(side => {
      const model = models[side];
      model.group.updateWorldMatrix(true, true);
      const finger = model.fingers[name];
      return [finger.tip].flatMap(joint => [...joint.matrixWorld.elements]);
    });
    for (const R of ['home', 'up', 'down', 'half'] as const) {
      for (const L of ['home', 'up', 'down', 'half'] as const) {
        rig.setGrips(gripQuat(R), gripQuat(L));
        if (prepared) {
          for (let i = 0; i < 40 && rig.prepareTwist('y', [0], dir, quarters); i++) rig.tick(25);
          expect(rig.prepareTwist('y', [0], dir, quarters)).toBe(false);
        }
        else cube.table.groups.y[0].angle = dir * .001; // Direct drag has no preparation hint.
        rig.tick(0);
        const thumbs = transforms('thumb'), ringBefore = transforms('ring');
        const check = () => transforms('thumb').forEach((value,i) => expect(value, `R=${R} L=${L}`).toBeCloseTo(thumbs[i],3));
        if (prepared) for (let i = 0; i < 10; i++) { rig.tick(40); check(); }
        let ringMoved = false;
        for (const progress of [.01, .25, .5, .75, 1]) {
          cube.table.groups.y[0].angle = dir * quarters * Math.PI / 2 * progress;
          rig.tick(16); check();
          ringMoved ||= transforms('ring').some((value, i) => Math.abs(value - ringBefore[i]) > 1e-5);
        }
        // The layer still drives the selected finger; freezing the whole rig is not a fix.
        expect(ringMoved, `ring motion at R=${R} L=${L}`).toBe(true);
        cube.table.groups.y[0].angle = 0;
        // Check the recovery boundary too, before normal idle motion resumes.
        for (let i = 0; i < 6; i++) { rig.tick(40); if (!rig.isRegripping) check(); }
      }
    }
  });

  it.each((['R', 'L'] as const).flatMap(side =>
    ([false, true] as const).flatMap(wide =>
      ([-1, 1] as const).flatMap(dir => [1, 2].map(quarters => ({ side, wide, dir, quarters }))),
    ),
  ))('keeps $side wrist attached through the full turn (wide=$wide, dir=$dir, quarters=$quarters)', async ({ side, wide, dir, quarters }) => {
    const base = observeBasePalm();
    const { rig, cube } = createRig();
    await ready(rig);
    const models = await Promise.all(vi.mocked(loadManoHand).mock.results.slice(-2).map(result => result.value as Promise<HandModel>));
    const model = models.find(m => m.side === (side === 'R' ? -1 : 1))!;
    const home = side === 'R' ? homeRight() : homeLeft();
    const layers = side === 'R' ? (wide ? [1, 2] : [2]) : (wide ? [0, 1] : [0]);
    const axis = new THREE.Vector3(-1, 0, 0);
    for (const grip of ['home', 'up', 'down', 'half'] as const) {
      rig.setGrips(gripQuat(side === 'R' ? grip : 'home'), gripQuat(side === 'L' ? grip : 'home'));
      // The stationary hand may need to seat its thumb before a wide wrist turn.
      if (wide) {
        rig.prepareTwist('x', layers, dir, quarters);
        for (let i = 0; i < 30; i++) rig.tick(16);
      }
      expect(rig.prepareTwist('x', layers, dir, quarters)).toBe(false);
      const assertAttached = (degrees: number) => {
        const rotation = new THREE.Quaternion().setFromAxisAngle(axis, dir * degrees * Math.PI / 180).multiply(gripQuat(grip));
        expect(base.get(model)!.quaternion.clone().normalize().angleTo(rotation.clone().multiply(home.quat).normalize())).toBeCloseTo(0, 6);
        expect(base.get(model)!.position.distanceTo(home.pos.clone().applyQuaternion(rotation))).toBeCloseTo(0, 6);
      };
      // Include the old 93-degree clamp boundary and the entire second quadrant.
      for (const degrees of [5, 45, 90, 93, 94, 120, 150, 180].filter(d => d <= quarters * 90)) {
        for (const layer of layers) cube.table.groups.x[layer].angle = dir * degrees * Math.PI / 180;
        rig.tick(16);
        assertAttached(degrees);
      }
      // Committing must not create a compensating outward recovery arc.
      for (const layer of layers) cube.table.groups.x[layer].angle = 0;
      for (let i = 0; i < 12; i++) { rig.tick(16); assertAttached(quarters * 90); }
    }
  });

  it.each([
    ['↓↓U', [['halfDown', 'R']], { R: 'halfDown', L: 'home' }],
    ['↓↓ U', [['halfDown', 'L']], { R: 'home', L: 'halfDown' }],
    ['↓↓', [['halfDown', 'R']], { R: 'halfDown', L: 'home' }],
    ['↓↓ ', [['halfDown', 'L']], { R: 'home', L: 'halfDown' }],
    ['↑↑｜↓↓', [['half', 'R'], ['halfDown', 'L']], { R: 'half', L: 'halfDown' }],
    ['↑↑U', [['half', 'R']], { R: 'half', L: 'home' }],
    ['↑↑ U', [['half', 'L']], { R: 'home', L: 'half' }],
    ['↑↑', [['half', 'R']], { R: 'half', L: 'home' }],
    ['↑↑ ', [['half', 'L']], { R: 'home', L: 'half' }],
    ['↑｜↑U', [['up', 'R'], ['up', 'L']], { R: 'up', L: 'up' }],
    ['↑|↓ U', [['up', 'R'], ['down', 'L']], { R: 'up', L: 'down' }],
    ['↑↑｜↑↑', [['half', 'R'], ['half', 'L']], { R: 'half', L: 'half' }],
  ] as const)('records parsed grip requests and settled state without a U turn: %s', async (text, requests, finalGrips) => {
    const { rig } = createRig();
    await ready(rig);
    const recorder = new UContactRecorder(() => null);
    recorder.bind(rig); recorder.start();
    try {
      rig.tick(16);
      for (const mark of findGripMarks(text)) {
        rig.regrip(mark.grip, mark.side);
        const request = recorder.read().gripEvents.at(-1)!;
        expect(request.gripRequest).toEqual({ name: mark.grip, sides: [mark.side], ...(mark.halfDirection ? { halfDirection: mark.halfDirection } : {}) });
        expect(request.hands[mark.side].phase).toBe('regripping');
        for (let i = 0; i < 5; i++) rig.tick(90);
        const settled = recorder.read().gripEvents.at(-1)!;
        expect(settled.grips[mark.side]).toBe(mark.grip);
        expect(settled.hands[mark.side].phase).toBe('stable');
      }
      const data = recorder.read();
      expect(data.gripEvents.filter(p => p.gripRequest).map(p => [p.gripRequest!.name, p.gripRequest!.sides[0]]))
        .toEqual(requests);
      expect(data.stateFrames.at(-1)!.grips).toEqual(finalGrips);
      expect(data.records).toEqual([]); // Non-home grips are observed without claiming calibrated U contact.
      rig.setGrips(gripQuat('half'), gripQuat('down'));
      expect(recorder.read().gripEvents.at(-1)?.event).toBe('grip-set');
      expect(recorder.read().gripEvents.at(-1)?.grips).toEqual({ R: 'half', L: 'down' });
    } finally { recorder.dispose(); }
  });

  it('observes prepared U and return without changing playback, and isolates observer failures', async () => {
    const observed = createRig(), baseline = createRig();
    await Promise.all([ready(observed.rig), ready(baseline.rig)]);
    const events: string[] = [];
    const snapshots: number[][] = [];
    observed.rig.subscribeDiagnostics(frame => {
      events.push(frame.event);
      snapshots.push(frame.hands.R.position);
    });
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    observed.rig.subscribeDiagnostics(() => { throw new Error('test observer failure'); });
    for (const pair of [observed, baseline]) {
      pair.rig.tick(16);
      expect(pair.rig.prepareTwist('y', [2], 1)).toBe(false);
      pair.cube.table.groups.y[2].angle = Math.PI / 4; pair.rig.tick(16);
      pair.cube.table.groups.y[2].angle = Math.PI / 2; pair.rig.tick(16);
      pair.cube.table.groups.y[2].angle = 0; pair.rig.tick(16);
      for (let i = 0; i < 5; i++) pair.rig.tick(90);
    }
    expect(events).toContain('prepare-u');
    expect(events).toContain('end-u');
    expect(warning).toHaveBeenCalledTimes(1);
    expect(snapshots.length).toBeGreaterThan(4);
    // Compare every rendered object transform; diagnostics must not alter any pose.
    const transforms = (rig: HandsRig) => {
      const result: number[][] = [];
      rig.traverse(object => { result.push([...object.position.toArray(), ...object.quaternion.toArray()]); });
      return result;
    };
    expect(transforms(observed.rig)).toEqual(transforms(baseline.rig));
  });

  it('keeps a late-loading hand rig hidden across switches to unsupported puzzles', async () => {
    const world = new World();
    const rig = new HandsRig();
    rigs.push(rig);
    world.handsFactory = () => rig;
    try {
      world.setHandsWanted(true);
      world.setPuzzle('skewb');
      expect(rig.isEnabled).toBe(false);
      expect(rig.visible).toBe(false);
      await ready(rig);
      world.setPuzzle('fto');
      rig.tick(16);
      expect(rig.visible).toBe(false);
      world.setPuzzle(3);
      expect(rig.visible).toBe(true);
      expect(rig.isEnabled).toBe(true);
      for (let i = 0; i < 10; i++) rig.tick(100);
      world.setPuzzle('fto');
      expect(rig.visible).toBe(false);
      world.setPuzzle(3);
      for (const result of vi.mocked(loadManoHand).mock.results) {
        const model = await result.value as HandModel;
        expect((model.meshes[0].material as THREE.Material).transparent).toBe(false);
      }
      world.setHandsWanted(false);
      world.setPuzzle('fto');
      world.setPuzzle(3);
      expect(rig.visible).toBe(false);
    } finally {
      world.disposeNxnCubes();
    }
  });

  it('keeps close framing until the body exists and restores cube framing when hands are off', async () => {
    const { rig } = createRig();
    await ready(rig);
    vi.spyOn(rig, 'setFullBody').mockImplementation(() => {});
    const bodyOn = vi.spyOn(rig, 'fullBodyOn', 'get').mockReturnValue(false);
    const world = new World();
    world.width = 800; world.height = 600;
    world.handsFactory = () => rig;
    try {
      world.setHandsWanted(true);
      const closeZ = world.camera.position.z;
      world.setHandsFullBody(true);
      expect(world.camera.position.z).toBe(closeZ);
      bodyOn.mockReturnValue(true);
      world.resize();
      expect(world.camera.position.z).toBeCloseTo(closeZ * (0.3 / (world.scale * 0.07)), 8);
      world.setHandsWanted(false);
      expect(world.camera.position.z).toBe(SIZE * 3 * world.perspective);
    } finally { world.cube.dispose(); }
  });

  it('waits for loading and preserves a grip selected before the models arrive', async () => {
    const { rig } = createRig();
    expect(rig.prepareTwist('y', [2], 1)).toBe(true);
    rig.setGrips(gripQuat('down'), gripQuat('home'));
    await ready(rig);
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(f => { frame = f; });
    expect(rig.prepareTwist('z', [2], 1)).toBe(true);
    for (let i = 0; i < 12; i++) rig.tick(20);
    expect(frame.grips).toEqual({ R: 'down', L: 'home' });
    expect(rig.prepareTwist('z', [2], 1)).toBe(false);
    expect(rig.isReachPreparing).toBe(false);
  });

  it.runIf(haveManoHands)('taps inside the front sticker twice after U and holds there on a match', async () => {
    const { buildManoHand } = await vi.importActual<typeof import('@/app/[lang]/sim/engine/hands/handModelMano')>('@/app/[lang]/sim/engine/hands/handModelMano');
    let model!: HandModel;
    vi.mocked(loadManoHand).mockImplementation(async (side, material) => {
      expect(side).toBe(1);
      const data = JSON.parse(readFileSync(new URL('../public/sim/hands/mano/left.mano.json', import.meta.url), 'utf8'));
      return model = buildManoHand(data, side, material, 'left.mano.json');
    });
    const rig = new HandsRig('left-thumb');
    rigs.push(rig);
    const cube = new Cube(2);
    const twister = { backlog: 0 };
    const upper = { angle: 0 };
    rig.attachCube({ order: cube.order, twister, table: { groups: {
      x: cube.table.groups.x, y: [{ angle: 0 }, upper], z: cube.table.groups.z,
    } } });
    rig.setEnabled(true);
    try {
      await ready(rig);
      rig.tick(16);
      const half = cube.order * cube.scale.x * SIZE / 2;
      const sampler = new FingerSurfaceSampler(model);
      const handClearance = (angle = 0) => {
        model.group.updateMatrixWorld(true);
        const cos = Math.cos(angle), sin = Math.sin(angle), point = new THREE.Vector3();
        let closest = Infinity;
        // Inverse-rotate the skin points against the moving top slab; the bottom slab stays fixed.
        for (const mesh of model.meshes) for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          const { x, y, z } = mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
          const u = y > 0 ? cos * x - sin * z : x;
          const v = y > 0 ? sin * x + cos * z : z;
          closest = Math.min(closest, Math.max(Math.abs(u), Math.abs(y), Math.abs(v)) - half);
        }
        return closest;
      };
      const frontPadGap = () => Math.min(...sampler.samplePoints('thumb')
        .filter(({ pad, point: { x, y } }) => pad && x > -.8 * half && x < -.2 * half && y > .25 * half && y < .75 * half)
        .map(({ point }) => point.z - half));
      const lowerSupport = sampler.samplePoints('ring').filter(({ pad, point: { x, y } }) => pad && x > -half && x < 0 && y < 0);
      expect(Math.min(...lowerSupport.map(({ point }) => -point.z - half))).toBeLessThan(5);

      const root = model.fingers.thumb.root;
      const neutral = root.quaternion.clone();
      const palm = model.group.position.clone();
      twister.backlog = 1;
      rig.queueReferenceThumbTaps();
      let minClearance = Infinity, worstAngle = 0;
      for (let degree = -90; degree <= 90; degree++) {
        upper.angle = THREE.MathUtils.degToRad(degree);
        rig.tick(16);
        const distance = handClearance(upper.angle);
        if (distance < minClearance) { minClearance = distance; worstAngle = degree; }
      }
      expect(minClearance, `near ${worstAngle}° of U`).toBeGreaterThanOrEqual(0);
      expect(root.quaternion.equals(neutral)).toBe(true);
      expect(rig.hasPendingThumbTaps).toBe(true);

      upper.angle = 0;
      twister.backlog = 0;
      const checkTapPair = (hold: boolean) => {
        let touches = 0;
        let wasNear = false;
        for (let i = 0; i < 110; i++) {
          rig.tick(5, hold);
          expect(handClearance(), `tap at ${(i + 1) * 5} ms`).toBeGreaterThanOrEqual(0);
          const near = frontPadGap() <= 2;
          if (near && !wasNear) touches++;
          wasNear = near;
        }
        expect(touches).toBe(2);
        expect(rig.hasPendingThumbTaps).toBe(false);
      };
      checkTapPair(false);
      expect(root.quaternion.equals(neutral)).toBe(true);

      rig.queueReferenceThumbTaps();
      checkTapPair(true);
      const contact = root.quaternion.clone();
      expect(contact.equals(neutral)).toBe(false);
      for (let i = 0; i < 10; i++) rig.tick(100, true);
      expect(root.quaternion.equals(contact)).toBe(true);
      expect(frontPadGap()).toBeLessThanOrEqual(2);
      expect(model.group.position.equals(palm)).toBe(true);
    } finally { cube.dispose(); }
  });

  it.each([2, 3])('keeps the order-%i cube projection when an embedded demo enables hands', async order => {
    const { rig } = createRig();
    await ready(rig);
    const world = new World();
    world.setPuzzle(order);
    world.width = 800;
    world.height = 600;
    world.handsFactory = () => rig;
    world.resize();
    const distance = world.camera.position.z;
    const fov = world.camera.fov;
    const far = world.camera.far;
    try {
      world.setHandsWanted(true, 'cube');
      expect(world.camera.position.z).toBe(distance);
      expect(world.camera.fov).toBe(fov);
      expect(world.camera.far).toBeGreaterThan(far);
      world.setHandsWanted(true);
      expect(world.camera.position.z).toBeGreaterThan(distance);
    } finally {
      world.setHandsWanted(false);
      world.cube.dispose();
    }
  });

  it('settles a dropped turn before polling and waits for the same finger to return', async () => {
    const { rig, cube } = createRig();
    await ready(rig);
    cube.table.groups.y[2].angle = Math.PI / 2;
    rig.tick(16);
    cube.table.groups.y[2].angle = 0;
    // Playback polls before the next rendering tick; it must not reset the finger.
    expect(rig.prepareTwist('y', [2], 1)).toBe(true);
    for (let i = 0; i < 4; i++) { rig.tick(90); rig.prepareTwist('y', [2], 1); }
    expect(rig.prepareTwist('y', [2], 1)).toBe(false);
  });

  it('does not restart the other hand’s return when another turn ends', async () => {
    const { rig, cube } = createRig();
    await ready(rig);
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    cube.table.groups.y[2].angle = Math.PI / 2;
    rig.tick(16);
    cube.table.groups.y[2].angle = 0;
    // In the home grip the left ring pad is already seated for D.
    rig.tick(8);
    const prepareLeft = () => rig.prepareTwist('y', [0], -1);
    expect(prepareLeft()).toBe(false);
    expect(frame.hands.R.decay).toBeGreaterThan(0);
    cube.table.groups.y[0].angle = -Math.PI / 2;
    rig.tick(16);
    const previous = frame.hands.R.decay;
    cube.table.groups.y[0].angle = 0;
    rig.tick(16);
    expect(frame.hands.R.decay).toBeLessThan(previous);
    for (let elapsed = 0; elapsed < 800 && frame.hands.R.phase !== 'stable'; elapsed += 16) rig.tick(16);
    expect(frame.hands.R.phase).toBe('stable');
  });

  it('clears reach, recovery and active gestures when seeking to a static grip', async () => {
    const { rig, cube } = createRig();
    await ready(rig);
    expect(rig.prepareTwist('z', [2], 1)).toBe(true);
    rig.tick(80);
    expect(rig.isReachPreparing).toBe(true);
    rig.setGrips(gripQuat('home'), gripQuat('home'));
    expect(rig.isReachPreparing).toBe(false);
    expect(rig.isReachRetreating).toBe(false);
    cube.table.groups.x[2].angle = Math.PI / 2;
    rig.tick(16);
    cube.table.groups.x[2].angle = 0;
    rig.setGrips(gripQuat('down'), gripQuat('home'));
    rig.tick(16);
    expect(rig.isReachPreparing).toBe(false);
    expect(rig.prepareTwist('z', [2], 1)).toBe(true);
  });

  it('cleans up a partial load failure, allows cube playback, and retries both hands', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const partial = hand(-1, new THREE.MeshPhysicalMaterial());
    const dispose = vi.spyOn(partial.meshes[0].geometry, 'dispose');
    vi.mocked(loadManoHand).mockResolvedValueOnce(partial).mockRejectedValueOnce(new Error('offline'));
    const { rig } = createRig();
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('error'));
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(rig.prepareTwist('y', [2], 1)).toBe(false);
    rig.retryLoad();
    await ready(rig);
    expect(loadManoHand).toHaveBeenCalledTimes(4);
  });

  it('cancels in-flight IO and disposes models that arrive after the page has gone', async () => {
    const pending: { resolve: (model: HandModel) => void; model: HandModel; signal?: AbortSignal }[] = [];
    vi.mocked(loadManoHand).mockImplementation((side, material, signal) => new Promise(resolve => {
      pending.push({ resolve, model: hand(side, material), signal });
    }));
    const { rig } = createRig();
    const disposals = pending.map(item => vi.spyOn(item.model.meshes[0].geometry, 'dispose'));
    rig.dispose();
    for (const item of pending) {
      expect(item.signal?.aborted).toBe(true);
      item.resolve(item.model);
    }
    await vi.waitFor(() => expect(disposals[0]).toHaveBeenCalledTimes(1));
    expect(disposals[1]).toHaveBeenCalledTimes(1);
    expect(rig.children).toHaveLength(0);
    expect(bakeHandTextures).not.toHaveBeenCalled();
  });

  it('disposes textures that finish baking after unmount', async () => {
    let finish!: (value: ReturnType<typeof maps>) => void;
    vi.mocked(bakeHandTextures).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const { rig } = createRig();
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('texturing'));
    const lateMaps = maps();
    const dispose = vi.spyOn(lateMaps.albedo, 'dispose');
    rig.dispose();
    finish(lateMaps);
    await vi.waitFor(() => expect(dispose).toHaveBeenCalledTimes(1));
    expect(rig.children).toHaveLength(0);
  });
});

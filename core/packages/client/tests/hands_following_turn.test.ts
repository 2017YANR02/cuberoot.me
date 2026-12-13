import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import HandsRig, { finalFrontPress, gripQuat, simulateGrips, type Axis, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { FINGER_NAMES, FingerObstacle, FingerSurfaceSampler } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { measureIndexContact, readDiagnosticPieces } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { FingerPreparation, fingerPose, preparedSticker, segmentBounds, supportFaces, type FollowingTurn } from '@/app/[lang]/sim/engine/hands/nextFingerPreparation';
import { TurningSlabs } from '@/app/[lang]/sim/engine/hands/fourLayerContact';
import { nailPoints } from '@/app/[lang]/sim/engine/hands/gestureContactTrace';
import { SLICE_PRESS_END_DEGREES } from '@/app/[lang]/sim/engine/hands/sliceIndexMotion';
import { D_BACK_PAD_RELEASE } from '@/app/[lang]/sim/engine/hands/bottomBackCorner';
import { indexRootNormalStep, seatedIndexGrooveDepth } from './handSkinContour';
import { fingerShaftSpan, jointSkinContour } from './handKnuckleStrain';
import { formulaLesson } from '@/app/[lang]/sim/grips/techniqueLessons';

const asset = (side: number) => new URL(`../public/sim/hands/mano/${side === -1 ? 'right' : 'left'}.mano.json`, import.meta.url);
vi.mock('@/app/[lang]/sim/engine/hands/handModelMano', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handModelMano')>(),
  loadManoHand: async (side: 1 | -1, material: THREE.Material) =>
    buildManoHand(JSON.parse(readFileSync(asset(side), 'utf8')), side, material),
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

function move(cube: Cube, token: string, annotation?: FollowingTurn['annotation']): FollowingTurn {
  const turns = cube.table.convert(new TwistAction(token)), { group, twist } = turns[0];
  return { axis: group.axis as Axis, layers: turns.map(t => t.group.layer), quarters: Math.abs(twist),
    dir: twist > 0 ? 1 : -1, annotation };
}

function prepare(rig: HandsRig, t: FollowingTurn, nextUpper: boolean | "U'" = false) {
  for (let i = 0; i < 600; i++) {
    if (!rig.prepareTwist(t.axis, t.layers, t.dir, t.quarters, t.push, t.pin, nextUpper, t.annotation)) return;
    expect(rig.getMarkedMotionProblem()).toBeNull();
    rig.tick(4);
  }
  throw new Error('Preparation did not finish');
}

describe.skipIf(!existsSync(asset(1)) || !existsSync(asset(-1)))('preparing the first finger of the following turn', () => {
  it('paces the whole index by its fingertip travel on approach and cancellation', () => {
    const model = buildManoHand(JSON.parse(readFileSync(asset(-1), 'utf8')), -1, new THREE.MeshStandardMaterial());
    // Isolate the free reach from the collision and support gates.
    model.group.position.x = 1000;
    const index = model.fingers.index, start = fingerPose(model, 'index');
    const joints = [index.meta!, index.root, index.mid, index.tip];
    // Each isolated hinge can finish in 145 ms, but together they would
    // sweep the fingertip too far at the start of the reach.
    const bends = [0, 1.25, 1.5, 1.2], axis = new THREE.Vector3(0, 1, 0);
    const target = start.map((q, i) => q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis, -bends[i])));
    const reach = new FingerPreparation({
      hand: 'R', finger: 'index', approach: [target], nail: false, lowerPush: false,
      sticker: { center: new THREE.Vector3(0, 96, 0), normal: new THREE.Vector3(0, 1, 0), halfWidth: 28, hovering: true },
    }, { axis: 'y', layers: [0], dir: 1, quarters: 1 }, 3);
    const toRig = new THREE.Matrix4();
    const tip = () => index.tip.localToWorld(index.tipOffset!.clone());
    const span = model.fingers.middle.segLens.reduce((sum, length) => sum + length, 0);
    const noSupport = () => ({ faces: 0, pinches: 0, loadedFaces: 0, loadedPinches: 0 });
    for (const goal of [1, 0]) {
      for (let i = 0; i < 60 && reach.weight !== goal; i++) {
        const dt = [5, 11, 7, 16][i % 4], before = tip();
        // As in HandsRig, the current gesture places the hand before the overlay.
        joints.forEach((j, k) => j.quaternion.copy(start[k]));
        reach.apply(model, [], toRig, 0, goal, dt, noSupport);
        const pose = fingerPose(model, 'index');
        const phases = [1, 2, 3].map(j => pose[j].angleTo(start[j]) / bends[j]);
        expect(Math.max(...phases) - Math.min(...phases)).toBeLessThan(1e-5);
        expect(tip().distanceTo(before)).toBeLessThanOrEqual(span * .012 * dt + 1e-5);
      }
      expect(reach.weight).toBe(goal);
      joints.forEach((j, k) => expect(j.quaternion.angleTo((goal ? target : start)[k])).toBeLessThan(1e-6));
    }
  });

  it.each([
    ["U'", "F'", 'R', 'D2'], ['U', 'F', 'L', 'D0'],
  ] as const)('keeps the prepared thumb seated from %s into marked %s', async (upper, front, hand, sticker) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      rig.tick(0);
      const skin = new FingerSurfaceSampler(frame.models[hand]);
      const touching = () => measureIndexContact(skin.samplePoints('thumb', 'distal'), readDiagnosticPieces(cube))
        .contacts.some(hit => hit.stickerId === sticker);
      const first = move(cube, upper), next = move(cube, front, { finger: 'thumb' });
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(upper), false, false, 60)).toBe(true);
      let seated = false;
      while (cube.busy) {
        tweener.update(1); rig.tick(1000 / 60);
        if (seated) expect(touching()).toBe(true);
        if (frame.active && frame.nextFinger?.progress === 1 && touching()) seated = true;
      }
      expect(seated).toBe(true);
      for (let i = 0; rig.prepareTwist(next.axis, next.layers, next.dir, 1, false, undefined, false, next.annotation); i++) {
        expect(i).toBeLessThan(120);
        rig.tick(1000 / 60);
        expect(touching()).toBe(true);
      }
      expect(rig.gripNames()).toEqual({ L: 'home', R: 'home' });
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['U', 'R', true, 'down', true], ["U'", 'L', true, 'down', true],
    ["U'", 'R', true, 'down', false], ['U', 'L', true, 'down', false],
    ["U'", 'R', false, 'up', true], ['U', 'L', false, 'up', true],
    ['U', 'R', false, 'up', false], ['U', 'L', true, 'up', false],
  ] as const)('overlaps a free written grip during %s (%s, nail %s, grip %s, overlap %s)', async (token, side, nail, target, overlap) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const turn = move(cube, token, nail ? { contact: 'nail' } : undefined);
      turn.landingGrips = [{ side, grip: target }];
      prepare(rig, turn);
      rig.tick(0);
      const wrist = () => frame.models[side].group.quaternion.clone().normalize();
      const start = wrist(), skin = new FingerSurfaceSampler(frame.models[side]), slabs = new TurningSlabs();
      const driver = frame.models[(token === 'U') === nail ? 'L' : 'R'];
      const inverse = rig.matrixWorld.clone().invert();
      rig.stageFollowing(turn, undefined, true);
      expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
      let halfway = 0;
      while (cube.busy) {
        tweener.update(1); rig.tick(16);
        if (overlap && frame.active) {
          slabs.set({ ...turn, angle: frame.active.angle }, 3);
          for (const name of FINGER_NAMES)
            expect(Math.max(...skin.samplePoints(name).map(p => slabs.cubeletDepth(p.point.applyMatrix4(inverse))))).toBeLessThan(.1);
          expect(supportFaces(driver, 'thumb', inverse, turn, 3, frame.active.angle, false, 3) & 32).toBeTruthy();
          expect(supportFaces(driver, 'ring', inverse, turn, 3, frame.active.angle) & 16).toBeTruthy();
        }
        if (frame.active && Math.abs(frame.active.angle) > .7 && Math.abs(frame.active.angle) < .85)
          halfway = start.angleTo(wrist());
      }
      if (overlap) {
        expect(halfway).toBeGreaterThan(.3);
        expect(halfway).toBeLessThan(1.25);
      } else expect(halfway).toBeLessThan(.01);
      expect(frame.grips[side]).toBe(overlap ? target : 'home');
      expect(rig.isRegripping).toBe(false);
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      rig.seatUpperLanding(turn);
      expect(rig.gripNames()[side]).toBe(overlap ? target : 'home');
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['U', 'B', 'L', 'home'], ["U'", "B'", 'R', 'home'],
    ["U2'", 'F2', 'R', 'home'], ['D2', "B'", 'R', 'home'],
    ["U'", 'F', 'R', 'halfDown'],
  ] as const)(
    'borrows the %s → %s wrist during the turn and restores the original %s %s grip', async (first, second, side, original) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        if (original === 'halfDown') rig.setGrips(gripQuat(original), gripQuat('home'), { R: -Math.PI, L: 0 });
        const turn = move(cube, first), next = move(cube, second);
        prepare(rig, turn);
        rig.stageFollowing(turn, next);
        expect(cube.twister.twist(new TwistAction(first), false, false, 60)).toBe(true);
        for (let n = 0; n < 30; n++) { tweener.update(1); rig.tick(16); }
        expect(rig.gripNames()[side]).toBe('down');
        while (cube.busy) { tweener.update(1); rig.tick(16); }
        prepare(rig, next);
        expect(rig.gripNames()[side]).toBe('down');
        rig.stageFollowing(next);
        expect(cube.twister.twist(new TwistAction(second), false, false, 60)).toBe(true);
        while (cube.busy) { tweener.update(1); rig.tick(16); }
        for (let n = 0; n < 180; n++) rig.tick(16);
        expect(rig.gripNames()[side]).toBe(original);
      } finally { rig.dispose(); cube.dispose(); }
    },
  );

  it.each([
    ['L', "u'", 'R', 'nail', 60], ["R'", 'u', 'L', 'nail', 60],
    ['L', 'u', 'R', 'pad', 60], ["R'", "u'", 'L', 'pad', 60],
    ['L', "u'", 'R', 'nail', 10],
    ["R'", 'u', 'L', 'auto-nail', 60], ["R'", 'u', 'L', 'auto-nail', 10],
    ["R'", "u'", 'L', 'auto-pad', 60],
  ] as const)('prepares the full marked hand during %s for %s (%s %s, %i frames)', async (from, to, side, surface, frames) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const annotation = surface === 'nail' ? { contact: 'nail' as const } : surface === 'pad' ? { finger: 'middle' as const } : undefined;
      const wrist = move(cube, from), wide = move(cube, to, annotation);
      prepare(rig, wrist);
      rig.tick(0);
      const palm = frame.models[side].group.position, start = palm.clone();
      const middle = new FingerSurfaceSampler(frame.models[side]), slabs = new TurningSlabs();
      rig.stageFollowing(wrist, wide);
      expect(cube.twister.twist(new TwistAction(from), false, false, frames)).toBe(true);
      let progress = 0;
      while (cube.busy) {
        tweener.update(1); rig.tick(16);
        if (!frame.active) continue;
        const next = rig.getNextFingerPreparation();
        expect(next).toMatchObject({ hand: side, finger: 'middle', surface: surface.endsWith('nail') ? 'nail' : 'pad' });
        expect(next!.progress).toBeGreaterThan(0);
        expect(next!.progress).toBeGreaterThanOrEqual(progress);
        progress = next!.progress;
        slabs.set({ ...wrist, angle: frame.active.angle }, 3);
        const points = [...middle.samplePoints('middle'), ...nailPoints(frame.models[side], 'middle', new THREE.Matrix4())];
        expect(Math.max(...points.map(p => slabs.cubeletDepth(p.point)))).toBeLessThan(.1);
      }
      expect(palm.distanceTo(start)).toBeGreaterThan(1);
      if (frames === 60) expect(progress).toBe(1);
      const wait = () => rig.prepareTwist(wide.axis, wide.layers, wide.dir, wide.quarters, false, undefined, false, wide.annotation);
      expect(wait()).toBe(frames === 10);
      for (let i = 0; i < 40 && wait(); i++) {
        rig.tick(16);
        expect(rig.getNextFingerPreparation()!.progress).toBeGreaterThanOrEqual(progress);
      }
      expect(wait()).toBe(false);
      expect(rig.getMarkedMotionProblem()).toBeNull();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['L', "u'", 'R', "L'", false], ["R'", 'u', 'L', 'u', true],
  ] as const)('withdraws the prepared wide grip when %s → %s changes at the boundary (%s, %s, auto %s)', async (from, to, side, replacement, automatic) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const wrist = move(cube, from);
      prepare(rig, wrist);
      rig.tick(0);
      const palm = frame.models[side].group.position, home = palm.clone();
      rig.stageFollowing(wrist, move(cube, to, automatic ? undefined : { contact: 'nail' }));
      expect(cube.twister.twist(new TwistAction(from), false, false, 60)).toBe(true);
      while (cube.busy) { tweener.update(1); rig.tick(16); }
      const seated = palm.clone();
      expect(seated.distanceTo(home)).toBeGreaterThan(10);
      // Even on the same turn, an explicit nail selects its own approach.
      const changed = move(cube, replacement, automatic ? { contact: 'nail' } : undefined);
      const wait = () => rig.prepareTwist(changed.axis, changed.layers, changed.dir, changed.quarters, false, undefined, false, changed.annotation);
      expect(wait()).toBe(true);
      let intermediate = false;
      for (let i = 0; i < 120 && wait(); i++) {
        rig.tick(16);
        if (palm.distanceTo(home) > 1 && palm.distanceTo(seated) > 1) intermediate = true;
      }
      expect(intermediate).toBe(true);
      expect(wait()).toBe(false);
      if (automatic) expect(frame.marked).toMatchObject({ hand: side, contact: 'nail' });
      else expect(palm.distanceTo(home)).toBeLessThan(.1);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([24, 80])('slides the right brace during L and carries it into u′ (%i frames)', async frames => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.setLibraryRelay(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const wrist = move(cube, 'L'), wide = move(cube, "u'");
      prepare(rig, wrist);
      rig.tick(0);
      const initialHeight = frame.models.R.group.position.y;
      const drivingHand = new FingerSurfaceSampler(frame.models.L);
      const slabs = new TurningSlabs(), identity = new THREE.Matrix4();
      rig.stageFollowing(wrist, wide);
      expect(cube.twister.twist(new TwistAction('L'), false, false, frames)).toBe(true);
      let lastHeight = initialHeight, movedWhileTurning = false;
      const sample = () => {
        const height = frame.models.R.group.position.y;
        expect(height).toBeLessThanOrEqual(lastHeight + .01);
        lastHeight = height;
      };
      while (cube.busy) {
        tweener.update(1);
        rig.tick(16);
        sample();
        if (cube.busy && lastHeight < initialHeight - 1) movedWhileTurning = true;
      }
      expect(movedWhileTurning).toBe(true);
      for (let i = 0; i < 180 && rig.prepareTwist(wide.axis, wide.layers, wide.dir); i++) {
        rig.tick(16);
        sample();
      }
      expect(rig.prepareTwist(wide.axis, wide.layers, wide.dir)).toBe(false);
      expect(initialHeight - lastHeight).toBeCloseTo(48, 2);
      const seated = lastHeight;
      rig.stageFollowing(wide);
      expect(cube.twister.twist(new TwistAction("u'"), false, false, 32)).toBe(true);
      while (cube.busy) {
        tweener.update(1);
        rig.tick(16);
        if (!frame.active) continue;
        expect(frame.models.R.group.position.y).toBeCloseTo(seated, 3);
        slabs.set({ ...wide, angle: frame.active.angle }, 3);
        for (const digit of ['thumb', 'middle'] as const) {
          const skin = [...drivingHand.samplePoints(digit), ...nailPoints(frame.models.L, digit, identity)];
          expect(Math.max(...skin.map(p => slabs.cubeletDepth(p.point))), digit).toBeLessThan(.1);
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ["F'", 'M', false], ["F'", "M'", false], ['U', 'M', true],
  ] as const)('prepares the left ring during marked %s before %s (wide entry %s)', async (token, slice, wideEntry) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(wideEntry ? 'home' : 'down'), gripQuat('home'));
      cube.twister.setAnimationPaused(true);
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { cube.twister.advancePausedAnimation(1); rig.tick(1000 / 60, false, false); };
      const lesson = formulaLesson(3, { L: 'home', R: wideEntry ? 'up' : 'down' },
        { kind: 'move', action: new TwistAction(token), annotation: { contact: 'nail' } })!;
      const marked = { ...move(cube, token, lesson.annotation), entry: lesson.entry }, next = move(cube, slice);
      if (wideEntry) {
        const wide = move(cube, 'r');
        prepare(rig, wide);
        rig.stageFollowing(wide, marked);
        expect(cube.twister.twist(new TwistAction('r'), false, false, 60)).toBe(true);
        while (cube.busy) tick();
      }
      for (let i = 0; rig.prepareLessonEntry(lesson.entry); i++) {
        expect(i).toBeLessThan(180);
        tick();
      }
      prepare(rig, marked);
      tick();
      const ring = frame.models.L.fingers.ring;
      const home = ring.root.quaternion.clone();
      rig.stageFollowing(marked, next);
      expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
      let movingFrames = 0;
      while (cube.busy) {
        tick();
        if (!frame.active) continue;
        expect(frame.active.gesture).toMatchObject({ hand: wideEntry ? 'L' : 'R', finger: 'index' });
        if (frame.nextFinger?.hand === 'L' && frame.nextFinger.finger === 'ring'
          && frame.nextFinger.surface === 'pad' && frame.nextFinger.progress > .05
          && ring.root.quaternion.angleTo(home) > .01) movingFrames++;
      }
      expect(movingFrames).toBeGreaterThan(5);
      prepare(rig, next);
      rig.stageFollowing(next);
      expect(cube.twister.twist(new TwistAction(slice), false, false, 60)).toBe(true);
      while (cube.busy) {
        tick();
        if (frame.active) expect(frame.active.gesture).toMatchObject({ hand: 'L', finger: 'ring' });
      }
      expect(rig.getMarkedMotionProblem()).toBeNull();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    [2, "B'", 'R', 'middle'], [2, "D'", 'R', 'ring'],
    [4, '2F', 'R', 'index'], [4, "2B", 'L', 'index'],
    [4, 'S2', 'R', 'index'], [4, "S2'", 'L', 'index'],
  ] as const)('order %i %s withdraws the %s %s over multiple frames', async (order, token, side, name) => {
    const cube = new Cube(order), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      for (let i = 0; i < 20; i++) tick();
      const finger = frame.models[side].fingers[name], joints = [finger.root, finger.mid, finger.tip];
      const home = joints.map(j => j.quaternion.clone());
      const turn = move(cube, token);
      prepare(rig, turn);
      rig.stageFollowing(turn);
      expect(cube.twister.twist(new TwistAction(token), false, false, 32)).toBe(true);
      while (cube.busy) tick();
      const previous = joints.map(j => j.quaternion.clone());
      const skin = new FingerSurfaceSampler(frame.models[side]);
      cube.updateWorldMatrix(true, false);
      const toCube = cube.matrixWorld.clone().invert();
      const pieces = readDiagnosticPieces(cube);
      let movingFrames = 0;
      for (let i = 0; i < 64; i++) {
        tick();
        const change = Math.max(...joints.map((j, k) => j.quaternion.angleTo(previous[k])));
        if (change > .01) movingFrames++;
        expect(THREE.MathUtils.radToDeg(change)).toBeLessThan(16);
        const points = skin.samplePoints(name);
        for (const sample of points) sample.point.applyMatrix4(toCube);
        expect(measureIndexContact(points, pieces).penetration.depthU * cube.scale.x).toBeLessThan(.1);
        joints.forEach((j, k) => previous[k].copy(j.quaternion));
      }
      expect(movingFrames).toBeGreaterThan(6);
      // A released driver settles where it unloaded. A support may still be
      // required at the original grip, as for the pocket B' middle finger.
      if (order === 2 && token === "B'") {
        joints.forEach((j, i) => expect(j.quaternion.angleTo(home[i])).toBeLessThan(.025));
      } else {
        expect(frame.releasedFingers).toContainEqual(expect.objectContaining({ hand: side, finger: name, phase: 'held' }));
        expect(Math.max(...joints.map((j, i) => j.quaternion.angleTo(home[i])))).toBeGreaterThan(.025);
      }
      for (let i = 0; i < 12; i++) {
        tick();
        joints.forEach((j, k) => expect(j.quaternion.angleTo(previous[k])).toBeLessThan(1e-6));
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([["L'", 'Fw', 'R'], ['R', "Fw'", 'L'], ["L'", 'F', 'R'], ['R', "F'", 'L']] as const)(
    'seats the %s → %s receiving index before the wrist lands (%s)', async (from, to, side) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        tick();
        const wrist = move(cube, from), next = move(cube, to);
        const model = frame.models[side], skin = new FingerSurfaceSampler(model), slabs = new TurningSlabs();
        const identity = new THREE.Matrix4();
        prepare(rig, wrist);
        rig.stageFollowing(wrist, next);
        expect(cube.twister.twist(new TwistAction(from), false, false, 90)).toBe(true);
        let reaching = 0;
        while (cube.busy) {
          tick();
          if (!frame.active) continue;
          const weight = frame.nextFinger?.progress ?? 0;
          if (weight > .01 && weight < .99) reaching++;
          slabs.set({ ...wrist, angle: frame.active.angle }, 3);
          const points = [...skin.samplePoints('index'), ...nailPoints(model, 'index', identity)];
          expect(Math.max(...points.map(v => slabs.cubeletDepth(v.point)))).toBeLessThan(.1);
        }
        expect(reaching).toBeGreaterThan(5);
        const sticker = preparedSticker(model, 'index', next, 3, false);
        expect(sticker?.center.toArray()).toEqual([side === 'R' ? 64 : -64, 96, 64]);
        expect(sticker?.hovering).toBe(false);
        const fingertip = model.fingers.index.tip;
        const landed = fingertip.getWorldPosition(new THREE.Vector3());
        for (let i = 0; rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters); i++) {
          expect(i).toBeLessThan(180);
          tick();
          expect(fingertip.getWorldPosition(new THREE.Vector3()).distanceTo(landed)).toBeLessThan(1);
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    ['R', "U L F' L' F", 100], ['L', "U' R' F R F'", 100], ['R', "U L F' L' F", 10],
  ] as const)('prepares the parked %s index during the last wrist turn and lands the opposite index during the front flick (%s at %i frames per turn)', async (side, sequence, frames) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / frames, false, false); };
      tick();
      const tokens = sequence.split(' '), turns = tokens.map((token, i) => ({ ...move(cube, token), step: i }));
      const other = side === 'R' ? 'L' : 'R';
      const tip = (hand: 'L' | 'R') => {
        const index = frame.models[hand].fingers.index;
        return index.tip.localToWorld(index.tipOffset!.clone());
      };
      let approachFrames = 0, returnFrames = 0;
      let contact: THREE.Vector3 | undefined;
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, frames)).toBe(true);
        while (cube.busy) {
          const before = tip(side), resting = tip(other);
          tick();
          if (i === 3) {
            if (frames === 100) expect(tip(side).distanceTo(before)).toBeLessThan(40);
            const progress = frame.nextFinger?.progress ?? 0;
            if (progress > .01 && progress < .99) approachFrames++;
            if (progress === 1) contact ??= tip(side);
            if (contact) expect(tip(side).distanceTo(contact)).toBeLessThan(1);
          }
          if (i === 4) {
            const travel = tip(other).distanceTo(resting);
            if (travel > .1) returnFrames++;
            if (frames === 100) expect(travel).toBeLessThan(40);
          }
        }
        if (i === 2) expect(frame.releasedFingers).toContainEqual(expect.objectContaining({ hand: side, finger: 'index', phase: 'held' }));
        if (i === 3 && frames === 100) {
          expect(contact).toBeDefined();
          const sticker = preparedSticker(frame.models[side], 'index', turns[4], 3, false);
          expect(sticker?.hovering).toBe(false);
          expect(sticker?.center.toArray()).toEqual([side === 'R' ? 64 : -64, 96, 64]);
        }
      }
      expect(approachFrames).toBeGreaterThan(frames === 100 ? 5 : 0);
      expect(returnFrames).toBeGreaterThan(2);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ["U' L' U", 'R', 'up', 8], ["U' L' U", 'R', 'up', 16], ["U' L' U", 'R', 'up', 32],
    ["U R U'", 'L', 'home', 16],
  ] as const)('starts the free index with the opposite wrist and carries contact in %s (%s, %s grip, %i ms)', async (prefix, side, grip, dt) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.setLibraryRelay(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(side === 'R' ? grip : 'home'), gripQuat(side === 'L' ? grip : 'home'));
      const tokens = prefix.split(' '), moves = tokens.map(token => move(cube, token));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0, false, false);
      const slabs = new TurningSlabs(), skin = new FingerSurfaceSampler(frame.models[side]);
      for (const [i, token] of tokens.slice(0, -1).entries()) {
        const turn = moves[i], next = moves[i + 1];
        prepare(rig, turn);
        rig.stageFollowing(turn, next);
        expect(cube.twister.twist(new TwistAction(token), false, false, 720 / dt)).toBe(true);
        let first = true;
        while (cube.busy) {
          tweener.update(1);
          rig.tick(dt, false, false);
          if (i !== moves.length - 2 || !frame.active) continue;
          if (first) {
            expect(frame.nextFinger).toMatchObject({ hand: side, finger: 'index' });
            expect(frame.nextFinger!.progress).toBeGreaterThan(0);
            first = false;
          }
          slabs.set({ ...turn, angle: frame.active.angle }, 3);
          const points = [...skin.samplePoints('index'), ...nailPoints(frame.models[side], 'index', new THREE.Matrix4())];
          expect(Math.max(...points.map(p => slabs.cubeletDepth(p.point)))).toBeLessThan(.15);
        }
      }
      const next = moves.at(-1)!;
      expect(frame.nextFinger?.progress).toBe(1);
      const bearing = { center: new THREE.Vector3(side === 'R' ? 64 : -64, 64, -96), normal: new THREE.Vector3(0, 0, -1) };
      expect(preparedSticker(frame.models[side], 'index', next, 3, false, bearing, new THREE.Matrix4())?.hovering).toBe(false);
      expect(rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters)).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['R', 'R', 'U', 'L'], ['L', "L'", "U'", 'R']] as const)(
    'holds the prepared index while the %s wrist settles before %s → %s', async (wrist, first, second, driver) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        const entry = simulateGrips([{ side: wrist, grip: 'halfDown' }], 3);
        rig.setGrips(entry.R, entry.L, entry.wristAngles);
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        tick();
        const turn = move(cube, first), next = move(cube, second);
        prepare(rig, turn);
        rig.stageFollowing(turn, next);
        expect(cube.twister.twist(new TwistAction(first), false, false, 60)).toBe(true);
        while (cube.busy) tick();
        const index = frame.models[driver].fingers.index;
        const tip = () => index.tip.localToWorld(index.tipOffset!.clone());
        const contact = tip();
        expect(rig.isRegripping).toBe(true);
        // Also cover pausing on the boundary before requesting the next step.
        for (let i = 0; i < 30; i++) {
          tick();
          expect(frame.nextFinger).toMatchObject({ hand: driver, finger: 'index', progress: 1 });
          expect(tip().distanceTo(contact)).toBeLessThan(1);
        }
        expect(rig.prepareTwist(next.axis, next.layers, next.dir)).toBe(false);
        rig.stageFollowing(next);
        expect(cube.twister.twist(new TwistAction(second), false, false, 60)).toBe(true);
        tick();
        expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand: driver, finger: 'index' });
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    ['R', 'D', false, 'bottomCornerPad'], ['R', "D'", false, 'lowerRingNail'], ['R', "D'", true, 'lowerRingNail'],
    ['L', "D'", false, 'bottomCornerPad'], ['L', 'D', false, 'lowerRingNail'], ['L', 'D', true, 'lowerRingNail'],
  ] as const)('holds every digit of the %s hand in down grip through %s (nail mark %s)', async (support, token, marked, style) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(support === 'R' ? 'down' : 'home'), gripQuat(support === 'L' ? 'down' : 'home'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        rig.tick(0, false, false);
        const brace = frame.models[support];
        const joints = [brace.group, ...Object.values(brace.fingers).flatMap(d => [d.root, d.mid, d.tip])];
        brace.group.updateWorldMatrix(true, true);
        const original = joints.map(j => j.matrixWorld.clone());
        const still = () => {
          brace.group.updateWorldMatrix(true, true);
          joints.forEach((joint, i) => expect(joint.matrixWorld.elements).toEqual(original[i].elements));
        };
        const turn = move(cube, token, marked ? { contact: 'nail' } : undefined);
        prepare(rig, turn);
        rig.stageFollowing(turn, move(cube, support === 'R' ? 'F' : "F'"));
        expect(cube.twister.twist(new TwistAction(token), false, false, 90)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(16, false, false);
          if (frame.active) {
            expect(frame.active.gesture).toMatchObject({ hand: support === 'L' ? 'R' : 'L', finger: 'ring', style });
            expect(frame.nextFinger?.hand).not.toBe(support);
          }
          still();
        }
        for (let i = 0; i < 25; i++) { rig.tick(16, false, false); still(); }
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    { name: 'PLL Jb', tokens: ['R', 'U', "R'", "F'", 'R', 'U'], marked: false, hz: 60 },
    { name: 'PLL Jb', tokens: ['R', 'U', "R'", "F'", 'R', 'U'], marked: false, hz: 144 },
    { name: 'PLL L', tokens: ["L'", "U'", 'L', 'F', "L'", "U'"], marked: false, hz: 60 },
    { name: 'OLL 56', tokens: ['R', 'U', "R'", "U'", "F'", 'R', 'U'], marked: true, hz: 60 },
  ])('lands the parked $name index on the upper corner once during the front turn at $hz Hz', async ({ tokens, marked, hz }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.setLibraryRelay(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => rig.tick(1000 / hz, false, false);
      tick();
      cube.twister.setAnimationPaused(true);
      const left = tokens[0] === "L'";
      const side = left ? 'L' : 'R';
      const wrist = left ? "L'" : 'R', upper = left ? "U'" : 'U';
      const carrier = tokens.indexOf(left ? 'F' : "F'");
      const turns = tokens.map((token, i) => ({ ...move(cube, token, marked && i === carrier ? { finger: 'thumb' } : undefined),
        step: i + 1, prepareUpperCorner: token === wrist && tokens[i + 1] === upper }));
      const model = frame.models[side], finger = model.fingers.index;
      const surface = new FingerSurfaceSampler(model);
      const tip = () => cube.worldToLocal(finger.tip.localToWorld(finger.tipOffset!.clone()));
      const joints = [finger.meta!, finger.root, finger.mid, finger.tip];
      const home = joints.map(j => j.quaternion.clone());
      let parked: THREE.Quaternion[] | undefined;
      let carriedFrames = 0, samples = 0;
      const landing: THREE.Vector3[] = [];
      const recordTip = () => landing.push(model.group.worldToLocal(finger.tip.localToWorld(finger.tipOffset!.clone())));
      for (const [i, turn] of turns.entries()) {
        const preflight = () => rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters,
          false, undefined, turn.prepareUpperCorner && (left ? "U'" : true), turn.annotation);
        // On either side of F′ the skin must follow the same palm-local motion
        // as the bones, including any frames spent preparing the receiving R.
        const boundary = i === carrier || i === carrier + 1;
        const pad = () => surface.samplePoints('index').map(({ point }) => model.group.worldToLocal(point.clone()));
        let lastPad = boundary ? pad() : undefined;
        let lastTip = model.group.worldToLocal(finger.tip.localToWorld(finger.tipOffset!.clone()));
        const checkSkin = () => {
          if (!lastPad) return;
          const next = pad();
          const nextTip = model.group.worldToLocal(finger.tip.localToWorld(finger.tipOffset!.clone()));
          if (lastTip.distanceTo(nextTip) < 1) {
            const travel = Math.max(...next.map((v, j) => v.distanceTo(lastPad![j])));
            expect(travel, 'skin jumped on a nearly stationary index').toBeLessThan(3);
          }
          lastTip = nextTip;
          lastPad = next;
        };
        let wait = 0;
        while (preflight() && ++wait < 120) {
          tick();
          checkSkin();
          if (i === carrier + 1) recordTip();
        }
        expect(wait).toBeLessThan(120);
        if (!marked && i === 2) {
          expect(frame.releasedFingers?.find(r => r.hand === side && r.finger === 'index')?.phase).toBe('held');
          parked = joints.map(j => j.quaternion.clone());
          expect(Math.max(...parked.map((q, n) => q.angleTo(home[n])))).toBeGreaterThan(.1);
        }
        let carriedSticker: string | undefined;
        if (!marked && (tokens[i] === wrist || tokens[i] === upper)) {
          const slot = tokens[i] === wrist ? (left ? 'U6' : 'U8') : (left ? 'B2' : 'B0');
          const contact = measureIndexContact(surface.samplePoints('index'), readDiagnosticPieces(cube));
          expect(contact.contacts.map(c => c.currentSlot), tokens[i] + ' starting pad').toContain(slot);
          expect(contact.penetration.depthU).toBeLessThan(.1);
          if (tokens[i] === upper) {
            expect(wait).toBe(0);
            carriedSticker = contact.contacts.find(c => c.currentSlot === slot)!.stickerId;
          }
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 65)).toBe(true);
        let previous = tip();
        while (cube.busy) {
          cube.twister.advancePausedAnimation(60 / hz);
          tick();
          checkSkin();
          lastPad = undefined;
          if (i === 2 && parked && frame.active?.gesture) {
            joints.forEach((j, n) => expect(j.quaternion.angleTo(parked![n])).toBeLessThan(.00001));
            carriedFrames++;
          }
          if (i === carrier + 1 && frame.active && landing.length) {
            // Check the mirrored, fully seated pose in either hand's wrist frame.
            const mcp = finger.root.getWorldPosition(new THREE.Vector3());
            const palm = mcp.clone().sub(finger.meta!.getWorldPosition(new THREE.Vector3()));
            const proximal = finger.mid.getWorldPosition(new THREE.Vector3()).sub(mcp);
            expect(THREE.MathUtils.radToDeg(palm.angleTo(proximal)), 'seated index MCP bend').toBeLessThan(60);
            // The pad is carried rigidly by R. Measure the landing in its palm frame.
            recordTip();
            const end = landing[landing.length - 1];
            let closest = Infinity;
            for (const p of landing) {
              const gap = p.distanceTo(end);
              expect(gap, 'pad backed away after approaching U8').toBeLessThan(closest + .5);
              closest = Math.min(closest, gap);
            }
            landing.length = 0;
          }
          if ((i === 1 || i === carrier + 2) && frame.active?.gesture) {
            expect(frame.active.gesture).toMatchObject({ hand: side, finger: 'index', style: 'topPush' });
            const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active.angle));
            if (carriedSticker && degrees < 75) {
              const points = degrees < 40 ? surface.samplePoints('index') : nailPoints(model, 'index', new THREE.Matrix4(), true);
              const hit = measureIndexContact(points, readDiagnosticPieces(cube));
              expect(hit.contacts.map(c => c.stickerId), side + ' index at ' + degrees).toContain(carriedSticker);
              expect(hit.penetration.depthU).toBeLessThan(.1);
            }
          }
          if (i !== carrier || !frame.active) continue;
          const contact = measureIndexContact(surface.samplePoints('index'), readDiagnosticPieces(cube));
          expect(contact.penetration.depthU).toBeLessThan(.1);
          const point = tip();
          expect(point.distanceTo(previous), 'continuous reach from the parked finger').toBeLessThan(35);
          previous = point;
          const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active.angle));
          if (degrees >= 83) recordTip();
          if (degrees >= 75) {
            expect(seatedIndexGrooveDepth(model, 'outer'), 'outer MCP crease during the reach').toBeLessThan(.62);
          }
          if (degrees < 84 || degrees > 87) continue;
          expect(frame.active.gesture).toMatchObject(marked ? { hand: 'R', finger: 'thumb' } : { hand: left ? 'R' : 'L', finger: 'index' });
          expect(frame.nextFinger?.progress).toBeGreaterThan(.9);
          // The displayed finger must already be above the top rim.
          expect(point.y).toBeGreaterThan(96);
          expect(seatedIndexGrooveDepth(model)).toBeLessThan(1.6);
          samples++;
        }
      }
      if (!marked) expect(carriedFrames).toBeGreaterThan(3);
      expect(samples).toBeGreaterThan(0);
      if (left) {
        rig.setGrips(gripQuat('home'), gripQuat('up'), undefined, false, upper, 'upper-corner');
        rig.tick(0, false, false);
        const hit = measureIndexContact(surface.samplePoints('index'), readDiagnosticPieces(cube));
        expect(hit.contacts.map(c => c.currentSlot)).toContain('B2');
        expect(rig.prepareTwist('y', [2], -1)).toBe(false);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([60, 144])('keeps the relay index smooth and seated for the next R U at %i Hz', async hz => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const dt = 1000 / hz;
      rig.tick(dt, false, false);
      const model = frame.models.R, index = model.fingers.index;
      const contour = jointSkinContour(model, 'index', 'root'), skin = new FingerSurfaceSampler(model);
      const relay = move(cube, 'U2'), wrist = { ...move(cube, 'R'), step: 2, prepareUpperCorner: true };
      prepare(rig, relay);
      rig.stageFollowing(relay, wrist);
      cube.twister.setAnimationPaused(true);
      expect(cube.twister.twist(new TwistAction('U2'), false, false, hz * 2)).toBe(true);
      let progress = 0;
      const root = index.root.quaternion.clone();
      while (cube.busy) {
        cube.twister.advancePausedAnimation(1);
        rig.tick(dt, false, false);
        if (!frame.active) continue;
        const next = frame.nextFinger?.progress ?? 0;
        if (next > 0) {
          // Before final seating the clearance check may trim the approach.
          if (progress >= .94) expect(next).toBeGreaterThanOrEqual(progress - 1e-6);
          expect(THREE.MathUtils.radToDeg(root.angleTo(index.root.quaternion)) / dt).toBeLessThan(.5);
          const web = contour();
          expect(web.fold).toBeLessThan(16);
          const contact = measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube));
          expect(contact.penetration.depthU).toBeLessThan(.1);
          if (next >= .999) {
            expect(web.fold).toBeLessThan(11.5);
            // U0 is the physical sticker travelling to U8 in this half-turn.
            expect(contact.contacts.map(c => c.stickerId)).toContain('U0');
          }
        }
        progress = next;
        root.copy(index.root.quaternion);
      }
      expect(progress).toBe(1);
      const landed = measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube));
      expect(landed.contacts.find(c => c.stickerId === 'U0')?.currentSlot).toBe('U8');
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([60, 144])('prepares the right index on U8 during S prime before the R U transfer at %i Hz', async hz => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / hz, false, false); };
      tick();
      const slice = move(cube, "S'"), wrist = { ...move(cube, 'R'), step: 2, prepareUpperCorner: true };
      const model = frame.models.R, skin = new FingerSurfaceSampler(model);
      const contour = jointSkinContour(model, 'index', 'root');
      const shaftSpan = fingerShaftSpan(model, 'index');
      let nativeFold = 0, nativeArea = 1, nativeStretch = 1;
      while (rig.prepareTwist('x', [2], 1, 1, false, undefined, true)) {
        rig.tick(8, false, false);
        const web = contour();
        nativeFold = Math.max(nativeFold, web.fold);
        nativeArea = Math.min(nativeArea, web.minAreaRatio);
        nativeStretch = Math.max(nativeStretch, web.stretch);
      }
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      rig.tick(0, false, false);
      prepare(rig, slice);
      rig.stageFollowing(slice, wrist);
      expect(cube.twister.twist(new TwistAction("S'"), false, false, hz * 2)).toBe(true);
      let seated = false, progress = 0;
      while (cube.busy) {
        tick();
        if (!frame.active) continue;
        const next = frame.nextFinger;
        expect(next).toMatchObject({ hand: 'R', finger: 'index', surface: 'pad', step: 3 });
        expect(next!.progress).toBeGreaterThanOrEqual(progress);
        progress = next!.progress;
        const pieces = readDiagnosticPieces(cube);
        const hit = measureIndexContact([...skin.samplePoints('index'), ...nailPoints(model, 'index', new THREE.Matrix4(), true)], pieces);
        expect(hit.penetration.depthU).toBeLessThan(.1);
        expect(measureIndexContact(skin.samplePoints('ring'), pieces).contacts.length).toBeGreaterThan(0);
        const web = contour();
        expect(shaftSpan(), 'proximal skin during early U8 preparation').toBeLessThan(1.003);
        // Equivalent fully seated poses can differ by floating-point roundoff.
        expect(web.minAreaRatio).toBeGreaterThanOrEqual(nativeArea - 1e-12);
        expect(web.fold).toBeLessThanOrEqual(nativeFold);
        expect(web.stretch).toBeLessThanOrEqual(nativeStretch);
        if (progress >= .999) {
          expect(hit.contacts.map(c => c.currentSlot)).toContain('U8');
          seated = true;
        }
      }
      expect(seated).toBe(true);
      // Seek directly to the committed R. The same pad should still be at B0.
      rig.setGrips(gripQuat('up'), gripQuat('home'), undefined, false, 'U', 'upper-corner');
      rig.tick(0, false, false);
      expect(measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube)).contacts.map(c => c.currentSlot)).toContain('B0');
      expect(rig.prepareTwist('y', [2], 1)).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    { name: 'OLL 22', tokens: ['U2', 'L', 'U2', "L2'", "U'", 'L2', "U'"], hand: 'R', marked: [2, 6] },
    { name: 'PLL F', tokens: ['U2', 'M', "U2'", "r'", 'U'], hand: 'L', marked: [] },
  ] as const)('continues from the unloaded index into the side nail in $name', async ({ tokens, hand, marked }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const model = frame.models[hand], skin = new FingerSurfaceSampler(model);
      const { root, mid, tip } = model.fingers.index;
      const home = [root, mid, tip].map(j => j.quaternion.clone());
      const turns = tokens.map((token, i) => move(cube, token, marked.some(step => step === i) ? { contact: 'nail' } : undefined));
      const nails = () => measureIndexContact(nailPoints(model, 'index', new THREE.Matrix4(), true),
        readDiagnosticPieces(cube)).contacts.map(c => c.stickerId);
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      for (const [i, turn] of turns.entries()) {
        const sideStroke = i === 4 || i === 6;
        // The wide grip is still shifting when r′ ends. Once the nail
        // lands during that shift it must not leave for a second reach.
        let sticker = sideStroke ? nails()[0] : undefined;
        if (sideStroke && hand === 'R') expect(sticker).toBeDefined();
        const check = () => {
          if (hand === 'R' && (i === 2 || i === 3)) {
            const middle = new FingerObstacle(skin.sample('middle'));
            for (const name of ['index', 'ring'] as const)
              expect(middle.intersections(skin.sample(name)), name).toBe(0);
          }
          if (i === 3 || i === 5) {
            const bend = Math.max(...[root, mid, tip].map((j, k) => j.quaternion.angleTo(home[k])));
            expect(bend, 'unloaded index went home').toBeGreaterThan(.04);
          }
        };
        for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters, turn.push, turn.pin, false, turn.annotation); n++) {
          expect(n).toBeLessThan(100);
          tick();
          check();
          if (sideStroke) {
            const contacts = nails();
            if (sticker) expect(contacts).toContain(sticker);
            else sticker = contacts[0];
          }
        }
        if (sideStroke) expect(sticker, tokens[i]).toBeDefined();
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          check();
          if (sticker && frame.active && Math.abs(frame.active.angle) < .25) expect(nails()).toContain(sticker);
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['S', "F'", 'R', 'D2', 'U2'], ["S'", 'F', 'L', 'D0', 'U0'],
  ] as const)('moves the %s index directly onto its top brace for thumb %s', async (slice, front, hand, bottom, top) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const first = move(cube, slice), next = move(cube, front, { finger: 'thumb' });
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(slice), false, false, 60)).toBe(true);
      while (cube.busy) { tweener.update(1); rig.tick(1000 / 60); }
      const skin = new FingerSurfaceSampler(frame.models[hand]);
      const touches = (name: 'thumb' | 'index', sticker: string) =>
        measureIndexContact(skin.samplePoints(name, 'distal'), readDiagnosticPieces(cube)).contacts.some(c => c.currentSlot === sticker);
      const index = frame.models[hand].fingers.index;
      const joints = [index.root, index.mid, index.tip];
      let previous = joints.map(j => j.quaternion.clone());
      let frames = 0;
      while (rig.prepareTwist(next.axis, next.layers, next.dir, 1, false, undefined, false, next.annotation)) {
        expect(++frames).toBeLessThan(35);
        rig.tick(1000 / 60);
        expect(touches('thumb', bottom)).toBe(true);
        for (const [i, j] of joints.entries()) expect(j.quaternion.angleTo(previous[i])).toBeLessThan(.2);
        previous = joints.map(j => j.quaternion.clone());
      }
      expect(touches('index', top)).toBe(true);
      expect(touches('thumb', bottom)).toBe(true);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('keeps the OLL 40 nail seated through the opposite thumb release without restoring the old grip', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const index = frame.models.L.fingers.index;
      const joints = [index.root, index.mid, index.tip];
      const original = joints.map(j => j.quaternion.clone());
      const away = () => Math.max(...joints.map((j, k) => j.quaternion.angleTo(original[k])));
      const tokens = ['U2', "R'", 'F', 'R', 'U', "R'", "U'", "F'", 'U', 'R'];
      const turns = tokens.map((token, i): FollowingTurn => {
        if (i !== 7 && i !== 8) return move(cube, token);
        const lesson = formulaLesson(3, { L: 'home', R: 'home' }, {
          kind: 'move', action: new TwistAction(token), annotation: i === 7 ? { finger: 'thumb' } : { contact: 'nail' },
        })!;
        return { ...move(cube, token, lesson.annotation), entry: lesson.entry };
      });
      for (const [i, turn] of turns.entries()) {
        for (let n = 0; rig.prepareLessonEntry(turn.entry)
          || rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters, false, undefined, tokens[i + 1] === 'U' && !turns[i + 1]?.entry, turn.annotation); n++) {
          expect(n, tokens[i]).toBeLessThan(60);
          rig.tick(1000 / 60);
        }
        if (i === 8) expect(rig.gripNames()).toEqual({ L: 'home', R: 'home' });
        rig.stageFollowing({ ...turn, entry: undefined }, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 60);
          if (i === 7) expect(away()).toBeGreaterThan(THREE.MathUtils.degToRad(10));
        }
        if (i === 6) expect(away()).toBeGreaterThan(THREE.MathUtils.degToRad(35));
        if (i === 7) expect(rig.getNextFingerPreparation()).toMatchObject({ hand: 'L', finger: 'index', surface: 'nail', progress: 1 });
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['L', "F'", 'B', 'U0'], ['R', 'F', "B'", 'U2'],
  ] as const)('shares the borrowed %s down grip from %s to %s without returning between strokes', async (hand, front, back, slot) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(hand === 'R' ? 'halfDown' : 'home'), gripQuat(hand === 'L' ? 'halfDown' : 'home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const first = move(cube, front), next = move(cube, back);
      prepare(rig, first);
      expect(rig.gripNames()[hand]).toBe('down');
      const change = vi.spyOn(rig, 'regrip');
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(front), false, false, 60)).toBe(true);
      while (cube.busy) {
        tweener.update(1);
        rig.tick(1000 / 60);
      }
      prepare(rig, next);
      expect(change).not.toHaveBeenCalled();
      const skin = new FingerSurfaceSampler(frame.models[hand]);
      const pads = measureIndexContact(skin.samplePoints('ring', 'distal'), readDiagnosticPieces(cube));
      expect(pads.contacts.some(c => c.currentSlot === slot)).toBe(true);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['L', 'D', "F'", 'U6'], ['R', "D'", 'F', 'U8'],
  ] as const)('keeps the %s index on its corner between %s and %s while the ring unloads', async (hand, bottom, front, slot) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const first = move(cube, bottom), next = move(cube, front);
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(bottom), false, false, 60)).toBe(true);
      while (cube.busy) {
        tweener.update(1);
        rig.tick(1000 / 60);
      }
      const skin = new FingerSurfaceSampler(frame.models[hand]);
      const corner = () => measureIndexContact(skin.samplePoints('index', 'distal'), readDiagnosticPieces(cube))
        .contacts.find(c => c.currentSlot === slot)?.stickerId;
      const id = corner();
      expect(id).toBeDefined();
      for (let n = 0; rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters); n++) {
        expect(n).toBeLessThan(60);
        rig.tick(1000 / 60);
        expect(corner()).toBe(id);
      }
      expect(corner()).toBe(id);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('hands the released OLL 39 front index directly to the upper side nail', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('home'), gripQuat('down'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const first = move(cube, 'F'), second = move(cube, "U'");
      prepare(rig, first, "U'");
      rig.stageFollowing(first, second);
      expect(cube.twister.twist(new TwistAction('F'), false, false, 60)).toBe(true);
      while (cube.busy) {
        tweener.update(1);
        rig.tick(1000 / 60);
      }
      const seated = () => measureIndexContact(nailPoints(frame.models.R, 'index', new THREE.Matrix4(), true),
        readDiagnosticPieces(cube)).contacts.some(c => c.currentSlot === 'R1');
      let waiting = 0;
      for (let n = 0; rig.prepareTwist(second.axis, second.layers, second.dir, second.quarters); n++) {
        expect(n).toBeLessThan(90);
        if (seated()) waiting++;
        rig.tick(1000 / 60);
      }
      expect(seated()).toBe(true);
      expect(waiting).toBeLessThanOrEqual(1);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('starts OLL 34 F as soon as the retained index seats after the wrist change', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const skin = new FingerSurfaceSampler(frame.models.R);
      const pads = () => measureIndexContact(skin.samplePoints('index', 'distal'), readDiagnosticPieces(cube)).contacts;
      const tokens = ['U', 'R', 'U', "R2'", "U'", "R'", 'F'];
      const turns = tokens.map(t => move(cube, t));
      for (const [i, turn] of turns.entries()) {
        const front = tokens[i] === 'F';
        for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); n++) {
          expect(n).toBeLessThan(120);
          if (front && !rig.isRegripping && rig.gripNames().R === 'down')
            expect(pads().some(c => c.currentSlot === 'U8')).toBe(false);
          rig.tick(1000 / 30);
        }
        const id = front ? pads().find(c => c.currentSlot === 'U8')?.stickerId : undefined;
        if (front) expect(id).toBeDefined();
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 30, false, false);
          if (front && frame.active && Math.abs(frame.active.angle) < .20)
            expect(pads().some(c => c.stickerId === id)).toBe(true);
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    { hand: 'L', slot: 'U6', tokens: ['R', "U2'", "R2'", 'F', 'R', "F'"] },
    { hand: 'R', slot: 'U8', tokens: ['U', "L'", 'U2', 'L2', "F'", "L'", 'F'] },
  ] as const)('carries the unloaded U2 lead to $slot during the opposite wrist in OLL 35', async ({ hand, slot, tokens }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const skin = new FingerSurfaceSampler(frame.models[hand]);
      const pads = () => measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube)).contacts;
      const turns = tokens.map(token => move(cube, token));
      let sticker: string | undefined;
      for (const [i, turn] of turns.entries()) {
        const last = i === turns.length - 1;
        if (last) expect(sticker).toBeDefined();
        for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); n++) {
          expect(last).toBe(false);
          expect(n).toBeLessThan(120);
          rig.tick(1000 / 30);
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 30, false, false);
          if (!frame.active) continue;
          if (i === turns.length - 2) {
            expect(new FingerObstacle(skin.sample('middle')).intersections(skin.sample('index'))).toBe(0);
            const pad = pads().find(c => c.currentSlot === slot);
            if (sticker) expect(pad?.stickerId).toBe(sticker);
            else sticker = pad?.stickerId;
          }
          if (last && Math.abs(frame.active.angle) < .20)
            expect(pads().some(c => c.stickerId === sticker)).toBe(true);
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('keeps the column brace and prepares the second U2 finger during x prime in PLL L', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const skin = new FingerSurfaceSampler(frame.models.R);
      const tokens = ['U2', 'x', "R2'", 'F', 'R', "F'", 'R', "U2'", "r'", 'U', 'r', "U2'", "x'", 'U2'];
      const turns = tokens.map(t => move(cube, t));
      const bearing = (digit: 'index' | 'middle') =>
        measureIndexContact(skin.samplePoints(digit), readDiagnosticPieces(cube)).contacts.map(c => c.stickerId);
      const tick = () => { tweener.update(1); rig.tick(1000 / 30, false, false); };
      const seats = new Set<string>();
      for (const [i, turn] of turns.entries()) {
        const last = i === tokens.length - 1;
        const ready = last ? bearing('index')[0] : undefined;
        if (last) expect(ready).toBeDefined();
        for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); n++) {
          expect(n).toBeLessThan(120);
          expect(last, 'already seated at the end of x prime').toBe(false);
          tick();
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          if (i >= 7 && i <= 11) expect(rig.gripNames().L).toBe('home');
          if (i === 9) expect(new FingerObstacle(skin.sample('index')).intersections(skin.sample('middle'))).toBe(0);
          if (!last || !frame.active) continue;
          const angle = Math.abs(frame.active.angle);
          if (angle < .20 && bearing('index').includes(ready!)) seats.add('index');
          if (angle >= Math.PI / 2 && angle < Math.PI / 2 + .20 && bearing('middle').length) seats.add('middle');
        }
      }
      expect([...seats]).toEqual(['index', 'middle']);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    { left: 'down', tokens: ["U2'", 'R2', "U'"] },
    { left: 'up', tokens: ['D2', 'R', "U'", "R'", 'D2'] },
  ] as const)('retains the borrowed grip across the opposite wrist from $left in PLL A+', async ({ left, tokens }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('down'), gripQuat(left));
      rig.tick(0);
      for (const [i, token] of tokens.entries()) {
        const turn = move(cube, token);
        prepare(rig, turn);
        expect(rig.gripNames().L).toBe('home');
        rig.stageFollowing(turn, tokens[i + 1] ? move(cube, tokens[i + 1]) : undefined);
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 60);
          expect(rig.gripNames().L).toBe('home');
        }
        if (i === 0) {
          for (let tick = 0; tick < 60; tick++) {
            rig.tick(1000 / 60);
            expect(rig.gripNames().L).toBe('home');
          }
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['L', 'D2', 'B2', 'B8', 'U0'], ['R', "D2'", "B2'", 'B6', 'U2'],
  ] as const)('starts the seated %s ring from %s into %s without waiting for its pinky', async (side, bottom, back, oldSlot, startSlot) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const first = move(cube, bottom), next = move(cube, back);
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(bottom), false, false, 60)).toBe(true);
      while (cube.busy) tick();
      const skin = new FingerSurfaceSampler(frame.models[side]);
      const contacts = (name: 'ring' | 'pinky') =>
        measureIndexContact(skin.samplePoints(name), readDiagnosticPieces(cube)).contacts;
      let waiting = 0;
      for (let i = 0; rig.prepareTwist(next.axis, next.layers, next.dir, 2); i++) {
        expect(i).toBeLessThan(100);
        tick();
        const slots = contacts('ring').map(c => c.currentSlot);
        expect(slots).not.toContain(oldSlot);
        if (slots.includes(startSlot) && !rig.isRegripping) waiting++;
      }
      expect(waiting).toBeLessThanOrEqual(1);
      const sticker = contacts('ring').find(c => c.currentSlot === startSlot)?.stickerId;
      expect(sticker).toBeTruthy();
      rig.stageFollowing(next);
      expect(cube.twister.twist(new TwistAction(back), false, false, 60)).toBe(true);
      const loaded = { ring: 0, pinky: 0 };
      while (cube.busy) {
        tick();
        if (!frame.active) continue;
        expect(new FingerObstacle(skin.sampleWithNail('ring')).intersections(skin.sampleWithNail('pinky'))).toBe(0);
        const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active.angle));
        if (degrees % 90 > 35 || degrees >= 179) continue;
        const name = degrees < 90 ? 'ring' : 'pinky';
        const ids = contacts(name).map(c => c.stickerId);
        if (name === 'ring') expect(ids).toContain(sticker);
        else expect(ids.some(id => id !== sticker)).toBe(true);
        loaded[name]++;
      }
      expect(loaded.ring).toBeGreaterThan(2);
      expect(loaded.pinky).toBeGreaterThan(2);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('starts the next B2 in PLL Na once the ring and the stationary index are seated', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const skin = new FingerSurfaceSampler(frame.models.L);
      const pads = (name: 'ring' | 'pinky' | 'index') =>
        measureIndexContact(skin.samplePoints(name), readDiagnosticPieces(cube)).contacts;
      const tokens = ['R2', "U2'", 'B2', 'U', "R2'", "U2'", 'R2', 'B2', 'U', 'B2', "U2'", 'B2'];
      const turns = tokens.map(token => move(cube, token));
      for (const [i, turn] of turns.entries()) {
        const repeat = i >= 7 && tokens[i] === 'B2';
        let waiting = 0;
        for (let j = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); j++) {
          expect(j).toBeLessThan(120);
          if (repeat && !rig.isRegripping && pads('ring').some(c => c.currentSlot === 'U0')
            && pads('index').some(c => c.currentSlot === 'U6')) waiting++;
          rig.tick(1000 / 60);
        }
        if (repeat) {
          expect(waiting).toBeLessThanOrEqual(1);
          expect(pads('index').map(c => c.currentSlot)).toContain('U6');
          expect(pads('ring').map(c => c.currentSlot)).toContain('U0');
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        const loaded = new Set<string>();
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 60, false, false);
          if (!repeat || !frame.active) continue;
          const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active.angle));
          const name = degrees < 90 ? 'ring' : 'pinky';
          if (degrees % 90 < 35 && pads(name).length) loaded.add(name);
        }
        if (repeat) expect(loaded).toEqual(new Set(['ring', 'pinky']));
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('keeps the upper hand in its loaded grip through the opposite bottom flick in PLL A−', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.setGrips(gripQuat('halfDown'), gripQuat('down'), { R: -Math.PI, L: -Math.PI / 2 });
      rig.tick(0);
      const upper = move(cube, "U'"), lower = move(cube, "D'");
      prepare(rig, upper);
      rig.stageFollowing(upper, lower);
      const tick = () => {
        tweener.update(1);
        rig.tick(1000 / 60, false, false);
        expect(rig.gripNames().L).toBe('home');
      };
      expect(cube.twister.twist(new TwistAction("U'"), false, false, 60)).toBe(true);
      while (cube.busy) tick();
      for (let i = 0; rig.prepareTwist(lower.axis, lower.layers, lower.dir, 1); i++) {
        expect(i).toBeLessThan(90);
        tick();
      }
      rig.stageFollowing(lower, move(cube, 'R'));
      expect(cube.twister.twist(new TwistAction("D'"), false, false, 60)).toBe(true);
      const surface = new FingerSurfaceSampler(frame.models.R);
      let count = 0;
      while (cube.busy) {
        tick();
        if (!frame.active || Math.abs(frame.active.angle) > THREE.MathUtils.degToRad(D_BACK_PAD_RELEASE)) continue;
        expect(frame.active.gesture).toMatchObject({ hand: 'R', finger: 'ring' });
        const hit = measureIndexContact(surface.samplePoints('ring'), readDiagnosticPieces(cube));
        expect(hit.contacts.map(c => c.stickerId)).toContain('B6');
        count++;
      }
      expect(count).toBeGreaterThan(2);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['R', 'F', 'U8', 'home'], ['L', "F'", 'U6', 'home'],
    ['R', 'F', 'U8', 'halfDown'], ['L', "F'", 'U6', 'down'],
  ] as const)(
    'starts a down-grip %s index on its seated front corner for %s at %s with opposite %s', async (side, token, slot, opposite) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
        rig.setGrips(gripQuat(side === 'R' ? 'down' : opposite), gripQuat(side === 'L' ? 'down' : opposite));
        rig.tick(0);
        const skin = new FingerSurfaceSampler(frame.models[side]);
        const contact = () => measureIndexContact(skin.samplePoints('index', 'distal'), readDiagnosticPieces(cube));
        const sticker = contact().contacts.find(c => c.currentSlot === slot)?.stickerId;
        expect(sticker).toBeDefined();
        const turn = move(cube, token);
        expect(rig.prepareTwist(turn.axis, turn.layers, turn.dir)).toBe(false);
        rig.stageFollowing(turn);
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        let loaded = 0;
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 60);
          if (!frame.active || Math.abs(frame.active.angle) > THREE.MathUtils.degToRad(12)) continue;
          const hit = contact();
          expect(hit.contacts.map(c => c.stickerId)).toContain(sticker);
          expect(hit.penetration.depthU).toBeLessThan(.1);
          loaded++;
        }
        expect(loaded).toBeGreaterThan(2);
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    { right: 'up', tokens: ["F'", 'r', 'U'], finger: 'index', slot: 'L1' },
    { right: 'down', tokens: ['D', 'R', 'U', "R'", "D'"], finger: 'ring', slot: 'L7' },
  ] as const)('prepares the unloaded left $finger directly on $slot through the opposite wrist', async ({ right, tokens, finger, slot }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.setGrips(gripQuat(right), gripQuat('home'));
      rig.tick(0);
      const model = frame.models.L, digit = model.fingers[finger];
      const joints = [digit.root, digit.mid, digit.tip];
      const home = joints.map(joint => joint.quaternion.clone());
      const tick = (afterRelease: boolean) => {
        tweener.update(1);
        rig.tick(1000 / 60);
        if (!afterRelease) return;
        const offset = Math.max(...joints.map((joint, i) => joint.quaternion.angleTo(home[i])));
        expect(offset).toBeGreaterThan(THREE.MathUtils.degToRad(2));
      };
      for (let i = 0; i < tokens.length - 1; i++) {
        const turn = move(cube, tokens[i]);
        for (let wait = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); wait++) {
          expect(wait).toBeLessThan(120);
          tick(i > 0);
        }
        rig.stageFollowing(turn, move(cube, tokens[i + 1]));
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) tick(i > 0);
      }
      const nail = nailPoints(model, finger, new THREE.Matrix4(), true);
      const hit = measureIndexContact(nail, readDiagnosticPieces(cube));
      expect(hit.contacts.map(c => c.currentSlot)).toContain(slot);
      const next = move(cube, tokens[tokens.length - 1]);
      const sticker = hit.contacts.find(c => c.currentSlot === slot)!.stickerId;
      const touch = () => measureIndexContact(nailPoints(model, finger, new THREE.Matrix4(), true),
        readDiagnosticPieces(cube)).contacts.some(c => c.stickerId === sticker);
      let waiting = 0;
      while (rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters)) {
        // At the half grip the right ring has to clear the top first.
        expect(rig.isRegripping).toBe(true);
        expect(++waiting).toBeLessThan(18);
        tick(true);
        expect(touch()).toBe(true);
      }
      if (finger === 'ring') expect(waiting).toBe(0);
      expect(cube.twister.twist(new TwistAction(tokens[tokens.length - 1]), false, false, 60)).toBe(true);
      const rightSkin = new FingerSurfaceSampler(frame.models.R);
      let loaded = 0;
      while (cube.busy) {
        tick(false);
        if (!frame.active || Math.abs(frame.active.angle) > THREE.MathUtils.degToRad(16)) continue;
        expect(touch()).toBe(true);
        if (finger === 'index') {
          const pieces = readDiagnosticPieces(cube);
          for (const name of FINGER_NAMES)
            expect(measureIndexContact(rightSkin.samplePoints(name), pieces).penetration.depthU).toBeLessThan(.1);
        }
        loaded++;
      }
      expect(loaded).toBeGreaterThan(2);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['r', 'U', 'L'], ["l'", "U'", 'R']] as const)(
    'seats the stationary index nail during %s for marked %s', async (wrist, top, hand) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        tick();
        const first = move(cube, wrist), second = move(cube, top, { contact: 'nail' });
        const entry = formulaLesson(3, { L: hand === 'L' ? 'home' : 'up', R: hand === 'R' ? 'home' : 'up' },
          { kind: 'move', action: new TwistAction(top), annotation: second.annotation })!.entry;
        const model = frame.models[hand], surface = new FingerSurfaceSampler(model);
        const identity = new THREE.Matrix4(), sign = hand === 'L' ? -1 : 1;
        const bearing = { center: new THREE.Vector3(sign * 96, 64, 0), normal: new THREE.Vector3(sign, 0, 0) };
        prepare(rig, first);
        rig.stageFollowing(first, { ...second, entry, step: 2 });
        expect(cube.twister.twist(new TwistAction(wrist), false, false, 36)).toBe(true);
        const contour = jointSkinContour(model, 'index', 'root');
        let seated = false, previousProgress = 0;
        while (cube.busy) {
          tick();
          if (!frame.active) continue;
          const pieces = readDiagnosticPieces(cube);
          expect(measureIndexContact([...surface.samplePoints('index'), ...nailPoints(model, 'index', identity, true)], pieces).penetration.depthU).toBeLessThan(.1);
          expect(measureIndexContact(surface.samplePoints('ring'), pieces).contacts.length).toBeGreaterThan(0);
          const prep = frame.nextFinger;
          expect(prep).toMatchObject({ hand, finger: 'index', surface: 'nail' });
          expect(prep!.progress).toBeGreaterThan(0);
          expect(prep!.progress).toBeGreaterThanOrEqual(previousProgress - 1e-6);
          previousProgress = prep!.progress;
          const skin = contour();
          expect(skin.fold).toBeLessThan(16);
          expect(skin.stretch).toBeLessThan(1.85);
          expect(skin.minAreaRatio).toBeGreaterThan(.52);
          if (prep!.progress === 1) {
            expect(preparedSticker(model, 'index', second, 3, true, bearing, identity)?.hovering).toBe(false);
            seated = true;
          }
        }
        expect(seated).toBe(true);
        expect(rig.prepareLessonEntry(entry)).toBe(false);
        expect(rig.prepareTwist(second.axis, second.layers, second.dir, 1, false, undefined, false, second.annotation)).toBe(false);
        rig.stageFollowing(second);
        expect(cube.twister.twist(new TwistAction(top), false, false, 36)).toBe(true);
        while (cube.busy) {
          tick();
          if (!frame.active) continue;
          expect(frame.active.gesture).toMatchObject({ kind: 'flick', hand, finger: 'index', style: 'upPush' });
          const pieces = readDiagnosticPieces(cube);
          expect(measureIndexContact([...surface.samplePoints('index'), ...nailPoints(model, 'index', identity, true)], pieces).penetration.depthU).toBeLessThan(.1);
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    ["S'", 'R', 'R'], ['S', "L'", 'L'],
    ["S'", 'L', 'R'], ['S', "R'", 'L'],
  ] as const)('withdraws the marked %s index during %s with both slabs supported', async (slice, wrist, side) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const model = frame.models[side], skin = new FingerSurfaceSampler(model);
      const toRig = new THREE.Matrix4();
      const lesson = formulaLesson(3, { L: 'home', R: 'home' }, {
        kind: 'move', action: new TwistAction(slice), annotation: { contact: 'nail' },
      })!;
      const first = move(cube, slice, lesson.annotation), second = move(cube, wrist);
      expect(rig.prepareLessonEntry(lesson.entry)).toBe(false);
      const contour = jointSkinContour(model, 'index', 'root');
      let preparing = 0;
      while (rig.prepareTwist(first.axis, first.layers, first.dir, first.quarters, false, undefined, false, first.annotation)) {
        expect(++preparing).toBeLessThan(60);
        tick();
        expect(contour().fold).toBeLessThan(32);
      }
      rig.stageFollowing(first, second);
      const clear = () => {
        const points = [...skin.samplePoints('index'), ...nailPoints(model, 'index', toRig, true)];
        expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThanOrEqual(.1);
      };
      expect(cube.twister.twist(new TwistAction(slice), false, false, 36)).toBe(true);
      while (cube.busy) { tick(); clear(); }
      expect(rig.isReachRetreating).toBe(true);
      expect(rig.prepareLessonEntry()).toBe(false);
      expect(rig.prepareTwist(second.axis, second.layers, second.dir, second.quarters)).toBe(false);
      const thirdLesson = wrist === 'R' && side === 'R' ? formulaLesson(3, { L: 'home', R: 'up' }, {
        kind: 'move', action: new TwistAction('U'), annotation: { contact: 'nail' },
      }) : undefined;
      const upper = move(cube, 'U', thirdLesson?.annotation);
      rig.stageFollowing(second, thirdLesson && { ...upper, entry: thirdLesson.entry });
      // At fast playback the opposite index is ready for U before withdrawal finishes.
      expect(cube.twister.twist(new TwistAction(wrist), false, false, thirdLesson ? 16 : 36)).toBe(true);
      const entry = model.fingers.index.mid.quaternion.clone();
      let excursion = 0;
      while (cube.busy) {
        tick();
        clear();
        excursion = Math.max(excursion, entry.angleTo(model.fingers.index.mid.quaternion));
        for (const hand of ['L', 'R'] as const) {
          const faces = supportFaces(frame.models[hand], 'ring', toRig, second, 3, x[second.layers[0]].angle);
          expect(hand === (wrist.startsWith('R') ? 'R' : 'L') ? faces >> 6 : faces & 63).toBeTruthy();
        }
      }
      expect(excursion).toBeGreaterThan(THREE.MathUtils.degToRad(3));
      if (thirdLesson) {
        expect(rig.isReachRetreating).toBe(true);
        expect(rig.prepareLessonEntry(thirdLesson.entry)).toBe(false);
        expect(rig.prepareTwist(upper.axis, upper.layers, upper.dir, upper.quarters, false, undefined, false, upper.annotation)).toBe(false);
        rig.stageFollowing(upper);
        expect(cube.twister.twist(new TwistAction('U'), false, false, 16)).toBe(true);
        while (cube.busy) { tick(); clear(); }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  const cadences = [
    { label: '60 Hz', intervals: [1000 / 60] }, { label: '120 Hz', intervals: [1000 / 120] },
    { label: '144 Hz', intervals: [1000 / 144] }, { label: 'uneven frames', intervals: [5, 11, 7, 25, 6, 34, 9, 15] },
  ];
  const relayCases = [
    ['U', 'F', 'R', false], ["U'", "F'", 'L', false], ['F', 'U', 'R', false], ["F'", "U'", 'L', false],
    ['U', 'F', 'R', true], ["U'", "F'", 'L', true], ["F'", "U'", 'L', true],
  ] as const;
  it.each(relayCases.flatMap(([from, to, hand, written]) =>
    (from.startsWith('U') && !written ? cadences : [cadences[0]]).map(clock => ({ from, to, hand, written, ...clock }))
  ))('prepares and seats the second finger during $from → $to ($hand, written $written, $label)', async ({ from, to, hand, written, intervals }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      let count = 0;
      const tick = () => {
        const dt = intervals[count++ % intervals.length];
        tweener.update(dt * .06);
        rig.tick(dt, false, false);
      };
      const turn = (token: string): FollowingTurn => {
        const t = move(cube, token, token.startsWith('U') ? { finger: 'middle' } : undefined);
        if (written && t.annotation) t.entry = { L: 'home', R: 'home', hand, supportGrips: new Set(['home']) };
        return t;
      };
      const first = turn(from), next = turn(to);
      const receiver = to.startsWith('U') ? 'middle' : 'index';
      const outgoing = receiver === 'middle' ? 'index' : 'middle';
      for (let i = 0; i < 24; i++) tick();
      const skin = new FingerSurfaceSampler(frame.models[hand]);
      let readyTip: THREE.Vector3 | undefined;
      let readyBeforeSnap = false;
      const checkSeat = () => {
        if (receiver !== 'index') return;
        const prep = rig.getNextFingerPreparation();
        if (!readyTip && prep?.progress !== 1) return;
        const index = frame.models[hand].fingers.index;
        const tip = index.tip.localToWorld(index.tipOffset!.clone());
        readyTip ??= tip.clone();
        const middle = new FingerObstacle(skin.sampleWithNail('middle'));
        expect(middle.intersections(skin.sampleWithNail('index'))).toBe(0);
        expect(tip.distanceTo(readyTip)).toBeLessThan(.1);
        readyBeforeSnap ||= cube.busy;
      };
      expect(rig.prepareLessonEntry(first.entry)).toBe(false);
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(from), false, false, 36)).toBe(true);
      let peak = 0;
      while (cube.busy) {
        tick();
        checkSeat();
        const prep = rig.getNextFingerPreparation();
        if (cube.busy && prep?.hand === hand && prep.finger === receiver) peak = Math.max(peak, prep.progress);
      }
      expect(peak).toBeGreaterThan(.1);
      if (receiver === 'index') expect(readyBeforeSnap).toBe(true);
      for (let i = 0; rig.prepareLessonEntry(next.entry)
        || rig.prepareTwist(next.axis, next.layers, next.dir, 1, false, undefined, false, next.annotation); i++) {
        expect(i).toBeLessThan(100);
        tick();
        checkSeat();
      }
      checkSeat();
      expect(preparedSticker(frame.models[hand], receiver, next, 3, false)?.hovering).toBe(false);
      rig.stageFollowing(next);
      expect(cube.twister.twist(new TwistAction(to), false, false, 36)).toBe(true);
      // Handing off the load does not require the outgoing finger to
      // return. Keep its resting angles unless a clearance move is needed.
      const finger = frame.models[hand].fingers[outgoing];
      const joints = [finger.root, finger.mid, finger.tip];
      let parked: THREE.Quaternion[] | undefined;
      let clearing = false, heldFrames = 0;
      while (cube.busy) {
        tick();
        if (!frame.active) continue;
        const released = frame.releasedFingers?.find(f => f.hand === hand && f.finger === outgoing);
        // A marked middle stroke can already have a stationary index brace.
        // Check the displayed joints even if no release record was needed.
        if (released?.phase === 'held' || !released && from === "F'" && to === "U'") {
          parked ??= joints.map(j => j.quaternion.clone());
          joints.forEach((j, i) => expect(j.quaternion.angleTo(parked![i])).toBeLessThan(1e-6));
          heldFrames++;
        } else {
          parked = undefined;
          clearing ||= released?.phase === 'releasing';
        }
      }
      expect(heldFrames > 1 || clearing).toBe(true);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('carries the prepared pocket middle into its own U2 stroke across L', async () => {
    const cube = new Cube(2), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 2, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const digit = frame.models.R.fingers.middle;
      const joints = [digit.root, digit.mid, digit.tip];
      const home = joints.map(j => j.quaternion.clone());
      const tokens = ["L'", 'U2', 'L', 'U2', 'L'];
      const turns = tokens.map((token, i) => ({ ...move(cube, token), step: i + 1 }));
      let nearestHome = Infinity, samples = 0;
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          if (i !== 3 || !frame.active || Math.abs(frame.active.angle) > Math.PI / 2) continue;
          nearestHome = Math.min(nearestHome, Math.max(...joints.map((j, n) => j.quaternion.angleTo(home[n]))));
          samples++;
        }
      }
      expect(samples).toBeGreaterThan(10);
      expect(nearestHome).toBeGreaterThan(THREE.MathUtils.degToRad(2));
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('carries the second finger from U2 into the next four-layer Uw2', async () => {
    const cube = new Cube(4), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 4, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const { root, mid, tip } = frame.models.R.fingers.middle;
      const joints = [root, mid, tip], home = joints.map(joint => joint.quaternion.clone());
      const tokens = ['U2', 'Uw2', '2R2'];
      const turns = tokens.map((token, i) => ({ ...move(cube, token), step: i + 1 }));
      let samples = 0;
      for (const [i, turn] of turns.slice(0, 2).entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          if (i === 1 && frame.active && Math.abs(frame.active.angle) < Math.PI / 2) {
            const bend = Math.max(...joints.map((joint, n) => joint.quaternion.angleTo(home[n])));
            expect(bend).toBeGreaterThan(.035);
            samples++;
          }
        }
      }
      expect(samples).toBeGreaterThan(8);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('keeps the unloaded inner-column pinky bent while the ring braces the upper turn', async () => {
    const cube = new Cube(4), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 4, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const { root, mid, tip } = frame.models.R.fingers.pinky;
      const joints = [root, mid, tip], home = joints.map(j => j.quaternion.clone());
      const tokens = ['2R2', 'U2', '2R2'];
      const turns = tokens.map((token, i) => ({ ...move(cube, token), step: i + 1 }));
      for (const [i, turn] of turns.entries()) {
        let waiting = 0;
        while (rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters)) {
          expect(++waiting).toBeLessThan(200);
          tick();
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        let bracedFrames = 0;
        while (cube.busy) {
          tick();
          if (i !== 1 || !frame.active) continue;
          expect(Math.max(...joints.map((joint, n) => joint.quaternion.angleTo(home[n])))).toBeGreaterThan(.03);
          if (supportFaces(frame.models.R, 'ring', rig.matrixWorld.clone().invert(), turn, 4, frame.active.angle) & 63)
            bracedFrames++;
        }
        if (i === 1) expect(bracedFrames).toBeGreaterThan(10);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([false, true])('moves the unloaded D ring directly to the M prime starting contact (queued %s)', async queued => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const ring = frame.models.L.fingers.ring, joints = [ring.root, ring.mid, ring.tip];
      const pose = () => joints.map(joint => joint.quaternion.clone());
      const distance = (a: THREE.Quaternion[], b: THREE.Quaternion[]) => Math.max(...a.map((q, i) => q.angleTo(b[i])));
      const home = pose(), first = move(cube, 'D'), next = move(cube, "M'");
      if (queued) {
        rig.warmFollowingPreview();
        // Prime the player with the preceding D M strokes of the library formula.
        for (const token of ['D', 'M']) {
          const warm = move(cube, token);
          prepare(rig, warm);
          rig.stageFollowing(warm, token === 'D' ? move(cube, 'M') : first);
          expect(cube.twister.twist(new TwistAction(token), false, false, 42)).toBe(true);
          while (cube.busy) tick();
          await Promise.resolve();
        }
      }
      prepare(rig, first);
      rig.stageFollowing(first, queued ? next : undefined);
      expect(cube.twister.twist(new TwistAction('D'), false, false, 42)).toBe(true);
      while (cube.busy) tick();
      for (let i = 0; i < 30; i++) tick();
      expect(frame.releasedFingers).toContainEqual(expect.objectContaining({ hand: 'L', finger: 'ring' }));
      const samples = [pose()];
      for (let i = 0; rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters); i++) {
        expect(i).toBeLessThan(180);
        tick();
        samples.push(pose());
      }
      const end = samples.at(-1)!;
      const start = samples[0];
      expect(distance(start, home)).toBeGreaterThan(.15);
      expect(distance(start, end)).toBeGreaterThan(.5);
      // The old path touched home and turned away from B7 by over .2 rad.
      for (const sample of samples) {
        expect(distance(sample, home)).toBeGreaterThan(distance(start, home) - .02);
        expect(distance(sample, end)).toBeLessThan(distance(start, end) + .02);
      }
      const skin = new FingerSurfaceSampler(frame.models.L);
      const contact = measureIndexContact(skin.samplePoints('ring'), readDiagnosticPieces(cube));
      // With a prefix, D carries a different physical sticker into B7.
      if (!queued) expect(contact.contacts.map(c => c.stickerId)).toContain('R7');
      expect(contact.contacts.map(c => c.currentSlot)).toContain('B7');
      expect(cube.twister.twist(new TwistAction("M'"), false, false, 42)).toBe(true);
      while (cube.busy) tick();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([["F'", 'L'], ['F', 'R']] as const)('keeps the whole final %s press seated after the layer stops', async (token, side) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const model = frame.models[side], contour = jointSkinContour(model, 'index', 'root');
      const fingers = (['index', 'middle', 'ring', 'pinky'] as const).map(name => model.fingers[name]);
      const roots = () => fingers.map(f => f.root.getWorldPosition(new THREE.Vector3()));
      const home = roots(), turn = move(cube, token);
      prepare(rig, turn);
      rig.stageFollowing(turn);
      const preview = cube.twister.previewTurn(new TwistAction(token))!;
      preview.seek(.98);
      rig.tick(0);
      preview.seek(1);
      rig.tick(0);
      const seated = roots();
      seated.forEach((p, i) => expect(p.z).toBeGreaterThan(home[i].z));
      const checkHold = () => {
        roots().forEach((p, i) => expect(p.distanceTo(seated[i])).toBeLessThan(.01));
        expect(contour().fold).toBeLessThan(45);
      };
      // The old return started only once the cube had committed the layer.
      z[2].drop();
      for (let i = 0; i < 40; i++) {
        rig.tick(16, false, false);
        checkHold();
      }
      expect(rig.finishingPlayback).toBe(false);
      // Seeking straight to the end must rebuild the same pose without a live stroke.
      rig.setGrips(gripQuat('home'), gripQuat('home'), undefined, false, undefined, finalFrontPress(turn));
      rig.tick(0);
      checkHold();
      const reverse = move(cube, token === 'F' ? "F'" : 'F');
      expect(rig.prepareTwist(reverse.axis, reverse.layers, reverse.dir)).toBe(true);
      rig.tick(16);
      expect(roots()[0].distanceTo(seated[0])).toBeLessThan(5);
      prepare(rig, reverse);
      expect(roots()[0].distanceTo(home[0])).toBeLessThan(.01);
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      rig.tick(0);
      roots().forEach((p, i) => expect(p.distanceTo(home[i])).toBeLessThan(.01));
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['U2', 'R', 'middle'], ["U2'", 'L', 'middle'],
    ['D', 'L', 'ring'], ["D'", 'R', 'ring'],
    ['D2', 'L', 'pinky'], ["D2'", 'R', 'pinky'], ['M', 'L', 'ring'],
  ] as const)('retains the unloaded finger after %s and frees it on reuse', async (token, side, finger) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      for (let i = 0; i < 28; i++) tick();
      const digit = frame.models[side].fingers[finger];
      const joints = [digit.root, digit.mid, digit.tip];
      const offsets = joints.map(joint => joint.position.clone());
      const starts = joints.map(joint => joint.quaternion.clone());
      let heldDuringTurn = false;
      const skin = new FingerSurfaceSampler(frame.models[side]);
      const leading = token[0] === 'U' ? 'index' : 'ring';
      const driverDigits = [...new Set([leading, finger] as const)];
      const toCube = new THREE.Matrix4();
      // Rich-text imports may supply an empty mark on a plain step.
      const turn = move(cube, token, token === 'M' ? { contact: 'nail' } : {});
      prepare(rig, turn);
      rig.stageFollowing(turn, move(cube, "U'"));
      expect(cube.twister.twist(new TwistAction(token), false, false, 42)).toBe(true);
      for (let i = 0; i < 120; i++) {
        tick();
        joints.forEach((joint, j) => expect(joint.position.distanceTo(offsets[j])).toBeLessThan(1e-7));
        if (!frame.releasedFingers?.length || i > 65) continue;
        heldDuringTurn ||= !!frame.active?.gesture && frame.releasedFingers.some(
          rest => rest.hand === side && rest.finger === finger && rest.phase === 'held');
        const pieces = readDiagnosticPieces(cube);
        for (const name of driverDigits) {
          const target = new FingerObstacle(skin.sampleWithNail(name));
          for (const neighbor of FINGER_NAMES) {
            if (neighbor !== name) expect(target.intersections(skin.sampleWithNail(neighbor)), token + ' frame ' + i).toBe(0);
          }
          const points = skin.samplePoints(name).concat(nailPoints(frame.models[side], name, toCube, true));
          expect(measureIndexContact(points, pieces).penetration.depthU).toBeLessThan(.1);
        }
      }
      expect(frame.releasedFingers).toEqual(expect.arrayContaining([expect.objectContaining({ hand: side, finger })]));
      const held = joints.map(joint => joint.quaternion.clone());
      if (token.startsWith('D')) expect(heldDuringTurn).toBe(true);
      if (token === 'D' || token === "D'") {
        expect(Math.max(...held.map((q, i) => q.angleTo(starts[i])))).toBeGreaterThan(.03);
      }
      for (let i = 0; i < 8; i++) {
        tick();
        joints.forEach((joint, j) => expect(joint.quaternion.angleTo(held[j])).toBeLessThan(1e-6));
      }
      prepare(rig, turn);
      if (finger !== 'pinky') {
        expect(frame.releasedFingers?.length).toBe(0);
      } else {
        // On a repeated D2 only the ring finger is needed at the start.
        // Verify the actual second contact rather than forcing both home.
        expect(frame.releasedFingers?.some(r => r.hand === side && r.finger === 'ring')).toBe(false);
        rig.stageFollowing(turn);
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        const slabs = new TurningSlabs();
        let seated = 0;
        while (cube.busy) {
          tick();
          if (!frame.active) continue;
          const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active.angle));
          if (degrees < 90 || degrees > 120) continue;
          expect(frame.releasedFingers?.some(r => r.hand === side && r.finger === 'pinky')).toBe(false);
          const points = skin.samplePoints('pinky');
          const contact = measureIndexContact(points, readDiagnosticPieces(cube));
          // The previous D2 and the first flick have brought L8/R6 to B8/B6.
          expect(contact.contacts.map(c => c.stickerId)).toContain(side === 'L' ? 'L8' : 'R6');
          // The pinky wraps the bevel. An uncut bounding box includes air
          // outside the chamfer on both sides of the sticker.
          slabs.set({ ...turn, angle: frame.active.angle }, 3);
          const surface = points.concat(nailPoints(frame.models[side], 'pinky', toCube, true));
          expect(Math.max(...surface.map(p => slabs.cubeletDepth(p.point)))).toBeLessThan(.1);
          seated++;
        }
        expect(seated).toBeGreaterThan(2);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['R', '', 'F', "R'", "F'", 'R'],
    ['L', 'L', "F'", "L'", 'F', ''],
    ['R', "R'", 'F', 'R', "F'", ''],
    ['R', "R'", 'F', 'R', "F'", 'U2'],
  ] as const)('returns the parked %s index continuously through %s %s %s %s before %s', async (side, setup, front, wrist, opposite, following) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const model = frame.models[side], skin = new FingerSurfaceSampler(model);
      const { meta, root, mid, tip } = model.fingers.index;
      const joints = [meta!, root, mid, tip];
      const pose = () => joints.map(j => j.quaternion.clone());
      const delta = (p: THREE.Quaternion[]) => Math.max(...joints.map((j, i) => j.quaternion.angleTo(p[i])));
      const offsets = joints.map(j => j.position.clone());
      let parked = pose(), movingFrames = 0;
      if (setup) {
        prepare(rig, move(cube, setup));
        rig.stageFollowing(move(cube, setup), move(cube, front));
        expect(cube.twister.twist(new TwistAction(setup), false, false, 64)).toBe(true);
        while (cube.busy) tick();
      }
      for (const [token, next] of [[front, wrist], [wrist, opposite], [opposite, following]]) {
        const turn = move(cube, token);
        prepare(rig, turn);
        rig.stageFollowing(turn, next ? move(cube, next) : undefined);
        if (token !== front) expect(delta(parked)).toBeLessThan(.01);
        expect(cube.twister.twist(new TwistAction(token), false, false, 64)).toBe(true);
        while (cube.busy) {
          const previous = pose();
          tick();
          if (token === wrist) expect(delta(parked)).toBeLessThan(.01);
          if (token !== opposite) continue;
          const change = delta(previous);
          if (change > .005 && frame.active) movingFrames++;
          expect(change).toBeLessThan(THREE.MathUtils.degToRad(10));
          joints.forEach((j, i) => expect(j.position.distanceTo(offsets[i])).toBeLessThan(1e-6));
          const surface = skin.samplePoints('index').concat(nailPoints(model, 'index', new THREE.Matrix4(), true));
          expect(measureIndexContact(surface, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
        }
        if (token === front) parked = pose();
      }
      expect(movingFrames).toBeGreaterThan(8);
      expect(delta(parked)).toBeGreaterThan(.3);
      expect(frame.releasedFingers?.some(f => f.hand === side && f.finger === 'index')).toBeFalsy();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['R', 'U2', "r'"], ['L', "U2'", 'l']] as const)(
    'withdraws the %s relay index continuously when %s leads into %s', async (side, upper, wide) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 120, false, false); };
        tick();
        const first = move(cube, upper), next = move(cube, wide);
        prepare(rig, first);
        rig.stageFollowing(first, next);
        expect(cube.twister.twist(new TwistAction(upper), false, false, 120)).toBe(true);
        while (cube.busy) tick();
        const digit = frame.models[side].fingers.index;
        const tip = () => digit.tip.localToWorld(digit.tipOffset!.clone());
        let last = tip();
        let movingFrames = 0;
        for (let i = 0; rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters); i++) {
          expect(i).toBeLessThan(200);
          tick();
          const current = tip();
          // The entire cube is 192 model units across.
          const travel = current.distanceTo(last);
          expect(travel).toBeLessThan(45);
          if (travel > .1) movingFrames++;
          last = current;
        }
        expect(movingFrames).toBeGreaterThan(4);
        expect(frame.releasedFingers?.some(f => f.hand === side && f.finger === 'index')).toBeFalsy();
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([['R', 'F', 'R', "f'"], ['L', "F'", "L'", 'f']] as const)(
    'returns the parked %s index continuously to the front-wide brace after %s %s',
    async (hand, front, wrist, wide) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(hand === 'R' ? 'down' : 'home'), gripQuat(hand === 'L' ? 'down' : 'home'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        tick();
        const finger = frame.models[hand].fingers.index;
        const joints = [finger.meta!, finger.root, finger.mid, finger.tip];
        const pose = () => joints.map(j => j.quaternion.clone());
        const delta = (p: THREE.Quaternion[]) => Math.max(...joints.map((j, i) => j.quaternion.angleTo(p[i])));
        for (const [token, next] of [[front, wrist], [wrist, wide]]) {
          const turn = move(cube, token);
          prepare(rig, turn);
          rig.stageFollowing(turn, move(cube, next));
          const start = pose();
          expect(cube.twister.twist(new TwistAction(token), false, false, 48)).toBe(true);
          while (cube.busy) {
            tick();
            if (token === wrist) expect(delta(start)).toBeLessThan(.03);
          }
        }
        const turn = move(cube, wide), skin = new FingerSurfaceSampler(frame.models[hand]);
        const pieces = readDiagnosticPieces(cube);
        let moving = 0, frames = 0;
        while (rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters)) {
          expect(++frames).toBeLessThan(100);
          const previous = pose();
          tick();
          const angle = delta(previous);
          if (angle > .005) moving++;
          expect(THREE.MathUtils.radToDeg(angle)).toBeLessThan(12);
          const surface = skin.samplePoints('index').concat(nailPoints(frame.models[hand], 'index', new THREE.Matrix4(), true));
          expect(measureIndexContact(surface, pieces).penetration.depthU).toBeLessThan(.1);
        }
        expect(moving).toBeGreaterThan(6);
        rig.stageFollowing(turn);
        expect(cube.twister.twist(new TwistAction(wide), false, false, 48)).toBe(true);
        while (cube.busy) tick();
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    ['R', 'U', 'R', "U'", 'S'], ['R', 'U', 'L', "L'", 'S'],
    ['L', "U'", "L'", 'U', "S'"], ['L', "U'", "R'", 'R', "U'"],
    ['L', "U'", 'D', "D'", "S'"],
    ['R', 'F', 'R', "U'", 'S'], ['L', "F'", "L'", 'U', "S'"],
  ] as const)(
    'keeps the unloaded %s index curled after %s and through %s',
    async (hand, front, wrist, upper, slice) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(front === 'F' ? 'down' : 'home'), gripQuat(front === "F'" ? 'down' : 'home'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        tick();
        const index = frame.models[hand].fingers.index;
        const joints = [index.root, index.mid, index.tip];
        const angles = () => joints.map(j => j.quaternion.clone());
        const change = (pose: THREE.Quaternion[]) => Math.max(...joints.map((j, i) => j.quaternion.angleTo(pose[i])));
        const first = move(cube, front), carrier = move(cube, wrist);
        const other = move(cube, upper), reuse = { ...move(cube, slice), step: 4 };
        prepare(rig, first);
        rig.stageFollowing(first, carrier);
        expect(cube.twister.twist(new TwistAction(front), false, false, 48)).toBe(true);
        const frontFlick = front === 'F' || front === "F'";
        let lastDriven = angles();
        while (cube.busy) {
          tick();
          if (frame.active) lastDriven = angles();
        }
        if (frontFlick) expect(change(lastDriven), 'retain the last driven frame').toBeLessThan(1e-6);
        const skin = new FingerSurfaceSampler(frame.models[hand]);
        const pieces = readDiagnosticPieces(cube), identity = new THREE.Matrix4();
        for (let i = 0; i < 35; i++) {
          const previous = angles();
          tick();
          if (frontFlick) expect(change(lastDriven), 'no extra curl while parked').toBeLessThan(1e-6);
          expect(change(previous), 'smooth unloading').toBeLessThan(THREE.MathUtils.degToRad(18));
          const surface = skin.samplePoints('index').concat(nailPoints(frame.models[hand], 'index', identity, true));
          expect(measureIndexContact(surface, pieces).penetration.depthU, 'waiting index inside cube').toBeLessThan(.1);
          const tip = skin.sampleWithNail('index');
          for (const neighbor of ['middle', 'thumb'] as const)
            expect(new FingerObstacle(skin.sampleWithNail(neighbor)).intersections(tip), neighbor).toBe(0);
        }
        const held = angles();
        const flexion = (q: THREE.Quaternion) => Math.abs(THREE.MathUtils.radToDeg(new THREE.Euler().setFromQuaternion(q, 'YZX').y));
        if (!frontFlick) {
          expect(Math.abs(flexion(held[0]) - 49.2)).toBeLessThan(1.5);
          expect(flexion(held[1])).toBeCloseTo(35.5, 0);
          expect(flexion(held[2])).toBeCloseTo(52, 0);
        }
        prepare(rig, carrier);
        rig.stageFollowing(carrier, other);
        expect(cube.twister.twist(new TwistAction(wrist), false, false, 48)).toBe(true);
        while (cube.busy) { tick(); expect(change(held)).toBeLessThan(.03); }
        if (front.startsWith('U') && slice !== "U'") return;
        prepare(rig, other);
        rig.stageFollowing(other, reuse);
        expect(cube.twister.twist(new TwistAction(upper), false, false, 48)).toBe(true);
        let prepared = false;
        while (cube.busy) {
          tick();
          const prep = frame.nextFinger;
          prepared ||= prep?.hand === hand && prep.finger === 'index' && prep.step === 4 && prep.progress > .1;
        }
        if (slice === "U'") {
          prepare(rig, reuse);
          rig.stageFollowing(reuse);
          expect(cube.twister.twist(new TwistAction(slice), false, false, 48)).toBe(true);
          let drove = false, travel = 0;
          while (cube.busy) {
            tick();
            const gesture = frame.active?.gesture;
            drove ||= gesture?.kind === 'flick' && gesture.hand === hand && gesture.finger === 'index';
            travel = Math.max(travel, change(held));
          }
          expect(drove).toBe(true);
          expect(travel).toBeGreaterThan(.1);
          // Two identical flicks can end at the same unloaded pose.
          if (front === slice) expect(change(held)).toBeLessThan(.03);
        } else {
          expect(prepared).toBe(true);
          expect(change(held)).toBeGreaterThan(.1);
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  it('starts the marked middle U in OLL 45 on the pad already seated during L', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const skin = new FingerSurfaceSampler(frame.models.R);
      const pads = () => measureIndexContact(skin.samplePoints('middle'), readDiagnosticPieces(cube)).contacts;
      const tokens = ['U2', "F'", "L'", "U'", 'L', 'U', 'F'];
      const turns = tokens.map((token, i) => move(cube, token, i === 5 ? { finger: 'middle' } : undefined));
      let sticker: string | undefined, samples = 0;
      for (const [i, turn] of turns.slice(0, 6).entries()) {
        const next = turns[i + 1];
        if (i === 5) {
          sticker = pads()[0]?.stickerId;
          expect(sticker).toBeDefined();
          expect(rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters, false, undefined, false, turn.annotation)).toBe(false);
        } else {
          const support = next.annotation ? { ...next, annotation: next.annotation } : undefined;
          for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters, false, undefined,
            i === 2 ? "U'" : false, turn.annotation, support); n++) {
            expect(n).toBeLessThan(120);
            rig.tick(1000 / 30);
          }
        }
        rig.stageFollowing(turn, { ...next, step: i + 2 });
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 30, false, false);
          if (!sticker || !frame.active || Math.abs(frame.active.angle) > .25) continue;
          expect(frame.marked?.finger).toBe('middle');
          expect(pads().some(c => c.stickerId === sticker)).toBe(true);
          samples++;
        }
      }
      expect(samples).toBeGreaterThan(2);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('carries the down-grip F index through the marked middle U of OLL 14', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const model = frame.models.R, index = model.fingers.index;
      const skin = new FingerSurfaceSampler(model);
      const tokens = ["R'", 'F', 'R', 'U', "R'", "F'", 'R'];
      const turns = tokens.map((token, i) => move(cube, token, i === 3 ? { finger: 'middle' } : undefined));
      const tip = () => index.tip.localToWorld(index.tipOffset!.clone());
      const parked = new THREE.Vector3();
      const left = frame.models.L.fingers.index;
      const leftJoints = [left.root, left.mid, left.tip];
      let exitPose: THREE.Quaternion[] = [];
      let middleFrames = 0, returnFrames = 0;
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        if (i === 3) expect(tip().distanceTo(parked)).toBeLessThan(1);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, i === 5 ? 120 : 60)).toBe(true);
        while (cube.busy) {
          const before = tip();
          tick();
          if (i === 5) {
            const travel = tip().distanceTo(before);
            if (travel > .1) returnFrames++;
            expect(travel).toBeLessThan(15);
            const points = skin.samplePoints('index').concat(nailPoints(model, 'index', new THREE.Matrix4(), true));
            expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
          }
          if (i === 6 && frame.active) {
            leftJoints.forEach((joint, j) => expect(joint.quaternion.angleTo(exitPose[j])).toBeLessThan(.03));
          }
          if (i !== 3 || !frame.active) continue;
          expect(frame.active.gesture).toMatchObject({ kind: 'flick', hand: 'R', finger: 'middle' });
          middleFrames++;
          expect(tip().distanceTo(parked)).toBeLessThan(1);
          expect(new FingerObstacle(skin.sampleWithNail('middle')).intersections(skin.sampleWithNail('index'))).toBe(0);
          const points = skin.samplePoints('index').concat(nailPoints(model, 'index', new THREE.Matrix4(), true));
          expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
        }
        if (i === 2) parked.copy(tip());
        if (i === 5) exitPose = leftJoints.map(joint => joint.quaternion.clone());
        if (i === 1) expect(-THREE.MathUtils.radToDeg(index.tip.rotation.y)).toBeGreaterThan(10);
      }
      expect(middleFrames).toBeGreaterThan(50);
      expect(returnFrames).toBeGreaterThan(30);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    [2, "x' U2 R' F2 R2 U2 R' U2", 'index'],
    [2, "x R U2 R' F2 U2 R F' U' R' U2", 'index'],
    [3, "M2' U M2' U2 M2' U M2'", 'ring'],
  ] as const)('keeps both unloaded fingers at the end of the %i-layer sequence %s', async (order, alg, lead) => {
    const cube = new Cube(order), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const joints = ([lead, 'middle'] as const).flatMap(name => {
        const digit = frame.models.L.fingers[name];
        return [digit.root, digit.mid, digit.tip];
      });
      const tokens = alg.split(' '), turns = tokens.map(token => move(cube, token));
      const home = joints.map(joint => joint.quaternion.clone());
      let lastDriven = home;
      for (const [i, turn] of turns.entries()) {
        let waiting = 0;
        while (rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters)) {
          expect(++waiting).toBeLessThan(200);
          tick();
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          if (order === 3 && i === 1) {
            // PLL H uses both left digits again after the opposite upper flick.
            for (const start of [0, 3]) {
              const gap = Math.max(...joints.slice(start, start + 3).map((joint, k) =>
                joint.quaternion.angleTo(home[start + k])));
              expect(gap, [lead, 'middle'][start / 3]).toBeGreaterThan(.025);
            }
          }
          if (cube.busy) lastDriven = joints.map(joint => joint.quaternion.clone());
        }
      }
      for (let i = 0; i < 60; i++) {
        tick();
        joints.forEach((joint, n) => expect(joint.quaternion.angleTo(lastDriven[n])).toBeLessThan(.02));
      }
      expect(rig.finishingPlayback).toBe(false);
      prepare(rig, turns.at(-1)!);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('holds the released fingers still after the final S in the nine-step OLL', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const joints = Object.values(frame.models).flatMap(model => FINGER_NAMES.flatMap(name => {
        const f = model.fingers[name];
        return [f.root, f.mid, f.tip];
      }));
      const tokens = ['U2', 'R', "U'", "R'", "S'", 'R', 'U', "R'", 'S'];
      const turns = tokens.map(token => move(cube, token, token === "S'" ? { contact: 'nail' } : undefined));
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 42)).toBe(true);
        while (cube.busy) tick();
      }
      let frames = 0;
      while (rig.finishingPlayback && frames < 120) { tick(); frames++; }
      expect(frames).toBeLessThan(120);
      expect(frame.releasedFingers?.some(rest => rest.phase === 'held')).toBe(true);
      const parked = joints.map(joint => joint.quaternion.clone());
      for (let i = 0; i < 24; i++) {
        tick();
        joints.forEach((joint, n) => expect(joint.quaternion.angleTo(parked[n])).toBeLessThan(.001));
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['OLL 20', "M' U2 M U2 M' U M U2 M' U2 M"],
    ['F2L V+ FR variant 4', "U2 R U R' y' U' R' U R"],
  ])('keeps the unloaded right index stable after %s', async (_name, alg) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const index = frame.models.R.fingers.index;
      const joints = [index.root, index.mid, index.tip];
      const tokens = alg.split(' ');
      const turns = tokens.map(token => move(cube, token));
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, i === turns.length - 1 ? 60 : 18)).toBe(true);
        while (cube.busy) tick();
      }
      const previous = joints.map(j => j.quaternion.clone());
      let peak = 0, frames = 0;
      while (rig.finishingPlayback && frames++ < 120) {
        tick();
        joints.forEach((j, i) => {
          peak = Math.max(peak, previous[i].angleTo(j.quaternion));
          previous[i].copy(j.quaternion);
        });
      }
      expect(frames).toBeLessThan(120);
      expect(peak).toBeLessThan(THREE.MathUtils.degToRad(12));
      for (let idle = 0; idle < 24; idle++) {
        tick();
        joints.forEach((j, i) => expect(j.quaternion.angleTo(previous[i])).toBeLessThan(.001));
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('lets the OLL 13 wide front driver settle before the wrist finishes withdrawing', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      // Entry to the final f of variant 6, after the left wrist has turned L.
      rig.setGrips(gripQuat('home'), gripQuat('down'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const middle = frame.models.L.fingers.middle;
      const joints = [middle.root, middle.mid, middle.tip];
      const opening = joints.map(j => j.quaternion.clone());
      const turn = move(cube, 'f');
      prepare(rig, turn);
      rig.stageFollowing(turn, move(cube, "U'"));
      expect(cube.twister.twist(new TwistAction('f'), false, false, 60)).toBe(true);
      let drove = false;
      while (cube.busy) {
        tick();
        drove ||= frame.marked?.hand === 'L' && frame.marked.finger === 'middle';
      }
      expect(drove).toBe(true);
      const held = () => frame.releasedFingers?.some(r => r.hand === 'L' && r.finger === 'middle' && r.phase === 'held');
      for (let i = 0; i < 10; i++) tick();
      expect(held()).toBe(true);
      for (let i = 0; i < 30; i++) tick();
      const settled = joints.map(j => j.quaternion.clone());
      expect(Math.max(...settled.map((q, i) => q.angleTo(opening[i])))).toBeGreaterThan(.1);
      for (let i = 0; i < 20; i++) {
        tick();
        joints.forEach((j, n) => expect(j.quaternion.angleTo(settled[n])).toBeLessThan(1e-6));
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['b2', 'L'], ["b2'", 'R']] as const)('separates the unloaded ring and pinky after %s', async (token, side) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(side === 'R' ? 'down' : 'home'), gripQuat(side === 'L' ? 'down' : 'home'), undefined, false, token);
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const turn = move(cube, token);
      prepare(rig, turn);
      rig.stageFollowing(turn);
      expect(cube.twister.twist(new TwistAction(token), false, false, 24)).toBe(true);
      while (cube.busy) tick();
      const skin = new FingerSurfaceSampler(frame.models[side]);
      for (let i = 0; i < 60; i++) {
        tick();
        const ring = new FingerObstacle(skin.sampleWithNail('ring'));
        expect(ring.intersections(skin.sampleWithNail('pinky')), 'unloading frame ' + i).toBe(0);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['D2 U D2'], ['D2 U U D2'], ["D2 U' D2"], ['D2 R D2'], ['D2 U Uw']])('uses the intervening turn to ready the held finger in %s', async formula => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      let checking: FollowingTurn | undefined;
      const samplers = new Map<'L' | 'R', FingerSurfaceSampler>();
      const identity = new THREE.Matrix4();
      const slabs = new TurningSlabs();
      const checkClearance = () => {
        if (!checking) return;
        const angle = frame.active?.angle ?? 0;
        slabs.set({ ...checking, angle }, 3);
        for (const [side, finger] of [['L', 'pinky'], ['R', 'index']] as const) {
          const model = frame.models[side];
          if (!samplers.has(side)) samplers.set(side, new FingerSurfaceSampler(model));
          const skin = samplers.get(side)!.samplePoints(finger);
          const surface = skin.concat(nailPoints(model, finger, identity, true));
          expect(Math.max(...surface.map(v => slabs.cubeletDepth(v.point))), side + finger).toBeLessThan(.1);
        }
        expect((['L', 'R'] as const).some(side => FINGER_NAMES.some(name =>
          (supportFaces(frame.models[side], name, identity, checking!, 3, angle) & (angle ? 63 : 4095)) !== 0))).toBe(true);
      };
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); checkClearance(); };
      for (let i = 0; i < 28; i++) tick();
      const tokens = formula.split(' ');
      const turns = tokens.map((token, i) => ({ ...move(cube, token), step: i + 1 }));
      const keepsPinky = tokens.at(-1) === 'Uw';
      const pinkyChain = frame.models.L.fingers.pinky;
      const joints = [pinkyChain.root, pinkyChain.mid, pinkyChain.tip];
      const offsets = joints.map(joint => joint.position.clone());
      let firstPreparedPose: THREE.Quaternion[] | undefined, preparedTravel = 0;
      let held = false, readying = false, stayedDuringFirstU = false, closingReturn = false;
      let loadedRelayFrames = 0;
      for (const [i, turn] of turns.entries()) {
        if (keepsPinky && tokens[i] === 'Uw') {
          checking = turn;
          for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); n++) {
            expect(n).toBeLessThan(180);
            tick();
          }
        } else prepare(rig, turn);
        const repeating = i === tokens.length - 1 && !keepsPinky;
        if (repeating) expect(frame.releasedFingers?.some(r => r.hand === 'L' && r.finger === 'ring')).toBe(false);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 42)).toBe(true);
        while (cube.busy) {
          tick();
          const pinky = frame.releasedFingers?.find(r => r.hand === 'L' && r.finger === 'pinky');
          if (repeating && frame.active) {
            const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active.angle));
            if (degrees >= 90 && degrees <= 120) {
              expect(pinky).toBeUndefined();
              expect(frame.active.gesture).toMatchObject({ hand: 'L', finger: 'ring', finger2: 'pinky' });
              loadedRelayFrames++;
            }
          }
          if (keepsPinky && i === 1 && cube.busy) expect(pinky?.phase, tokens[i]).toBe('held');
          closingReturn ||= tokens[i] === 'Uw' && !!frame.active && pinky?.phase === 'releasing';
          if (i === tokens.length - 2 && pinky?.phase === 'releasing' && frame.active) {
            firstPreparedPose ??= joints.map(joint => joint.quaternion.clone());
            for (const [j, joint] of joints.entries()) {
              expect(joint.position.distanceTo(offsets[j])).toBeLessThan(1e-7);
              preparedTravel = Math.max(preparedTravel, joint.quaternion.angleTo(firstPreparedPose[j]));
            }
          }
          held ||= i === 0 && pinky?.phase === 'held';
          stayedDuringFirstU ||= i === 1 && (pinky?.phase === 'held' || pinky?.phase === 'clearance');
          readying ||= i === tokens.length - 2 && pinky?.phase === 'releasing' && pinky.forStep === tokens.length;
        }
      }
      expect(held).toBe(true);
      if (keepsPinky) {
        for (let i = 0; i < 42; i++) tick();
        expect(readying).toBe(false);
        expect(closingReturn).toBe(false);
        expect(frame.releasedFingers).toContainEqual(expect.objectContaining({ hand: 'L', finger: 'pinky', phase: 'held' }));
      } else {
        expect(readying).toBe(true);
        expect(preparedTravel).toBeGreaterThan(.01);
        expect(loadedRelayFrames).toBeGreaterThan(1);
      }
      if (tokens.length === 4) expect(stayedDuringFirstU).toBe(true);
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      tick();
      expect(frame.releasedFingers).toEqual([]);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    { tokens: ['U', 'R', "U2'", "R'"], hand: 'R' as const },
    { tokens: ['U', 'R2', "R2'"], hand: 'R' as const, oppositeDown: true },
    { tokens: ["U'", "L2'", 'L2'], hand: 'L' as const, oppositeDown: true },
    { tokens: ["U'", "L'", 'U2', 'L'], hand: 'L' as const },
  ])('retains the $hand index through the final wrist turn while it stays clear', async ({ tokens, hand, oppositeDown }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      if (oppositeDown) rig.setGrips(gripQuat(hand === 'R' ? 'home' : 'down'), gripQuat(hand === 'L' ? 'home' : 'down'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      for (let i = 0; i < 28; i++) tick();
      const turns = tokens.map(token => move(cube, token));
      const index = () => frame.releasedFingers?.find(r => r.hand === hand && r.finger === 'index');
      const model = frame.models[hand], digit = model.fingers.index;
      const skin = new FingerSurfaceSampler(model), slabs = new TurningSlabs(), identity = new THREE.Matrix4();
      const joints = [digit.meta!, digit.root, digit.mid, digit.tip];
      let parked: THREE.Quaternion[] | undefined;
      const home = joints.map(joint => joint.quaternion.clone());
      let heldFrames = 0;
      for (const [i, turn] of turns.entries()) {
        if (i === 1) {
          // The real player can render an idle frame between snapping U and queuing R.
          tick();
          expect(rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters)).toBe(false);
          expect(index()).toBeDefined();
          expect(Math.max(...joints.map((j, n) => j.quaternion.angleTo(home[n])))).toBeGreaterThan(.05);
        } else prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 48)).toBe(true);
        const last = i === turns.length - 1;
        while (cube.busy) {
          const before = joints.map(j => j.quaternion.clone());
          tick();
          if (last && frame.active) {
            const change = Math.max(...joints.map((j, n) => j.quaternion.angleTo(before[n])));
            if (index()?.phase === 'held' || index()?.phase === 'clearance') heldFrames++;
            expect(change, 'continuous return during ' + tokens[i]).toBeLessThan(.32);
          }
          if (!oppositeDown && !parked && i === 0 && index()?.phase === 'held') {
            const releaseDegrees = Math.abs(THREE.MathUtils.radToDeg(frame.active!.angle));
            expect(releaseDegrees).toBeGreaterThanOrEqual(70);
            expect(releaseDegrees).toBeLessThan(73);
            parked = joints.map(j => j.quaternion.clone());
          }
          if (parked && cube.busy && (!last || index()?.phase === 'held')) {
            expect(index()?.phase).toBe('held');
            for (const [k, joint] of joints.entries()) expect(joint.quaternion.angleTo(parked[k])).toBeLessThan(1e-6);
          }
          if (i > 0 && frame.active?.gesture) {
            if (!last) expect(index()?.phase).toMatch(/^(held|clearance)$/);
            slabs.set({ ...turn, angle: frame.active.angle }, 3);
            const points = skin.samplePoints('index').concat(nailPoints(model, 'index', identity, true));
            expect(Math.max(...points.map(v => slabs.cubeletDepth(v.point)))).toBeLessThan(.1);
          }
        }
      }
      if (!oppositeDown) expect(parked).toBeDefined();
      expect(heldFrames, tokens.join(' ') + ' ' + JSON.stringify(index())).toBeGreaterThan(3);
      for (let i = 0; i < 36; i++) {
        const before = digit.tip.getWorldPosition(new THREE.Vector3());
        tick();
        if (!oppositeDown && (index()?.phase === 'releasing' || rig.finishingPlayback)) {
          expect(digit.tip.getWorldPosition(new THREE.Vector3()).distanceTo(before)).toBeLessThan(24);
          const points = skin.samplePoints('index').concat(nailPoints(model, 'index', identity, true));
          slabs.set({ ...turns[turns.length - 1], angle: 0 }, 3);
          expect(Math.max(...points.map(v => slabs.cubeletDepth(v.point)))).toBeLessThan(.1);
        }
      }
      expect(index()?.phase).toMatch(/^(held|clearance)$/);
      const settled = joints.map(j => j.quaternion.clone());
      tick();
      joints.forEach((j, i) => expect(j.quaternion.angleTo(settled[i])).toBeLessThan(.001));
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['R', ['U', 'R', "U'", "r'"]],
    ['L', ["U'", "L'", 'U', 'l']],
  ] as const)('opens the held %s index during the closing wide wrist turn', async (side, tokens) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const model = frame.models[side], finger = model.fingers.index;
      const joints = [finger.meta!, finger.root, finger.mid, finger.tip];
      const pose = () => joints.map(joint => joint.quaternion.clone());
      const delta = (from: THREE.Quaternion[]) => Math.max(...joints.map((joint, j) => joint.quaternion.angleTo(from[j])));
      const offsets = joints.map(joint => joint.position.clone());
      const skin = new FingerSurfaceSampler(model), slabs = new TurningSlabs(), identity = new THREE.Matrix4();
      const turns = tokens.map(t => move(cube, t));
      let parked = pose(), moving = 0;
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        if (i === 3) expect(delta(parked)).toBeLessThan(.02);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 96)).toBe(true);
        while (cube.busy) {
          const before = pose();
          tick();
          if (i === 2) expect(delta(parked)).toBeLessThan(.02);
          if (i !== 3) continue;
          const change = delta(before);
          if (frame.active && change > .003) moving++;
          expect(change).toBeLessThan(THREE.MathUtils.degToRad(10));
          joints.forEach((joint, j) => expect(joint.position.distanceTo(offsets[j])).toBeLessThan(1e-6));
          slabs.set({ ...turn, angle: frame.active?.angle ?? 0 }, 3);
          const points = skin.samplePoints('index').concat(nailPoints(model, 'index', identity, true));
          expect(Math.max(...points.map(p => slabs.cubeletDepth(p.point)))).toBeLessThan(.1);
        }
        if (i === 1) parked = pose();
      }
      expect(moving).toBeGreaterThan(8);
      expect(delta(parked)).toBeGreaterThan(.3);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([["U'", 'L', "Uw'", 'L'], ['U', "R'", 'Uw', 'R']] as const)(
    'returns the %s index during %s before the fixed support on %s', async (upper, wrist, wide, side) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        tick();
        const model = frame.models[side], skin = new FingerSurfaceSampler(model), slabs = new TurningSlabs();
        const identity = new THREE.Matrix4(), joint = model.fingers.index.mid.quaternion;
        const tokens = [upper, wrist, wide];
        const turns = tokens.map((token, i) => move(cube, token, i === 2 ? { finger: 'middle', contact: 'nail' } : undefined));
        let movingFrames = 0;
        for (const [i, turn] of turns.entries()) {
          prepare(rig, turn);
          rig.stageFollowing(turn, turns[i + 1]);
          const previous = joint.clone();
          expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 48)).toBe(true);
          while (cube.busy) {
            tick();
            if (!cube.busy || !frame.active || i === 0) continue;
            const delta = joint.angleTo(previous);
            if (i === 1 && delta > .001) movingFrames++;
            if (i === 2) expect(delta).toBeLessThan(1e-6);
            previous.copy(joint);
            slabs.set({ ...turn, angle: frame.active.angle }, 3);
            const points = [...skin.samplePoints('index'), ...nailPoints(model, 'index', identity)];
            expect(Math.max(...points.map(p => slabs.cubeletDepth(p.point))), tokens[i] + ' at ' + THREE.MathUtils.radToDeg(frame.active.angle)).toBeLessThan(.1);
          }
        }
        expect(movingFrames).toBeGreaterThan(5);
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    ['R', ['f', 'R', 'U', "R'", "U'", "f'"]],
    ['L', ["f'", "L'", "U'", 'L', 'U', 'f']],
  ] as const)('keeps the parked %s index skin steady before the front-wide brace', async (side, tokens) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const model = frame.models[side], index = model.fingers.index;
      const tip = () => model.group.worldToLocal(index.tip.localToWorld(index.tipOffset!.clone()));
      const normalStep = indexRootNormalStep(model);
      const skin = new FingerSurfaceSampler(model);
      const joints = [index.root, index.mid, index.tip];
      const home = joints.map(j => j.quaternion.clone());
      const turns = tokens.map((token, i) => ({ ...move(cube, token), step: i + 1, prepareUpperCorner: i === 1 }));
      let parked = tip(), crease = 0, carriedSticker: string | undefined;
      for (const [i, turn] of turns.entries()) {
        if (turn.prepareUpperCorner) {
          let frames = 0, unloaded = false;
          while (rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters, false, undefined, side === 'L' ? "U'" : true)) {
            expect(++frames).toBeLessThan(150);
            tick();
            unloaded ||= !!frame.releasedFingers?.some(r => r.hand === side && r.finger === 'index');
            if (unloaded) {
              const homeDistance = Math.max(...joints.map((j, n) => j.quaternion.angleTo(home[n])));
              expect(homeDistance, 'unloaded index passing through its starting grip').toBeGreaterThan(.08);
              const middle = new FingerObstacle(skin.sample('middle'));
              expect(middle.intersections(skin.sample('index')), 'index crossing middle on the way to the upper corner').toBe(0);
            }
          }
          expect(unloaded).toBe(true);
          const pad = measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube));
          carriedSticker = pad.contacts.find(c => c.currentSlot === (side === 'R' ? 'U8' : 'U6'))?.stickerId;
          expect(carriedSticker).toBeDefined();
        } else prepare(rig, turn);
        if (i === 5) expect(tip().distanceTo(parked)).toBeGreaterThan(10);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          if (i === 1 && frame.active) {
            const pad = measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube));
            expect(pad.contacts.map(c => c.stickerId)).toContain(carriedSticker);
            expect(pad.penetration.depthU).toBeLessThan(.1);
          }
          if (i === 4) {
            expect(tip().distanceTo(parked)).toBeLessThan(.1);
            expect(Math.abs(normalStep() - crease)).toBeLessThan(1);
          }
        }
        if (i === 3) { parked = tip(); crease = normalStep(); }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['L', "U'", "f'", 'U0'], ['R', 'U', 'f', 'U2']] as const)(
    'carries the %s index from %s into %s without stopping on the back brace', async (side, upper, front, sticker) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        tick();
        const model = frame.models[side], skin = new FingerSurfaceSampler(model);
        const { root, mid, tip } = model.fingers.index;
        const joints = [root, mid, tip], home = joints.map(j => j.quaternion.clone());
        const first = move(cube, upper), next = { ...move(cube, front), step: 2 };
        const slabs = new TurningSlabs(), identity = new THREE.Matrix4();
        let previous = home, minimum = Infinity, jump = 0, depth = 0;
        const sample = () => {
          const current = joints.map(j => j.quaternion.clone());
          const distance = (pose: THREE.Quaternion[]) => Math.max(...current.map((q, i) => q.angleTo(pose[i])));
          if (previous !== home) jump = Math.max(jump, distance(previous));
          previous = current;
          minimum = Math.min(minimum, distance(home));
          slabs.set({ ...first, angle: frame.active?.angle ?? 0 }, 3);
          for (const p of [...skin.samplePoints('index'), ...nailPoints(model, 'index', identity)])
            depth = Math.max(depth, slabs.cubeletDepth(p.point));
          for (const hand of ['L', 'R'] as const)
            expect(supportFaces(frame.models[hand], 'ring', identity, first, 3, frame.active?.angle ?? 0) & 63).not.toBe(0);
        };
        prepare(rig, first);
        rig.stageFollowing(first, next);
        expect(cube.twister.twist(new TwistAction(upper), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          if (!frame.active || Math.abs(frame.active.angle) >= THREE.MathUtils.degToRad(70)) sample();
        }
        let waiting = 0;
        while (rig.prepareTwist(next.axis, next.layers, next.dir, 1)) {
          expect(++waiting).toBeLessThan(90);
          tick();
          sample();
        }
        // U moves the original U2 into U8. The mirrored U′ brings U0 into U6.
        const contact = preparedSticker(model, 'index', next, 3, false);
        expect(minimum).toBeGreaterThan(.14);
        expect(depth).toBeLessThan(.1);
        expect(jump).toBeLessThan(.25);
        expect(contact?.center.toArray()).toEqual([side === 'R' ? 64 : -64, 96, 64]);
        expect(contact?.hovering).toBe(false);
        expect(measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube)).contacts.map(c => c.stickerId)).toContain(sticker);
        rig.stageFollowing(next);
        expect(cube.twister.twist(new TwistAction(front), false, false, 60)).toBe(true);
        tick();
        expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand: side, finger: 'index', style: 'topPush' });
        while (cube.busy) tick();
      } finally { rig.dispose(); cube.dispose(); }
    });

  it('keeps the unloaded front index off its old brace while the opposite wrist prepares U', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      // Grip after the first seven moves of COLL 3786, variant 3993.
      rig.setGrips(gripQuat('up'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const model = frame.models.L, { root, mid, tip } = model.fingers.index;
      const joints = [root, mid, tip], home = joints.map(j => j.quaternion.clone());
      const skin = new FingerSurfaceSampler(model);
      const turns = ["F'", 'R', 'U'].map(token => move(cube, token));
      const check = () => {
        expect(Math.max(...joints.map((j, i) => j.quaternion.angleTo(home[i])))).toBeGreaterThan(.14);
        expect(measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
      };
      for (const [i, turn] of turns.entries()) {
        let waiting = 0;
        while (rig.prepareTwist(turn.axis, turn.layers, turn.dir, 1, false, undefined, i === 1)) {
          expect(++waiting).toBeLessThan(150);
          tick();
          if (i) check();
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(["F'", 'R', 'U'][i]), false, false, 48)).toBe(true);
        while (cube.busy) {
          tick();
          if (i === 1) check();
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('clears the passing S corner with the unloaded U′ hook before preparing F′ on R′', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const { root, mid, tip } = frame.models.L.fingers.index;
      const joints = [root, mid, tip];
      const home = joints.map(j => j.quaternion.clone());
      const tokens = ["U'", 'S', "R'", "F'"];
      const turns = tokens.map(token => move(cube, token));
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          const previous = joints.map(j => j.quaternion.clone());
          tick();
          if (i === 1 || i === 2) {
            expect(Math.max(...joints.map((j, k) => j.quaternion.angleTo(home[k])))).toBeGreaterThan(.25);
            expect(Math.max(...joints.map((j, k) => j.quaternion.angleTo(previous[k])))).toBeLessThan(.27);
          }
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    { name: 'marked upper middle', tokens: ["U'", 'R', 'U', "R'", "F'", "U'", 'F', 'U'], marked: [5, 7], following: 6, digits: ['middle'] },
    { name: 'two slice drivers', tokens: ['M2', "U'", 'M'], marked: [], following: 1, digits: ['ring', 'middle'] },
    { name: 'single slice ring', tokens: ['R', 'U', 'M', 'U2', 'M2'], marked: [], following: 3, digits: ['ring'] },
  ] as const)('keeps the $name at the unloaded bend through the following flick', async ({ name, tokens, marked, following, digits }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const tracks = digits.map(name => {
        const { root, mid, tip } = frame.models.L.fingers[name];
        const joints = [root, mid, tip];
        return { joints, home: joints.map(j => j.quaternion.clone()) };
      });
      const skin = name === 'single slice ring' ? new FingerSurfaceSampler(frame.models.L) : undefined;
      const turns = tokens.map((token, i) => move(cube, token, marked.some(index => index === i) ? { finger: 'middle' } : undefined));
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1], true);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 48)).toBe(true);
        while (cube.busy) {
          tick();
          if (skin && i === following - 1 && frame.active) {
            const ring = new FingerObstacle(skin.sampleWithNail('ring'));
            expect(ring.intersections(skin.sampleWithNail('middle'))).toBe(0);
            expect(ring.intersections(skin.sampleWithNail('pinky'))).toBe(0);
          }
          if (i !== following || !frame.active) continue;
          for (const { joints, home } of tracks) {
            expect(Math.max(...joints.map((j, k) => j.quaternion.angleTo(home[k]))))
              .toBeGreaterThan(marked.length ? .1 : .055);
          }
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('prepares the returning upper relay middle on L without sending it to its idle pose', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      tick();
      const model = frame.models.R, { root, mid, tip } = model.fingers.middle;
      const joints = [root, mid, tip], home = joints.map(j => j.quaternion.clone());
      const skin = new FingerSurfaceSampler(model);
      const tokens = ['U2', "F'", "L'", "U'", 'L', 'U2', 'F'];
      const turns = tokens.map(token => move(cube, token));
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          if (i === 4 && frame.active)
            expect(Math.max(...joints.map((j, k) => j.quaternion.angleTo(home[k])))).toBeGreaterThan(.035);
          if ((i === 4 || i === 5) && frame.active)
            expect(new FingerObstacle(skin.sample('index')).intersections(skin.sample('middle'))).toBe(0);
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('skins the parked left index at its final joint angles across the U′ lock', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      for (let i = 0; i < 25; i++) tick();
      const model = frame.models.L, finger = model.fingers.index;
      const joints = [finger.root, finger.mid, finger.tip];
      const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
      const read = (i: number) => mesh.localToWorld(mesh.getVertexPosition(i, new THREE.Vector3()));
      const root = finger.root.getWorldPosition(new THREE.Vector3());
      const nearRoot = Array.from({ length: mesh.geometry.attributes.position.count }, (_, i) => ({ i, d: read(i).distanceToSquared(root) }))
        .sort((a, b) => a.d - b.d).slice(0, 36).map(v => v.i);
      let evaluated: THREE.Quaternion[] = [];
      const correct = model.poseCorrective!;
      model.poseCorrective = (...args) => {
        correct(...args);
        evaluated = joints.map(j => j.quaternion.clone());
      };
      const upper: FollowingTurn = { ...move(cube, "U'"), upperFrontRelay: 'unload' };
      const wrist: FollowingTurn = { ...move(cube, "R'"), upperFrontRelay: 'hold' };
      prepare(rig, upper);
      rig.stageFollowing(upper, wrist);
      cube.twister.twist(new TwistAction("U'"), false, false, 42);
      let previous = nearRoot.map(read);
      while (cube.busy) {
        tick();
        const displayed = nearRoot.map(read);
        if (!cube.busy) {
          expect(frame.releasedFingers?.some(f => f.hand === 'L' && f.finger === 'index')).toBe(true);
          expect(Math.max(...displayed.map((v,i) => v.distanceTo(previous[i])))).toBeLessThan(.25);
        }
        previous = displayed;
      }
      prepare(rig, wrist);
      rig.stageFollowing(wrist, move(cube, 'F'));
      cube.twister.twist(new TwistAction("R'"), false, false, 42);
      while (cube.busy) {
        tick();
        expect(Math.max(...joints.map((j,i) => j.quaternion.angleTo(evaluated[i])))).toBeLessThan(1e-5);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['R', 'U', 'L', 'F'], ['L', "U'", "R'", "F'"]] as const)(
    'takes the parked %s index from %s across the opposite regrip and %s directly to %s', async (side, upper, wrist, front) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        const other = side === 'R' ? 'L' : 'R';
        const entry = simulateGrips([{ grip: 'down', side: other }], 3);
        rig.setGrips(entry.R, entry.L, entry.wristAngles);
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        const tick = () => { tweener.update(1); rig.tick(16); };
        tick();
        const index = () => frame.releasedFingers?.find(r => r.hand === side && r.finger === 'index');
        const top = move(cube, upper);
        top.landingGrips = [{ side: other, grip: 'home' }];
        prepare(rig, top);
        rig.stageFollowing(top, undefined, true);
        expect(cube.twister.twist(new TwistAction(upper), false, false, 60)).toBe(true);
        while (cube.busy) tick();
        expect(index()?.phase).toBe('held');
        rig.regrip('home', other);
        while (rig.isRegripping) { tick(); expect(index()?.phase).toBe('held'); }
        const carrier = move(cube, wrist), next = { ...move(cube, front), step: 4 };
        prepare(rig, carrier);
        rig.stageFollowing(carrier, next);
        expect(cube.twister.twist(new TwistAction(wrist), false, false, 60)).toBe(true);
        const model = frame.models[side], skin = new FingerSurfaceSampler(model), slabs = new TurningSlabs();
        const identity = new THREE.Matrix4();
        let movingFrames = 0;
        while (cube.busy) {
          tick();
          if (frame.active) {
            slabs.set({ ...carrier, angle: frame.active.angle }, 3);
            const points = [...skin.samplePoints('index'), ...nailPoints(model, 'index', identity)];
            expect(Math.max(...points.map(p => slabs.cubeletDepth(p.point)))).toBeLessThan(.1);
          }
          expect(index()?.phase).not.toBe('releasing');
          const reach = frame.nextFinger;
          if (reach?.hand === side && reach.progress > 0 && reach.progress < 1) movingFrames++;
        }
        expect(movingFrames).toBeGreaterThan(2);
        const contact = preparedSticker(frame.models[side], 'index', next, 3, false);
        expect(contact?.hovering).toBe(false);
        expect(contact?.center.toArray()).toEqual([side === 'R' ? 64 : -64, 96, 64]);
        const support = frame.models[other], supportSkin = new FingerSurfaceSampler(support);
        prepare(rig, next);
        rig.stageFollowing(next);
        expect(cube.twister.twist(new TwistAction(front), false, false, 90)).toBe(true);
        while (cube.busy) {
          tick();
          if (!frame.active) continue;
          slabs.set({ ...next, angle: frame.active.angle }, 3);
          const points = [...supportSkin.samplePoints('index'), ...nailPoints(support, 'index', identity)];
          expect(Math.max(...points.map(p => slabs.cubeletDepth(p.point))), 'down-grip support index').toBeLessThan(.1);
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([['R', 'U', 'R', 'F'], ['L', "U'", "L'", "F'"]] as const)(
    'prepares the retained %s index during its own written regrip (%s %s ↓%s)', async (side, upper, wristToken, frontToken) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        const index = () => frame.releasedFingers?.find(r => r.hand === side && r.finger === 'index');
        for (let i = 0; i < 28; i++) tick();
        const wrist = move(cube, wristToken);
        for (const token of [upper, wristToken]) {
          const turn = move(cube, token);
          prepare(rig, turn);
          rig.stageFollowing(turn, token === upper ? wrist : undefined, token === wristToken);
          expect(cube.twister.twist(new TwistAction(token), false, false, 32)).toBe(true);
          while (cube.busy) tick();
        }
        expect(index()?.phase).toMatch(/^(held|clearance)$/);
        const front = move(cube, frontToken);
        rig.regrip('down', side);
        rig.prepareRegripLanding(front.axis, front.layers, front.dir, front.quarters);
        let simultaneous = 0;
        while (rig.isRegripping) {
          tick();
          if (index()?.phase === 'releasing' && rig.isRegripping) simultaneous++;
        }
        expect(simultaneous).toBeGreaterThan(2);
        expect(rig.prepareTwist(front.axis, front.layers, front.dir, front.quarters)).toBe(false);
        expect(preparedSticker(frame.models[side], 'index', front, 3, false)?.hovering).toBe(false);
      } finally { rig.dispose(); cube.dispose(); }
    });

  it('keeps the unloaded index across the opposite hand’s final explicit grip', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      const index = () => frame.releasedFingers?.find(r => r.hand === 'R' && r.finger === 'index');
      for (let i = 0; i < 28; i++) tick();
      const upper = move(cube, 'U'), wrist = move(cube, 'R');
      prepare(rig, upper);
      rig.stageFollowing(upper, wrist);
      cube.twister.twist(new TwistAction('U'), false, false, 32);
      while (cube.busy) tick();
      prepare(rig, wrist);
      rig.stageFollowing(wrist, undefined, true);
      cube.twister.twist(new TwistAction('R'), false, false, 32);
      while (cube.busy) tick();
      rig.regrip('down', 'L');
      for (let i = 0; i < 40; i++) tick();
      expect(index()?.phase).toMatch(/^(held|clearance)$/);
      rig.regrip('home', 'L');
      rig.finishAfterLastGrip();
      while (rig.isRegripping) {
        tick();
        if (rig.isRegripping) expect(index()?.phase).toMatch(/^(held|clearance)$/);
      }
      for (let i = 0; i < 20; i++) tick();
      expect(index()?.phase).toMatch(/^(held|clearance)$/);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('braces B on U5 with the left hand down and the right hand up', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.setGrips(gripQuat('up'), gripQuat('down'));
      rig.tick(0);
      const thumb = new FingerSurfaceSampler(frame.models.R), ring = new FingerSurfaceSampler(frame.models.L);
      const slabs = new TurningSlabs(), turn = move(cube, 'B');
      prepare(rig, turn);
      rig.stageFollowing(turn);
      expect(cube.twister.twist(new TwistAction('B'), false, false, 42)).toBe(true);
      while (cube.busy) {
        tweener.update(.96);
        rig.tick(16, false, false);
        const contact = measureIndexContact(thumb.samplePoints('thumb'), readDiagnosticPieces(cube));
        expect(contact.contacts.map(c => c.currentSlot)).toContain('U5');
        slabs.set({ ...turn, angle: z[0].angle }, 3);
        expect(Math.max(...ring.samplePoints('ring').map(v => slabs.cubeletDepth(v.point)))).toBeLessThan(.1);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('keeps the released right ring clear of Uw′ in the downward half grip', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const entry = simulateGrips([{ side: 'R', grip: 'halfDown' }], 3);
      rig.setGrips(entry.R, entry.L, entry.wristAngles);
      for (let i = 0; i < 20; i++) rig.tick(16, false, false);
      const model = frame.models.R, skin = new FingerSurfaceSampler(model);
      const slabs = new TurningSlabs(), identity = new THREE.Matrix4();
      const turns = ["D2'", "U'", "Uw'"].map((token, i) => ({ ...move(cube, token), step: i + 1, token }));
      for (const [i, turn] of turns.entries()) {
        for (let n = 0; rig.isRegripping || rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); n++) {
          expect(n).toBeLessThan(180);
          rig.tick(16, false, false);
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(turn.token), false, false, 42)).toBe(true);
        while (cube.busy) {
          tweener.update(.96);
          rig.tick(16, false, false);
          if (i !== 2) continue;
          slabs.set({ ...turn, angle: y[turn.layers[0]].angle }, 3);
          const surface = skin.samplePoints('ring').concat(nailPoints(model, 'ring', identity, true));
          expect(Math.max(...surface.map(v => slabs.cubeletDepth(v.point)))).toBeLessThan(.1);
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('uses the ring and middle for both M2 turns around an intervening D', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const turns = ['M2', 'D', 'M2'].map((token, index) => ({ ...move(cube, token), token, step: index + 1 }));
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(turn.token), false, false, 42)).toBe(true);
        let sawDriver = false;
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 60, false, false);
          if (!frame.active?.gesture) continue;
          expect(frame.active.gesture).toMatchObject(i === 1 ? { hand: 'L', finger: 'ring' }
            : { hand: 'L', finger: 'ring', finger2: 'middle' });
          sawDriver = true;
        }
        expect(sawDriver).toBe(true);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  const pushPairs = [
    ['U', "D'", 'R', 'L', 'L7'], ["U'", 'D', 'L', 'R', 'R7'],
    ['U', 'D', 'R', 'R', 'R7'], ["U'", "D'", 'L', 'L', 'L7'],
    ['U2', "D'", 'R', 'L', 'L7'], ["U2'", 'D', 'L', 'R', 'R7'],
  ] as const;
  const pushCases = pushPairs.flatMap(([first, next, source, receiver, sticker]) =>
    cadences.map(cadence => ({ first, next, source, receiver, sticker, ...cadence })));
  it.each(pushCases.filter(row => row.source !== row.receiver))('seats and turns $first and $next simultaneously at $label', async ({ first, next, source, receiver, sticker, intervals }) => {
    const cube = new Cube(3), reference = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const dt = (i: number) => intervals[i % intervals.length];
      for (let i = 0; i < 32; i++) rig.tick(16);
      const dir = source === 'R' ? 1 : -1;
      const quarters = first.includes('2') ? 2 : 1;
      const skin = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
      const points = (side: 'L' | 'R', digit: typeof FINGER_NAMES[number]) =>
        skin[side].samplePoints(digit).concat(nailPoints(frame.models[side], digit, new THREE.Matrix4(), true));
      let maxSlip = 0;
      const upperHull = new TurningSlabs(), lowerHull = new TurningSlabs();
      function checkClearance() {
        const [bottom,,top] = cube.table.groups.y;
        upperHull.set({ axis: 'y', layers: [2], angle: top.angle }, 3);
        lowerHull.set({ axis: 'y', layers: [0], angle: bottom.angle }, 3);
        const geometry = readDiagnosticPieces(cube);
        for (const side of ['L', 'R'] as const) {
          for (const digit of FINGER_NAMES) {
            const surface = points(side, digit);
            const depth = measureIndexContact(surface, geometry).penetration.depthU;
            if (depth > 0) {
              // The solid boxes include empty space at the bevels. Check the visible cubie as well.
              for (const { point } of surface) {
                const hull = point.y < 0 ? lowerHull : upperHull;
                expect(hull.cubeletDepth(point), side + digit).toBeLessThanOrEqual(1e-5);
              }
            }
            expect(depth, side + digit).toBeLessThan(.5);
          }
          const ring = new FingerObstacle(skin[side].sampleWithNail('ring'));
          for (const other of ['middle', 'pinky'] as const) expect(ring.intersections(skin[side].sampleWithNail(other)), side + other).toBe(0);
          const index = new FingerObstacle(skin[side].sampleWithNail('index'));
          expect(index.intersections(skin[side].sampleWithNail('middle')), side + ' index/middle').toBe(0);
        }
        const driver = new FingerObstacle(skin[receiver].sampleWithNail('ring'));
        expect(driver.intersections(skin[source].sampleWithNail('index'))).toBe(0);
        expect(driver.intersections(skin[source].sampleWithNail('middle'))).toBe(0);
      }
      let ready = rig.prepareOppositePush(dir, quarters), i = 0;
      while (ready === 'wait' && i < 180) {
        expect(cube.busy).toBe(false);
        rig.tick(dt(i++));
        checkClearance();
        ready = rig.prepareOppositePush(dir, quarters);
      }
      const pieces = readDiagnosticPieces(cube);
      const ids = (surface: ReturnType<typeof nailPoints>) => measureIndexContact(surface, pieces).contacts.map(v => v.stickerId);
      expect(ids(nailPoints(frame.models[receiver], 'ring', new THREE.Matrix4(), true))).toContain(sticker);
      expect(ids(skin[source].samplePoints('index'))).toContain(source === 'R' ? 'B0' : 'B2');
      expect(ready).toBe('ready');
      const thumbs = (['L','R'] as const).map(side => {
        const surface = skin[side].samplePoints('thumb');
        const hit = measureIndexContact(surface, pieces).contacts.find(h => h.stickerId === (side === 'L' ? 'F3' : 'F5'))!;
        const witness = surface.find(p => p.vertex === hit.witnessVertex)!;
        return { side, vertex: witness.vertex, point: witness.point.clone(), wrist: frame.models[side].group.matrixWorld.clone() };
      });
      const start = performance.now();
      for (const token of [first, next]) {
        reference.twister.twist(new TwistAction(token), true, true);
        expect(cube.twister.twist(new TwistAction(token), false, false, token === next ? 48 / quarters : 48, quarters === 2 ? 'linear' : undefined, start)).toBe(true);
      }
      let moving = 0, recovery = 0, relayFrames = 0;
      let loadedDuringRingReturn = false, lastRingDecay = 1;

      for (let j = 0; j < 400 && (cube.busy || recovery < 600); j++) {
        tweener.update(dt(j) * .06);
        rig.tick(dt(j));
        const [bottom,,top] = cube.table.groups.y;
        if (quarters === 2 && Math.abs(top.angle) >= Math.PI / 2 - 1e-8 && bottom.angle === 0) {
          relayFrames++;
          expect(frame.active?.gesture).toMatchObject({ hand: source, finger2: 'middle' });
          const ringDecay = frame.hands[receiver].decay;
          expect(ringDecay).toBeLessThanOrEqual(lastRingDecay);
          lastRingDecay = ringDecay;
          if (ringDecay > 0 && Math.abs(top.angle) < 2 * Math.PI / 3) {
            const hits = measureIndexContact(skin[source].samplePoints('middle'), readDiagnosticPieces(cube)).contacts;
            loadedDuringRingReturn ||= hits.some(hit => hit.stickerId === (source === 'R' ? 'L0' : 'R2'));
          }
        } else expect(bottom.angle).toBeCloseTo(top.angle, 8);
        if (cube.busy) {
          moving++;
          expect(frame.active?.gesture).toMatchObject({ hand: source, finger: 'index' });
        } else recovery += dt(j);
        for (const t of thumbs) {
          const pt = skin[t.side].samplePoints('thumb').find(p => p.vertex === t.vertex)!;
          maxSlip = Math.max(maxSlip, pt.point.distanceTo(t.point));
          expect(maxSlip).toBeLessThan(.0001);
          expect(frame.models[t.side].group.matrixWorld.elements).toEqual(t.wrist.elements);
        }
        checkClearance();
      }
      expect(moving).toBeGreaterThan(12);
      if (quarters === 2) {
        expect(relayFrames).toBeGreaterThan(6);
        expect(loadedDuringRingReturn).toBe(true);
        expect(lastRingDecay).toBe(0);
        expect(frame.hands[receiver].decay).toBe(0);
      }
      expect(cube.serializePictureFacelets()).toEqual(reference.serializePictureFacelets());
      expect(rig.finishingPlayback).toBe(false);
    } finally { rig.dispose(); cube.dispose(); reference.dispose(); }
  });
  const frontCases = ([['U', "F'", 'R', 'L', 'U8'], ["U'", 'F', 'L', 'R', 'U6']] as const)
    .flatMap(([first, next, source, receiver, sticker]) =>
      cadences.map(cadence => ({ first, next, source, receiver, sticker, ...cadence })));
  it.each([...pushCases, ...frontCases])('carries the prepared contact from $first to $next through the upper release at $label',
    async ({ first, next, source, receiver, sticker, intervals }) => {
    const cube = new Cube(3), reference = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      for (let i = 0; i < 32; i++) rig.tick(16);
      const push = next.startsWith('D');
      const lesson = push ? formulaLesson(3, { L: 'home', R: 'home' }, { kind: 'move', action: new TwistAction(next), push }) : undefined;
      if (push) expect(lesson).toBeDefined();
      const a = move(cube, first), b = { ...move(cube, next), push, entry: lesson?.entry };
      const finger = b.push ? 'ring' : 'index';
      const skin = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
      const surface = () => b.push ? nailPoints(frame.models[receiver], finger, new THREE.Matrix4(), true) : skin[receiver].samplePoints(finger);
      const onSticker = () => measureIndexContact(surface(), readDiagnosticPieces(cube)).contacts.some(hit => hit.stickerId === sticker);
      prepare(rig, a);
      rig.stageFollowing(a, b);
      expect(cube.twister.twist(new TwistAction(first), false, false, 60)).toBe(true);
      let frames = 0;
      const tick = () => {
        const dt = intervals[frames++ % intervals.length];
        tweener.update(dt * .06);
        rig.tick(dt);
        return dt;
      };
      // F3 and F5 stay on the fixed middle row through both turns. Track the
      // same pad vertex so a different nearby vertex cannot hide thumb slip.
      const thumbAnchors = new Map<'L' | 'R', { vertex: number; point: THREE.Vector3 }>();
      const checkThumbAnchors = () => {
        if (!b.push) return;
        for (const side of ['L', 'R'] as const) {
          const points = skin[side].samplePoints('thumb');
          const anchor = thumbAnchors.get(side);
          if (anchor) {
            const witness = points.find(p => p.vertex === anchor.vertex)!;
            expect(witness.point.distanceTo(anchor.point)).toBeLessThan(1e-4);
          } else {
            const sticker = side === 'L' ? 'F3' : 'F5';
            const hit = measureIndexContact(points, readDiagnosticPieces(cube)).contacts.find(c => c.stickerId === sticker);
            expect(hit).toBeDefined();
            const witness = points.find(p => p.vertex === hit!.witnessVertex)!;
            thumbAnchors.set(side, { vertex: witness.vertex, point: witness.point.clone() });
          }
        }
      };
      let seatedDuringUpper = false;
      let delay = 0;
      const ringRoot = frame.models[receiver].fingers.ring.root;
      const ringStart = ringRoot.quaternion.clone();
      let upperMs = 0;
      const index = frame.models[receiver].fingers.index;
      const joints = [index.root, index.mid, index.tip];
      let previousJoints: THREE.Quaternion[] | undefined;
      let lastReach = 0, stationaryMs = 0;
      for (let i = 0; cube.busy && i < 180; i++) {
        const dt = tick();
        checkThumbAnchors();
        if (!b.push) {
          if (frame.active && cube.busy) {
            const reach = frame.nextFinger?.progress ?? 0;
            expect(reach).toBeGreaterThanOrEqual(lastReach - 1e-6);
            const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active.angle));
            if (previousJoints) {
              const swing = Math.max(...joints.map((joint, j) => joint.quaternion.angleTo(previousJoints![j])));
              // At this one-second turn speed a rushed approach exceeded 650°/s,
              // then stood still for half a second in the middle of the sweep.
              expect(THREE.MathUtils.radToDeg(swing) / dt).toBeLessThan(.3);
              stationaryMs = degrees > 20 && degrees < 75 && swing < 1e-5 ? stationaryMs + dt : 0;
              expect(stationaryMs).toBeLessThan(100);
            }
            lastReach = reach;
            previousJoints = joints.map(joint => joint.quaternion.clone());
          }
          const contacts = measureIndexContact(surface(), readDiagnosticPieces(cube)).contacts;
          const touching = contacts.some(hit => hit.stickerId === sticker);
          if (seatedDuringUpper || touching) {
            expect(contacts.map(hit => hit.stickerId)).toEqual([sticker]);
            seatedDuringUpper = true;
          }
          continue;
        }
        upperMs += dt;
        if (i === 0) {
          expect(frame.nextFinger).toMatchObject({ hand: receiver, finger: 'ring', surface: 'nail' });
          expect(ringRoot.quaternion.angleTo(ringStart)).toBeGreaterThan(1e-5);
        }
        if (cube.busy && upperMs >= 120) expect(frame.nextFinger?.progress).toBeGreaterThanOrEqual(.999);
        if ((frame.nextFinger?.progress ?? 0) <= 0) continue;
        if (cube.busy && (seatedDuringUpper || frame.nextFinger!.progress >= .999)) {
          expect(onSticker()).toBe(true);
          seatedDuringUpper = true;
        }
        const ring = new FingerObstacle(skin[receiver].sampleWithNail('ring'));
        for (const digit of ['middle', 'pinky'] as const) expect(ring.intersections(skin[receiver].sampleWithNail(digit))).toBe(0);
      }
      expect(cube.busy).toBe(false);
      expect(seatedDuringUpper).toBe(true);
      while ((rig.prepareLessonEntry(b.entry) || rig.prepareTwist(b.axis, b.layers, b.dir, 1, b.push)) && delay < 600) delay += tick();
      expect(delay).toBe(0);
      if (!b.push) {
        const bounds = segmentBounds(frame.models[source], 'index', new THREE.Matrix4());
        expect(Math.max(...bounds.map(segment => segment.max[2]))).toBeLessThan(32);
      }
      expect(onSticker()).toBe(true);
      const supports = (['L', 'R'] as const).map(side => ({
        wrist: frame.models[side].group.matrixWorld.clone(),
        thumb: measureIndexContact(skin[side].samplePoints('thumb'), readDiagnosticPieces(cube)).nearest!,
      }));
      rig.stageFollowing(b);
      expect(cube.twister.twist(new TwistAction(next), false, false, 60)).toBe(true);
      for (let i = 0; cube.busy && i < 180; i++) {
        tick();
        checkThumbAnchors();
        if (i >= 18 || !frame.active) continue;
        expect(frame.active.gesture).toMatchObject({ hand: receiver, finger });
        // An unloaded digit may hold still or withdraw. Its occupied space
        // must leave the receiver free to drive the next sticker in either case.
        const driver = new FingerObstacle(skin[receiver].sampleWithNail(finger));
        const pieces = readDiagnosticPieces(cube);
        for (const digit of (first.includes('2') ? ['index', 'middle'] : ['index']) as ('index' | 'middle')[]) {
          expect(driver.intersections(skin[source].sampleWithNail(digit))).toBe(0);
          const points = skin[source].samplePoints(digit).concat(nailPoints(frame.models[source], digit, new THREE.Matrix4(), true));
          expect(measureIndexContact(points, pieces).penetration.depthU, first + ' ' + next + ' ' + digit + ' ' + i).toBeLessThan(.5);
        }
        if (i < 4) expect(onSticker()).toBe(true);
        if (b.push && i % 4 === 0) {
          for (const [j, side] of (['L', 'R'] as const).entries()) {
            const model = frame.models[side];
            model.group.matrixWorld.elements.forEach((value, k) => expect(value).toBeCloseTo(supports[j].wrist.elements[k], 5));
            const support = measureIndexContact(skin[side].samplePoints('thumb'), pieces);
            expect(support.nearest?.stickerId).toBe(side === 'L' ? 'F3' : 'F5');
            expect(support.nearest!.distanceToRectangleU).toBeCloseTo(supports[j].thumb.distanceToRectangleU, 5);
          }
        }
      }
      if (thumbAnchors.size) {
        let elapsed = 0;
        while (elapsed < 700) {
          elapsed += tick();
          checkThumbAnchors();
        }
        expect(rig.finishingPlayback).toBe(false);
      }
      expect(cube.busy).toBe(false);
      for (const token of [first, next]) reference.twister.twist(new TwistAction(token), true, false);
      expect(cube.serializePictureFacelets()).toEqual(reference.serializePictureFacelets());
      expect(frame.grips).toEqual({ L: 'home', R: 'home' });
    } finally { rig.dispose(); cube.dispose(); reference.dispose(); }
  });
  it.each([
    { order: 2, first: 'D2', next: 'U', hand: 'R', finger: 'index', sticker: 'B0', fullySeated: true },
    { order: 2, first: "U'", next: 'F', hand: 'R', finger: 'index', sticker: 'U2', fullySeated: false },
    { order: 3, first: 'U', next: "F'", hand: 'L', finger: 'index', sticker: 'U8', fullySeated: false },
    { order: 4, first: "D'", next: 'F', hand: 'R', finger: 'index', sticker: 'U15', fullySeated: true },
    { order: 3, first: 'D', next: 'U', hand: 'R', finger: 'middle', sticker: 'B0', fullySeated: false },
  ] as const)('$order-layer $first into $next uses the designated $hand $finger', async spec => {
    const cube = new Cube(spec.order), reference = new Cube(spec.order), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      for (let i = 0; i < 32; i++) rig.tick(16);
      const skin = new FingerSurfaceSampler(frame.models[spec.hand]);
      const first = move(cube, spec.first), next = move(cube, spec.next, spec.finger === 'middle' ? { finger: 'middle' } : undefined);
      const incomingTopSticker = spec.first === 'U' && spec.next === "F'" || spec.first === "U'" && spec.next === 'F';
      let max = 0, startContact = false, preparedContact = false;
      for (const [turn, token] of [[first, spec.first], [next, spec.next]] as const) {
        prepare(rig, turn);
        rig.stageFollowing(turn, turn === first ? next : undefined);
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        reference.twister.twist(new TwistAction(token), true, false);
        for (let i = 0; cube.busy && i < 600; i++) {
          tweener.update(.24);
          rig.tick(4);
          const progress = frame.nextFinger?.progress ?? 0;
          if (turn === first && progress > 0) {
            expect(frame.nextFinger).toMatchObject({ hand: spec.hand, finger: spec.finger, surface: 'pad' });
            max = Math.max(max, progress);
          }
          if (!frame.active?.gesture || i % 6 !== 0) continue;
          const model = frame.models[spec.hand];
          const points = skin.samplePoints(spec.finger);
          const shell = nailPoints(model, spec.finger, new THREE.Matrix4());
          for (const p of [...points, ...shell]) p.point.multiplyScalar(spec.order / 3);
          const pieces = readDiagnosticPieces(cube);
          const contact = measureIndexContact(points, pieces);
          if (turn === first && progress > 0) {
            expect(contact.penetration.depthU).toBeLessThan(.1);
            expect(measureIndexContact(shell, pieces).penetration.depthU).toBeLessThan(.1);
            if (incomingTopSticker && progress > .5) {
              // The other two U stickers also pass this slot before the target arrives.
              for (const hit of contact.contacts) expect(hit.stickerId).toBe(spec.sticker);
              preparedContact ||= contact.contacts.some(hit => hit.stickerId === spec.sticker);
            }
            if (progress > .98 && spec.fullySeated) {
              expect(contact.contacts.map(c => c.stickerId)).toContain(spec.sticker);
              preparedContact = true;
            }
            if (spec.finger === 'middle') {
              const moving = new FingerObstacle(skin.sample('middle'));
              for (const neighbor of ['index', 'ring'] as const)
                expect(moving.intersections(skin.sample(neighbor))).toBe(0);
            }
          } else if (turn === next && Math.abs(frame.active.angle) < .15) {
            startContact ||= contact.contacts.some(c => c.stickerId === spec.sticker);
          }
        }
        expect(cube.busy).toBe(false);
        expect(cube.serializePictureFacelets()).toEqual(reference.serializePictureFacelets());
      }
      expect(max).toBeGreaterThan(spec.fullySeated || incomingTopSticker ? .98 : .15);
      if (spec.fullySeated || incomingTopSticker) expect(preparedContact).toBe(true);
      expect(startContact).toBe(true);
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      rig.tick(0);
      expect(frame.nextFinger).toBeUndefined();
    } finally { rig.dispose(); cube.dispose(); reference.dispose(); }
  });
  it.each([
    ['D', 'Uw', 'R', 'index'],
    ['Bw', 'U', 'R', 'index'],
    ['Dw', 'Uw', 'R', 'index'],
    ['Uw', 'Rw', 'L', 'index'],
    ['L', 'Fw', 'L', 'middle'],
  ] as const)('prepares the free %s → %s contact during the first turn', async (from, to, side, finger) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      for (let i = 0; i < 25; i++) tick();
      const first = move(cube, from), next = move(cube, to);
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(from), false, false, 32)).toBe(true);
      let progress = 0;
      const skin = new FingerSurfaceSampler(frame.models[side]);
      while (cube.busy) {
        tick();
        if (!frame.active || !frame.nextFinger?.progress) continue;
        expect(frame.nextFinger).toMatchObject({ hand: side, finger, surface: 'pad' });
        progress = Math.max(progress, frame.nextFinger.progress);
        const prepared = new FingerObstacle(skin.sampleWithNail(finger));
        for (const other of FINGER_NAMES) {
          if (other !== finger) expect(prepared.intersections(skin.sampleWithNail(other))).toBe(0);
        }
      }
      expect(progress).toBeGreaterThan(.5);
      prepare(rig, next);
      rig.stageFollowing(next);
      expect(cube.twister.twist(new TwistAction(to), false, false, 32)).toBe(true);
      while (cube.busy) tick();
    } finally { rig.dispose(); cube.dispose(); }
  });
  it.each([
    ['Fw', "Uw'", 'R', 'thumb', true],
    ["D'", 'Bw', 'L', 'ring', false],
    ['D', 'Bw2', 'L', 'pinky', false],
    ['D', "Bw2'", 'R', 'pinky', false],
  ] as const)('prepares the next available digit during %s → %s', async (from, to, side, finger, brace) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      for (let i = 0; i < 24; i++) tick();
      const first = move(cube, from), next = { ...move(cube, to), step: 2 };
      const ringSkin = finger === 'ring' ? jointSkinContour(frame.models[side], finger, 'root') : undefined;
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(from), false, false, 32)).toBe(true);
      let peak = 0;
      while (cube.busy) {
        tick();
        const prep = rig.getNextFingerPreparation();
        if (!prep || prep.progress <= .001) continue;
        expect([prep.step, prep.hand, prep.finger, !!prep.wideBrace]).toEqual([2, side, finger, brace]);
        if (ringSkin) {
          frame.models[side].group.updateMatrixWorld(true);
          const skin = ringSkin();
          expect(skin.fold).toBeLessThan(42);
          expect(skin.stretch).toBeLessThan(1.13);
          expect(skin.minAreaRatio).toBeGreaterThan(.52);
        }
        peak = Math.max(peak, prep.progress);
      }
      expect(peak).toBeGreaterThan(.1);
      if (!brace) expect(peak).toBeLessThan(1);
      if (finger === 'pinky') {
        const joint = frame.models[side].fingers.pinky.root;
        const previous = joint.quaternion.clone();
        let lastArc = new THREE.Vector3();
        for (let ticks = 0; rig.isRegripping || rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters); ticks++) {
          expect(ticks).toBeLessThan(160);
          tick();
          const delta = previous.clone().invert().multiply(joint.quaternion);
          const arc = new THREE.Vector3(delta.x, delta.y, delta.z).normalize()
            .multiplyScalar(Math.sign(delta.w) * previous.angleTo(joint.quaternion));
          if (Math.min(arc.length(), lastArc.length()) > THREE.MathUtils.degToRad(2)) {
            expect(arc.dot(lastArc)).toBeGreaterThan(-.8 * arc.length() * lastArc.length());
          }
          previous.copy(joint.quaternion);
          lastArc = arc;
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });
  it.each([
    ["R'", 'S', 'R', 1, []], ['L', "S'", 'L', -1, []],
    ["R'", "S'", 'L', -1, ['U', 'R', "U'"]], ['L', 'S', 'R', 1, ["U'", "L'", 'U']],
  ] as const)('seats the slice index during %s before %s starts', async (wrist, slice, side, xSign, prefix) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(!prefix.length && side === 'R' ? 'up' : 'home'), gripQuat(!prefix.length && side === 'L' ? 'up' : 'home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { cube.twister.advancePausedAnimation(1); rig.tick(1000 / 60, false, false); };
      cube.twister.setAnimationPaused(true);
      tick();
      const first = move(cube, wrist), next = move(cube, slice);
      for (const [i, token] of prefix.entries()) {
        const turn = move(cube, token);
        prepare(rig, turn);
        rig.stageFollowing(turn, i + 1 < prefix.length ? move(cube, prefix[i + 1]) : first);
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        while (cube.busy) tick();
      }
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(wrist), false, false, 60)).toBe(true);
      let beforeSnap = 0, seatedDuringWrist = false;
      while (cube.busy) {
        tick();
        const prep = frame.nextFinger;
        if (frame.active && prep?.hand === side && prep.finger === 'index' && prep.surface === 'pad') {
          beforeSnap = prep.progress;
          if (prefix.length && prep.progress >= .98 && Math.abs(frame.active.angle) < Math.PI * .45) {
            const contact = preparedSticker(frame.models[side], 'index', next, 3, false);
            seatedDuringWrist ||= contact?.normal.y === 1 && contact.center.z === 0 && Math.sign(contact.center.x) === xSign;
          }
        }
      }
      expect(beforeSnap).toBeGreaterThan(.98);
      if (prefix.length) expect(seatedDuringWrist).toBe(true);
      const model = frame.models[side], index = model.fingers.index;
      const seat = preparedSticker(model, 'index', next, 3, false);
      expect(seat?.normal.toArray()).toEqual([0, 1, 0]);
      expect(Math.sign(seat!.center.x)).toBe(xSign);
      expect(seat!.center.z).toBe(0);
      const seated = [index.root, index.mid, index.tip].map(j => j.quaternion.clone());
      let waiting = 0;
      while (rig.prepareTwist(next.axis, next.layers, next.dir, 1)) {
        expect(++waiting).toBeLessThan(60);
        tick();
        [index.root, index.mid, index.tip].forEach((j, i) =>
          expect(j.quaternion.angleTo(seated[i])).toBeLessThan(.04));
      }
      if (prefix.length) expect(waiting).toBe(0);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['U', 'S', 'R', 'L'], ["U'", "S'", 'L', 'R']] as const)(
    'starts the prepared %s to %s slice press while the opposite nail withdraws',
    async (upper, slice, side, other) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        cube.twister.setAnimationPaused(true);
        const tick = () => { cube.twister.advancePausedAnimation(1); rig.tick(1000 / 60, false, false); };
        tick();
        const lesson = formulaLesson(3, { L: 'home', R: 'home' }, {
          kind: 'move', action: new TwistAction(upper), annotation: { contact: 'nail' },
        })!;
        const first = move(cube, upper, lesson.annotation), next = move(cube, slice);
        expect(rig.prepareLessonEntry(lesson.entry)).toBe(false);
        prepare(rig, first);
        rig.stageFollowing(first, next);
        expect(cube.twister.twist(new TwistAction(upper), false, false, 120)).toBe(true);
        const contour = jointSkinContour(frame.models[side], 'index', 'root');
        while (cube.busy) {
          tick();
          expect(contour().fold).toBeLessThan(55);
        }
        const receiver = preparedSticker(frame.models[side], 'index', next, 3, false);
        expect(receiver?.hovering).toBe(false);
        expect(receiver?.normal.y).toBe(1);
        expect(receiver?.center.z).toBe(0);
        expect(Math.sign(receiver!.center.x)).toBe(side === 'R' ? 1 : -1);
        expect(rig.prepareLessonEntry()).toBe(false);
        expect(rig.prepareTwist(next.axis, next.layers, next.dir)).toBe(false);
        rig.stageFollowing(next);
        expect(cube.twister.twist(new TwistAction(slice), false, false, 60)).toBe(true);
        const model = frame.models[other], skin = new FingerSurfaceSampler(model), identity = new THREE.Matrix4();
        while (cube.busy) {
          tick();
          const points = [...skin.samplePoints('index'), ...nailPoints(model, 'index', identity, true)];
          expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    ["S'", 'R', 'U', "R'", "U'", 'L'],
    ['S', "L'", 'D', 'L', 'U', 'R'],
    ['F', "L'", 'D', 'L', 'U', 'R'],
    ['F', "U'", 'D', 'L', 'U', 'R'],
  ] as const)('parks %s through %s and the following turn until the step before reuse',
    async (slice, wrist, other, reverseWrist, reuse, side) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        cube.twister.setAnimationPaused(true);
        const tick = () => { cube.twister.advancePausedAnimation(1); rig.tick(1000 / 60, false, false); };
        tick();
        const model = frame.models[side], index = model.fingers.index;
        const joints = [index.root, index.mid, index.tip];
        const skin = new FingerSurfaceSampler(model), identity = new THREE.Matrix4();
        const tip = () => index.tip.localToWorld(index.tipOffset!.clone());
        const tokens = [slice, wrist, other, reverseWrist, reuse];
        const turns = tokens.map((token, i) => ({ ...move(cube, token), step: i + 1 }));
        const rootSkin = slice === 'F' ? jointSkinContour(model, 'index', 'root') : undefined;
        const parked = new THREE.Vector3();
        const immediateFrontHandoff = slice === 'F' && wrist === "U'";
        let heldSkin: THREE.Vector3[] | undefined;
        let readying = false;
        for (const [i, turn] of turns.entries()) {
          const waiting = () => rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters);
          if (i === 1) {
            expect(waiting()).toBe(false);
          } else {
            for (let j = 0; waiting(); j++) { expect(j).toBeLessThan(90); tick(); }
          }
          rig.stageFollowing(turn, turns[i + 1]);
          expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
          while (cube.busy) {
            tick();
            if (i === 1 || i === 2) {
              expect(tip().distanceTo(parked)).toBeLessThan(2);
              expect(frame.releasedFingers).toContainEqual(expect.objectContaining({ hand: side, finger: 'index', phase: 'held' }));
              const points = [...skin.samplePoints('index'), ...nailPoints(model, 'index', identity, true)];
              expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
              if (immediateFrontHandoff && i === 1) {
                const toHand = model.group.matrixWorld.clone().invert();
                const surface = points.map(p => p.point.clone().applyMatrix4(toHand));
                if (heldSkin) expect(Math.max(...surface.map((p, j) => p.distanceTo(heldSkin![j])))).toBeLessThan(.03);
                heldSkin = surface;
              }
            }
            if (i === 3 && frame.active) readying ||= frame.releasedFingers?.some(
              rest => rest.hand === side && rest.finger === 'index' && rest.phase === 'releasing' && rest.forStep === 5) ?? false;
          }
          if (i === 0) {
            parked.copy(tip());
            const held = joints.map(j => j.quaternion.clone());
            // A pause on the committed slice must keep the same pose as playback.
            const pausedFrames = !immediateFrontHandoff && (side === 'L' || rootSkin) ? 30 : 0;
            for (let j = 0; j < pausedFrames; j++) {
              tick();
              if (rootSkin) {
                const contour = rootSkin();
                expect(contour.fold, 'unloaded F index MCP crease').toBeLessThan(14);
                expect(contour.stretch, 'unloaded F index MCP stretch').toBeLessThan(1.33);
              }
              joints.forEach((joint, n) => expect(joint.quaternion.angleTo(held[n])).toBeLessThan(.01));
            }
          }
        }
        expect(readying).toBe(true);
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    ["S'", 'U', 'R', "U'", 'L'], ['S', "U'", "L'", 'U', 'R'],
  ] as const)('keeps the unloaded index low through %s → %s and clears it on reuse', async (slice, upper, wrist, reuse, side) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      cube.twister.setAnimationPaused(true);
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const model = frame.models[side], index = model.fingers.index, skin = new FingerSurfaceSampler(model);
      const origin = new THREE.Matrix4();
      let step = 0, parked: THREE.Vector3 | undefined, previous: THREE.Vector3 | undefined;
      let unload: THREE.Vector3 | undefined;
      const tick = () => {
        cube.twister.advancePausedAnimation(1);
        rig.tick(1000 / 60, false, false);
        const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active?.angle ?? 0));
        if (!step && (frame.active ? degrees < SLICE_PRESS_END_DEGREES : !previous)) return;
        const tip = index.tip.localToWorld(index.tipOffset!.clone());
        if (step < 2) {
          unload ??= tip.clone();
          expect(tip.y - unload.y, 'extra lift after unloading').toBeLessThan(.5);
          expect(tip.distanceTo(unload), 'drift from the end of the stroke').toBeLessThan(7);
          if (!step) parked = tip.clone();
          else expect(tip.distanceTo(parked!), 'motion during the opposite flick').toBeLessThan(.05);
        }
        if (previous) expect(tip.distanceTo(previous)).toBeLessThan(28);
        previous = tip;
        const samples = skin.samplePoints('index').concat(nailPoints(model, 'index', origin, true));
        expect(measureIndexContact(samples, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThanOrEqual(.1);
        const surface = skin.sampleWithNail('index');
        for (const neighbor of ['middle', 'thumb'] as const)
          expect(new FingerObstacle(skin.sampleWithNail(neighbor)).intersections(surface)).toBe(0);
      };
      const tokens = [slice, upper, wrist, reuse];
      for (const [i, token] of tokens.slice(0, -1).entries()) {
        step = i;
        const turn = move(cube, token);
        for (let wait = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, 1); wait++) {
          expect(wait).toBeLessThan(80);
          tick();
        }
        rig.stageFollowing(turn, move(cube, tokens[i + 1]));
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        while (cube.busy) tick();
      }
      expect(parked).toBeDefined();
      expect(frame.releasedFingers?.some(rest => rest.hand === side && rest.finger === 'index')).toBeFalsy();
      prepare(rig, move(cube, reuse));
      expect(cube.twister.twist(new TwistAction(reuse), false, false, 60)).toBe(true);
      while (cube.busy) { cube.twister.advancePausedAnimation(1); rig.tick(1000 / 60, false, false); }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['R', "U'", "R'", "S'", 'R', undefined], ["L'", 'U', 'L', 'S', 'L', undefined],
    ["R'", 'F', 'R', 'S', 'L', undefined], ['L', "F'", "L'", "S'", 'R', undefined],
    ['R', "U'", "R'", "S'", 'R', 'U'], ["L'", 'U', 'L', 'S', 'L', "U'"],
  ] as const)('keeps nail contact through %s %s %s → marked %s (%s index), preceding hook %s', async (first, flick, wrist, slice, hand, priorHook?: string) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      cube.twister.setAnimationPaused(true);
      const tick = () => { cube.twister.advancePausedAnimation(1); rig.tick(1000 / 60, false, false); };
      const next = move(cube, slice, { contact: 'nail' });
      const idle = hand === 'R' ? 'L' : 'R';
      const tokens = priorHook ? [priorHook, first, flick, wrist] : [first, flick, wrist];
      let parked: THREE.Quaternion[] | undefined;
      let earlyApproach = false;
      const indexPose = () => {
        const { root, mid, tip } = frame.models[hand].fingers.index;
        return [root, mid, tip].map(joint => joint.quaternion);
      };
      for (const [i, token] of tokens.entries()) {
        const current = move(cube, token);
        prepare(rig, current);
        rig.stageFollowing(current, i + 1 < tokens.length ? move(cube, tokens[i + 1]) : next);
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        while (cube.busy) {
          tick();
          if (parked && token !== wrist) {
            expect(indexPose().every((q, j) => q.angleTo(parked![j]) < .001)).toBe(true);
          }
          if (parked && token === wrist && frame.active && Math.abs(frame.active.angle) < Math.PI / 4
            && frame.nextFinger?.hand === hand && frame.nextFinger.progress > .05) earlyApproach = true;
        }
        if (token === priorHook) parked = indexPose().map(q => q.clone());
        if (token === flick) expect(frame.releasedFingers?.some(f => f.hand === idle && f.finger === 'index')).toBe(true);
      }
      if (priorHook) expect(earlyApproach).toBe(true);
      const index = frame.models[hand];
      const nail = () => measureIndexContact(nailPoints(index, 'index', rig.matrixWorld.clone().invert(), true), readDiagnosticPieces(cube));
      const sticker = nail().contacts.find(c => c.currentSlot === hand + '1')?.stickerId;
      expect(sticker).toBeDefined();
      expect(rig.prepareTwist(next.axis, next.layers, next.dir, 1, false, undefined, false, next.annotation)).toBe(false);
      rig.stageFollowing(next);
      expect(cube.twister.twist(new TwistAction(slice), false, false, 60)).toBe(true);
      tick();
      expect(nail().contacts.map(c => c.stickerId)).toContain(sticker);
      while (cube.busy) tick();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['R', 'S', 'L', 'L1'],
    ["L'", "S'", 'R', 'R1'],
  ] as const)('starts the marked %s → %s nail approach on the first wrist frame', async (wrist, slice, receiver, sticker) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(receiver === 'L' ? 'down' : 'home'), gripQuat(receiver === 'R' ? 'down' : 'home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      for (let i = 0; i < 24; i++) rig.tick(1000 / 60, false, false);
      const model = frame.models[receiver], index = model.fingers.index;
      const skin = new FingerSurfaceSampler(model), identity = new THREE.Matrix4();
      const first = move(cube, wrist), next = move(cube, slice, { contact: 'nail' });
      prepare(rig, first);
      rig.stageFollowing(first, { ...next, step: 4 });
      cube.twister.setAnimationPaused(true);
      const action = new TwistAction(wrist), turns = cube.table.convert(action);
      const start = index.root.quaternion.clone();
      expect(cube.twister.twist(action, false, false, 60)).toBe(true);
      let activeFrames = 0, previousProgress = 0;
      while (cube.busy) {
        for (const turn of turns) turn.group.advancePausedAnimation(1);
        rig.tick(1000 / 60, false, false);
        if (!frame.active) continue;
        const prep = frame.nextFinger;
        expect(prep).toMatchObject({ hand: receiver, finger: 'index', surface: 'nail', step: 4 });
        if (++activeFrames === 1) {
          expect(prep!.progress).toBeGreaterThan(0);
          expect(start.angleTo(index.root.quaternion)).toBeGreaterThan(1e-6);
        }
        expect(prep!.progress).toBeGreaterThanOrEqual(previousProgress - 1e-6);
        previousProgress = prep!.progress;
        const pieces = readDiagnosticPieces(cube);
        const nail = measureIndexContact(nailPoints(model, 'index', identity, true), pieces);
        expect(nail.penetration.depthU).toBeLessThan(.1);
        expect(measureIndexContact(skin.samplePoints('index'), pieces).penetration.depthU).toBeLessThan(.1);
        expect(measureIndexContact(skin.samplePoints('ring'), pieces).contacts.length).toBeGreaterThan(0);
        const preparedIndex = new FingerObstacle(skin.sampleWithNail('index'));
        for (const neighbor of ['thumb', 'middle'] as const) {
          expect(preparedIndex.intersections(skin.sampleWithNail(neighbor))).toBe(0);
        }
        if (prep!.progress >= .99) expect(nail.contacts.map(c => c.stickerId)).toContain(sticker);
      }
      expect(activeFrames).toBeGreaterThan(0);
      expect(previousProgress).toBe(1);
      expect(rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters, false, undefined, false, next.annotation)).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it("starts the left-thumb approach during R′ before the marked F′ without recoiling", async () => {
    const from = "R'", to = "F'", name = 'thumb';
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
      for (let i = 0; i < 24; i++) tick();
      cube.twister.setAnimationPaused(true);
      const action = new TwistAction(from);
      const groups = cube.table.convert(action);
      const first = move(cube, from);
      prepare(rig, first);
      rig.stageFollowing(first, { ...move(cube, to, { contact: 'nail' }), step: 2 });
      const digit = frame.models.L.fingers[name];
      const joints = [digit.root, digit.mid, digit.tip];
      const initial = joints.map(j => j.quaternion.clone());
      const previous = initial.map(q => q.clone());
      let peak = 0;
      let staged = false;
      const arcs = joints.map(() => new THREE.Vector3());
      expect(cube.twister.twist(action, false, false, 24)).toBe(true);
      while (cube.busy) {
        for (const { group } of groups) group.advancePausedAnimation(1);
        rig.tick(1000 / 60, false, false);
        staged ||= frame.nextFinger?.hand === 'L' && frame.nextFinger.finger === name && frame.nextFinger.progress > .05;
        joints.forEach((joint, i) => {
          const delta = previous[i].clone().invert().multiply(joint.quaternion);
          const arc = new THREE.Vector3(delta.x, delta.y, delta.z).normalize()
            .multiplyScalar(Math.sign(delta.w) * previous[i].angleTo(joint.quaternion));
          if (Math.min(arc.length(), arcs[i].length()) > THREE.MathUtils.degToRad(2)) {
            expect(arc.dot(arcs[i])).toBeGreaterThan(-.8 * arc.length() * arcs[i].length());
          }
          arcs[i].copy(arc);
          previous[i].copy(joint.quaternion);
          peak = Math.max(peak, initial[i].angleTo(joint.quaternion));
        });
      }
      expect(staged).toBe(true);
      expect(peak).toBeGreaterThan(THREE.MathUtils.degToRad(1));
    } finally { rig.dispose(); cube.dispose(); }
  });
  it.each([['U2', "Fw'", 'L'], ["U2'", 'Fw', 'R']] as const)(
    'keeps the preparing index knuckle rounded through %s → %s (%s)', async (from, to, side) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.setLibraryRelay(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        for (let i = 0; i < 25; i++) tick();
        const model = frame.models[side], contour = jointSkinContour(model, 'index', 'root');
        const first = move(cube, from), next = move(cube, to);
        prepare(rig, first);
        rig.stageFollowing(first, next);
        expect(cube.twister.twist(new TwistAction(from), false, false, 36)).toBe(true);
        let samples = 0, progress = 0;
        while (cube.busy) {
          tick();
          const prep = frame.nextFinger;
          if (prep?.hand !== side || prep.finger !== 'index' || !prep.progress) continue;
          samples++;
          progress = Math.max(progress, prep.progress);
          model.group.updateMatrixWorld(true);
          const skin = contour();
          expect(skin.fold).toBeLessThan(16);
          expect(skin.stretch).toBeLessThan(1.85);
          expect(skin.minAreaRatio).toBeGreaterThan(.52);
        }
        expect(samples).toBeGreaterThan(25);
        expect(progress).toBeCloseTo(1);
        prepare(rig, next);
        const sticker = preparedSticker(model, 'index', next, 3, false);
        expect(sticker?.hovering).toBe(false);
        expect(sticker?.center.toArray()).toEqual([side === 'L' ? -64 : 64, 96, 64]);
      } finally { rig.dispose(); cube.dispose(); }
    });
  it.each([["U2", "Fw'", 'R'], ["U2'", "Fw", 'L']] as const)(
    'uses the same hand for %s followed by the marked %s', async (upper, front, hand) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat('home'), gripQuat('home'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        rig.tick(0);
        cube.twister.setAnimationPaused(true);
        const first = move(cube, upper), next = move(cube, front, { contact: 'nail' });
        for (const [token, step] of [[upper, first], [front, next]] as const) {
          prepare(rig, step);
          rig.stageFollowing(step, step === first ? next : undefined);
          const action = new TwistAction(token);
          const groups = cube.table.convert(action);
          expect(cube.twister.twist(action, false, false, 24)).toBe(true);
          let seen = false;
          for (let n = 0; n < 60 && cube.busy; n++) {
            for (const { group } of groups) group.advancePausedAnimation(1);
            rig.tick(1000 / 60, false, false);
            if (!frame.active) continue;
            seen = true;
            expect(frame.active.gesture).toMatchObject({ kind: 'flick', hand, finger: 'index' });
            if (step === next) expect(frame.active.gesture).toMatchObject({ style: 'frontIndexNail' });
          }
          expect(seen).toBe(true);
          expect(cube.busy).toBe(false);
        }
      } finally { rig.dispose(); cube.dispose(); }
    });
  it('holds the down-grip support through U′ and seats the fixed thumb before OLL 13 f′ on replay', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const right = frame.models.R;
      const skin = new FingerSurfaceSampler(right);
      const thumb = right.fingers.thumb;
      const support = [right.group, thumb.root, thumb.mid, thumb.tip];
      const first = move(cube, "U'"), next = { ...move(cube, "f'"), step: 11 };
      for (let pass = 0; pass < 3; pass++) {
        cube.reset();
        cube.twister.setAnimationPaused(true);
        rig.setGrips(gripQuat('down'), gripQuat('home'), { R: 3 * Math.PI / 2, L: 0 });
        rig.tick(0, false, false);
        prepare(rig, first);
        rig.stageFollowing(first, next);
        expect(cube.twister.twist(new TwistAction("U'"), false, false, 60)).toBe(true);
        // With the right hand down, all support joints hold through U′.
        // The thumb can take the back layer once the upper layer has landed.
        const held = support.map(bone => bone.matrixWorld.clone());
        let supportFrames = 0;
        while (cube.busy) {
          cube.twister.advancePausedAnimation(1);
          rig.tick(1000 / 60, false, false);
          if (!frame.active) continue;
          support.forEach((bone, i) => expect(bone.matrixWorld.elements).toEqual(held[i].elements));
          supportFrames++;
        }
        expect(supportFrames).toBeGreaterThan(0);
        prepare(rig, next);
        expect(cube.twister.twist(new TwistAction("f'"), false, false, 60)).toBe(true);
        let braced = false;
        while (cube.busy) {
          cube.twister.advancePausedAnimation(1);
          rig.tick(1000 / 60, false, false);
          if (!frame.active || braced) continue;
          const fixed = readDiagnosticPieces(cube).filter(piece => piece.matrix.elements[14] < -32);
          const contact = measureIndexContact(skin.samplePoints('thumb'), fixed);
          expect(contact.contacts.length, 'thumb holds the fixed back layer').toBeGreaterThan(0);
          braced = true;
        }
        expect(braced).toBe(true);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ["S R' S'", 'R'], ["S' L' S", 'L'], ["U' R D2", 'L'],
  ] as const)('withdraws the required brace during the preceding wrist in %s', async (alg, side) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.setLibraryRelay(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      cube.twister.setAnimationPaused(true);
      rig.tick(0);
      const joints = (['L', 'R'] as const).flatMap(hand => FINGER_NAMES.flatMap(name => {
        const digit = frame.models[hand].fingers[name];
        return [digit.root, digit.mid, digit.tip].map(bone => ({ hand, name, bone, previous: bone.quaternion.clone() }));
      }));
      const model = frame.models[side], skin = new FingerSurfaceSampler(model), identity = new THREE.Matrix4();
      const tokens = alg.split(' '), turns = tokens.map((t, i) => ({ ...move(cube, t), step: i + 1 }));
      let movingBraceFrames = 0;
      const sample = (i: number) => {
        rig.tick(1000 / 60, false, false);
        let moved = false;
        const releasing = frame.releasedFingers?.some(r => r.hand === side && r.finger === 'index'
          && r.phase === 'releasing' && r.forStep === 3);
        for (const joint of joints) {
          const angle = THREE.MathUtils.radToDeg(joint.bone.quaternion.angleTo(joint.previous));
          if (i === 1 && releasing && joint.hand === side && joint.name === 'index' && angle > .05) moved = true;
          if ((i >= 1 && joint.hand === side && joint.name === 'index') || (i === 2 && !frame.active))
            expect(angle, `${joint.hand} ${joint.name} during ${tokens[i]}`).toBeLessThan(20);
          joint.previous.copy(joint.bone.quaternion);
        }
        if (moved) {
          movingBraceFrames++;
          const surface = skin.samplePoints('index').concat(nailPoints(model, 'index', identity, true));
          expect(measureIndexContact(surface, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
        }
      };
      for (const [i, turn] of turns.entries()) {
        for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); n++) {
          expect(n).toBeLessThan(180);
          sample(i);
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) { cube.twister.advancePausedAnimation(1); sample(i); }
      }
      for (let i = 0; i < 60; i++) sample(2);
      expect(movingBraceFrames).toBeGreaterThan(3);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ["R U R' F' R U R' U' R' F", 'R', 60],
    ["R U R' F' R U R' U' R' F", 'R', 120],
    ["U' L U L F'", 'L', 60],
  ] as const)('returns the retained index continuously through %s (%s, %i Hz)', async (alg, side, hz) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.setLibraryRelay(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => rig.tick(1000 / hz, false, false);
      tick();
      const model = frame.models[side], index = model.fingers.index;
      const joints = [index.meta!, index.root, index.mid, index.tip];
      const skin = new FingerSurfaceSampler(model);
      const tokens = alg.split(' '), turns = tokens.map(token => move(cube, token));
      cube.twister.setAnimationPaused(true);
      let movingFrames = 0, previous = joints.map(j => j.quaternion.clone());
      for (const [i, turn] of turns.slice(0, -1).entries()) {
        const sample = () => {
          tick();
          if (i === tokens.length - 2) {
            const change = Math.max(...joints.map((j, k) => j.quaternion.angleTo(previous[k])));
            if (change > .005) movingFrames++;
            expect(THREE.MathUtils.radToDeg(change), `wrist angle ${frame.active?.angle}`).toBeLessThan(18 * 60 / hz);
            const surface = skin.samplePoints('index').concat(nailPoints(model, 'index', new THREE.Matrix4(), true));
            expect(measureIndexContact(surface, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
          }
          previous = joints.map(j => j.quaternion.clone());
        };
        for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, 1, false, undefined, tokens[i + 1] === 'U'); n++) {
          expect(n).toBeLessThan(180);
          sample();
        }
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 60)).toBe(true);
        while (cube.busy) { cube.twister.advancePausedAnimation(60 / hz); sample(); }
        // A wrist that ends in a half grip must regrip before the front
        // turn. Include that transition in the same continuity checks.
        if (i === tokens.length - 2) {
          const next = turns[i + 1];
          for (let n = 0; rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters); n++) {
            expect(n).toBeLessThan(180);
            sample();
          }
        }
      }
      expect(movingFrames).toBeGreaterThan(4);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([60, 120, 144])('carries the Jb right index through R prime and the left F prime until the next R U at %i Hz', async hz => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const tick = () => rig.tick(1000 / hz, false, false);
      tick();
      const model = frame.models.R, skin = new FingerSurfaceSampler(model), digit = model.fingers.index;
      const joints = [digit.meta!, digit.root, digit.mid, digit.tip];
      let parked: THREE.Quaternion[] = [];
      const tokens = ['R', 'U', "R'", "F'", 'R', 'U'];
      const turns = tokens.map(token => move(cube, token));
      cube.twister.setAnimationPaused(true);
      for (const [i, turn] of turns.entries()) {
        const preflight = () => rig.prepareTwist(turn.axis, turn.layers, turn.dir, 1, false, undefined, tokens[i + 1] === 'U');
        let waits = 0;
        const previous = digit.tip.getWorldPosition(new THREE.Vector3());
        while (preflight() && ++waits < 120) {
          tick();
          if (i === 4) {
            const position = digit.tip.getWorldPosition(new THREE.Vector3());
            expect(position.distanceTo(previous)).toBeLessThan(35 * 60 / hz);
            previous.copy(position);
            const points = skin.samplePoints('index').concat(nailPoints(model, 'index', new THREE.Matrix4(), true));
            expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
          }
        }
        expect(waits).toBeLessThan(120);
        if (i === 2) expect(waits * 1000 / hz).toBeLessThan(190);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 48)).toBe(true);
        while (cube.busy) {
          cube.twister.advancePausedAnimation(60 / hz);
          tick();
          if (!frame.active?.gesture) continue;
          if (i === 2 || i === 3) {
            const points = skin.samplePoints('index').concat(nailPoints(model, 'index', new THREE.Matrix4(), true));
            expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
            if (i === 2) parked = joints.map(j => j.quaternion.clone());
            else {
              expect(frame.active.gesture).toMatchObject({ hand: 'L', finger: 'index' });
              expect(parked).toHaveLength(4);
              joints.forEach((j, k) => expect(j.quaternion.angleTo(parked[k])).toBeLessThan(1e-5));
            }
          }
          if (i === 5) expect(frame.active.gesture).toMatchObject({ hand: 'R', finger: 'index' });
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([60, 120, 144])('seats the OLL 22 right index during R2 and uses it immediately for U at %i Hz', async hz => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      rig.setGrips(gripQuat('down'), gripQuat('home'), { R: -Math.PI / 2, L: 0 });
      rig.tick(0, false, false);
      const skin = new FingerSurfaceSampler(frame.models.R);
      const first = move(cube, 'R2'), next = { ...move(cube, 'U'), step: 4 };
      prepare(rig, first);
      rig.stageFollowing(first, next);
      cube.twister.setAnimationPaused(true);
      expect(cube.twister.twist(new TwistAction('R2'), false, false, 60)).toBe(true);
      let partial = false, seated = false;
      while (cube.busy) {
        cube.twister.advancePausedAnimation(60 / hz);
        rig.tick(1000 / hz, false, false);
        if (frame.active?.axis !== 'x' || !frame.nextFinger?.progress) continue;
        expect(frame.nextFinger).toMatchObject({ step: 4, hand: 'R', finger: 'index', surface: 'pad' });
        const load = frame.nextFinger.progress;
        partial ||= load > .1 && load < .9;
        const pieces = readDiagnosticPieces(cube);
        const contact = measureIndexContact(skin.samplePoints('index'), pieces);
        expect(contact.penetration.depthU).toBeLessThan(.1);
        expect(measureIndexContact(nailPoints(frame.models.R, 'index', new THREE.Matrix4()), pieces).penetration.depthU).toBeLessThan(.1);
        if (load === 1) {
          seated = true;
          expect(contact.contacts.map(hit => hit.stickerId)).toContain('F8');
        }
        const index = new FingerObstacle(skin.sampleWithNail('index'));
        for (const neighbor of ['middle', 'thumb'] as const)
          expect(index.intersections(skin.sampleWithNail(neighbor))).toBe(0);
      }
      expect(partial && seated).toBe(true);
      expect(rig.prepareTwist(next.axis, next.layers, next.dir)).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });
  it('replays the OLL 37 index preparation on the same frames from the restored grip', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      function play() {
        cube.reset();
        cube.twister.setAnimationPaused(true);
        rig.setGrips(gripQuat('down'), gripQuat('home'));
        const tick = () => rig.tick(1000 / 60, false, false);
        tick();
        const tokens = ["R'", 'U'];
        const samples: number[][] = [];
        for (const [i, token] of tokens.entries()) {
          const turn = move(cube, token), next = tokens[i + 1];
          prepare(rig, turn);
          rig.stageFollowing(turn, next ? move(cube, next) : undefined);
          const action = new TwistAction(token), groups = cube.table.convert(action);
          expect(cube.twister.twist(action, false, false, 24)).toBe(true);
          while (cube.busy) {
            for (const { group } of groups) group.advancePausedAnimation(1);
            tick();
            if (next) {
              const index = frame.models.L.fingers.index;
              samples.push([frame.nextFinger?.progress ?? 0, ...index.root.quaternion.toArray(),
                ...index.mid.quaternion.toArray(), ...index.tip.quaternion.toArray()]);
            }
          }
        }
        return samples;
      }
      const first = play();
      expect(first.some(row => row[0] > .5)).toBe(true);
      for (let pass = 0; pass < 2; pass++) {
        const replay = play();
        expect(replay).toHaveLength(first.length);
        replay.forEach((row, i) => row.forEach((value, j) => expect(value).toBeCloseTo(first[i][j], 6)));
      }
    } finally { rig.dispose(); cube.dispose(); }
  });
  it('seats the next pocket front index during a wrist turn with sparse render frames', async () => {
    const cube = new Cube(2), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 2, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      const first = move(cube, 'R'), next = move(cube, "F'");
      let progress = 0;
      rig.subscribeDiagnostics(frame => {
        if (frame.active?.axis === first.axis && frame.nextFinger?.hand === 'L' && frame.nextFinger.finger === 'index') {
          progress = Math.max(progress, frame.nextFinger.progress);
        }
      });
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction('R'), false, false, 22)).toBe(true);
      for (let i = 0; cube.busy && i < 30; i++) { tweener.update(4.8); rig.tick(80); }
      expect(cube.busy).toBe(false);
      expect(progress).toBeGreaterThan(.98);
    } finally { rig.dispose(); cube.dispose(); }
  });
  it.each([
    [2, 'home', 'U', 'D', 'L', 'ring'],
    [2, 'home', 'F2', 'B', 'L', 'middle'],
    [2, 'half', "F2'", "B'", 'R', 'ring'],
    [2, 'home', "U'", "D'", 'R', 'ring'],
    [4, 'home', '2U', "2F2'", 'L', 'index'],
    [4, 'down', "2U'", "2B2'", 'R', 'middle'],
    [4, 'up', "2B'", "Uw2'", 'L', 'index'],
  ] as const)('clears the displayed skin and nails during %i-layer %s %s %s', async (order, left, firstToken, nextToken, side, finger) => {
    const rig = new HandsRig(), cube = new Cube(order);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('home'), gripQuat(left));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      for (let i = 0; i < 25; i++) rig.tick(16);
      const skin = new FingerSurfaceSampler(frame.models[side]);
      const surfaces = new THREE.Matrix4();
      let count = 0;
      const sample = () => {
        const points = [...skin.samplePoints(finger), ...nailPoints(frame.models[side], finger, surfaces, true)];
        for (const p of points) p.point.multiplyScalar(order / 3);
        expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
        const obstacle = new FingerObstacle(skin.sample(finger));
        for (const other of ['index', 'middle', 'ring', 'pinky', 'thumb'] as const) {
          if (other !== finger) expect(obstacle.intersections(skin.sample(other)),
            `${finger}/${other} at ${frame.active?.angle ?? 'release'}, sample ${count}`).toBe(0);
        }
        count++;
      };
      const next = move(cube, nextToken);
      for (const token of [firstToken, nextToken]) {
        const turn = move(cube, token);
        for (let i = 0; i < 600 && rig.waitForRegrip(); i++) rig.tick(4);
        prepare(rig, turn);
        rig.stageFollowing(turn, token === firstToken ? next : undefined);
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        for (let i = 0; i < 600 && cube.busy; i++) {
          tweener.update(.24);
          rig.tick(4);
          if (token === nextToken && i % 8 === 0) sample();
        }
        expect(cube.busy).toBe(false);
      }
      for (let i = 0; i < 125; i++) {
        rig.tick(4);
        if (i % 8 === 0) sample();
      }
      expect(count).toBeGreaterThan(24);
    } finally { rig.dispose(); cube.dispose(); }
  });
  it.each([["r'", 'F', 'R', 1000 / 60], ['l', "F'", 'L', 1000 / 60], ["r'", 'F', 'R', 1000 / 30]] as const)(
    'hands the seated down-grip index from %s to %s on %s with %i ms preparation ticks', async (wide, front, side, dt) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        rig.warmFollowingPreview();
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
        const tick = () => { tweener.update(1); rig.tick(1000 / 60, false, false); };
        tick();
        const a = move(cube, wide), b = move(cube, front);
        prepare(rig, a);
        rig.stageFollowing(a, b);
        expect(cube.twister.twist(new TwistAction(wide), false, false, 60)).toBe(true);
        while (cube.busy) tick();
        const inv = new THREE.Matrix4();
        const bearing = { center: new THREE.Vector3(side === 'R' ? 64 : -64, 96, 64), normal: new THREE.Vector3(0, 1, 0) };
        const skin = new FingerSurfaceSampler(frame.models[side]);
        const peer = new FingerSurfaceSampler(frame.models[side === 'R' ? 'L' : 'R']);
        const pieces = readDiagnosticPieces(cube);
        const slot = side === 'R' ? 'U8' : 'U6';
        const sticker = measureIndexContact(skin.samplePoints('index'), pieces).contacts.find(c => c.currentSlot === slot)?.stickerId;
        expect(sticker).toBeDefined();
        let count = 0;
        while (rig.prepareTwist(b.axis, b.layers, b.dir, b.quarters)) {
          expect(preparedSticker(frame.models[side], 'index', b, 3, false, bearing, inv)?.hovering).toBe(false);
          // The complete column release takes 440 ms. Start as soon as braced.
          expect(++count * dt).toBeLessThan(440);
          rig.tick(dt, false, false);
        }
        rig.stageFollowing(b);
        expect(cube.twister.twist(new TwistAction(front), false, false, 60)).toBe(true);
        let loaded = 0;
        while (cube.busy) {
          tick();
          if (!frame.active || Math.abs(frame.active.angle) > .30) continue;
          const current = readDiagnosticPieces(cube);
          const hit = measureIndexContact(skin.samplePoints('index'), current);
          expect(hit.contacts.some(c => c.stickerId === sticker)).toBe(true);
          expect(hit.penetration.depthU).toBeLessThan(.1);
          expect(measureIndexContact(peer.samplePoints('thumb'), current).penetration.depthU).toBeLessThan(.1);
          loaded++;
        }
        expect(loaded).toBeGreaterThan(2);
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([[60, 60], [120, 60], [144, 24]])('carries the OLL 24 index into F at %i Hz over %i tween frames', async (hz, duration) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('up'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const dt = 1000 / hz;
      const tick = () => { tweener.update(60 / hz); rig.tick(dt); };
      for (let i = 0; i < 24; i++) tick();
      const wide = move(cube, "r'"), front = move(cube, 'F');
      prepare(rig, wide);
      rig.stageFollowing(wide, front);
      expect(cube.twister.twist(new TwistAction("r'"), false, false, 60)).toBe(true);
      while (cube.busy) tick();
      const index = frame.models.R.fingers.index;
      const tip = () => index.tip.localToWorld(index.tipOffset!.clone());
      const skin = new FingerSurfaceSampler(frame.models.R);
      const slabs = new TurningSlabs();
      const checkIndex = (angle: number) => {
        slabs.set({ axis: 'z', layers: front.layers, angle }, 3);
        const points = skin.samplePoints('index').map(p => p.point);
        expect(Math.max(...points.map(p => slabs.cubeletDepth(p))), `right index at ${angle} rad`).toBeLessThan(.1);
        const digit = new FingerObstacle(skin.sampleWithNail('index'));
        for (const other of FINGER_NAMES) {
          if (other !== 'index') expect(digit.intersections(skin.sampleWithNail(other))).toBe(0);
        }
      };
      const held = tip();
      for (let i = 0; i < 30; i++) tick();
      expect(tip().distanceTo(held)).toBeLessThan(1);
      let previous = tip(), frames = 0;
      while (rig.prepareTwist(front.axis, front.layers, front.dir, front.quarters)) {
        tick();
        checkIndex(0);
        const next = tip();
        expect(next.distanceTo(previous)).toBeLessThan(16);
        previous = next;
        expect(++frames * dt).toBeLessThan(168);
      }
      const seat = preparedSticker(frame.models.R, 'index', front, 3, false,
        { center: new THREE.Vector3(64, 96, 64), normal: new THREE.Vector3(0, 1, 0) }, new THREE.Matrix4());
      expect(seat?.hovering).toBe(false);
      rig.stageFollowing(front);
      expect(cube.twister.twist(new TwistAction('F'), false, false, duration)).toBe(true);
      let drove = false;
      while (cube.busy) {
        tick();
        if (!frame.active?.gesture) continue;
        expect(frame.active.gesture).toMatchObject({ kind: 'flick', hand: 'R', finger: 'index' });
        if (Math.abs(frame.active.angle) < .3) checkIndex(frame.active.angle);
        drove = true;
      }
      expect(drove).toBe(true);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('keeps the carrying thumb seated until a right upper-grip R2′ releases the layer for Fw', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('up'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      for (let i = 0; i < 24; i++) rig.tick(16);
      const first = move(cube, "R2'"), next = move(cube, 'Fw');
      const skin = new FingerSurfaceSampler(frame.models.R);
      let carried = false, received = false;
      for (const [turn, token] of [[first, "R2'"], [next, 'Fw']] as const) {
        for (let i = 0; i < 600 && rig.waitForRegrip(); i++) rig.tick(4);
        prepare(rig, turn);
        rig.stageFollowing(turn, turn === first ? next : undefined);
        expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
        for (let i = 0; i < 600 && cube.busy; i++) {
          tweener.update(.24);
          rig.tick(4);
          if (!frame.active?.gesture) continue;
          if (turn === first) {
            expect(frame.active.gesture.kind).toBe('weld');
            expect(frame.nextFinger?.finger).not.toBe('thumb');
            carried = true;
          } else if (Math.abs(frame.active.angle) < .12) {
            expect(frame.active.gesture).toMatchObject({ hand: 'R', finger: 'thumb' });
            const contact = measureIndexContact(skin.samplePoints('thumb'), readDiagnosticPieces(cube));
            received ||= contact.contacts.some(hit => hit.stickerId === 'D5');
          }
        }
        expect(cube.busy).toBe(false);
      }
      expect(carried && received).toBe(true);
    } finally { rig.dispose(); cube.dispose(); }
  });
  it.each([
    [3, 'halfDown', 'down', "R2'", 'Bw'],
    [3, 'down', 'down', "R2'", 'Uw'],
    [4, 'home', 'down', "2U'", "B2'"],
  ] as const)('retains two finger contacts in the %i-layer %s/%s handoff from %s to %s', async (order, left, right, firstToken, nextToken) => {
    const rig = new HandsRig(), cube = new Cube(order);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(right), gripQuat(left));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      for (let i = 0; i < 25; i++) rig.tick(16);
      const first = move(cube, firstToken), next = move(cube, nextToken);
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction(firstToken), false, false, 60)).toBe(true);
      for (let i = 0; cube.busy && i < 600; i++) { tweener.update(.24); rig.tick(4); }
      expect(cube.busy).toBe(false);
      const samplers = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
      let ticks = 0;
      while (rig.waitForRegrip() || rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters)) {
        rig.tick(4);
        expect(++ticks).toBeLessThan(600);
        if (ticks % 5) continue;
        const pieces = readDiagnosticPieces(cube);
        let held = 0;
        for (const side of ['L', 'R'] as const) {
          for (const finger of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) {
            const pts = [...samplers[side].samplePoints(finger), ...nailPoints(frame.models[side], finger, new THREE.Matrix4(), true)];
            for (const p of pts) p.point.multiplyScalar(order / 3);
            if (measureIndexContact(pts, pieces).contacts.length) held++;
          }
        }
        expect(held, `contacts at ${ticks * 4} ms`).toBeGreaterThanOrEqual(2);
      }
      expect(ticks).toBeGreaterThan(10);
    } finally { rig.dispose(); cube.dispose(); }
  });
  it('retains sticker support while withdrawing from the lower inner relay into Bw2', async () => {
    const cube = new Cube(4), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 4, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      for (let i = 0; i < 32; i++) rig.tick(16);
      const first = move(cube, '2D2'), next = move(cube, 'Bw2');
      prepare(rig, first);
      rig.stageFollowing(first, next);
      expect(cube.twister.twist(new TwistAction('2D2'), false, false, 60)).toBe(true);
      for (let i = 0; cube.busy && i < 600; i++) { tweener.update(.24); rig.tick(4); }
      expect(cube.busy).toBe(false);
      const sides = (['L', 'R'] as const).map(side => ({
        model: frame.models[side], skin: new FingerSurfaceSampler(frame.models[side]),
      }));
      const toCube = new THREE.Matrix4().makeScale(4 / 3, 4 / 3, 4 / 3);
      let samples = 0;
      while (rig.waitForRegrip() || rig.prepareTwist(next.axis, next.layers, next.dir, next.quarters)) {
        rig.tick(4);
        const pieces = readDiagnosticPieces(cube);
        const supported = sides.some(({ model, skin }) => FINGER_NAMES.some(finger => {
          const pad = skin.samplePoints(finger);
          for (const vertex of pad) vertex.point.applyMatrix4(toCube);
          return measureIndexContact(pad.concat(nailPoints(model, finger, toCube, true)), pieces).contacts.length > 0;
        }));
        expect(supported, `lower relay withdrawal at ${++samples * 4} ms`).toBe(true);
        expect(samples).toBeLessThan(600);
      }
      expect(samples).toBeGreaterThan(0);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('releases a changed continuation and clears the held pose on a seek', async () => {
    const cube = new Cube(4), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 4, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const first = move(cube, "D'"), next = move(cube, 'F');
      for (const seek of [false, true]) {
        cube.reset();
        rig.setGrips(gripQuat('home'), gripQuat('home'));
        for (let i = 0; i < 32; i++) rig.tick(16);
        prepare(rig, first);
        rig.stageFollowing(first, next);
        expect(cube.twister.twist(new TwistAction("D'"), false, false, 60)).toBe(true);
        for (let i = 0; cube.busy && i < 600; i++) { tweener.update(.24); rig.tick(4); }
        expect(frame.nextFinger?.progress).toBeGreaterThan(.98);
        if (seek) rig.setGrips(gripQuat('down'), gripQuat('home'));
        else prepare(rig, move(cube, "U'"));
        rig.tick(4);
        expect(frame.nextFinger).toBeUndefined();
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

});

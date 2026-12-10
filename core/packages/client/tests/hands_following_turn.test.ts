import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import HandsRig, { gripQuat, simulateGrips, type Axis, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { FINGER_NAMES, FingerObstacle, FingerSurfaceSampler } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { measureIndexContact, readDiagnosticPieces } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { preparedSticker, segmentBounds, supportFaces, type FollowingTurn } from '@/app/[lang]/sim/engine/hands/nextFingerPreparation';
import { TurningSlabs } from '@/app/[lang]/sim/engine/hands/fourLayerContact';
import { nailPoints } from '@/app/[lang]/sim/engine/hands/gestureContactTrace';
import { SLICE_PRESS_END_DEGREES } from '@/app/[lang]/sim/engine/hands/sliceIndexMotion';
import { seatedIndexGrooveDepth } from './handSkinContour';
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

function prepare(rig: HandsRig, t: FollowingTurn) {
  for (let i = 0; i < 600; i++) {
    if (!rig.prepareTwist(t.axis, t.layers, t.dir, t.quarters, t.push, t.pin, false, t.annotation)) return;
    expect(rig.getMarkedMotionProblem()).toBeNull();
    rig.tick(4);
  }
  throw new Error('Preparation did not finish');
}

describe.skipIf(!existsSync(asset(1)) || !existsSync(asset(-1)))('preparing the first finger of the following turn', () => {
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
      joints.forEach((j, i) => expect(j.quaternion.angleTo(home[i])).toBeLessThan(.025));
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

  it('carries the parked OLL 56 index onto U8 during the marked thumb F prime', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      rig.warmFollowingPreview();
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const tick = () => rig.tick(1000 / 60, false, false);
      tick();
      cube.twister.setAnimationPaused(true);
      const tokens = ['R', 'U', "R'", "U'", "F'", 'R', 'U'];
      const turns = tokens.map((token, i) => ({ ...move(cube, token, i === 4 ? { finger: 'thumb' } : undefined),
        step: i + 1, prepareUpperCorner: token === 'R' && tokens[i + 1] === 'U' }));
      const model = frame.models.R, finger = model.fingers.index;
      const surface = new FingerSurfaceSampler(model);
      const tip = () => cube.worldToLocal(finger.tip.localToWorld(finger.tipOffset!.clone()));
      let samples = 0;
      for (const [i, turn] of turns.entries()) {
        const preflight = () => rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters,
          false, undefined, turn.prepareUpperCorner, turn.annotation);
        let wait = 0;
        while (preflight() && ++wait < 120) tick();
        expect(wait).toBeLessThan(120);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 65)).toBe(true);
        let previous = tip();
        while (cube.busy) {
          cube.twister.advancePausedAnimation(1);
          tick();
          if (i !== 4 || !frame.active) continue;
          const contact = measureIndexContact(surface.samplePoints('index'), readDiagnosticPieces(cube));
          expect(contact.penetration.depthU).toBeLessThan(.1);
          const point = tip();
          expect(point.distanceTo(previous), 'continuous reach from the parked finger').toBeLessThan(35);
          previous = point;
          const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active.angle));
          if (degrees >= 75) {
            expect(seatedIndexGrooveDepth(model, 'outer'), 'outer MCP crease during the reach').toBeLessThan(.62);
          }
          if (degrees < 84 || degrees > 87) continue;
          expect(frame.active.gesture).toMatchObject({ hand: 'R', finger: 'thumb' });
          expect(frame.nextFinger?.progress).toBeGreaterThan(.9);
          // The displayed finger must already be above the top rim.
          expect(point.y).toBeGreaterThan(96);
          expect(seatedIndexGrooveDepth(model)).toBeLessThan(1.6);
          samples++;
        }
      }
      expect(samples).toBeGreaterThan(0);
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
        expect(web.minAreaRatio).toBeGreaterThanOrEqual(nativeArea);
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
      let overlapping = false;
      while (cube.busy) {
        tick();
        overlapping ||= !!frame.active && !!frame.releasedFingers?.some(f => f.hand === hand && f.finger === outgoing && f.phase === 'releasing');
      }
      expect(overlapping).toBe(true);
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
      expect(frame.releasedFingers?.length).toBe(0);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('returns the parked front index during the opposite front flick in OLL 37', async () => {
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
      const model = frame.models.R, skin = new FingerSurfaceSampler(model);
      const { meta, root, mid, tip } = model.fingers.index;
      const joints = [meta!, root, mid, tip];
      const pose = () => joints.map(j => j.quaternion.clone());
      const delta = (p: THREE.Quaternion[]) => Math.max(...joints.map((j, i) => j.quaternion.angleTo(p[i])));
      const offsets = joints.map(j => j.position.clone());
      let parked = pose(), movingFrames = 0;
      for (const [token, next] of [['F', "R'"], ["R'", "F'"], ["F'", 'R']]) {
        const turn = move(cube, token);
        prepare(rig, turn);
        rig.stageFollowing(turn, move(cube, next));
        if (token !== 'F') expect(delta(parked)).toBeLessThan(.01);
        expect(cube.twister.twist(new TwistAction(token), false, false, 64)).toBe(true);
        while (cube.busy) {
          const previous = pose();
          tick();
          if (token === "R'") expect(delta(parked)).toBeLessThan(.01);
          if (token !== "F'") continue;
          const change = delta(previous);
          if (change > .005 && frame.active) movingFrames++;
          expect(change).toBeLessThan(THREE.MathUtils.degToRad(10));
          joints.forEach((j, i) => expect(j.position.distanceTo(offsets[i])).toBeLessThan(1e-6));
          const surface = skin.samplePoints('index').concat(nailPoints(model, 'index', new THREE.Matrix4(), true));
          expect(measureIndexContact(surface, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
        }
        if (token === 'F') parked = pose();
      }
      expect(movingFrames).toBeGreaterThan(8);
      expect(delta(parked)).toBeGreaterThan(.3);
      expect(frame.releasedFingers?.some(f => f.hand === 'R' && f.finger === 'index')).toBeFalsy();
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
          let drove = false;
          while (cube.busy) {
            tick();
            const gesture = frame.active?.gesture;
            drove ||= gesture?.kind === 'flick' && gesture.hand === hand && gesture.finger === 'index';
          }
          expect(drove).toBe(true);
        } else {
          expect(prepared).toBe(true);
        }
        expect(change(held)).toBeGreaterThan(.1);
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
          if (i !== 3 || !frame.active) continue;
          expect(frame.active.gesture).toMatchObject({ kind: 'flick', hand: 'R', finger: 'middle' });
          middleFrames++;
          expect(tip().distanceTo(parked)).toBeLessThan(1);
          expect(new FingerObstacle(skin.sampleWithNail('middle')).intersections(skin.sampleWithNail('index'))).toBe(0);
          const points = skin.samplePoints('index').concat(nailPoints(model, 'index', new THREE.Matrix4(), true));
          expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThan(.1);
        }
        if (i === 2) parked.copy(tip());
        if (i === 1) expect(-THREE.MathUtils.radToDeg(index.tip.rotation.y)).toBeGreaterThan(10);
      }
      expect(middleFrames).toBeGreaterThan(50);
      expect(returnFrames).toBeGreaterThan(30);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('returns both hands to their grip after the final S in the nine-step OLL', async () => {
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
      const opening = joints.map(joint => joint.quaternion.clone());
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
      expect(frames).toBeGreaterThan(2);
      expect(frames).toBeLessThan(120);
      expect(frame.releasedFingers).toHaveLength(0);
      joints.forEach((joint, i) => expect(joint.quaternion.angleTo(opening[i])).toBeLessThan(.01));
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['OLL 20', "M' U2 M U2 M' U M U2 M' U2 M"],
    ['F2L V+ FR variant 4', "U2 R U R' y' U' R' U R"],
  ])('returns the unloaded right index around the corner after %s', async (_name, alg) => {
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
      const home = joints.map(j => j.quaternion.clone());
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
      expect(frames).toBeGreaterThan(2);
      expect(frames).toBeLessThan(120);
      expect(peak).toBeLessThan(THREE.MathUtils.degToRad(12));
      joints.forEach((j, i) => expect(j.quaternion.angleTo(home[i])).toBeLessThan(.01));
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

  it.each([['D2 U D2'], ['D2 U U D2'], ['D2 U Uw']])('uses the intervening U to ready the held finger in %s', async formula => {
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
      let held = false, readying = false, stayedDuringFirstU = false;
      for (const [i, turn] of turns.entries()) {
        if (keepsPinky && tokens[i] === 'Uw') {
          checking = turn;
          for (let n = 0; rig.prepareTwist(turn.axis, turn.layers, turn.dir, turn.quarters); n++) {
            expect(n).toBeLessThan(180);
            tick();
          }
        } else prepare(rig, turn);
        if (i === tokens.length - 1 && !keepsPinky) expect(frame.releasedFingers?.some(r => r.hand === 'L' && r.finger === 'pinky')).toBe(false);
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(tokens[i]), false, false, 42)).toBe(true);
        while (cube.busy) {
          tick();
          const pinky = frame.releasedFingers?.find(r => r.hand === 'L' && r.finger === 'pinky');
          if (keepsPinky && i > 0 && cube.busy) expect(pinky?.phase, tokens[i]).toBe('held');
          held ||= i === 0 && pinky?.phase === 'held';
          stayedDuringFirstU ||= i === 1 && (pinky?.phase === 'held' || pinky?.phase === 'clearance');
          readying ||= i === tokens.length - 2 && pinky?.phase === 'releasing' && pinky.forStep === tokens.length;
        }
      }
      expect(held).toBe(true);
      if (keepsPinky) {
        for (let i = 0; i < 42; i++) tick();
        expect(readying).toBe(false);
        expect(frame.releasedFingers).toEqual([]);
      } else expect(readying).toBe(true);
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
  ])('carries the $hand index through the wrist turn and releases it after the final turn', async ({ tokens, hand, oppositeDown }) => {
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
        while (cube.busy) {
          tick();
          if (!oppositeDown && !parked && i === 0 && index()?.phase === 'held') {
            const releaseDegrees = Math.abs(THREE.MathUtils.radToDeg(frame.active!.angle));
            expect(releaseDegrees).toBeGreaterThanOrEqual(70);
            expect(releaseDegrees).toBeLessThan(73);
            parked = joints.map(j => j.quaternion.clone());
          }
          if (parked && cube.busy) {
            expect(index()?.phase).toBe('held');
            for (const [k, joint] of joints.entries()) expect(joint.quaternion.angleTo(parked[k])).toBeLessThan(1e-6);
          }
          if (i > 0 && frame.active?.gesture) {
            expect(index()?.phase).toMatch(/^(held|clearance)$/);
            slabs.set({ ...turn, angle: frame.active.angle }, 3);
            const points = skin.samplePoints('index').concat(nailPoints(model, 'index', identity, true));
            expect(Math.max(...points.map(v => slabs.cubeletDepth(v.point)))).toBeLessThan(.1);
          }
        }
      }
      if (!oppositeDown) expect(parked).toBeDefined();
      let returningFrames = 0;
      for (let i = 0; i < 36; i++) {
        const before = digit.tip.getWorldPosition(new THREE.Vector3());
        tick();
        if (!oppositeDown && (index()?.phase === 'releasing' || rig.finishingPlayback)) {
          expect(digit.tip.getWorldPosition(new THREE.Vector3()).distanceTo(before)).toBeLessThan(24);
          const points = skin.samplePoints('index').concat(nailPoints(model, 'index', identity, true));
          slabs.set({ ...turns[turns.length - 1], angle: 0 }, 3);
          expect(Math.max(...points.map(v => slabs.cubeletDepth(v.point)))).toBeLessThan(.1);
          if (index()?.phase === 'releasing') returningFrames++;
        }
      }
      if (!oppositeDown) expect(returningFrames).toBeGreaterThanOrEqual(12);
      expect(index()).toBeUndefined();
      for (const [i, joint] of joints.entries()) expect(joint.quaternion.angleTo(home[i])).toBeLessThan(.025);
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

  it('keeps the unloaded index across an explicit grip and releases after the terminal grip settles', async () => {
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
      expect(index()).toBeUndefined();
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

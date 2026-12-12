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
import { FingerPreparation, fingerPose, segmentBounds, supportFaces, type FollowingTurn } from '@/app/[lang]/sim/engine/hands/nextFingerPreparation';
import { TurningSlabs } from '@/app/[lang]/sim/engine/hands/fourLayerContact';
import { nailPoints } from '@/app/[lang]/sim/engine/hands/gestureContactTrace';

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
      rig.stageFollowing(turn);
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
          if (keepsPinky && i > 0) expect(pinky?.phase, tokens[i]).toBe('held');
          held ||= i === 0 && pinky?.phase === 'held';
          stayedDuringFirstU ||= i === 1 && (pinky?.phase === 'held' || pinky?.phase === 'clearance');
          readying ||= i === tokens.length - 2 && pinky?.phase === 'releasing' && pinky.forStep === tokens.length;
        }
      }
      expect(held).toBe(true);
      if (keepsPinky) {
        for (let i = 0; i < 42; i++) tick();
        expect(readying).toBe(false);
        expect(frame.releasedFingers).toContainEqual(expect.objectContaining({ hand: 'L', finger: 'pinky', phase: 'held' }));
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

  it('readies the M2 ring for D while its pinky waits for the next M2', async () => {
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
      let pinkyHeld = false, pinkyReady = false;
      for (const [i, turn] of turns.entries()) {
        prepare(rig, turn);
        // D's preparation includes the unloaded tail of the preceding M2.
        if (i === 1) pinkyHeld ||= frame.releasedFingers?.some(r => r.hand === 'L' && r.finger === 'pinky' && r.phase === 'held') ?? false;
        rig.stageFollowing(turn, turns[i + 1]);
        expect(cube.twister.twist(new TwistAction(turn.token), false, false, 42)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(1000 / 60, false, false);
          const rests = frame.releasedFingers ?? [];
          pinkyHeld ||= i === 0 && rests.some(r => r.hand === 'L' && r.finger === 'pinky' && r.phase === 'held');
          pinkyReady ||= i === 1 && rests.some(r => r.hand === 'L' && r.finger === 'pinky' && r.forStep === 3);
          if (frame.active?.gesture && i === 1) expect(rests.some(r => r.hand === 'L' && r.finger === 'ring')).toBe(false);
        }
      }
      expect(pinkyHeld).toBe(true);
      expect(pinkyReady).toBe(true);
    } finally { rig.dispose(); cube.dispose(); }
  });

  const pushPairs = [
    ['U', "D'", 'R', 'L', 'L7'], ["U'", 'D', 'L', 'R', 'R7'],
    ['U', 'D', 'R', 'R', 'R7'], ["U'", "D'", 'L', 'L', 'L7'],
    ['U2', "D'", 'R', 'L', 'L7'], ["U2'", 'D', 'L', 'R', 'R7'],
  ] as const;
  const cadences = [
    { label: '60 Hz', intervals: [1000 / 60] }, { label: '120 Hz', intervals: [1000 / 120] },
    { label: '144 Hz', intervals: [1000 / 144] }, { label: 'uneven frames', intervals: [5, 11, 7, 25, 6, 34, 9, 15] },
  ];
  const pushCases = pushPairs.flatMap(([first, next, source, receiver, sticker]) =>
    cadences.map(cadence => ({ first, next, source, receiver, sticker, ...cadence })));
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
      const a = move(cube, first), b = { ...move(cube, next), push: next.startsWith('D') };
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
      while (rig.prepareTwist(b.axis, b.layers, b.dir, 1, b.push) && delay < 600) delay += tick();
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

import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { indexRootNormalStep, seatedIndexGrooveDepth } from './handSkinContour';
import { firstWebContour, fingerShaftSpan, fingerSkeletonContained, indexSectionThickness, indexSkeletonContained, indexWebReach, jointSkinContour, knuckleStrain } from './handKnuckleStrain';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import { formulaLesson, homePose, lessonSetup, techniqueMoves, withFormulaLessons, type LessonMethod } from '@/app/[lang]/sim/grips/techniqueLessons';
import { fingerAnnotation } from '@/lib/alg-finger-marks';
import { thumbComparisons } from '@/app/[lang]/sim/grips/contactComparisons';
import { atlasCatalog, gripNames, moves } from '@/app/[lang]/sim/grips/catalog';
import HandsRig, { gripQuat, simulateGrips, type Axis, type HandGesture, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { WIDE_FRONT_NAIL_RELEASE_DEGREES } from '@/app/[lang]/sim/engine/hands/frontIndexNail';
import * as bottomCorner from '@/app/[lang]/sim/engine/hands/bottomBackCorner';
import { fingerBearing, strokeTangent } from '@/app/[lang]/sim/engine/hands/strokeGeometry';
import { contactAnchor, IndexSkinSampler, measureMaterialSlip, readDiagnosticPieces, measureIndexContact } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { GestureContactTrace, nailPoints } from '@/app/[lang]/sim/engine/hands/gestureContactTrace';
import { UContactRecorder } from '@/app/[lang]/sim/engine/hands/uContactRecorder';
import { FingerSurfaceSampler, FingerObstacle, FINGER_NAMES } from '@/app/[lang]/sim/engine/hands/fingerCollision';

import { homeLeft, homeRight } from '@/app/[lang]/sim/engine/hands/handPoses';
import { segmentAxialRotation, WRIST_LOCAL } from '@/app/[lang]/sim/engine/hands/handModel';

const asset = (side: number) => new URL(`../public/sim/hands/mano/${side === -1 ? 'right' : 'left'}.mano.json`, import.meta.url);
const haveBothHands = existsSync(asset(-1)) && existsSync(asset(1));
const withHands = it.runIf(haveBothHands);

withHands('takes the OLL 34 front-wide wrist turn directly from the preceding R grip', async () => {
  const cube = new Cube(3), rig = new HandsRig();
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    expect(cube.twister.twist(new TwistAction('R'), false, false, 30)).toBe(true);
    for (let i = 0; i < 90 && cube.busy; i++) { tweener.update(1); rig.tick(16, false, false); }
    expect(cube.busy).toBe(false);
    const palm = frame.models.R.group, index = frame.models.R.fingers.index.root;
    const position = palm.position.clone(), orientation = palm.quaternion.clone(), root = index.quaternion.clone();
    expect(rig.prepareFrontUpperGrip(cube, 0)).toBe(false);
    rig.tick(0, false, false);
    expect(palm.position.distanceTo(position)).toBeLessThan(.001);
    expect(palm.quaternion.angleTo(orientation)).toBeLessThan(.001);
    expect(index.quaternion.angleTo(root)).toBeLessThan(.001);
    expect(cube.twister.twist(new TwistAction("f'"), false, false, 30)).toBe(true);
    let lift = 0;
    for (let i = 0; i < 90 && cube.busy; i++) {
      tweener.update(1);
      rig.tick(16, false, false);
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1),
        cube.busy ? Math.abs(z[2].angle) : Math.PI / 2);
      expect(palm.position.distanceTo(position.clone().applyQuaternion(turn))).toBeLessThan(.001);
      expect(palm.quaternion.angleTo(turn.multiply(orientation))).toBeLessThan(.001);
      lift = Math.max(lift, index.quaternion.angleTo(root));
    }
    expect(cube.busy).toBe(false);
    expect(THREE.MathUtils.radToDeg(lift)).toBeGreaterThan(1);
    expect(THREE.MathUtils.radToDeg(lift)).toBeLessThan(5);
  } finally { rig.dispose(); cube.dispose(); }
});

withHands.each([['D', 'L', 'B8'], ["D'", 'R', 'B6'], ['Dw', 'L', 'B8'], ["Dw'", 'R', 'B6']] as const)(
  'loads the back corner pad for ordinary %s', async (move, side, slot) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      rig.tick(0);
      const turns = cube.table.convert(new TwistAction(move));
      const layers = turns.map(t => t.group.layer);
      const { twist } = turns[0];
      const dir = twist > 0 ? 1 : -1;
      const palm = frame.models[side].group;
      palm.updateWorldMatrix(true, false);
      const home = palm.matrixWorld.clone();
      const prepare = () => rig.prepareTwist('y', layers, dir);
      if (layers.length === 2) for (let t = 0; t < 100 && prepare(); t++) rig.tick(8);
      expect(prepare()).toBe(false);
      const skin = new FingerSurfaceSampler(frame.models[side]);
      for (const { group } of turns) group.drag();
      for (let degree = 0; degree <= 90; degree += .5) {
        for (const { group } of turns) group.angle = dir * THREE.MathUtils.degToRad(degree || .00001);
        rig.tick(4);
        expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand: side, finger: 'ring', style: 'bottomCornerPad' });
        const pad = measureIndexContact(skin.samplePoints('ring'), readDiagnosticPieces(cube));
        const label = move + ' at ' + degree;
        expect(palm.matrixWorld.elements, label).toEqual(home.elements);
        expect(pad.penetration.depthU, label).toBe(0);
        if (degree <= bottomCorner.D_BACK_PAD_RELEASE)
          expect(pad.contacts.map(hit => hit.stickerId), label).toContain(slot);
      }
      for (const { group } of turns) group.drop();
    } finally { rig.dispose(); cube.dispose(); }
  });

withHands.each(['D2', "D2'"] as const)('starts %s from a motionless contact grip for every selected pair', async move => {
  const side = move === 'D2' ? 'L' : 'R', other = side === 'L' ? 'R' : 'L';
  const dir = side === 'L' ? -1 : 1;
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    // Include the initial selection made before asynchronous model loading.
    rig.setGrips(gripQuat('home'), gripQuat('up'), undefined, false, move);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    rig.tick(0);
    expect(frame.grips.L).toBe('up');
    for (const left of gripNames) for (const right of gripNames) {
      rig.setGrips(gripQuat(right), gripQuat(left));
      rig.tick(0, false, false);
      const driverGrip = side === 'L' ? left : right, braceGrip = side === 'L' ? right : left;
      const palms = [frame.models[side].group, frame.models[other].group];
      const native = palms.map(palm => palm.matrixWorld.clone());
      rig.setGrips(gripQuat(right), gripQuat(left), undefined, false, move);
      rig.tick(0, false, false);
      expect(frame.grips).toMatchObject({ L: left, R: right });
      for (const [i, palm] of palms.entries()) expect(palm.matrixWorld.equals(native[i])).toBe(true);
      expect(rig.prepareTwist('y', [0], dir, 2)).toBe(driverGrip !== 'home');
      for (let i = 0; i < 240 && rig.prepareTwist('y', [0], dir, 2); i++) rig.tick(8);
      expect(rig.prepareTwist('y', [0], dir, 2)).toBe(false);
      expect(frame.grips).toMatchObject({ [side]: 'home', [other]: braceGrip });
      if (driverGrip === 'home') {
        const gripOrientation = palms[0].quaternion.clone();
        const wrist = () => WRIST_LOCAL.clone().applyQuaternion(palms[0].quaternion).add(palms[0].position);
        const originalWrist = wrist();
        const support = new FingerSurfaceSampler(frame.models[other]);
        const layer = cube.table.groups.y[0];
        layer.drag();
        const checkpoints = new Set([1, 45, 89, 90, 130, 135, 175]);
        const angles = new Set(checkpoints);
        if (braceGrip === 'home') for (let tick = 78 * 4; tick <= 180 * 4; tick++) angles.add(tick / 4);
        const little = frame.models[side].fingers.pinky;
        const tracks = [little.root, little.mid, little.tip].map(bone => ({
          bone, previous: new THREE.Vector3(), velocity: new THREE.Vector3(),
        }));
        let previousFlexion: number[] | undefined;
        let lastTipHeight: number | undefined;
        for (const degrees of [...angles].sort((a, b) => a - b)) {
          layer.angle = dir * THREE.MathUtils.degToRad(degrees);
          rig.tick(8);
          if (braceGrip === 'home' && degrees >= 78 && degrees <= 180) {
            const flexion = [frame.hands[side].finalPose!.fingers.pinky.knuckleLine.flex,
              ...[little.mid, little.tip].map(joint =>
                -THREE.MathUtils.radToDeg(new THREE.Euler().setFromQuaternion(joint.quaternion, 'YZX').y))];
            if (degrees >= 90 && degrees <= 135) {
              if (previousFlexion) {
                for (const [joint, angle] of flexion.entries()) {
                  expect(angle, 'D2 pinky hinge ' + joint + ' at ' + degrees).toBeGreaterThan(previousFlexion[joint]);
                }
              }
            }
            if (degrees >= 135) {
              const height = little.tip.localToWorld(little.tipOffset!.clone()).y;
              if (lastTipHeight !== undefined && previousFlexion) {
                expect(height, 'D2 pinky height on release at ' + degrees).toBeLessThanOrEqual(lastTipHeight + 1e-6);
                for (const [joint, angle] of flexion.entries())
                  expect(Math.abs(angle - previousFlexion[joint]), 'D2 pinky release hinge ' + joint).toBeLessThan(.5);
              }
              lastTipHeight = height;
            }
            previousFlexion = degrees >= 90 ? flexion : undefined;
            for (const track of tracks) {
              const position = track.bone.getWorldPosition(new THREE.Vector3());
              const displacement = position.clone().sub(track.previous);
              if (degrees >= 78.5) {
                const limit = degrees >= 110.5 && degrees <= 120 ? .12 : 1;
                expect(displacement.distanceTo(track.velocity), track.bone.name + ' at ' + degrees).toBeLessThan(limit);
              }
              track.previous.copy(position);
              track.velocity.copy(displacement);
            }
          }
          if (!checkpoints.has(degrees)) continue;
          expect(palms[1].matrixWorld.equals(native[1])).toBe(true);
          expect(palms[0].quaternion.angleTo(gripOrientation), 'D2 keeps the receiving palm seated').toBeLessThan(1e-7);
          expect(wrist().distanceTo(originalWrist), 'D2 keeps the wrist at its starting point').toBeLessThan(1e-7);
          if (degrees === 90) {
            const pinkyPad = new FingerSurfaceSampler(frame.models[side]).samplePoints('pinky');
            expect(measureIndexContact(pinkyPad, readDiagnosticPieces(cube)).contacts.map(hit => hit.stickerId)).toContain(side === 'L' ? 'R8' : 'L6');
          }
          const pieces = readDiagnosticPieces(cube), point = new THREE.Vector3();
          const stationary = pieces.filter(p => p.matrix.elements[13] >= 0);
          const inverses = pieces.map(p => p.matrix.clone().invert());
          let supported = false, depth = 0;
          for (const digit of FINGER_NAMES) {
            const pad = support.samplePoints(digit);
            supported ||= measureIndexContact(pad, stationary).contacts.length > 0;
            for (const v of pad.concat(nailPoints(frame.models[other], digit, new THREE.Matrix4(), true))) {
              for (const matrix of inverses) {
                point.copy(v.point).applyMatrix4(matrix);
                depth = Math.max(depth, beveledPieceDepth(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)));
              }
            }
          }
          expect(supported, braceGrip + ' support at ' + degrees).toBe(true);
          expect(depth, braceGrip + ' clearance at ' + degrees).toBeLessThan(.1);
        }
        layer.angle = 0;
        layer.drop();
      }
    }
    rig.setGrips(gripQuat('down'), gripQuat('up'), undefined, false, "D2'");
    rig.tick(0);
    expect(frame.grips).toMatchObject({ L: 'up', R: 'down' });
  } finally { rig.dispose(); cube.dispose(); }
});

withHands('keeps the supported knuckles independent of ring flexion during the D2 handoff', async () => {
  const rig = new HandsRig(), cube = new Cube(3);
  const original = bottomCorner.bottomBackCornerPose;
  let flexRing = false;
  const pose = vi.spyOn(bottomCorner, 'bottomBackCornerPose').mockImplementation((digit, degrees, recovery) => {
    const channels = original(digit, degrees, recovery);
    if (!flexRing || digit !== 'ring') return channels;
    const bent = channels.slice();
    bent[0] += .12;
    bent[2] += .14;
    bent[4] += .08;
    return bent;
  });
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    rig.tick(0);
    const model = frame.models.L, mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
    const weights = mesh.geometry.getAttribute('skinWeight'), bones = mesh.geometry.getAttribute('skinIndex');
    const fingers = ['thumb', 'index', 'middle', 'pinky'] as const;
    const joints = fingers.map(name => {
      const finger = model.fingers[name], center = finger.root.getWorldPosition(new THREE.Vector3());
      return { name, center, radius: .4 * center.distanceTo(finger.mid.getWorldPosition(new THREE.Vector3())) };
    });
    const point = new THREE.Vector3(), knuckles: number[] = [], palm: number[] = [];
    const vertex = (i: number, out: THREE.Vector3) => mesh.getVertexPosition(i, out).applyMatrix4(mesh.matrixWorld);
    for (let i = 0; i < weights.count; i++) {
      let owner = 0;
      for (let k = 1; k < 4; k++) if (weights.getComponent(i, k) > weights.getComponent(i, owner)) owner = k;
      const name = mesh.skeleton.bones[bones.getComponent(i, owner)].name;
      if (name === 'wrist') palm.push(i);
      vertex(i, point);
      if (joints.some(j => name.startsWith(j.name + '-') && point.distanceTo(j.center) < j.radius)) knuckles.push(i);
    }
    expect(knuckles.length).toBeGreaterThan(0);
    expect(palm.length).toBeGreaterThan(0);
    for (let i = 0; i < 180 && rig.prepareTwist('y', [0], -1, 2); i++) rig.tick(8);
    const layer = cube.table.groups.y[0];
    layer.drag();
    const fixedRoots = (['thumb', 'index', 'middle'] as const).map(name => model.fingers[name].root);
    const rootPositions = fixedRoots.map(bone => model.group.worldToLocal(bone.getWorldPosition(new THREE.Vector3())));
    for (const degrees of [95, 110, 130, 155]) {
      layer.angle = -THREE.MathUtils.degToRad(degrees);
      flexRing = false;
      rig.tick(0);
      for (const [j, bone] of fixedRoots.entries())
        expect(model.group.worldToLocal(bone.getWorldPosition(point)).distanceTo(rootPositions[j])).toBeLessThan(1e-7);
      const markers = [...knuckles, ...palm];
      const before = markers.map(i => vertex(i, new THREE.Vector3()));
      const pip = model.fingers.ring.mid.getWorldPosition(new THREE.Vector3());
      flexRing = true;
      rig.tick(0);
      expect(model.fingers.ring.mid.getWorldPosition(point).distanceTo(pip)).toBeGreaterThan(3);
      const drift = markers.map((i, j) => vertex(i, point).distanceTo(before[j]));
      expect(Math.max(...drift.slice(0, knuckles.length))).toBeLessThan(.2);
      expect(Math.max(...drift.slice(knuckles.length))).toBeLessThan(.85);
    }
  } finally {
    pose.mockRestore();
    rig.dispose();
    cube.dispose();
  }
});

withHands.each([['U2', 'R', 1, 'B0'], ["U2'", 'L', -1, 'B2']] as const)(
  '%s keeps the loaded index hinges coordinated through the pad-to-nail roll', async (move, side, sign, sticker) => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const trace = new GestureContactTrace(true);
      rig.subscribeDiagnostics(frame => trace.observe(frame, cube));
      for (let i = 0; i < 180 && rig.prepareTwist('y', [2], sign, 2); i++) rig.tick(8);
      expect(cube.twister.twist(new TwistAction(move), false, false)).toBe(true);
      for (let degree = .25; degree < 90; degree += degree < 2 ? .25 : 1) {
        cube.table.groups.y[2].angle = sign * THREE.MathUtils.degToRad(degree);
        rig.tick(4);
        const sample = trace.read().findLast(row => row.driving && row.finger === 'index');
        expect(sample?.hand).toBe(side);
        expect(sample?.angle).toBeCloseTo(sign * THREE.MathUtils.degToRad(degree), 6);
        if (degree > .25) {
          expect(sample?.direction?.opposingFlexion).toBeLessThan(1e-6);
          expect(sample?.direction?.reverseFlexion).toBeLessThan(1e-6);
        }
        if (degree <= 73) {
          expect(sample?.geometry.contact?.sticker, 'loaded sticker at ' + degree).toBe(sticker);
          expect(sample?.surface).toBe(degree < 60 ? 'pad' : 'nail');
          if (degree > 1 && degree !== 60) {
            expect(sample?.direction?.forwardCubies, 'motion along the layer tangent').toBeGreaterThan(0);
            expect(sample?.direction?.facing, 'contact patch facing the sticker').toBeGreaterThan(0);
          }
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  },
);

withHands.each([
  ['y', 'R', 1], ['y', 'L', -1], ['z', 'R', 1], ['z', 'L', -1],
] as const)('settles the %s half-turn relay on the %s hand without snapping', async (axis, side, sign) => {
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    for (let i = 0; i < 30; i++) rig.tick(8);
    for (let i = 0; i < 240 && rig.prepareTwist(axis, [2], sign, 2); i++) rig.tick(8);
    const layer = cube.table.groups[axis][2];
    const model = frame.models[side], skin = new FingerSurfaceSampler(model);
    const digits = ['index', 'middle'] as const;
    const nails = digits.map(digit => model.nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!);
    const centers = () => nails.map(nail => {
      const vertices = nailVertices(nail);
      return vertices.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(vertices.length);
    });
    layer.drag();
    for (const degree of [89, 90, 91, 103.25, 130, 175.5, 180]) {
      layer.angle = sign * THREE.MathUtils.degToRad(degree);
      rig.tick(0);
      expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'index', finger2: 'middle' });
      if (degree === 103.25 || degree === 175.5) {
        const points = [...skin.samplePoints('middle'), ...nailSurface(nails[1])];
        expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBe(0);
      }
    }
    layer.drop();
    let last = centers();
    const velocity = digits.map(() => new THREE.Vector3());
    for (let ms = 1; ms <= 303; ms++) {
      rig.tick(1);
      if (axis === 'z' && ms >= 232 && ms <= 235) {
        const thumb = new FingerObstacle(skin.sample('thumb'));
        expect(thumb.intersections(skin.sample('index')), 'index clearing thumb at ' + ms).toBe(0);
      }
      const current = centers();
      current.forEach((point, i) => {
        const step = point.clone().sub(last[i]);
        // A sudden stop at the end of the clearance arc used to produce
        // a jump in nail velocity under a constant one-millisecond clock.
        expect(step.distanceTo(velocity[i]), digits[i] + ' returning at ' + ms)
          .toBeLessThan(i === 0 ? 3 : .7);
        velocity[i].copy(step);
      });
      last = current;
    }
  } finally { rig.dispose(); cube.dispose(); }
});

withHands('keeps the incoming left ring nail on its B2 sticker through the A-perm handoff', async () => {
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    rig.setLeftHandedAPerm(true);
    rig.setGrips(gripQuat('home'), gripQuat('down'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    const prepare = () => rig.prepareTwist('z', [0], -1, 2);
    for (let i = 0; i < 120 && prepare(); i++) rig.tick(8);
    expect(prepare()).toBe(false);
    const back = z[0];
    back.drag();
    const skin = new FingerSurfaceSampler(frame.models.L);
    let common: string[] | undefined;
    for (let degrees = 1; degrees <= 100; degrees++) {
      back.angle = -THREE.MathUtils.degToRad(degrees);
      rig.tick(8);
      const pinky = measureIndexContact(skin.samplePoints('pinky'), readDiagnosticPieces(cube));
      expect(pinky.penetration.depthU, 'first stroke at ' + degrees).toBeLessThan(.1);
      if (degrees <= 81) {
        expect(pinky.contacts.some(contact => back.cubelets.some(piece => piece.initial === contact.pieceInitial)),
          'driving pad at ' + degrees).toBe(true);
      }
      if (degrees < 82) continue;
      expect(frame.active?.gesture).toMatchObject({ hand: 'L', finger: 'pinky', finger2: 'ring' });
      const moving = new Set(back.cubelets.map(piece => piece.initial));
      const all = readDiagnosticPieces(cube);
      const pieces = all.filter(piece => moving.has(piece.initial));
      const fixed = all.filter(piece => !moving.has(piece.initial));
      expect(measureIndexContact(skin.samplePoints('thumb'), fixed).contacts.length).toBeGreaterThan(0);
      const hits = (finger: 'ring' | 'pinky') => {
        const points = nailPoints(frame.models.L, finger, cube.matrixWorld.clone().invert(), true);
        return measureIndexContact(points, pieces).contacts.map(c => c.stickerId);
      };
      const ring = hits('ring');
      common = common ? common.filter(id => ring.includes(id)) : ring;
      expect(common.length, 'incoming sticker at ' + degrees).toBeGreaterThan(0);
      if (degrees <= 88) expect(hits('pinky').some(id => !ring.includes(id))).toBe(true);
    }
    back.drop();
  } finally { rig.dispose(); cube.dispose(); }
});

withHands.each([
  { move: 'B', finger: 'index', dir: -1, mark: undefined },
  { move: "B'", finger: 'thumb', dir: 1, mark: undefined },
  { move: "B'", finger: 'index', dir: 1, mark: 'nail' },
  { move: 'B', finger: 'index', dir: -1, mark: 'nail' },
  { move: "B'", finger: 'thumb', dir: 1, mark: 'thumb' },
  { move: 'B', finger: 'thumb', dir: -1, mark: 'thumb' },
] as const)('keeps the driving up grip through $move (mark $mark) and follows the starting sticker', async ({ move, finger, dir, mark }) => {
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    const mirrored = move === 'B' && mark !== undefined;
    const hand = mirrored ? 'L' : 'R';
    const R = mirrored ? 'home' : 'up', L = mirrored ? 'up' : 'home';
    rig.setGrips(gripQuat(R), gripQuat(L));
    rig.tick(0);
    if (mark === 'nail') {
      const lesson = formulaLesson(3, homePose, {
        kind: 'move', action: new TwistAction(move), annotation: { contact: 'nail' },
      });
      expect(lesson?.entry).toMatchObject({ hand, R, L });
      // OLL 52 enters B′ after U′. Mirror that preceding turn for B as well.
      rig.prepareTwist('y', [2], mirrored ? 1 : -1);
      const upper = y[2];
      upper.drag();
      for (let degree = 1; degree <= 90; degree++) {
        upper.angle = (mirrored ? 1 : -1) * THREE.MathUtils.degToRad(degree);
        rig.tick(8);
      }
      upper.drop();
      rig.tick(8);
    }
    const model = frame.models[hand];
    const fixed = finger === 'thumb' ? [model.group, ...FINGER_NAMES.filter(name => name !== 'thumb')
      .flatMap(name => { const f = model.fingers[name]; return [f.root, f.mid, f.tip]; })] : mark === 'nail' ? [model.group] : [];
    const entry = fixed.map(part => part.matrixWorld.clone());
    const checkFixed = () => fixed.forEach((part, i) => expect(part.matrixWorld.elements, part.name).toEqual(entry[i].elements));
    const annotation = mark === 'nail' ? { contact: 'nail' } as const : mark === 'thumb' ? { finger: 'thumb' } as const : undefined;
    const prepare = () => rig.prepareTwist('z', [0], dir, 1, false, undefined, false, annotation);
    for (let i = 0; i < 120 && prepare(); i++) { rig.tick(8); checkFixed(); }
    expect(prepare()).toBe(false);

    const surface = new FingerSurfaceSampler(model);
    const nail = model.nailMeshes!.find(n => n.userData.nail.finger === finger)!;
    const axis = new THREE.Vector3(0, 0, 1), back = z[0];
    // The thumb starts on U0/U2, the hooking index on D8 and the pushing index on L3/R5.
    const patchRadius = finger === 'thumb' ? 28 : 30;
    back.drag();
    for (let degree = 1; degree <= 90; degree++) {
      const angle = dir * THREE.MathUtils.degToRad(degree);
      back.angle = angle;
      rig.tick(8);
      checkFixed();
      expect(frame.grips).toEqual({ R, L });
      expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand, finger });
      if (mark === 'nail') {
        expect(frame.active?.gesture).toMatchObject({ style: 'upPush' });
        const pieces = readDiagnosticPieces(cube);
        const support = measureIndexContact(surface.samplePoints('thumb'), pieces);
        expect(support.contacts.map(c => c.currentSlot)).toContain(mirrored ? 'U3' : 'U5');
        expect(support.penetration.depthU).toBeLessThanOrEqual(.1);
        const pad = surface.samplePoints(finger).filter(p => p.pad);
        const plate = nailSurface(nail);
        const points = degree <= 45 ? plate : degree >= 60 ? pad : [...plate, ...pad];
        expect(measureIndexContact(points, pieces).contacts.map(c => c.stickerId), 'contact at ' + degree).toContain(mirrored ? 'L3' : 'R5');
        const depth = measureIndexContact([...plate, ...surface.samplePoints(finger)], pieces).penetration.depthU;
        expect(depth, 'index penetration at ' + degree).toBeLessThanOrEqual(.1);
        continue;
      }
      const patchGap = (points: THREE.Vector3[]) => Math.min(...points
        .map(point => point.applyAxisAngle(axis, angle))
        .filter(point => Math.abs(point.x - (mirrored ? -64 : 64)) <= patchRadius && Math.abs(point.z + 64) <= patchRadius)
        .map(point => (finger === 'thumb' ? point.y : -point.y) - 96));
      const padGap = patchGap(surface.samplePoints(finger).filter(p => p.pad).map(p => p.point));
      const nailGap = patchGap(nailVertices(nail));
      const gap = finger === 'thumb' ? padGap : Math.min(padGap, nailGap);
      if (finger === 'thumb') expect(nailGap, 'unloaded thumbnail at ' + degree).toBeGreaterThan(2.5);
      expect(gap, move + ' at ' + degree).toBeGreaterThanOrEqual(0);
      expect(gap, move + ' at ' + degree).toBeLessThanOrEqual(2.5);
    }
    back.drop();
    if (finger === 'thumb') {
      const pieces = readDiagnosticPieces(cube), half = 32 * (1 - cube.instancedRenderer.stickerGap);
      for (let i = 0; i < 90; i++) {
        rig.tick(6);
        if (frame.hands[hand].phase === 'returning') checkFixed();
        const points = [...surface.samplePoints(finger), ...nailSurface(nail)];
        expect(measureIndexContact(points, pieces, half).penetration.depthU, 'thumb return ' + i).toBeLessThanOrEqual(.1);
      }
    }
  } finally { rig.dispose(); cube.dispose(); }
});

withHands.each([
  { move: 'U2', side: 'R', dir: 1, R: 'home', L: 'down', receiver: 'ring' },
  { move: "U2'", side: 'L', dir: -1, R: 'down', L: 'home', receiver: 'middle' },
] as const)('hands underlined $move from $side index to $receiver with the other wrist down', async ({ move, side, dir, R, L, receiver }) => {
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    rig.setGrips(gripQuat(R), gripQuat(L));
    rig.tick(0);
    const prepare = () => rig.prepareTwist('y', [2], dir, 2, false, undefined, false, { contact: 'nail' });
    for (let i = 0; i < 120 && prepare(); i++) rig.tick(8);
    expect(prepare()).toBe(false);

    const [{ group }] = cube.table.convert(new TwistAction(move));
    const model = frame.models[side];
    const skin = new FingerSurfaceSampler(model);
    const vertical = new THREE.Vector3(0, 1, 0);
    group.drag();
    for (let angle = 0; angle <= 180; angle++) {
      group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, angle));
      rig.tick(8);
      expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand: side, finger: 'index', finger2: receiver });
      expect(frame.grips).toEqual({ R, L });
      model.group.updateWorldMatrix(true, true);
      if (receiver === 'middle') {
        const pieces = readDiagnosticPieces(cube);
        const check = (digit: 'index' | 'middle', onNail: boolean, sticker: string) => {
          const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!;
          const points = onNail ? nailSurface(nail) : skin.samplePoints(digit);
          expect(measureIndexContact(points, pieces).contacts.map(hit => hit.stickerId), digit + ' at ' + angle).toContain(sticker);
        };
        if (angle <= 90) check('index', angle >= 60, 'B2');
        if (angle >= 90 && angle <= 150) check('middle', angle >= 140, 'R2');
        continue;
      }
      const fingers = angle === 90 ? ['index', 'ring'] : [angle < 90 ? 'index' : 'ring'];
      for (const finger of fingers) {
        const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === finger)!;
        // Undo this finger's quadrant to measure against the sticker it picked up on the back corner.
        const travel = THREE.MathUtils.degToRad(angle - (finger === 'ring' ? 90 : 0));
        const patch = nailVertices(nail).map(point => point.applyAxisAngle(vertical, dir * travel))
          .filter(point => Math.abs(point.x - dir * 64) <= 30 && Math.abs(point.y - 64) <= 30);
        const gap = Math.min(...patch.map(point => -96 - point.z));
        expect(gap, finger + ' at ' + angle).toBeGreaterThanOrEqual(0);
        expect(gap, finger + ' at ' + angle).toBeLessThanOrEqual(2.5);
      }
    }
    group.drop();
  } finally { rig.dispose(); cube.dispose(); }
});

withHands.each([
  { move: 'F', dir: 1, hand: 'L', sticker: 'D0' },
  { move: "F'", dir: -1, hand: 'R', sticker: 'D2' },
] as const)('lifts $move from $sticker with both wrists in home grip', async ({ dir, hand, sticker }) => {
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    rig.setGrips(gripQuat('home'), gripQuat('home')); rig.tick(0);
    const palms = [frame.models.L.group, frame.models.R.group].map(bone => ({ bone, entry: bone.matrixWorld.clone() }));
    const fixed = () => palms.forEach(({ bone, entry }) => expect(bone.matrixWorld.elements).toEqual(entry.elements));
    const pad = new FingerSurfaceSampler(frame.models[hand]);
    const nail = frame.models[hand].nailMeshes!.find(mesh => mesh.userData.nail.finger === 'thumb')!;
    const indexNail = frame.models[hand].nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
    const indexSticker = hand === 'L' ? 'U0' : 'U2';
    const check = (phase: string, loaded: boolean, braced = false) => {
      fixed();
      const pieces = readDiagnosticPieces(cube);
      const skin = pad.samplePoints('thumb');
      const touching = measureIndexContact(skin.filter(p => p.pad), pieces);
      if (loaded) expect(touching.contacts.map(c => c.stickerId), phase).toContain(sticker);
      const indexSkin = pad.samplePoints('index');
      if (braced) {
        const indexContact = measureIndexContact(indexSkin.filter(p => p.pad), pieces);
        expect(indexContact.contacts.map(hit => hit.stickerId), phase).toContain(indexSticker);
      }
      const surface = [...skin.map(p => p.point), ...nailVertices(nail),
        ...indexSkin.map(p => p.point), ...nailVertices(indexNail)];
      const vertex = new THREE.Vector3();
      let depth = 0;
      for (const piece of pieces) {
        const inverse = piece.matrix.clone().invert();
        for (const point of surface) {
          vertex.copy(point).applyMatrix4(inverse);
          depth = Math.max(depth, beveledPieceDepth(Math.abs(vertex.x), Math.abs(vertex.y), Math.abs(vertex.z)));
        }
      }
      expect(depth, phase).toBeLessThanOrEqual(.1);
      return touching.contacts.some(hit => hit.stickerId === sticker);
    };
    const prepare = () => rig.prepareTwist('z', [2], dir, 1, false, undefined, false, { finger: 'thumb' });
    for (let i = 0; i < 120 && prepare(); i++) { rig.tick(8, false, false); check('prepare ' + i, false); }
    expect(prepare()).toBe(false);
    check('ready', true, true);
    const layer = cube.table.groups.z[2]; layer.drag();
    const thumb = frame.models[hand].fingers.thumb;
    const joints = [thumb.root, thumb.mid, thumb.tip];
    const previous = joints.map(j => j.quaternion.clone());
    let leftSticker = false;
    for (let degree = 0; degree <= 90; degree += .5) {
      layer.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, degree)); rig.tick(8, false, false);
      expect(frame.active?.gesture).toMatchObject({ hand, finger: 'thumb', style: 'homeThumbLift' });
      const touching = check('turn ' + degree, degree <= 45, true);
      if (degree > 45) {
        if (leftSticker) expect(touching, 'thumb recontacts ' + sticker).toBe(false);
        leftSticker ||= !touching;
        joints.forEach((joint, i) => {
          expect(THREE.MathUtils.radToDeg(joint.quaternion.angleTo(previous[i])), 'withdrawal at ' + degree).toBeLessThan(3);
        });
      }
      joints.forEach((joint, i) => previous[i].copy(joint.quaternion));
    }
    expect(leftSticker).toBe(true);
    layer.drop();
    for (let i = 0; i < 80; i++) { rig.tick(8, false, false); check('return ' + i, false); }
    expect(frame.grips).toEqual({ L: 'home', R: 'home' });
  } finally { rig.dispose(); cube.dispose(); }
});

withHands.each([
  { move: 'F', supportGrip: 'down' }, { move: "F'", supportGrip: 'down' },
] as const)('drives $move on the same upper sticker with the supporting wrist $supportGrip', async ({ move, supportGrip }) => {
  const clockwise = move === 'F', dir = clockwise ? 1 : -1;
  const finger = clockwise ? 'index' : 'thumb', hand = clockwise ? 'R' : 'L';
  const other = clockwise ? 'L' : 'R', grips = { [hand]: 'home', [other]: supportGrip };
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    rig.setGrips(gripQuat(clockwise ? 'home' : supportGrip), gripQuat(clockwise ? supportGrip : 'home'));
    rig.tick(0);
    const prepare = () => rig.prepareTwist('z', [2], dir, 1, false, undefined, false, { contact: 'nail' });
    const driver = frame.models[hand];
    const liftedIndex = !clockwise && supportGrip === 'down'
      ? frame.models.R.nailMeshes!.find(n => n.userData.nail.finger === 'index') : undefined;
    const restingIndex = liftedIndex?.matrixWorld.clone();
    const fixed = [driver.group, ...driver.nailMeshes!.filter(n => n.userData.nail.finger !== finger)];
    if (!clockwise) fixed.push(frame.models.R.group, ...frame.models.R.nailMeshes!.filter(n => n.userData.nail.finger !== 'thumb' && n !== liftedIndex));
    const startingPose = fixed.map(part => part.matrixWorld.clone());
    const checkFixedGrip = () => fixed.forEach((part, i) => expect(part.matrixWorld.elements).toEqual(startingPose[i].elements));
    for (let i = 0; i < 120 && prepare(); i++) {
      rig.tick(8);
      checkFixedGrip();
    }
    expect(prepare()).toBe(false);

    const [{ group }] = cube.table.convert(new TwistAction(move));
    const model = frame.models[hand], skin = new FingerSurfaceSampler(model);
    const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === finger)!;
    const support = new FingerSurfaceSampler(frame.models[other]);
    const supportNail = frame.models[other].nailMeshes!.find(mesh => mesh.userData.nail.finger === 'thumb')!;
    const front = new THREE.Vector3(0, 0, 1);
    if (liftedIndex) expect(liftedIndex.matrixWorld.elements).not.toEqual(restingIndex!.elements);
    const supportPose = frame.models[other].nailMeshes!.map(mesh => mesh.matrixWorld.clone());
    group.drag();
    for (let degrees = 0; degrees <= 90; degrees++) {
      group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, degrees));
      rig.tick(8);
      checkFixedGrip();
      supportPose.forEach((matrix, i) => expect(frame.models[other].nailMeshes![i].matrixWorld.elements).toEqual(matrix.elements));
      expect(frame.grips).toEqual(grips);
      expect(frame.active?.gesture).toMatchObject({ hand, finger, style: clockwise ? 'frontIndexNail' : 'frontThumbPad' });
      const pad = skin.samplePoints(finger).filter(sample => sample.pad).map(sample => sample.point);
      const gap = (vertices: THREE.Vector3[]) => Math.min(...vertices
        .map(point => point.applyAxisAngle(front, group.angle))
        .filter(point => clockwise
          ? Math.abs(point.x - 64) <= 30 && Math.abs(point.z - 64) <= 30
          : Math.abs(point.x + 64) <= 28 && Math.abs(point.z - 64) <= 28)
        .map(point => point.y - 96));
      const nailGap = gap(nailVertices(nail));
      const padGap = gap(pad);
      const bearing = clockwise ? nailGap : Math.min(nailGap, padGap);
      if (clockwise || degrees <= 50) {
        expect(bearing, 'driving surface at ' + degrees).toBeGreaterThanOrEqual(0);
        expect(bearing, 'driving surface at ' + degrees).toBeLessThanOrEqual(2.5);
        if (clockwise || degrees >= 43) expect(nailGap).toBeLessThan(padGap);
        else if (degrees <= 30) expect(padGap, 'pad before roll at ' + degrees).toBeLessThan(nailGap);
      } else if (degrees >= 55) {
        expect(bearing, 'thumb has released U6 at ' + degrees).toBeGreaterThan(2.5);
      }
      const supportThumb = support.samplePoints('thumb').map(sample => sample.point).concat(nailVertices(supportNail));
      const supportPoints = liftedIndex
        ? supportThumb.concat(support.samplePoints('index').map(sample => sample.point), nailVertices(liftedIndex))
        : supportThumb;
      const point = new THREE.Vector3();
      let depth = 0;
      for (const piece of readDiagnosticPieces(cube)) {
        const inverse = piece.matrix.clone().invert();
        for (const vertex of supportPoints) {
          point.copy(vertex).applyMatrix4(inverse);
          depth = Math.max(depth, beveledPieceDepth(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)));
        }
      }
      expect(depth, 'support at ' + degrees).toBe(0);
    }
    group.drop();
    for (let i = 0; i < 65; i++) {
      rig.tick(8, false, false);
      checkFixedGrip();
    }
    if (liftedIndex) expect(liftedIndex.matrixWorld.elements).toEqual(restingIndex!.elements);
  } finally { rig.dispose(); cube.dispose(); }
});

withHands.each([
  { move: 'F', hand: 'L', support: 'home' }, { move: 'F', hand: 'L', support: 'down' },
  { move: "F'", hand: 'R', support: 'home' }, { move: "F'", hand: 'R', support: 'down' },
] as const)('lifts the same front sticker with the $hand index nail for $move, support $support', async ({ move, hand, support }) => {
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
    const left = hand === 'L', dir = left ? 1 : -1;
    rig.setGrips(gripQuat(left ? support : 'home'), gripQuat(left ? 'home' : support));
    rig.tick(0);
    const driver = frame.models[hand], finger = driver.fingers.index;
    const rest = finger.tip.getWorldQuaternion(new THREE.Quaternion());
    const span = fingerShaftSpan(driver, 'index'), web = indexWebReach(driver);
    const root = jointSkinContour(driver, 'index', 'root'), pip = jointSkinContour(driver, 'index', 'mid');
    const firstWeb = firstWebContour(driver);
    const metacarpal = new THREE.Vector3(), proximal = new THREE.Vector3();
    const joints = [finger.root, finger.mid, finger.tip];
    const points = Array.from({ length: 4 }, () => new THREE.Vector3());
    const lengths = () => {
      joints.forEach((joint, i) => joint.getWorldPosition(points[i]));
      finger.tip.localToWorld(points[3].copy(finger.tipOffset!));
      return joints.map((_, i) => points[i].distanceTo(points[i + 1]));
    };
    const skin = new FingerSurfaceSampler(driver);
    const thickness = indexSectionThickness(driver, skin);
    const homeLengths = lengths();
    const checkLength = () => {
      lengths().forEach((value, i) => expect(value).toBeCloseTo(homeLengths[i], 6));
      expect(span()).toBeLessThan(1.02);
      expect(thickness()).toBeGreaterThan(.90);
      expect(web()).toBeLessThan(1.42);
      finger.meta!.getWorldPosition(metacarpal);
      metacarpal.subVectors(points[0], metacarpal);
      // A level proximal phalanx can still carry the whole knuckle too far forward.
      expect(metacarpal.z, 'MCP projection toward F').toBeLessThan(.08 * homeLengths[0]);
      proximal.subVectors(points[1], points[0]);
      expect(THREE.MathUtils.radToDeg(proximal.angleTo(metacarpal))).toBeLessThan(45);
      expect(root().fold).toBeLessThan(30);
      expect(firstWeb().fold).toBeLessThan(32);
      expect(pip().fold).toBeLessThan(40);
    };
    const prepare = () => rig.prepareTwist('z', [2], dir, 1, false, undefined, false, { contact: 'nail' });
    for (let i = 0; i < 150 && prepare(); i++) {
      rig.tick(8);
      checkLength();
    }
    expect(prepare()).toBe(false);
    const nail = driver.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
    const front = new THREE.Vector3(0, 0, 1);
    const [{ group }] = cube.table.convert(new TwistAction(move));
    const tip = driver.fingers.index.tip;
    const seated = tip.getWorldQuaternion(new THREE.Quaternion());
    const previousJoints = [new THREE.Vector3(), new THREE.Vector3()];
    const tangent = new THREE.Vector3(), direction = new THREE.Vector3();
    const orientation = new THREE.Quaternion();
    const padNormal = new THREE.Vector3();
    group.drag();
    for (let degrees = 0; degrees <= 90; degrees++) {
      group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, degrees));
      rig.tick(8);
      expect(frame.active?.gesture).toMatchObject({ hand, finger: 'index', style: 'frontIndexNail' });
      checkLength();
      tip.getWorldQuaternion(orientation);
      padNormal.set(0, 0, 1).applyQuaternion(orientation);
      expect(padNormal.y).toBeLessThan(-.73);
      expect(Math.abs(padNormal.z)).toBeLessThan(.28);
      expect(orientation.angleTo(seated)).toBeLessThan(THREE.MathUtils.degToRad(2));
      if (degrees === 0) expect(frame.active?.bearing?.center.toArray()).toEqual([left ? -96 : 96, 64, 64]);
      const onSticker = (points: THREE.Vector3[]) => points.map(p => p.applyAxisAngle(front, group.angle))
        .filter(p => Math.abs(p.y - 64) <= 28 && Math.abs(p.z - 64) <= 28);
      const gap = (p: THREE.Vector3) => (left ? -p.x : p.x) - 96;
      const closest = onSticker(nailVertices(nail)).sort((a, b) => gap(a) - gap(b))[0];
      const nailGap = closest ? gap(closest) : Infinity;
      if (degrees <= 46) {
        // Segment inclination and joint travel are different when the finger flexes.
        for (const [i, maxTilt] of [5, 28, 24].entries()) {
          direction.subVectors(points[i + 1], points[i]).normalize();
          expect(Math.abs(direction.z)).toBeLessThan(Math.sin(THREE.MathUtils.degToRad(maxTilt)));
        }
        tangent.set(dir * 64, 96, 0).normalize().applyAxisAngle(front, -group.angle);
        for (const [i, previous] of previousJoints.entries()) {
          if (degrees > 0) {
            direction.subVectors(points[i + 1], previous);
            expect(THREE.MathUtils.radToDeg(direction.angleTo(tangent))).toBeLessThan(i === 0 ? 75 : 12);
          }
          previous.copy(points[i + 1]);
        }
        expect(nailGap, 'corner contact at ' + degrees).toBeGreaterThanOrEqual(0);
        expect(nailGap, 'corner contact at ' + degrees).toBeLessThanOrEqual(2.5);
        expect(Math.hypot(closest.y - 64, closest.z - 64)).toBeLessThan(2.5);
        const pads = onSticker(skin.samplePoints('index').filter(p => p.pad).map(p => p.point));
        expect(Math.min(...pads.map(gap))).toBeGreaterThan(nailGap);
      } else if (degrees >= 50) {
        expect(nailGap, 'released corner at ' + degrees).toBeGreaterThan(2.5);
      }
    }
    group.drop();
    for (let i = 0; i < 80; i++) {
      rig.tick(8, false, false);
      checkLength();
    }
    const returned = driver.fingers.index.tip.getWorldQuaternion(new THREE.Quaternion());
    expect(returned.angleTo(rest)).toBeLessThan(.01);
  } finally { rig.dispose(); cube.dispose(); }
});

withHands.each([
  { move: 'f', hand: 'L', dir: 1 },
  { move: "f'", hand: 'R', dir: -1 },
] as const)('leans the $move index toward its middle finger while bearing on the seam and returns smoothly', async ({ move, hand, dir }) => {
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(value => { frame = value; });
    rig.tick(0);
    const turns = cube.table.convert(new TwistAction(move));
    const layers = turns.map(turn => turn.group.layer);
    const prepare = () => rig.prepareTwist('z', layers, dir, 1, false, undefined, false, { contact: 'nail' });
    for (let i = 0; i < 120 && prepare(); i++) rig.tick(8);
    expect(prepare()).toBe(false);
    const model = frame.models[hand];
    const { index, middle } = model.fingers;
    const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
    const axis = new THREE.Vector3(0, 0, 1);
    const sideView = new THREE.PerspectiveCamera(36, 1, 10, 2400);
    sideView.position.set(-dir * 685, 271, 65);
    sideView.lookAt(-dir * 75, 36, 0);
    sideView.updateMatrixWorld();
    for (const { group } of turns) group.drag();
    for (let degree = 0; degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES; degree += .25) {
      const angle = dir * THREE.MathUtils.degToRad(degree);
      for (const { group } of turns) group.angle = angle;
      rig.tick(8);
      const root = index.root.getWorldPosition(new THREE.Vector3());
      const middleRoot = middle.root.getWorldPosition(new THREE.Vector3());
      const along = middle.mid.getWorldPosition(new THREE.Vector3()).sub(middleRoot).normalize();
      // Positive on the middle-finger side on either hand, independent of camera.
      const inward = middleRoot.sub(root);
      inward.addScaledVector(along, -inward.dot(along)).normalize();
      const pip = index.mid.getWorldPosition(new THREE.Vector3());
      const dip = index.tip.getWorldPosition(new THREE.Vector3());
      const tip = index.tip.localToWorld(index.tipOffset!.clone());
      // A tip-to-root chord can hide a middle segment pointing the other way.
      const projected = [root, pip, dip, tip].map(point => point.clone().project(sideView));
      for (let i = 1; i < projected.length; i++) {
        const delta = projected[i].clone().sub(projected[i - 1]);
        const lean = THREE.MathUtils.radToDeg(Math.atan2(-dir * delta.x, Math.abs(delta.y)));
        expect(lean).toBeGreaterThan(4);
        expect(lean).toBeLessThan(38);
      }
      // Measure bone pitch in the cube frame, including the shaft ending at
      // the fingertip. The nail's surface normal alone cannot detect a kink.
      const pitch = (a: THREE.Vector3, b: THREE.Vector3) =>
        THREE.MathUtils.radToDeg(Math.asin((b.y - a.y) / a.distanceTo(b)));
      const middlePitch = pitch(pip, dip), distalPitch = pitch(dip, tip);
      expect(pitch(root, pip)).toBeLessThan(33);
      expect(middlePitch).toBeLessThan(0);
      expect(distalPitch).toBeLessThan(0);
      expect(Math.abs(middlePitch - distalPitch)).toBeLessThan(6);
      // In the L-side view B is on the left. Check the silhouette from the
      // palm as well as the shorter MCP–PIP segment, on both mirrored hands.
      const palmBase = index.meta!.getWorldPosition(new THREE.Vector3());
      expect(pip.z).toBeLessThan(palmBase.z);
      expect(pip.z).toBeLessThan(root.z);
      for (const point of [pip, tip]) expect(point.sub(root).dot(inward)).toBeGreaterThan(0);
      const plate = nailVertices(nail).map(v => v.applyAxisAngle(axis, angle));
      for (const strip of [25, 39]) {
        expect(plate.some(v => Math.abs(v.z - strip) <= 5 && Math.abs(v.y - 61) <= 16 &&
          Math.abs(-dir * v.x - 96) <= 2.5)).toBe(true);
      }
    }
    const landmarks = () => [
      ...[index.root, index.mid, index.tip].map(joint => joint.getWorldPosition(new THREE.Vector3())),
      index.tip.localToWorld(index.tipOffset!.clone()),
    ];
    let last = landmarks();
    const proximalLength = last[0].distanceTo(last[1]);
    let lastStep: THREE.Vector3[] | undefined;
    const checkStep = (limit: number) => {
      const now = landmarks();
      const step = now.map((point, i) => point.clone().sub(last[i]));
      if (lastStep) {
        for (const [i, delta] of step.entries()) {
          expect(delta.distanceTo(lastStep[i])).toBeLessThan(limit * proximalLength);
        }
      }
      last = now;
      lastStep = step;
    };
    // The previous pose switch near 39° moved the MCP even when the nail
    // barely moved. Track every joint at equal increments of layer angle.
    for (let degree = WIDE_FRONT_NAIL_RELEASE_DEGREES + .25; degree <= 90; degree += .25) {
      for (const { group } of turns) group.angle = dir * THREE.MathUtils.degToRad(degree);
      rig.tick(8);
      checkStep(.006);
    }
    for (const { group } of turns) group.drop();
    // At the layer stop the remaining motion runs on elapsed time.
    lastStep = undefined;
    for (let ms = 0; ms < 600; ms += 8) {
      rig.tick(8);
      checkStep(.002);
    }
  } finally { rig.dispose(); cube.dispose(); }
});

withHands.each([
  { move: 'f', hand: 'L', other: 'R', dir: 1 },
  { move: "f'", hand: 'R', other: 'L', dir: -1 },
] as const)('drives underlined $move with the home index and braces the stationary back', async ({ move, hand, other, dir }) => {
  const rig = new HandsRig(), cube = new Cube(3);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    let frame!: HandDiagnosticFrame;
    rig.subscribeDiagnostics(f => { frame = f; });
    rig.tick(0);
    const turns = cube.table.convert(new TwistAction(move)), layers = turns.map(t => t.group.layer);
    expect([...layers].sort()).toEqual([1, 2]);
    const prepare = () => rig.prepareTwist('z', layers, dir, 1, false, undefined, false, { contact: 'nail' });
    const model = frame.models[hand];
    const index = model.fingers.index;
    const nail = model.nailMeshes!.find(n => n.userData.nail.finger === 'index')!;
    const shaft = index.tipOffset;
    if (!shaft) throw new Error('Missing index fingertip landmark');
    const fingertip = () => index.tip.localToWorld(shaft.clone());
    const homeTipZ = fingertip().z;
    // Measure elevation toward the back of this hand, independent of handedness and camera.
    const dorsal = new THREE.Vector3(0, 0, -1).transformDirection(model.group.matrixWorld);
    const proximal = new THREE.Vector3();
    const proximalDirection = () => proximal.copy(index.mid.position).transformDirection(index.root.matrixWorld);
    const proximalElevation = () => Math.asin(THREE.MathUtils.clamp(proximalDirection().dot(dorsal), -1, 1));
    const homeElevation = proximalElevation();
    const palmRay = new THREE.Vector3(), metaPosition = new THREE.Vector3();
    const rootBend = () => proximalDirection().angleTo(index.root.getWorldPosition(palmRay)
      .sub(index.meta!.getWorldPosition(metaPosition)));
    const proximalSpan = fingerShaftSpan(model, 'index');
    const webReach = indexWebReach(model);
    const knuckle = knuckleStrain(model, 'index');
    const thumbWeb = firstWebContour(model);
    const restingRoot = index.root.getWorldPosition(new THREE.Vector3());
    const rootPosition = new THREE.Vector3();
    const proximalLength = index.mid.getWorldPosition(rootPosition).distanceTo(restingRoot);
    const rootSkin = jointSkinContour(model, 'index', 'root');
    const pipSkin = jointSkinContour(model, 'index', 'mid');
    const thickness = indexSectionThickness(model, new FingerSurfaceSampler(model));
    const metacarpalZ = index.meta!.getWorldPosition(new THREE.Vector3()).z;
    const checkFreeSwing = (minimumBackTilt: number) => {
      expect(proximalDirection().z).toBeLessThan(-Math.sin(THREE.MathUtils.degToRad(minimumBackTilt)));
      const { fold, minAreaRatio } = rootSkin();
      expect(fold).toBeLessThan(35);
      expect(minAreaRatio).toBeGreaterThan(.50);
      expect(Math.abs(proximalElevation() - homeElevation)).toBeLessThan(THREE.MathUtils.degToRad(15));
    };
    let previousTip = index.tip.getWorldQuaternion(new THREE.Quaternion());
    let accumulatedRoll = 0;
    let signedRoll = 0;
    const sampleTip = () => {
      // Measure the rendered hinge and the absolute forward reach even on the
      // first seated frame, before relative travel along the seam begins.
      expect(index.root.getWorldPosition(rootPosition).z - metacarpalZ).toBeLessThan(45);
      expect(rootSkin().fold).toBeLessThan(28);
      expect(pipSkin().fold).toBeLessThan(30);
      expect(thickness()).toBeGreaterThan(.70);
      expect(rootBend()).toBeLessThan(THREE.MathUtils.degToRad(44));
      const { fold, stretch, minAreaRatio } = thumbWeb();
      expect(fold).toBeLessThan(25);
      expect(stretch).toBeLessThan(1.9);
      expect(minAreaRatio).toBeGreaterThan(.45);
      expect(proximalSpan()).toBeLessThan(1.02);
      expect(webReach()).toBeLessThan(1.40);
      expect(knuckle().max).toBeLessThan(1.95);
      expect(Math.abs(index.tip.rotation.y)).toBeLessThan(THREE.MathUtils.degToRad(66));
      const tip = index.tip.getWorldQuaternion(new THREE.Quaternion());
      // Local +Z points out of the distal pad. Measure elevation in the cube frame
      // independently of both the long-axis roll and the nail-to-sticker gap.
      const padY = new THREE.Vector3(0, 0, 1).applyQuaternion(tip).y;
      expect(padY).toBeLessThan(-Math.sin(THREE.MathUtils.degToRad(5)));
      const delta = previousTip.invert().multiply(tip);
      const twist = segmentAxialRotation(delta, shaft) ?? Infinity;
      accumulatedRoll += Math.abs(twist);
      signedRoll += twist;
      previousTip = tip;
    };
    // Compare the length of the approach to the direct home-to-sticker distance.
    nail.geometry.computeBoundingBox();
    const nailCenter = nail.geometry.boundingBox!.getCenter(new THREE.Vector3());
    const start = nail.localToWorld(nailCenter.clone());
    const previous = start.clone(), current = new THREE.Vector3();
    let approachLength = 0;
    const approachBends = () => {
      const middleRay = index.tip.position.clone().transformDirection(index.mid.matrixWorld);
      return [proximalDirection().angleTo(middleRay),
        middleRay.angleTo(shaft.clone().transformDirection(index.tip.matrixWorld))];
    };
    let lastBends = approachBends();
    const reopening = [0, 0];
    let lastTipPosition = fingertip(), lastTipStep = new THREE.Vector3();
    let aimed: THREE.Quaternion | undefined;
    for (let i = 0; i < 120 && prepare(); i++) {
      rig.tick(8);
      sampleTip();
      // Aim the proximal segment toward the seam as the nail seats.
      checkFreeSwing(0);
      const bends = approachBends();
      for (const [joint, bend] of bends.entries()) reopening[joint] += Math.max(0, lastBends[joint] - bend);
      lastBends = bends;
      const tipPosition = fingertip(), tipStep = tipPosition.clone().sub(lastTipPosition);
      expect(tipStep.distanceTo(lastTipStep)).toBeLessThan(.022 * proximalLength);
      lastTipPosition = tipPosition;
      lastTipStep = tipStep;
      nail.localToWorld(current.copy(nailCenter));
      approachLength += current.distanceTo(previous);
      previous.copy(current);
      if (!aimed) {
        const plate = nailVertices(nail);
        const clearance = Math.min(...plate.map(v => -dir * v.x)) - 96;
        if (clearance >= 12 && clearance <= 22 && plate.some(v => Math.abs(v.z - 32) < 8 && Math.abs(v.y - 61) < 16))
          aimed = index.tip.getWorldQuaternion(new THREE.Quaternion());
      }
    }
    expect(prepare()).toBe(false);
    // An index may relax slightly while aiming, but should not curl and reopen to reach the seam.
    for (const angle of reopening) expect(THREE.MathUtils.radToDeg(angle)).toBeLessThan(6);
    expect(approachLength).toBeLessThan(1.30 * start.distanceTo(previous));
    expect(aimed).toBeDefined();
    expect(aimed!.angleTo(index.tip.getWorldQuaternion(new THREE.Quaternion()))).toBeLessThan(THREE.MathUtils.degToRad(5));
    expect(THREE.MathUtils.radToDeg(accumulatedRoll)).toBeLessThan(8);
    accumulatedRoll = 0;
    signedRoll = 0;
    const clock = cube.twister.strokeEasing?.('z', layers, dir);
    if (typeof clock !== 'function') throw new Error('Missing wide front nail timing');
    // Keep the nail bearing through the extended push at the existing playback speed.
    expect(clock(.40) * 90).toBeLessThan(WIDE_FRONT_NAIL_RELEASE_DEGREES);
    expect(clock(.43) * 90).toBeGreaterThan(WIDE_FRONT_NAIL_RELEASE_DEGREES);
    expect((clock(.42) - clock(.40)) * 90).toBeLessThan(2.1);
    const seatedKnuckleZ = index.root.getWorldPosition(rootPosition).z;
    const wrist = model.group.matrixWorld.clone();
    const active = new FingerSurfaceSampler(model);
    const support = new FingerSurfaceSampler(frame.models[other]);
    const front = new THREE.Vector3(0, 0, 1);
    const releasePoint = new THREE.Vector3();
    const latePushStart = new THREE.Vector3();
    let latePushRootZ = 0;
    const finalPushDirection = new THREE.Vector3();
    const releaseRoot = new THREE.Vector3();
    let rearmostKnuckleZ = Infinity;
    const previousKnuckle = new THREE.Vector3();
    let releaseTravel = 0;
    const saddle = firstWebContour(model, 'saddle');
    let previousSaddleFold = 0;
    let withdrawalLength = 0;
    const trackWithdrawal = () => {
      nail.localToWorld(current.copy(nailCenter));
      withdrawalLength += current.distanceTo(previous);
      previous.copy(current);
    };
    for (const { group } of turns) group.drag();
    // Equal increments of angle under load and time after drop expose single-frame jolts.
    const jointDeltas = (positionAtFrame: () => THREE.Vector3, limit: number) => {
      let lastPosition: THREE.Vector3 | undefined, lastDelta: THREE.Vector3 | undefined;
      return () => {
        const position = positionAtFrame();
        if (lastPosition) {
          const delta = position.clone().sub(lastPosition);
          if (lastDelta) expect(delta.distanceTo(lastDelta)).toBeLessThan(limit * proximalLength);
          lastDelta = delta;
        }
        lastPosition = position;
      };
    };
    const pipPosition = () => index.mid.getWorldPosition(new THREE.Vector3());
    const checkPushPip = jointDeltas(pipPosition, .022);
    const checkPushTip = jointDeltas(fingertip, .022);
    const checkSeating = jointDeltas(pipPosition, .006);
    const tangentAt = (point: THREE.Vector3) => new THREE.Vector3(dir * point.y, -dir * point.x, 0);
    let previousPushTip = fingertip(), previousPushStep: THREE.Vector3 | undefined;
    let highestPushTip = fingertip().y;
    const checkReleaseTip = jointDeltas(fingertip, .0042);
    const checkReleaseRoot = jointDeltas(() => index.root.getWorldPosition(new THREE.Vector3()), .013);
    let lowestPipY = Infinity;
    let rearmostDipZ = Infinity, lowestNailY = Infinity;
    let previousTipHeight = 0, upwardReturnTravel = 0;
    let previousPipBend = 0, previousDipBend = 0, extraPipBend = 0, extraDipBend = 0;
    const bearingPatch = (surface: THREE.Vector3[]) => surface.filter(v =>
      -dir * v.x - 96 <= 2.5 && Math.abs(v.y - 61) <= 16 &&
      (Math.abs(v.z - 25) <= 5 || Math.abs(v.z - 39) <= 5));
    const nailBearing = (angle: number) => {
      const patch = bearingPatch(nailVertices(nail).map(v => v.applyAxisAngle(front, angle)));
      expect(patch.length).toBeGreaterThan(0);
      return patch.reduce((sum, vertex) => sum.add(vertex), new THREE.Vector3())
        .divideScalar(patch.length).applyAxisAngle(front, -angle);
    };
    const seatedBearing = nailBearing(0);
    let previousBearing = { local: nail.worldToLocal(seatedBearing.clone()), world: seatedBearing };
    const jointPositions = () => [
      index.root.getWorldPosition(new THREE.Vector3()), pipPosition(),
      index.tip.getWorldPosition(new THREE.Vector3()), fingertip(),
    ];
    let previousJoints = jointPositions();
    const sidewaysTravel = [0, 0, 0, 0];
    const reverseTravel = [0, 0, 0, 0];
    // Check continuous nail seating into release and the first two degrees of root-led withdrawal.
    const turnSamples = Array.from({ length: 90 }, (_, i) => i + 1).flatMap(degree =>
      degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES + 2
        ? [degree - .75, degree - .5, degree - .25, degree] : [degree]);
    for (const degree of turnSamples) {
      const angle = dir * THREE.MathUtils.degToRad(degree);
      for (const { group } of turns) group.angle = angle;
      rig.tick(8);
      if (degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES) {
        const bearing = nailBearing(angle);
        const onset = degree <= 8;
        const seatedPush = degree <= 4;
        // Track a material point as the load moves across the nail edge.
        const moved = nail.localToWorld(previousBearing.local.clone());
        const tangentAtMidpoint = tangentAt(moved.clone().lerp(previousBearing.world, .5));
        expect(rootBend()).toBeLessThan(THREE.MathUtils.degToRad(22));
        const direction = tangentAtMidpoint.clone().normalize();
        const joints = jointPositions();
        joints.forEach((position, i) => {
          const delta = position.clone().sub(previousJoints[i]);
          const advance = delta.dot(direction);
          reverseTravel[i] += Math.max(0, -advance);
          sidewaysTravel[i] += delta.addScaledVector(direction, -advance).length();
        });
        previousJoints = joints;
        const travel = moved.sub(previousBearing.world);
        expect(travel.angleTo(tangentAtMidpoint)).toBeLessThan(THREE.MathUtils.degToRad(seatedPush ? 10.2 : onset ? 11.5 : 14));
        previousBearing = { local: nail.worldToLocal(bearing.clone()), world: bearing };
        const tip = fingertip();
        const step = tip.clone().sub(previousPushTip);
        if (onset) {
          expect(step.angleTo(tangentAtMidpoint)).toBeLessThan(THREE.MathUtils.degToRad(seatedPush ? 8.2 : 15.5));
          expect(saddle().fold).toBeLessThan(20.5);
        }
        if (previousPushStep)
          expect(step.angleTo(previousPushStep)).toBeLessThan(THREE.MathUtils.degToRad(seatedPush ? 1.65 : onset ? 2.1 : 6));
        previousPushTip = tip;
        previousPushStep = step;
        // The trajectory uses quarter-degree samples. The full skin and axial-roll
        // regressions below use their original cadence, including the release window.
        if (!Number.isInteger(degree) && degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES - 2) continue;
      }
      if (degree >= 60 && degree <= 80) {
        const height = fingertip().y;
        if (degree > 60) upwardReturnTravel += Math.max(0, height - previousTipHeight);
        previousTipHeight = height;
      }
      expect(frame.active?.layers).toEqual(expect.arrayContaining(layers));
      expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand, finger: 'index', style: 'frontIndexNail' });
      expect(model.group.matrixWorld.elements).toEqual(wrist.elements);
      sampleTip();
      // Keep a rearward lean through release, then reopen the finger toward home.
      if (degree > WIDE_FRONT_NAIL_RELEASE_DEGREES) {
        const minRearTilt = degree <= 34 ? 4 + (degree - WIDE_FRONT_NAIL_RELEASE_DEGREES) : degree <= 40 ? 9 : 14;
        expect(proximalDirection().z).toBeLessThan(-Math.sin(THREE.MathUtils.degToRad(minRearTilt)));
      }
      expect(rootBend()).toBeLessThan(THREE.MathUtils.degToRad(37));
      const middle = model.fingers.middle;
      const middleDirection = middle.mid.position.clone().transformDirection(middle.root.matrixWorld);
      const opening = proximalDirection().angleTo(middleDirection);
      expect(opening).toBeLessThan(THREE.MathUtils.degToRad(29.5));
      if (degree === 16) expect(opening).toBeLessThan(THREE.MathUtils.degToRad(26.6));
      if (degree === 48) {
        const middlePip = middle.mid.getWorldPosition(new THREE.Vector3());
        expect(pipPosition().distanceTo(middlePip)).toBeLessThan(1.55 * proximalLength);
      }
      if (degree >= 77 && degree <= 88) {
        const brace = new FingerObstacle(active.sampleWithNail('middle'));
        expect(brace.intersections(active.sampleWithNail('index')), 'return clearance at ' + degree).toBe(0);
      }
      if (degree === 28) {
        nail.localToWorld(latePushStart.copy(nailCenter));
        latePushRootZ = index.root.getWorldPosition(rootPosition).z;
      }
      if (degree === WIDE_FRONT_NAIL_RELEASE_DEGREES - 1)
        nail.localToWorld(finalPushDirection.copy(nailCenter));
      if (degree === WIDE_FRONT_NAIL_RELEASE_DEGREES) {
        nail.localToWorld(releasePoint.copy(nailCenter));
        finalPushDirection.subVectors(releasePoint, finalPushDirection);
        // The nail advances around the layer axis while both edges still bear.
        const advance = Math.atan2(latePushStart.x * releasePoint.y - latePushStart.y * releasePoint.x,
          latePushStart.x * releasePoint.x + latePushStart.y * releasePoint.y);
        expect(-dir * THREE.MathUtils.radToDeg(advance)).toBeGreaterThan(1);
        previous.copy(releasePoint);
        index.root.getWorldPosition(releaseRoot);
        expect(releaseRoot.z - latePushRootZ).toBeLessThan(.05 * proximalLength);
        rearmostKnuckleZ = releaseRoot.z;
        previousKnuckle.copy(releaseRoot);
        previousSaddleFold = saddle().fold;
        expect(previousSaddleFold).toBeLessThan(23);
      } else if (degree > WIDE_FRONT_NAIL_RELEASE_DEGREES) {
        trackWithdrawal();
        if (degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES + 10) {
          const z = index.root.getWorldPosition(rootPosition).z;
          if (degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES + 2) {
            releaseTravel += previousKnuckle.distanceTo(rootPosition);
            previousKnuckle.copy(rootPosition);
            if (degree === WIDE_FRONT_NAIL_RELEASE_DEGREES + 2)
              expect(releaseTravel).toBeLessThan(1.05 * releaseRoot.distanceTo(rootPosition));
          }
          rearmostKnuckleZ = Math.min(rearmostKnuckleZ, z);
          expect(z - rearmostKnuckleZ).toBeLessThan(.01 * proximalLength);
          if (degree === WIDE_FRONT_NAIL_RELEASE_DEGREES + 4)
            expect(releaseRoot.z - z).toBeGreaterThan(.12 * proximalLength);
        }
        if (degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES + 4) {
          const fold = saddle().fold;
          expect(Math.abs(fold - previousSaddleFold)).toBeLessThan(4);
          previousSaddleFold = fold;
        }
        // The MCP eases out of contact before the chain clears the turning corner.
        if (degree === WIDE_FRONT_NAIL_RELEASE_DEGREES + 1) {
          expect(index.root.getWorldPosition(rootPosition).distanceTo(releaseRoot)).toBeLessThan(.10 * proximalLength);
          const departing = current.clone().sub(releasePoint);
          expect(departing.angleTo(finalPushDirection)).toBeLessThan(THREE.MathUtils.degToRad(45));
        }
        if (degree === WIDE_FRONT_NAIL_RELEASE_DEGREES + 12)
          expect(withdrawalLength).toBeLessThan(1.08 * current.distanceTo(releasePoint));
      }
      if (degree >= 50) expect(index.root.getWorldPosition(rootPosition).distanceTo(restingRoot)).toBeLessThan(proximalLength);
      if (degree >= 80) expect(Math.abs(index.tip.rotation.y)).toBeLessThan(THREE.MathUtils.degToRad(38));
      expect(Math.abs(THREE.MathUtils.radToDeg(signedRoll))).toBeLessThan(1.5);
      if (degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES) {
        // The seam rises on either hand. A seated nail can mask a dip of the fingertip.
        const tipHeight = fingertip().y;
        expect(highestPushTip - tipHeight).toBeLessThan(.008 * proximalLength);
        highestPushTip = Math.max(highestPushTip, tipHeight);
        if (Number.isInteger(degree)) {
          checkPushPip();
          checkPushTip();
        }
      }
      if (degree > WIDE_FRONT_NAIL_RELEASE_DEGREES - 2 && degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES + 2) {
        checkReleaseRoot();
        checkReleaseTip();
      }
      if (degree >= 50 && degree <= 80) {
        // A smooth PIP can hide the last joint reversing toward F during withdrawal.
        const dipZ = index.tip.getWorldPosition(rootPosition).z;
        const nailY = nail.localToWorld(nailCenter.clone()).y;
        rearmostDipZ = Math.min(rearmostDipZ, dipZ);
        lowestNailY = Math.min(lowestNailY, nailY);
        expect(dipZ - rearmostDipZ).toBeLessThan(.025 * proximalLength);
        expect(nailY - lowestNailY).toBeLessThan(.045 * proximalLength);
      }
      if (degree >= 55 && degree <= 75) {
        const y = index.mid.getWorldPosition(new THREE.Vector3()).y;
        lowestPipY = Math.min(lowestPipY, y);
        expect(y - lowestPipY).toBeLessThan(.06 * proximalLength);
      }
      const middleRay = index.tip.position.clone().transformDirection(index.mid.matrixWorld);
      const distalRay = shaft.clone().transformDirection(index.tip.matrixWorld);
      const dipFlexion = middleRay.angleTo(distalRay);
      if (degree >= 54 && degree <= 82) {
        const pipFlexion = proximalDirection().angleTo(middleRay);
        if (degree > 54) {
          extraPipBend += Math.max(0, pipFlexion - previousPipBend);
          extraDipBend += Math.max(0, dipFlexion - previousDipBend);
        }
        previousPipBend = pipFlexion;
        previousDipBend = dipFlexion;
      }
      // After release the layer coasts while the fingertip opens toward the home grip.
      if (degree > WIDE_FRONT_NAIL_RELEASE_DEGREES)
        expect(distalRay.z).toBeLessThan(Math.sin(THREE.MathUtils.degToRad(48)));
      if (degree >= 57 && degree <= 64)
        expect(dipFlexion).toBeLessThan(THREE.MathUtils.degToRad(30));
      if (degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES) {
        // In cube space +Z points to F on either hand.
        expect(distalRay.z).toBeLessThan(0);
        if (degree >= 28) expect(dipFlexion).toBeLessThan(THREE.MathUtils.degToRad(52));
        expect(proximalDirection().z).toBeLessThan(0);
        const pipFlexion = proximalDirection().angleTo(middleRay);
        expect(Math.abs(pipFlexion - dipFlexion)).toBeLessThan(THREE.MathUtils.degToRad(25));
        // Allow the proximal segment to follow the descending tangent relative to the hand.
        const lastPush = THREE.MathUtils.smoothstep(degree, 23, WIDE_FRONT_NAIL_RELEASE_DEGREES - .5);
        const elevationLimit = 5.5 + 9.5 * Math.max(0, 1 - degree / 16) + 3.3 * lastPush;
        expect(Math.abs(proximalElevation() - homeElevation)).toBeLessThan(THREE.MathUtils.degToRad(elevationLimit));
        const local = index.rootBase.clone().invert().multiply(index.root.quaternion);
        const roll = segmentAxialRotation(local, index.mid.position);
        expect(Math.abs(roll ?? Infinity)).toBeLessThan(THREE.MathUtils.degToRad(22));
      }
      if (degree >= 8 && degree <= 12) {
        // The nail can point toward B while the DIP itself still bows toward F.
        const pip = index.mid.getWorldPosition(new THREE.Vector3());
        const dip = index.tip.getWorldPosition(new THREE.Vector3());
        const plateCenter = nail.localToWorld(nailCenter.clone());
        const middleLength = pip.distanceTo(dip);
        const fraction = middleLength / (middleLength + dip.distanceTo(plateCenter));
        const straightZ = THREE.MathUtils.lerp(pip.z, plateCenter.z, fraction);
        expect(dip.z - straightZ).toBeLessThan(.05 * middleLength);
        expect(rootBend()).toBeLessThan(THREE.MathUtils.degToRad(25));
      }
      // Both sticker edges must move with the nail in the original layer frame.
      const plate = nailVertices(nail);
      if (degree >= 65 && degree <= 82) {
        // Measure the whole plate against the stationary back layer in cube space.
        const clearance = Math.min(...plate.map(v =>
          Math.hypot(Math.max(0, -dir * v.x - 96), Math.max(0, -96 - v.z))));
        expect(clearance).toBeGreaterThan(.12 * proximalLength);
      }
      const nailSurface = plate.map(v => v.applyAxisAngle(front, angle));
      const pads = active.samplePoints('index').filter(v => v.pad).map(v => v.point.applyAxisAngle(front, angle));
      if (degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES) {
        const bearingEdges = bearingPatch(nailSurface);
        const y = bearingEdges.reduce((sum, vertex) => sum + vertex.y, 0) / bearingEdges.length;
        const stickerTangent = tangentAt(new THREE.Vector3(-dir * 96, y, 0).applyAxisAngle(front, -angle));
        const projected = proximalDirection().clone().setZ(0);
        expect(projected.angleTo(stickerTangent)).toBeLessThan(THREE.MathUtils.degToRad(7));
        const forwardTravel = index.root.getWorldPosition(rootPosition).z - seatedKnuckleZ;
        expect(forwardTravel).toBeLessThan(.07 * proximalLength);
        if (degree === 16) {
          // Check the loaded finger's heading at both the knuckle and the distal joint.
          const rootToDip = index.tip.getWorldPosition(new THREE.Vector3())
            .sub(index.root.getWorldPosition(rootPosition));
          expect(rootToDip.angleTo(stickerTangent)).toBeLessThan(THREE.MathUtils.degToRad(32));
          rootToDip.setZ(0);
          expect(projected.angleTo(stickerTangent)).toBeLessThan(THREE.MathUtils.degToRad(3));
          expect(rootToDip.angleTo(stickerTangent)).toBeLessThan(THREE.MathUtils.degToRad(21.5));
        }
      }
      for (const z of [25, 39]) {
        const gap = (points: THREE.Vector3[]) => Math.min(...points
          .filter(v => Math.abs(v.z - z) <= 5 && Math.abs(v.y - 61) <= 16)
          .map(v => -dir * v.x - 96));
        if (degree <= WIDE_FRONT_NAIL_RELEASE_DEGREES) {
          expect(gap(nailSurface)).toBeGreaterThanOrEqual(0);
          expect(gap(nailSurface)).toBeLessThanOrEqual(2.5);
          expect(gap(pads)).toBeGreaterThan(gap(nailSurface));
        } else if (degree >= WIDE_FRONT_NAIL_RELEASE_DEGREES + 10) {
          expect(gap(nailSurface)).toBeGreaterThan(2.5);
        }
      }
      for (const finger of ['index', 'ring'] as const) {
        const bearing = support.samplePoints(finger).filter(({ pad, point }) =>
          pad && Math.abs(point.x) <= 94 && Math.abs(point.y) <= 94);
        const backGap = Math.min(...bearing.map(({ point }) => -96 - point.z));
        expect(backGap).toBeGreaterThanOrEqual(0);
        expect(backGap).toBeLessThanOrEqual(2.5);
      }
    }
    // Measure travel perpendicular to the moving sticker in cell widths.
    // The MCP can pivot in place while the curved distal finger drives the layer.
    [.82, .96, .59, .245].forEach((limit, i) =>
      expect(sidewaysTravel[i] / 64).toBeLessThan(limit));
    [.042, .036, .001, .001].forEach((limit, i) =>
      expect(reverseTravel[i] / 64).toBeLessThan(limit));
    // Summing absolute twist detects back-and-forth rolling even if it cancels at 90°.
    expect(THREE.MathUtils.radToDeg(accumulatedRoll)).toBeLessThan(7);
    for (const { group } of turns) group.drop();
    accumulatedRoll = 0;
    const directReturn = releasePoint.distanceTo(start);
    expect(previous.distanceTo(start)).toBeLessThan(.25 * directReturn);
    const seatingStart = index.tip.getWorldPosition(new THREE.Vector3());
    const lastDip = seatingStart.clone();
    const nailTravelAtLayerStop = withdrawalLength;
    let seatingTravel = 0;
    for (let i = 0; i < 80; i++) {
      rig.tick(8);
      const dip = index.tip.getWorldPosition(rootPosition);
      seatingTravel += lastDip.distanceTo(dip);
      lastDip.copy(dip);
      sampleTip();
      checkFreeSwing(20);
      checkSeating();
      expect(fingertip().z).toBeGreaterThan(homeTipZ - .002 * proximalLength);
      trackWithdrawal();
      const returningWeb = thumbWeb();
      expect(returningWeb.fold).toBeLessThan(16);
      expect(returningWeb.minAreaRatio).toBeGreaterThan(.8);
    }
    expect(seatingTravel).toBeLessThan(1.15 * seatingStart.distanceTo(lastDip));
    // The free finger clears the rear corner once and is nearly home when the layer seats.
    expect(upwardReturnTravel).toBeLessThan(.025 * proximalLength);
    expect(withdrawalLength - nailTravelAtLayerStop).toBeLessThan(.11 * proximalLength);
    // Allow room for the arc while limiting repeated flexion around the corner.
    expect(withdrawalLength).toBeLessThan(2 * directReturn);
    expect(THREE.MathUtils.radToDeg(extraPipBend)).toBeLessThan(4);
    expect(THREE.MathUtils.radToDeg(extraDipBend)).toBeLessThan(3);
    expect(THREE.MathUtils.radToDeg(accumulatedRoll)).toBeLessThan(9);
  } finally { rig.dispose(); cube.dispose(); }
});

it('isolates axial roll from swing around an oblique binding segment', () => {
  const axis = new THREE.Vector3(3, -2, 1);
  const along = axis.clone().normalize();
  const across = new THREE.Vector3().crossVectors(along, new THREE.Vector3(0, 1, 0)).normalize();
  const swing = new THREE.Quaternion().setFromAxisAngle(across, 1.9);
  const roll = new THREE.Quaternion().setFromAxisAngle(along, -.42);
  expect(segmentAxialRotation(swing.clone().multiply(roll), axis)).toBeCloseTo(-.42, 10);
  expect(segmentAxialRotation(swing, axis)).toBeCloseTo(0, 10);
  expect(segmentAxialRotation(swing.setFromAxisAngle(across, Math.PI), axis)).toBeNull();
});

vi.mock('@/app/[lang]/sim/engine/hands/handModelMano', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handModelMano')>(),
  loadManoHand: async (side: 1 | -1, material: THREE.Material) =>
    buildManoHand(JSON.parse(readFileSync(asset(side), 'utf8')), side, material),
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

// Signed distance to the face, edge and corner planes of the 64-unit render mesh.
function beveledPieceDepth(x: number, y: number, z: number) {
  return Math.min(32 - Math.max(x, y, z), (61 - Math.max(x + y, y + z, x + z)) / Math.SQRT2,
    (90 - x - y - z) / Math.sqrt(3));
}

function nailVertices(nail: THREE.Mesh) {
  const positions = nail.geometry.getAttribute('position');
  return Array.from({ length: positions.count }, (_, i) =>
    new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(nail.matrixWorld));
}

function nailSurface(nail: THREE.Mesh, points = nailVertices(nail)) {
  const normals = nail.geometry.getAttribute('normal');
  return points.map((point, vertex) => ({ point, vertex, pad: normals.getZ(vertex) < -.5 }));
}

function nailFacesFromPoints(nail: THREE.Mesh, points = nailVertices(nail)) {
  const index = nail.geometry.index!, faces = [];
  for (let i = 0; i < index.count; i += 3) {
    const triangle = new THREE.Triangle(points[index.getX(i)], points[index.getX(i + 1)], points[index.getX(i + 2)]);
    faces.push({ triangle, box: new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]) });
  }
  return faces;
}

describe.runIf(haveBothHands)('R U anticipation with real MANO skin', () => {
  it('keeps the calibrated little-finger lengths and D-prime double contact when switching orders', async () => {
    const rig = new HandsRig();
    const cubes = [new Cube(4), new Cube(3), new Cube(2), new Cube(3), new Cube(4)];
    const originalLengths: Record<'R' | 'L', number[]> = { R: [], L: [] };
    try {
      rig.setEnabled(true);
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      for (const cube of cubes) {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.tick(0);
        for (const side of ['L', 'R'] as const) {
          const lengths = frame.models[side].fingers.pinky.segLens, native = originalLengths[side];
          if (!native.length) native.push(...lengths);
          const extended = cube.order === 3 || cube.order === 2 && side === 'L';
          for (const [i, length] of lengths.entries()) {
            expect(length / native[i], side + ' on order ' + cube.order).toBeCloseTo(extended ? 1.12 : 1, 8);
          }
        }
        if (cube.order === 3) {
          const action = new TwistAction("D'2");
          expect(action.value).toBe("D2'");
          rig.setGrips(gripQuat('home'), gripQuat('home'), undefined, false, action.value);
          const [{ group, twist }] = cube.table.convert(action);
          const direction = twist > 0 ? 1 : -1;
          rig.prepareTwist('y', [0], direction, 2);
          group.drag();
          group.angle = Math.sign(twist) * Math.PI / 2;
          rig.tick(16);
          const points = new FingerSurfaceSampler(frame.models.R).samplePoints('pinky');
          const ids = measureIndexContact(points, readDiagnosticPieces(cube), 32 * (1 - cube.instancedRenderer.stickerGap)).contacts.map(c => c.stickerId);
          expect(ids).toContain('L6');
          group.drop();
        }
      }
    } finally {
      rig.dispose();
      for (const cube of cubes) cube.dispose();
    }
  });

  const pinchCases = [
    { hand: 'R', supportHand: 'L', thumb: 'F8', middle: 'B6', braceThumb: 'F3', braceMiddle: 'B5',
      ringSticker: 'U5', home: homeLeft, moves: ['R2', "U'", "S'", "U2'", 'S', "U'", 'R2'] },
    { hand: 'L', supportHand: 'R', thumb: 'F6', middle: 'B8', braceThumb: 'F5', braceMiddle: 'B3',
      ringSticker: 'U3', home: homeRight, moves: ["L2'", 'U', 'S', 'U2', "S'", 'U', "L2'"] },
  ] as const;
  it.each(pinchCases)('holds the $hand corner pinch through the seven-step ring flick', async spec => {
    const cube = new Cube(3), reference = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(next => { frame = next; });
      rig.bindCornerPinch(cube, 0, spec.hand);
      rig.tick(0);
      const skin = new FingerSurfaceSampler(frame.models[spec.hand]);
      const support = new FingerSurfaceSampler(frame.models[spec.supportHand]);
      const home = spec.home(3);
      const checkGrip = () => {
        expect(frame.grips[spec.supportHand]).toBe('home');
        expect(frame.models[spec.supportHand].group.position.toArray()).toEqual(home.pos.toArray());
        expect(frame.models[spec.supportHand].group.quaternion.toArray()).toEqual(home.quat.toArray());
        const pieces = readDiagnosticPieces(cube);
        for (const [finger, slot] of [['thumb', spec.braceThumb], ['middle', spec.braceMiddle]] as const) {
          const hits = measureIndexContact(support.samplePoints(finger), pieces).contacts;
          expect(hits.map(hit => hit.currentSlot), finger).toContain(slot);
        }
        for (const [finger, sticker] of [['thumb', spec.thumb], ['middle', spec.middle]] as const) {
          const hits = measureIndexContact(skin.samplePoints(finger), pieces).contacts;
          expect(hits.map(hit => hit.stickerId), finger).toContain(sticker);
        }
        return pieces;
      };
      const { moves } = spec;
      for (const [step, move] of moves.entries()) {
        const action = new TwistAction(move);
        const [{ group, twist }] = cube.table.convert(action);
        const prepare = () => rig.prepareCornerPinch(cube, step, spec.hand)
          || rig.prepareTwist(group.axis as Axis, [group.layer], twist > 0 ? 1 : -1, Math.abs(twist));
        for (let i = 0; i < 180 && prepare(); i++) { rig.tick(16); checkGrip(); }
        expect(prepare()).toBe(false);
        // Capture the material sticker in the first slice's upper slot after U has moved it.
        let sliceSticker: string | undefined;
        if (step === 2) {
          const slot = spec.hand === 'R' ? 'U3' : 'U5';
          const contacts = measureIndexContact(support.samplePoints('index'), checkGrip()).contacts;
          sliceSticker = contacts.find(hit => hit.currentSlot === slot)?.stickerId;
          expect(sliceSticker).toBeDefined();
        }
        expect(cube.twister.twist(action, false, false, 45)).toBe(true);
        let ringDriving = false;
        for (let i = 0; cube.busy && i < 100; i++) {
          tweener.update(1);
          rig.tick(16);
          const pieces = checkGrip();
          if (step === 2 && frame.active && Math.abs(frame.active.angle) <= Math.PI / 4) {
            expect(frame.active.gesture).toMatchObject({ kind: 'flick', hand: spec.supportHand, finger: 'index' });
            const hits = measureIndexContact(support.samplePoints('index'), pieces).contacts;
            expect(hits.map(hit => hit.stickerId)).toContain(sliceSticker);
          }
          if (step === 4 && frame.active && Math.abs(frame.active.angle) <= Math.PI / 4) {
            expect(frame.active.gesture).toMatchObject({ kind: 'flick', hand: spec.hand, finger: 'ring' });
            const hits = measureIndexContact(skin.samplePoints('ring'), pieces).contacts;
            expect(hits.map(hit => hit.stickerId)).toContain(spec.ringSticker);
            ringDriving = true;
          }
        }
        if (step === 4) expect(ringDriving).toBe(true);
        reference.twister.twist(action, true, false);
        expect(cube.serializePictureFacelets()).toEqual(reference.serializePictureFacelets());
        for (let i = 0; i < 50; i++) rig.tick(16);
        checkGrip();
      }

      // A trailing AUF releases the corner grip before the index takes over.
      // Rolling back across the boundary must re-seat the original material stickers.
      const auf = new TwistAction(spec.hand === 'L' ? "U'" : 'U');
      for (const reverse of [false, true]) {
        const action = reverse ? new TwistAction(auf.sign, !auf.reverse, auf.times) : auf;
        const [{ group, twist }] = cube.table.convert(action);
        const prepare = () => rig.prepareCornerPinch(cube, moves.length, spec.hand, reverse)
          || rig.prepareTwist(group.axis as Axis, [group.layer], twist > 0 ? 1 : -1, 1);
        if (!reverse) expect(prepare()).toBe(true);
        for (let i = 0; i < 120 && prepare(); i++) rig.tick(16);
        expect(prepare()).toBe(false);
        expect(cube.twister.twist(action, false, false, 45)).toBe(true);
        let checked = false;
        for (let i = 0; cube.busy && i < 100; i++) {
          tweener.update(1);
          rig.tick(16);
          if (frame.active?.gesture && Math.abs(frame.active.angle) > .1) {
            expect(frame.active.gesture).toMatchObject({ kind: 'flick', finger: 'index',
              hand: reverse ? spec.supportHand : spec.hand });
            checked = true;
          }
        }
        expect(checked).toBe(true);
        reference.twister.twist(action, true, false);
        expect(cube.serializePictureFacelets()).toEqual(reference.serializePictureFacelets());
        for (let i = 0; i < 50; i++) rig.tick(16);
      }
      expect(rig.prepareCornerPinch(cube, moves.length - 1, spec.hand, true)).toBe(true);
      for (let i = 0; i < 120 && rig.prepareCornerPinch(cube, moves.length - 1, spec.hand, true); i++) rig.tick(16);
      expect(rig.prepareCornerPinch(cube, moves.length - 1, spec.hand, true)).toBe(false);
      checkGrip();
    } finally { rig.dispose(); cube.dispose(); reference.dispose(); }
  });

  it.each(pinchCases)('restores the $hand pinch contacts when seeking on a scrambled cube', async spec => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(next => { frame = next; });
      const { moves } = spec;
      const supportHome = spec.home(3);
      const expected = new Map<string, string>();
      for (const step of [0, 5, 2, 7, 4, 1, 6, 3]) {
        cube.twister.setup("B D' F R");
        for (const token of moves.slice(0, step)) cube.twister.twist(new TwistAction(token), true, true);
        const home = new THREE.Quaternion();
        rig.setGrips(home, home);
        rig.bindCornerPinch(cube, step, spec.hand);
        rig.tick(0);
        expect(frame.models[spec.supportHand].group.position.toArray()).toEqual(supportHome.pos.toArray());
        expect(frame.models[spec.supportHand].group.quaternion.toArray()).toEqual(supportHome.quat.toArray());
        const skin = new FingerSurfaceSampler(frame.models[spec.hand]), pieces = readDiagnosticPieces(cube);
        for (const [finger, slot] of [['thumb', spec.thumb], ['middle', spec.middle]] as const) {
          const { contacts } = measureIndexContact(skin.samplePoints(finger), pieces);
          if (!step) expected.set(finger, contacts.find(c => c.currentSlot === slot)!.stickerId);
          expect(contacts.map(c => c.stickerId)).toContain(expected.get(finger));
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([2, 4] as const)('drives the plain thumb comparison with the opposing index pad on order %i', async order => {
    const rig = new HandsRig(), cube = new Cube(order);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      for (const dir of [1, -1] as const) {
        const move = dir === 1 ? 'F' : "F'";
        const example = thumbComparisons[order][move]!;
        const hand = dir === 1 ? 'R' : 'L';
        rig.setGrips(gripQuat('home'), gripQuat('home'));
        rig.tick(16);
        const model = frame.models[hand];
        const skin = new FingerSurfaceSampler(model);
        const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
        cube.updateWorldMatrix(true, false);
        const toCube = cube.matrixWorld.clone().invert();
        const measure = () => {
          const surface = skin.samplePoints('index').concat(nailVertices(nail).map((point, vertex) => ({ point, vertex, pad: false })));
          for (const sample of surface) sample.point.applyMatrix4(toCube);
          return measureIndexContact(surface, readDiagnosticPieces(cube), 32 * (1 - cube.instancedRenderer.stickerGap));
        };
        const prepare = () => rig.prepareTwist('z', [order - 1], dir, 1, false);
        for (let i = 0; i < 120 && prepare(); i++) {
          rig.tick(16);
          if (order === 4) expect(measure().penetration.depthU, 'approach ' + move + ' ' + i).toBeLessThanOrEqual(.1);
        }
        expect(prepare()).toBe(false);
        expect(cube.twister.twist(new TwistAction(example.reference), false, false, 360, 'linear')).toBe(true);
        let drivenFrames = 0;
        for (let tick = 0; cube.busy && tick <= 360; tick++) {
          tweener.update(1);
          rig.tick(16);
          if (!cube.busy) break;
          const degrees = THREE.MathUtils.radToDeg(Math.abs(z[order - 1].angle));
          expect(frame.active?.gesture).toMatchObject({ hand, finger: 'index', style: 'topPush' });
          const measurement = measure();
          if (order === 4) expect(measurement.penetration.depthU, move + ' at ' + degrees).toBeLessThanOrEqual(.1);
          if (degrees <= 60) {
            expect(measurement.contacts.map(c => c.stickerId), move + ' at ' + degrees).toContain(example.ordinary.cues[0].sticker);
            drivenFrames++;
          }
        }
        expect(cube.busy).toBe(false);
        expect(drivenFrames).toBeGreaterThan(235);
        for (let i = 0; i < 80; i++) {
          rig.tick(16);
          if (order === 4) expect(measure().penetration.depthU, 'return ' + move + ' ' + i).toBeLessThanOrEqual(.1);
        }
        cube.reset();
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([2, 4] as const)('honours the thumb mark and samples its front corner on order %i', async order => {
    const rig = new HandsRig(), cube = new Cube(order);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const trace = new GestureContactTrace();
      rig.subscribeDiagnostics(frame => trace.observe(frame, cube));
      for (const dir of [1, -1] as const) {
        const pose = simulateGrips([{ side: 'L', grip: 'home' }, { side: 'R', grip: 'home' }], order);
        rig.setGrips(pose.R, pose.L, pose.wristAngles);
        const prepare = () => rig.prepareTwist('z', [order - 1], dir, 1, false, undefined, false, { finger: 'thumb' });
        for (let i = 0; i < 80 && prepare(); i++) rig.tick(16);
        expect(rig.getMarkedMotionProblem()).toBeNull();
        expect(prepare()).toBe(false);
        const hand = dir === 1 ? 'L' : 'R';
        expect(rig.gripNames()[hand]).toBe('down');
        trace.clear();
        cube.twister.twist(new TwistAction(dir === 1 ? 'F' : "F'"), false, false, 90);
        for (let i = 0; cube.busy && i < 180; i++) { tweener.update(1); rig.tick(16); }
        const start = thumbComparisons[order][dir === 1 ? 'F' : "F'"]!.marked.cues[0].sticker;
        expect(trace.read().some(row => row.role === 'active' && row.hand === hand && row.finger === 'thumb'
          && Math.abs(row.angle) <= Math.PI / 8 && row.surface === 'pad' && row.geometry.contact?.sticker === start)).toBe(true);
        for (let i = 0; i < 80; i++) rig.tick(16);
        expect(rig.gripNames()).toEqual({ L: 'home', R: 'home' });
        expect(rig.prepareTwist('z', [order - 1], dir, 1, false, undefined, false,
          { finger: 'thumb', contact: 'nail' })).toBe(true);
        expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
        cube.reset();
      }
      if (order === 4) {
        for (const layers of [[1], [2], [1, 2]]) {
          expect(rig.prepareTwist('x', layers, 1, 2, false, undefined, false, { contact: 'nail' })).toBe(true);
          expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
        }
      }
      // Lower half turns have neither an explicit middle relay nor a nail stroke.
      for (const mark of [{ finger: 'middle' }, { contact: 'nail' }] as const) {
        expect(rig.prepareTwist('y', [0], 1, 2, false, undefined, false, mark)).toBe(true);
        expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
      }
      for (const [layers, quarters] of [[[order - 1], 2], [[order - 2, order - 1], 1], [[order - 2], 1]] as const) {
        expect(rig.prepareTwist('z', [...layers], 1, quarters, false, undefined, false, { finger: 'thumb' })).toBe(true);
        expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('lists nail-start methods separately from the four push moves', () => {
    const expected = {
      2: [],
      3: ['U', "U'", 'F', "F'", 'B', "B'", 'D', "D'", 'u', "u'", 'f', "f'", 'b', "b'",
        'M', 'E', "E'", 'E2', "E2'", 'S', "S'", 'S2', "S2'"],
      4: ["2R2'", '2L2'],
    };
    for (const order of [2, 3, 4] as const) for (const L of gripNames) for (const R of gripNames) {
      const nail = techniqueMoves(order, 'nail', { L, R });
      expect(new Set(nail.map(c => c.move))).toEqual(new Set(expected[order]));
      for (const choice of nail) for (const method of choice.methods) {
        expect(method.startsOnNail && !method.rollsToNail && method.move === choice.move).toBe(true);
        expect(method.push).toBeFalsy();
      }
      if (order === 3) for (const move of ['E', "E'"]) {
        const methods = nail.find(choice => choice.move === move)!.methods;
        expect(methods).toHaveLength(1);
        expect(methods[0]).toMatchObject({ hand: move === 'E' ? 'R' : 'L', finger: 'index', marks: ['u'], setup: [] });
      }
      if (order === 3) for (const name of ['F', "F'"]) {
        const methods = nail.find(choice => choice.move === name)!.methods;
        for (const method of methods) expect(method).toMatchObject({ hand: name === 'F' ? 'L' : 'R', finger: 'index', startSticker: name === 'F' ? 'L2' : 'R0' });
      }
      const middle = techniqueMoves(order, 'middle', { L, R });
      expect(middle.filter(c => c.nailOverlay).map(c => c.move).sort())
        .toEqual(order === 3 ? ['b', "b'", 'u', "u'"] : []);
      expect(techniqueMoves(order, 'thumb', { L, R }).some(c => c.nailOverlay)).toBe(false);
      if (order === 3) for (const move of ['f', "f'"]) {
        const method = middle.find(c => c.move === move && !c.nailOverlay)?.methods[0];
        expect(method).toMatchObject({ hand: move === 'f' ? 'R' : 'L', finger: 'middle', marks: ['s'] });
      }
    }
  });

  it('carries only the three middle-grip wrist strokes in the unmarked OLL 34 sequence', () => {
    const items = ['Fw', 'R', "Fw'", "U'", "Rw'", "U'", 'R', 'U', "M'"].map(token =>
      ({ kind: 'move', action: new TwistAction(token) } as const));
    const stages = (list: ReturnType<typeof withFormulaLessons>) =>
      list.map(it => it.kind === 'move' ? it.wristStroke : undefined);
    expect(stages(withFormulaLessons(3, items))).toEqual([undefined, undefined, 0, 1, 2, undefined, undefined, undefined, undefined]);
    const connections = (list: ReturnType<typeof withFormulaLessons>) =>
      list.flatMap((it, i) => it.kind === 'move' && it.wristConnection ? [[i + 1, it.wristConnection]] : []);
    expect(connections(withFormulaLessons(3, items))).toEqual([[1, 'hold-front-index'], [6, 'land-down']]);
    expect(connections(withFormulaLessons(3, items.map((it, i) => i === 0 ? { ...it, ftn: 'U8' } : it)))).toEqual([]);
    expect(connections(withFormulaLessons(4, items))).toEqual([]);
    expect(stages(withFormulaLessons(4, items)).every(v => v === undefined)).toBe(true);
    expect(stages(withFormulaLessons(3, items.map((it, i) => i === 3 ? { ...it, ftn: 'U6' } : it)))
      .every(v => v === undefined)).toBe(true);
  });

  it('carries a two-column grip only between compatible wide turns', () => {
    const move = (token: string) => ({ kind: 'move', action: new TwistAction(token) } as const);
    const phases = (items: Parameters<typeof withFormulaLessons>[1], order: 3 | 4 = 3) =>
      withFormulaLessons(order, items).map(it => it.kind === 'move' ? it.wideColumnHold : undefined);
    expect(phases(['r', "Rw'"].map(move))).toEqual([undefined, 'R']);
    expect(phases(["r", "U2'", "Rw'"].map(move))).toEqual([undefined, 'R', undefined]);
    expect(phases(["Lw'", 'U2', "U'", 'l'].map(move))).toEqual([undefined, 'L', 'L', undefined]);
    expect(phases(['r', 'D', "r'"].map(move))).toEqual([undefined, undefined, undefined]);
    expect(phases(['r', 'U', "l'"].map(move))).toEqual([undefined, undefined, undefined]);
    expect(phases([move('r'), { ...move('U'), annotation: { finger: 'middle' } }, move("r'")]))
      .toEqual([undefined, undefined, undefined]);
    for (const [first, upper, last, side] of [['r', "U'", "r'", 'R'], ["l'", 'U', 'l', 'L']] as const) {
      const annotated = { ...move(upper), annotation: { finger: 'middle' as const } };
      const sequence = [move(first), annotated, move(last)];
      expect(phases(sequence)).toEqual([undefined, side, undefined]);
      expect(withFormulaLessons(3, sequence)[1]).toMatchObject({ annotation: annotated.annotation, lesson: { annotation: annotated.annotation } });
    }
    expect(phases(['r', 'U', "r'"].map(move), 4)).toEqual([undefined, undefined, undefined]);
  });

  it('retains the unloaded left U′ hook only through the unmarked OLL 46 handoff', () => {
    const moves = ["R'", "U'", "R'", 'F', 'R', "F'", 'U', 'R'].map(value =>
      ({ kind: 'move' as const, action: new TwistAction(value) }));
    const up = { kind: 'grip', side: 'R', grip: 'up' } as const;
    const phases = (items: Parameters<typeof withFormulaLessons>[1]) =>
      withFormulaLessons(3, items).flatMap(it => it.kind === 'move' && it.upperFrontRelay ? [it.upperFrontRelay] : []);
    expect(phases([up, ...moves])).toEqual(['unload', 'hold', 'hold', 'prepare']);
    expect(phases(moves)).toEqual([]);
    expect(phases([up, ...moves.map((it, i) => i === 5 ? { ...it, ftn: 'R0' } : it)])).toEqual([]);
  });

  it('resolves wide aliases from written grips and preserves independent FTN paths', () => {
    const wide = { kind: 'move', action: new TwistAction("Uw'"), annotation: { finger: 'middle' } } as const;
    const explicitPath = { ...wide, ftn: 'B5' };
    const start = { L: 'up', R: 'down' } as const;
    const method = techniqueMoves(3, 'middle', start).find(m => m.move === "u'" && !m.nailOverlay)!.methods[0];
    const entry: LessonMethod['pose'] = { ...start };
    for (const step of lessonSetup(method)) entry[step.side] = step.grip;
    const result = withFormulaLessons(3, [{ kind: 'grip', side: 'L', grip: start.L },
      { kind: 'grip', side: 'R', grip: start.R }, { kind: 'move', action: new TwistAction('R') }, wide, explicitPath]);
    expect(result[3]).toMatchObject({ lesson: { entry, annotation: { finger: 'middle' } } });
    expect(result[4]).toBe(explicitPath);
    expect(result[2]).not.toHaveProperty('lesson');
  });

  it('keeps the right wrist down and the index nail on R3 for the marked F′ after R′', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      rig.tick(0);
      const action = new TwistAction("F'");
      const lesson = formulaLesson(3, homePose, { kind: 'move', action, annotation: { contact: 'nail' } })!;
      const preceding = new TwistAction("R'");
      const first = cube.table.convert(preceding)[0];
      const next = cube.table.convert(action)[0];
      rig.stageFollowing({ axis: 'x', layers: [2], dir: first.twist > 0 ? 1 : -1, quarters: 1 },
        { axis: 'z', layers: [2], dir: -1, quarters: 1, annotation: lesson.annotation, entry: lesson.entry });
      const regrips = vi.spyOn(rig, 'regrip');
      expect(cube.twister.twist(preceding, false, false, 30)).toBe(true);
      while (cube.busy) { tweener.update(1); rig.tick(16); }
      expect(rig.gripNames()).toEqual({ R: 'down', L: 'home' });
      const prepare = () => rig.prepareLessonEntry(lesson.entry) ||
        rig.prepareTwist('z', [2], -1, 1, false, undefined, false, lesson.annotation);
      for (let i = 0; i < 120 && prepare(); i++) rig.tick(16);
      expect(prepare()).toBe(false);
      const identity = new THREE.Matrix4(), index = new FingerSurfaceSampler(frame.models.R);
      const support = new FingerSurfaceSampler(frame.models.L);
      const contact = () => measureIndexContact(nailPoints(frame.models.R, 'index', identity, true), readDiagnosticPieces(cube));
      const sticker = contact().contacts.find(c => c.currentSlot === 'R3')?.stickerId;
      expect(sticker).toBeTruthy();
      next.group.drag();
      for (let degree = 0; degree <= 90; degree++) {
        next.group.angle = -THREE.MathUtils.degToRad(Math.max(.001, degree));
        rig.tick(8);
        expect(frame.grips).toEqual({ R: 'down', L: 'home' });
        expect(frame.active?.gesture).toMatchObject({ hand: 'R', finger: 'index', style: 'downFrontIndexNail' });
        const pieces = readDiagnosticPieces(cube), nail = contact();
        expect(nail.penetration.depthU).toBeLessThan(.1);
        expect(measureIndexContact(index.samplePoints('index'), pieces).penetration.depthU).toBeLessThan(.1);
        const shell = new FingerObstacle(index.sampleWithNail('index'));
        for (const adjacent of ['thumb', 'middle'] as const) {
          expect(shell.intersections(index.sampleWithNail(adjacent)), adjacent + ' at ' + degree).toBe(0);
        }
        if (degree <= 45) expect(nail.contacts.map(c => c.stickerId)).toContain(sticker);
        if (degree >= 50) expect(nail.contacts.map(c => c.stickerId)).not.toContain(sticker);
        expect(measureIndexContact(support.samplePoints('ring'), pieces).contacts.map(c => c.currentSlot)).toContain('B8');
      }
      expect(regrips).not.toHaveBeenCalled();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['U', 'L', 'R'], ["U'", 'R', 'L']] as const)(
    'keeps the carried support wrist through the marked %s nail stroke', async (token, driver, support) => {
      const rig = new HandsRig(), cube = new Cube(3);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        const action = new TwistAction(token);
        const lesson = formulaLesson(3, homePose, { kind: 'move', action, annotation: { contact: 'nail' } })!;
        const start = { ...homePose, [support]: 'up' } as const;
        rig.setGrips(gripQuat(start.R), gripQuat(start.L));
        rig.tick(0);
        const regrips = vi.spyOn(rig, 'regrip');
        const turns = cube.table.convert(action), dir = turns[0].twist > 0 ? 1 : -1;
        const prepare = () => rig.prepareLessonEntry(lesson.entry) ||
          rig.prepareTwist('y', [2], dir, 1, false, undefined, false, lesson.annotation);
        for (let i = 0; i < 160 && prepare(); i++) rig.tick(16);
        expect(prepare()).toBe(false);
        expect(cube.twister.twist(action, false, false, 30, lesson.easing)).toBe(true);
        let gesture: HandGesture | null = null;
        while (cube.busy) {
          tweener.update(1);
          rig.tick(16);
          gesture = rig.activeGesture ?? gesture;
          expect(rig.gripNames()[support]).toBe('up');
        }
        expect(gesture).toMatchObject({ kind: 'flick', hand: driver, finger: 'index', style: 'upPush' });
        expect(regrips).not.toHaveBeenCalled();
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([2, 3, 4] as const)('plays each order-%i formula lesson after a wrist turn and restores its entry', async order => {
    const rig = new HandsRig(), cube = new Cube(order);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const initial = simulateGrips([{ axis: 'x', layers: [order - 1], quarters: -2 }], order);
      for (const technique of ['middle', 'thumb', 'nail', 'push'] as const) {
        for (const choice of techniqueMoves(order, technique, homePose)) {
          const method = choice.methods[0], action = new TwistAction(choice.move.replace(/p$/, ''));
          const tags = [technique === 'middle' ? '<s>' : technique === 'thumb' ? '<em>' : '<u>'];
          if (choice.nailOverlay) tags.push('<u>', method.finger === 'thumb' ? '<em>' : '<s>');
          const push = technique === 'push';
          const lesson = formulaLesson(order, homePose, { kind: 'move', action, push, annotation: push ? undefined : fingerAnnotation(tags) });
          const label = [order, technique, choice.move, method.id].join('/');
          expect(lesson, label).toBeDefined();
          if (!lesson) continue;
          cube.reset();
          rig.setGrips(initial.R, initial.L, initial.wristAngles);
          rig.tick(0);
          const original = rig.gripNames();
          const turns = cube.table.convert(action), { group, twist } = turns[0];
          const prepare = () => rig.prepareLessonEntry(lesson.entry) || rig.prepareTwist(group.axis as Axis,
            turns.map(t => t.group.layer), twist > 0 ? 1 : -1, Math.abs(twist), push, undefined, false, lesson.annotation);
          for (let i = 0; i < 160 && prepare() && !rig.getMarkedMotionProblem(); i++) rig.tick(32);
          expect(prepare(), label).toBe(false);
          expect(cube.twister.twist(action, false, false, 20, lesson.easing), label).toBe(true);
          let gesture: HandGesture | null = null;
          for (let i = 0; i < 90 && cube.busy; i++) {
            tweener.update(1);
            rig.tick(16);
            gesture = rig.activeGesture ?? gesture;
          }
          expect(gesture, label).toMatchObject({ kind: 'flick', hand: method.hand, finger: method.finger });
          expect(gesture?.kind === 'flick' && gesture.finger2, label).toBe(method.second);
          for (let i = 0; i < 160 && (i === 0 || rig.finishingPlayback); i++) rig.tick(32);
          expect(rig.finishingPlayback, label).toBe(false);
          expect(rig.gripNames(), label).toEqual(original);
        }
      }
    } finally { rig.dispose(); cube.dispose(); }
  }, 180000);

  it.each([2, 3, 4] as const)('plays every order-%i finger lesson with its advertised driving hand and sequence', async order => {
    const rig = new HandsRig(), cube = new Cube(order), expected = new Cube(order);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const catalog = new Map<string, LessonMethod>();
      for (const L of gripNames) for (const R of gripNames) {
        for (const technique of ['middle', 'thumb', 'nail', 'push'] as const) {
          const moves = techniqueMoves(order, technique, { L, R });
          for (const nailOverlay of [false, true]) {
            const names = moves.filter(m => m.nailOverlay === nailOverlay).map(m => m.move);
            expect(new Set(names).size).toBe(names.length);
          }
          if (technique === 'push') expect(moves.map(m => m.move).sort()).toEqual(["D'p", 'Dp', "U'p", 'Up']);
          for (const { methods } of moves) for (const method of methods) {
            expect(Boolean(method.push)).toBe(technique === 'push');
            const key = [method.move, method.id, method.marks, method.pose.L, method.pose.R].join('/');
            catalog.set(key, method);
          }
        }
      }
      for (const [label, method] of catalog) {
        cube.reset(); expected.reset();
        const pose = simulateGrips([{ side: 'L', grip: method.pose.L }, { side: 'R', grip: method.pose.R }], order);
        rig.setGrips(pose.R, pose.L, pose.wristAngles, !!method.push);
        rig.tick(0);
        const action = new TwistAction(method.move.replace(/p$/, ''));
        const turns = cube.table.convert(action), { group, twist } = turns[0];
        const annotation = method.marks && fingerAnnotation(method.marks.map(tag => '<' + tag + '>'));
        const prepare = () => rig.prepareTwist(group.axis as Axis, turns.map(t => t.group.layer),
          twist > 0 ? 1 : -1, Math.abs(twist), method.push, undefined, false, annotation);
        for (let i = 0; i < 125 && prepare() && !rig.getMarkedMotionProblem(); i++) rig.tick(32);
        expect(prepare(), label).toBe(false);
        expect(rig.gripNames(), label).toEqual(method.pose);
        expected.twister.twist(action, true, false);
        expect(cube.twister.twist(action, false, false, 20), label).toBe(true);
        expect(group.writtenDirection, label).toBe(Math.sign(twist));
        let gesture: HandGesture | null = null;
        let direction = 0;
        for (let i = 0; i < 90 && cube.busy; i++) {
          tweener.update(1);
          rig.tick(16);
          gesture = rig.activeGesture ?? gesture;
          if (Math.abs(group.angle) > .01) direction = Math.sign(group.angle);
        }
        // M2 and M2′ share a rearward finger relay. The history retains the written direction.
        const rearwardRelay = method.move === 'M2' || method.move === "M2'";
        expect(direction, label).toBe(rearwardRelay ? 1 : Math.sign(twist));
        expect(gesture, label).toMatchObject({ kind: 'flick', hand: method.hand, finger: method.finger });
        expect(gesture?.kind === 'flick' && gesture.finger2, label).toBe(method.second);
        expect(cube.serializePictureFacelets(), label).toEqual(expected.serializePictureFacelets());
      }
    } finally { rig.dispose(); cube.dispose(); expected.dispose(); }
  }, 180000);

  it.each([2, 4] as const)('replays the order-%i atlas with physical sticker identities', async order => {
    const rig = new HandsRig(), cube = new Cube(order), reference = new Cube(order);
    const audit = process.env.SIM_ORDER_ATLAS_AUDIT;
    const catalog = atlasCatalog[order];
    const subset = process.env.SIM_ORDER_ATLAS_MOVES?.split(',');
    const cases = audit ? catalog.moves.filter(move => !subset || subset.includes(move)) : (order === 2 ? ['D2', "D2'", 'F2', 'B2', 'U2', 'z2']
      : ['D2', '2D2', 'Fw2', 'Dw2', 'Bw2', '2R2', '3Uw', 'M', 'x2']);
    const starts = audit ? gripNames : ['home'] as const;
    const report = [];
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const trace = new GestureContactTrace();
      rig.subscribeDiagnostics(frame => { if (frame.active) trace.observe(frame, cube); });
      const expected = new Map(cases.map(move => {
        reference.reset();
        reference.twister.twist(new TwistAction(move), true, false);
        return [move, reference.serializePictureFacelets()];
      }));
      for (const L of starts) for (const R of starts) for (const move of cases) {
        cube.reset();
        const pose = simulateGrips([{ side: 'L', grip: L }, { side: 'R', grip: R }], order);
        rig.setGrips(pose.R, pose.L, pose.wristAngles);
        trace.clear();
        rig.tick(0);
        const action = new TwistAction(move), turns = cube.table.convert(action);
        const { group, twist } = turns[0], layers = turns.map(t => t.group.layer);
        const prepare = () => rig.prepareTwist(group.axis as Axis, layers, twist > 0 ? 1 : -1, Math.abs(twist));
        for (let i = 0; i < 100 && prepare(); i++) rig.tick(40);
        expect(prepare(), [order, L, R, move].join('/')).toBe(false);
        const ready = rig.gripNames();
        expect(cube.twister.twist(action, false, false, 20)).toBe(true);
        let gesture: HandGesture | null = null;
        for (let i = 0; cube.busy && i < 80; i++) {
          tweener.update(1);
          rig.tick(16);
          gesture = rig.activeGesture ?? gesture;
        }
        expect(cube.serializePictureFacelets()).toEqual(expected.get(move));
        expect(gesture).toBeTruthy();
        for (let i = 0; i < 100 && (i < 12 || rig.isRegripping || rig.isReachRetreating); i++) rig.tick(40);
        if (gesture?.kind === 'flick') expect(rig.gripNames()).toEqual({ L, R });
        const samples = trace.read().filter(s => s.geometry.contact);
        const driven = samples.filter(s => s.role === 'active');
        const contacts = [...new Set(driven.map(s => s.quarter + '/' + s.finger + '/' + s.geometry.contact!.sticker))];
        for (const s of samples) expect(Number(s.geometry.contact!.sticker.slice(1))).toBeLessThan(order * order);
        const support = [...new Set(samples.filter(s => s.role === 'support').map(s => s.geometry.contact!.sticker))];
        const observed = new Set(driven.filter(s => s.driving).map(s => s.quarter)).size;
        const handoff = gesture?.kind === 'flick' && gesture.finger2 ? [0, 1].every(quarter => driven.some(s =>
          s.quarter === quarter && Math.abs(Math.abs(s.angle) - Math.PI / 2) <= Math.PI / 12)) : null;
        const complete = gesture?.kind === 'weld' || observed === Math.abs(twist);
        report.push({ L, R, move, layers, ready, gesture, contacts, support, handoff, complete });
        if (!audit && gesture?.kind === 'flick') expect(complete, [order, move, contacts].join(' ')).toBe(true);
      }
      if (audit) writeFileSync(audit + '-' + order + '.json', JSON.stringify(report));
    } finally { rig.dispose(); cube.dispose(); reference.dispose(); }
  }, process.env.SIM_ORDER_ATLAS_AUDIT ? 3600000 : 90000);

  it('plays the grip atlas with contact in every driving quarter and restores each temporary grip', async () => {
    const rig = new HandsRig(), cube = new Cube(3), reference = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      const unsubscribe = rig.subscribeDiagnostics(value => { frame = value; });
      rig.tick(0);
      unsubscribe();
      const samplers = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
      const expected = new Map(moves.map(move => {
        reference.reset();
        reference.twister.twist(new TwistAction(move), true, false);
        return [move, reference.serializePictureFacelets()];
      }));

      const report: object[] = [];
      let played = 0;
      for (const L of gripNames) for (const R of gripNames) for (const move of moves) {
        const label = [L, R, move].join(' / ');
        cube.reset();
        const pose = simulateGrips([{ side: 'L', grip: L }, { side: 'R', grip: R }], 3);
        rig.setGrips(pose.R, pose.L, pose.wristAngles);
        rig.tick(0);
        const entry = process.env.SIM_STROKE_AUDIT ? rig.readHandGeometry() : undefined;
        const action = new TwistAction(move), turns = cube.table.convert(action);
        const { group, twist } = turns[0], layers = turns.map(t => t.group.layer);
        const moving = new Set(turns.flatMap(turn => turn.group.indices));
        const prepare = () => rig.prepareTwist(group.axis as Axis, layers, twist > 0 ? 1 : -1, Math.abs(twist));
        for (let i = 0; i < 100 && prepare(); i++) rig.tick(40);
        expect(rig.getMarkedMotionProblem(), label).toBeNull();
        expect(prepare(), label).toBe(false);
        const ready = rig.gripNames();
        expect(cube.twister.twist(action, false, false, 30), label).toBe(true);
        let gesture: HandGesture | null = null;
        const gaps: number[] = [];
        const samplesPerQuarter: number[] = [];
        const strokes: { degrees: number; gap: number; sticker: string; point: number[]; tangent: number[];
          finger: string; pad: number[]; distal: number[]; uv: number[]; surface: string }[] = [];
        const targetGaps: number[] = [];
        let ranked: typeof rig.strokeCandidates;
        let target: typeof rig.activeBearing;
        // M2's middle finger lands at 90°, rolls to its nail and unloads by
        // 110°. Subdivide the tween so this short driving window is observable.
        const relayStep = /^M2/.test(move) ? .25 : 1;
        for (let i = 0; cube.busy && i * relayStep < 100; i++) {
          tweener.update(relayStep);
          rig.tick(16 * relayStep);
          gesture = rig.activeGesture ?? gesture;
          if (gesture?.kind !== 'flick') continue;
          // Sample inside each driving window. The thumb lift releases after 25 degrees.
          target = rig.activeBearing ?? target;
          ranked = rig.strokeCandidates ?? ranked;
          const degrees = THREE.MathUtils.radToDeg(Math.abs(group.angle));
          const quarter = Math.floor(degrees / 90);
          const phase = degrees - 90 * quarter;
          const middleSliceHandoff = quarter === 1 && gesture.style === 'middleSlicePad' && gesture.finger2 === 'middle';
          const earlyDrive = middleSliceHandoff ? phase < 20 : phase >= 8 && phase <= 44;
          // A pad can roll onto the finite sticker after crossing its border.
          // Record this separately from the original early-window proximity check.
          const lateWitness = phase > 44 && phase < 85 && !strokes[quarter];
          if (quarter >= Math.abs(twist) || (!earlyDrive && !lateWitness)) continue;
          const digit = quarter === 1 && gesture.finger2 ? gesture.finger2 : gesture.finger;
          const samples = samplers[gesture.hand].samplePoints(digit);
          const nail = frame.models[gesture.hand].nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!;
          samples.push(...nailVertices(nail).map((point, vertex) => ({ point, vertex: -1 - vertex, pad: true })));
          const pieces = readDiagnosticPieces(cube).filter(piece => moving.has(piece.initial));
          const contact = measureIndexContact(samples, pieces, 32 * (1 - cube.instancedRenderer.stickerGap));
          if (earlyDrive) {
            gaps[quarter] = Math.min(gaps[quarter] ?? Infinity, contact.nearest!.distanceToRectangleU);
            samplesPerQuarter[quarter] = (samplesPerQuarter[quarter] ?? 0) + 1;
          }
          let witness = contact.contacts.toSorted((a, b) => a.gapU - b.gapU).at(0);
          if (target) {
            // Follow the same physical face from the start of THIS quarter.
            const angle = -Math.sign(group.angle) * THREE.MathUtils.degToRad(phase);
            const axisVector = new THREE.Vector3();
            axisVector[group.axis as Axis] = 1;
            const center = target.center.clone().applyAxisAngle(axisVector, angle);
            const normal = target.normal.clone().applyAxisAngle(axisVector, angle);
            const bearingPieces = pieces.filter(candidate => {
              const offset = new THREE.Vector3().setFromMatrixPosition(candidate.matrix).sub(center)
                .addScaledVector(normal, 32).applyAxisAngle(axisVector, -angle);
              // A seam grip bears on the shared edge of both adjacent stickers.
              return Math.max(Math.abs(offset.x), Math.abs(offset.y), Math.abs(offset.z)) <= 32 + 1e-6;
            });
            expect(bearingPieces.length, label + ' bearing belongs to the moving slab').toBeGreaterThan(0);
            const targetContact = measureIndexContact(samples, bearingPieces, 32 * (1 - cube.instancedRenderer.stickerGap));
            const matching = targetContact.contacts.find(c => new THREE.Vector3(...c.normalCube).dot(normal) > .99);
            witness = matching;
            if (earlyDrive) targetGaps[quarter] = Math.min(targetGaps[quarter] ?? Infinity, matching?.distanceToRectangleU ?? Infinity);
          }
          if (witness && witness.distanceToRectangleU < (strokes[quarter]?.gap ?? Infinity)) {
            const nearest = witness;
            const b = fingerBearing(frame.models[gesture.hand], digit, cube.matrixWorld.clone().invert());
            strokes[quarter] = { degrees, gap: nearest.distanceToRectangleU, sticker: nearest.stickerId, point: nearest.pointCube,
              uv: nearest.uvU, surface: nearest.witnessVertex < 0 ? 'nail' : 'pad', distal: b.distal.toArray(), pad: b.pad.toArray(),
              finger: digit, tangent: strokeTangent(group.axis as Axis, twist, new THREE.Vector3(...nearest.pointCube)).toArray() };
          }
        }
        expect(cube.busy, label).toBe(false);
        expect(gesture, label).toBeTruthy();
        expect(cube.serializePictureFacelets(), label).toEqual(expected.get(move));
        rig.tick(40);
        for (let i = 0; i < 100 && (i < 12 || rig.isRegripping || rig.isReachRetreating); i++) rig.tick(40);
        expect(rig.isRegripping || rig.isReachRetreating, label).toBe(false);
        if (gesture?.kind === 'flick') {
          expect(gaps, label).toHaveLength(Math.abs(twist));
          if (Math.abs(twist) === 2) {
            if (/^[ES]/.test(move)) {
              expect(gesture, label).toMatchObject({ finger: 'index', style: 'sliceNailDouble' });
            } else if (move.startsWith('M')) {
              expect([gesture.finger, gesture.finger2], label).toEqual(['ring', 'middle']);
            } else {
              const ringFirst = /^D2/.test(move) || /^B2/.test(move);
              const pair = ringFirst ? ['ring', 'pinky'] : /^[BD]/.test(move) ? ['pinky', 'ring'] : ['index', 'middle'];
              expect([gesture.finger, gesture.finger2], label).toEqual(pair);
            }
          }
          for (let quarter = 0; quarter < Math.abs(twist); quarter++) {
            expect(strokes[quarter], label + ' contact on a moving sticker in quarter ' + (quarter + 1)).toBeDefined();
            expect(samplesPerQuarter[quarter], label).toBeGreaterThan(1);
            expect(gaps[quarter], label + ' quarter ' + (quarter + 1)).toBeLessThan(2.5);
          }
          if (target) for (let quarter = 0; quarter < Math.abs(twist); quarter++) {
            expect(targetGaps[quarter], label + ' calibrated sticker quarter ' + (quarter + 1)).toBeLessThan(2.5);
          }
          expect(rig.gripNames(), label).toEqual({ L, R });
          if (/^Fw?2'?$/.test(move)) {
            const side = move.endsWith("'") ? 'L' : 'R';
            expect(gesture, label).toMatchObject({ hand: side, finger: 'index', finger2: 'middle', style: 'downPush' });
            expect(ready, label).toEqual({ L, R, [side]: 'down' });
          }
        }
        if (process.env.SIM_STROKE_AUDIT) report.push({ L, R, move, entry, ready, gesture, ranked,
          target, targetGaps, strokes, end: rig.gripNames() });
        played++;
      }
      expect(played).toBe(1800);
      if (process.env.SIM_STROKE_AUDIT) writeFileSync(process.env.SIM_STROKE_AUDIT, JSON.stringify(report));
    } finally { rig.dispose(); cube.dispose(); reference.dispose(); }
  }, 240000);

  it.each([['down', 'up', 'Fw'], ['up', 'down', 'Bw']] as const)(
    'checks the bearing and stationary support of the competing wide strokes from %s / %s for %s',
    async (L, R, move) => {
      const rig = new HandsRig(), cube = new Cube(3);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        const pose = simulateGrips([{ side: 'L', grip: L }, { side: 'R', grip: R }], 3);
        rig.setGrips(pose.R, pose.L, pose.wristAngles);
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        rig.tick(0);
        const turns = cube.table.convert(new TwistAction(move));
        const { twist } = turns[0], dir = twist > 0 ? 1 : -1;
        const prepare = () => rig.prepareTwist('z', turns.map(t => t.group.layer), dir);
        for (let i = 0; i < 160 && prepare(); i++) rig.tick(16);
        expect(prepare()).toBe(false);
        const samplers = { R: new FingerSurfaceSampler(frame.models.R), L: new FingerSurfaceSampler(frame.models.L) };
        const moving = new Set(turns.flatMap(t => t.group.indices));
        const nail = frame.models.R.nailMeshes!.find(m => m.userData.nail.finger === 'thumb')!;
        for (const t of turns) t.group.drag();
        const loadedSticker = move === 'Fw' ? 'U5' : 'D5';
        for (let degree = 0; degree <= 90; degree += degree >= 13 && degree < 18 ? .25 : 1) {
          for (const t of turns) t.group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, degree));
          rig.tick(8);
          expect(rig.activeGesture).toMatchObject({ kind: 'flick', hand: 'R', finger: 'thumb' });
          expect(rig.strokeCandidates).toHaveLength(2);
          const pieces = readDiagnosticPieces(cube);
          const skin = samplers.R.samplePoints('thumb');
          expect(measureIndexContact(skin.concat(nailSurface(nail)), pieces).penetration.depthU,
            move + ' thumb at ' + degree).toBeLessThanOrEqual(.1);
          const contact = measureIndexContact(skin, pieces.filter(p => moving.has(p.initial)),
            32 * (1 - cube.instancedRenderer.stickerGap));
          expect(contact.contacts.some(c => c.stickerId === loadedSticker),
            move + ' ' + loadedSticker + ' at ' + degree).toBe(true);
          if (degree % 5 === 0) {
            const stationary = pieces.filter(p => !moving.has(p.initial));
            const support = frame.wideSupport!;
            expect(support.hand).toBe('L');
            for (const digit of support.fingers) {
              const contact = measureIndexContact(samplers.L.samplePoints(digit), stationary);
              expect(contact.contacts.length, move + ' fixed ' + digit + ' at ' + degree).toBeGreaterThan(0);
            }
            const obstacle = new FingerObstacle(samplers.R.sample('thumb').concat(nailFacesFromPoints(nail)));
            for (const side of ['L', 'R'] as const) for (const digit of FINGER_NAMES) {
              if (side === 'R' && digit === 'thumb') continue;
              const plate = frame.models[side].nailMeshes!.find(m => m.userData.nail.finger === digit)!;
              expect(obstacle.intersections(samplers[side].sample(digit).concat(nailFacesFromPoints(plate))),
                move + ' ' + side + digit + ' at ' + degree).toBe(0);
            }
          }
        }
        for (const t of turns) t.group.drop();
        for (let i = 0; i < 120; i++) rig.tick(8);
        expect(rig.gripNames()).toEqual({ L, R });
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([['E', 'R'], ["E'", 'L'], ['E2', 'R'], ["E2'", 'L']] as const)('drives marked %s with the seated index nail', async (move, side) => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const action = new TwistAction(move);
      const [{ group, twist }] = cube.table.convert(action);
      const dir = twist > 0 ? 1 : -1;
      const lesson = formulaLesson(3, homePose, { kind: 'move', action, annotation: { contact: 'nail' } })!;
      for (const grip of gripNames) {
        const grips = simulateGrips([{ side, grip }], 3);
        rig.setGrips(grips.R, grips.L, grips.wristAngles);
        rig.tick(0);
        const entry = rig.gripNames();
        expect(rig.prepareLessonEntry(lesson.entry)).toBe(false);
        const pads = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
        const nail = frame.models[side].nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
        const prepare = () => rig.prepareTwist('y', [1], dir, Math.abs(twist), false, undefined, false, lesson.annotation);
        for (let i = 0; i < 160 && prepare(); i++) {
          rig.tick(4);
          const points = pads[side].samplePoints('index').map(p => p.point).concat(nailVertices(nail));
          const clearance = Math.min(...points.map(p => Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) - 96));
          expect(clearance, grip + ' preparation frame ' + i).toBeGreaterThanOrEqual(-.01);
        }
        expect(prepare()).toBe(false);
        const z0 = grip === 'home' ? 0 : grip === 'half' || grip === 'halfDown' ? 64 : -64;
        const axis = new THREE.Vector3(0, 1, 0);
        group.drag();
        for (let deg = 0; deg <= 90 * Math.abs(twist); deg += 2) {
          group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, deg));
          rig.tick(8);
          expect(rig.gripNames()).toEqual(entry);
          expect(rig.activeGesture).toMatchObject({ hand: side, finger: 'index', style: 'equatorNail' });
          const pieces = readDiagnosticPieces(cube);
          for (const hand of ['L', 'R'] as const) {
            if (entry[hand] !== 'home' && entry[hand] !== 'down') continue;
            const press = measureIndexContact(pads[hand].samplePoints('thumb', 'distal'), pieces);
            expect(press.contacts.map(c => c.currentSlot), grip + ' / ' + hand + ' at ' + deg).toContain(hand === 'L' ? 'F6' : 'F8');
          }
          const phase = Math.abs(twist) === 2 && deg >= 90 ? deg - 90 : deg;
          if (phase > 32) {
            if (Math.abs(twist) === 2) {
              const surface = pads[side].samplePoints('index').map(p => p.point).concat(nailVertices(nail));
              const local = new THREE.Vector3();
              const clearance = Math.min(...surface.map(p => {
                local.copy(p).applyAxisAngle(axis, group.angle);
                const slice = Math.max(Math.abs(local.x) - 96, Math.abs(local.z) - 96, Math.abs(local.y) - 32);
                const outer = Math.max(Math.abs(p.x) - 96, Math.abs(p.z) - 96, Math.abs(Math.abs(p.y) - 64) - 32);
                return Math.min(slice, outer);
              }));
              expect(clearance, grip + ' return at ' + deg).toBeGreaterThan(-2.5);
            }
            continue;
          }
          const points = nailVertices(nail).map(p => p.applyAxisAngle(axis, dir * THREE.MathUtils.degToRad(phase)))
            .filter(p => Math.abs(p.y) < 26 && Math.abs(p.z - z0) < 26);
          expect(Math.min(...points.map(p => Math.abs(Math.abs(p.x) - 96))), grip + ' at ' + deg).toBeLessThan(2.5);
        }
        group.drop();
        for (let i = 0; i < 80; i++) rig.tick(16);
        expect(rig.gripNames()).toEqual(entry);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each(['E', "E'", 'E2', "E2'"])('moves the index nail with each loaded quarter of %s', async move => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const [{ group, twist }] = cube.table.convert(new TwistAction(move));
      const dir = twist > 0 ? 1 : -1, side = dir > 0 ? 'R' : 'L';
      const prepare = () => rig.prepareTwist('y', [group.layer], dir, Math.abs(twist));
      for (let i = 0; i < 100 && prepare(); i++) rig.tick(25);
      expect(prepare()).toBe(false);
      expect(frame.grips[side]).toBe('down');
      const nail = frame.models[side].nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
      const { nailPlateVertexCount, freeEdgeVertexStart } = nail.geometry.userData;
      const columns = (2 * nailPlateVertexCount - freeEdgeVertexStart) / 2;
      const tip = nailPlateVertexCount - Math.ceil(columns / 2) + (side === 'R' ? 4 : -4);
      const axis = new THREE.Vector3(0, -1, 0);
      let bearing = new THREE.Vector3();
      group.drag();
      for (let deg = 0; deg <= 90 * Math.abs(twist); deg++) {
        group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, deg));
        rig.tick(8);
        const phase = deg % 90;
        if (phase > 54 || deg === 90 * Math.abs(twist)) continue;
        const point = new THREE.Vector3().fromBufferAttribute(nail.geometry.getAttribute('position'), tip)
          .applyMatrix4(nail.matrixWorld);
        if (phase === 0) bearing = point.clone();
        const target = bearing.clone().applyAxisAngle(axis, dir * THREE.MathUtils.degToRad(phase));
        expect(point.distanceTo(target), move + ' at ' + deg).toBeLessThan(2);
      }
      group.drop();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([2, 3, 4])('keeps the incoming back corner under the little finger through the handoff on order %i', async order => {
    for (const move of ['B2', "B2'"]) {
      const rig = new HandsRig(), cube = new Cube(order);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        const driver = move === 'B2' ? 'L' : 'R';
        rig.setGrips(gripQuat(driver === 'R' ? 'down' : 'home'), gripQuat(driver === 'L' ? 'down' : 'home'));
        rig.tick(0, false);
        const model = frame.models[driver];
        const ringStrain = knuckleStrain(model, 'ring');
        const lengths = (['ring', 'pinky'] as const).flatMap(name => {
          const { root, mid, tip } = model.fingers[name];
          return [root, mid, tip].map(bone => ({
            bone, length: bone.getWorldPosition(new THREE.Vector3()).distanceTo(bone.parent!.getWorldPosition(new THREE.Vector3())),
          }));
        });
        const fixed = (['L', 'R'] as const).flatMap(side => {
          const model = frame.models[side];
          return [model.group, ...FINGER_NAMES.filter(name => side !== driver || (name !== 'ring' && name !== 'pinky'))
            .flatMap(name => {
              const { meta, root, mid, tip } = model.fingers[name];
              return meta ? [meta, root, mid, tip] : [root, mid, tip];
            })];
        });
        const original = fixed.map(b => { b.updateWorldMatrix(true, false); return b.matrixWorld.clone(); });
        const movingPalmJoints = (['ring', 'pinky'] as const).map(name => {
          const joint = frame.models[driver].fingers[name].meta!;
          return { joint, start: joint.quaternion.clone(), maxDegrees: name === 'ring' ? 16 : 25 };
        });
        const expectNativeGrip = () => {
          const drift = Math.max(...fixed.flatMap((b, i) => {
            b.updateWorldMatrix(true, false);
            return b.matrixWorld.elements.map((v, j) => Math.abs(v - original[i].elements[j]));
          }));
          expect(drift, move + ' original down grip').toBeLessThan(1e-7);
          for (const { bone, length } of lengths) {
            const span = bone.getWorldPosition(new THREE.Vector3()).distanceTo(bone.parent!.getWorldPosition(new THREE.Vector3()));
            expect(span, move + ' bone length').toBeCloseTo(length, 7);
          }
          for (const { joint, start, maxDegrees } of movingPalmJoints)
            expect(THREE.MathUtils.radToDeg(joint.quaternion.angleTo(start))).toBeLessThan(maxDegrees);
        };
        const [{ group, twist }] = cube.table.convert(new TwistAction(move));
        const dir = twist > 0 ? 1 : -1;
        const prepare = () => rig.prepareTwist('z', [group.layer], dir, 2);
        if (order === 3) expect(prepare(), 'seated down grip').toBe(false);
        for (let i = 0; i < 200 && prepare(); i++) {
          rig.tick(8);
          expectNativeGrip();
        }
        expect(prepare()).toBe(false);
        const skin = new FingerSurfaceSampler(model), toCube = cube.matrix.clone().invert();
        const sticker = move === 'B2' ? `R${order - 1}` : 'L0';
        group.drag();
        const corner = new Set([44.72, 44.74, 44.8, 44.81, 44.82, 44.84, 45]);
        const contactTrace = new GestureContactTrace(true);
        const withdrawal = new Set([68.25, 69.5, 70, 71.5, 75, 80, 86]);
        const firstCorner = driver === 'L' ? 'U0' : `U${order - 1}`;
        const bearing = new Set([0, 8, 16, 16.7, 22, 29.5, 30, 32, 45, 50, 64, 65.5, 68, 70, 75]);
        const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'ring')!;
        nail.geometry.computeBoundingSphere();
        const transfer = new Set([89, 89.25, 89.5, 89.75, 90, 90.125, 90.25, 90.375, 90.5, 91, 91.8, 92.5]);
        const motion = order === 3 ? Array.from({ length: 361 }, (_, i) => i / 2) : [];
        const tracks = (['ring', 'pinky'] as const).map(name => ({
          joint: model.fingers[name].tip, previous: new THREE.Vector3(), velocity: new THREE.Vector3(), peak: 0,
        }));
        for (const deg of [...new Set([...corner, ...transfer, ...bearing, ...withdrawal, ...motion, 96, 100, 108])].sort((a, b) => a - b)) {
          group.angle = dir * THREE.MathUtils.degToRad(Math.max(.0001, deg));
          rig.tick(8);
          expectNativeGrip();
          // Compare successive half-degree displacements independently of the extra contact samples.
          if (order === 3 && Number.isInteger(deg * 2)) {
            for (const track of tracks) {
              const position = track.joint.getWorldPosition(new THREE.Vector3());
              const displacement = position.clone().sub(track.previous);
              if (deg >= 1) track.peak = Math.max(track.peak, displacement.distanceTo(track.velocity));
              track.previous.copy(position);
              track.velocity.copy(displacement);
            }
          }
          if (bearing.has(deg)) {
            const nailAt = order === 3 ? 30 : 16.7;
            const releaseAt = order === 3 ? 45 : 70;
            const points = deg < nailAt ? skin.samplePoints('ring') : nailPoints(model, 'ring', toCube, true);
            if (deg < nailAt) for (const p of points) p.point.applyMatrix4(toCube);
            const contact = measureIndexContact(points, readDiagnosticPieces(cube), 32 * (1 - cube.instancedRenderer.stickerGap));
            expect(contact.contacts.some(hit => hit.stickerId === firstCorner), move + ' bearing at ' + deg).toBe(deg <= releaseAt);
            contactTrace.observe(frame, cube);
            const drives = contactTrace.read().filter(p => p.atMs === frame.atMs && p.driving && p.finger === 'ring');
            expect(drives.map(p => p.surface), move + ' force surface at ' + deg)
              .toEqual(deg > releaseAt ? [] : [deg < nailAt ? 'pad' : 'nail']);
          }
          if (order === 3 && deg >= 90 && deg <= 140 && Number.isInteger(deg)) {
            contactTrace.observe(frame, cube);
            const hits = contactTrace.read().filter(p => p.atMs === frame.atMs && p.driving);
            expect(hits.map(p => [p.finger, p.surface, p.geometry.contact?.sticker]), move + ' second stroke at ' + deg)
              .toEqual(deg > 135 ? [] : [['pinky', deg < 130 ? 'pad' : 'nail', sticker]]);
          }
          if (deg >= 90 && deg <= 108) {
            const height = nail.localToWorld(nail.geometry.boundingSphere!.center.clone()).y;
            // The previous withdrawal peaked at 238 in the fixed 192-unit cube frame.
            expect(height, move + ' ring clearance').toBeLessThan(200);
          }
          if (order === 3 && (deg === 90 || deg === 96))
            expect(ringStrain().max, move + ' ring knuckle at transfer').toBeLessThan(1.3);
          if (corner.has(deg)) {
            const surface = skin.samplePoints('ring');
            for (const p of surface) p.point.applyMatrix4(toCube);
            surface.push(...nailPoints(model, 'ring', toCube, true));
            const pieces = readDiagnosticPieces(cube);
            const measured = measureIndexContact(surface, pieces, 32 * (1 - cube.instancedRenderer.stickerGap));
            expect(measured.contacts.map(hit => hit.stickerId)).toContain(move === 'B2' ? 'U0' : `U${order - 1}`);
            const local = new THREE.Vector3();
            for (const piece of pieces) {
              const inverse = piece.matrix.clone().invert();
              const depth = Math.max(...surface.map(({ point }) => {
                local.copy(point).applyMatrix4(inverse);
                return beveledPieceDepth(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z));
              }));
              expect(depth, move + ' ring at ' + deg).toBeLessThanOrEqual(1e-6);
            }
          }
          if (!transfer.has(deg) && !withdrawal.has(deg)) continue;
          const ring = new FingerObstacle(skin.sampleWithNail('ring'));
          for (const neighbor of ['middle', 'pinky'] as const)
            expect(ring.intersections(skin.sampleWithNail(neighbor)), move + ' ring / ' + neighbor + ' at ' + deg).toBe(0);
          if (!transfer.has(deg)) continue;
          const points = skin.samplePoints('pinky');
          for (const p of points) p.point.applyMatrix4(toCube);
          const surface = points.concat(nailPoints(model, 'pinky', toCube, true));
          const measured = measureIndexContact(surface, readDiagnosticPieces(cube), 32 * (1 - cube.instancedRenderer.stickerGap));
          if (order === 3) {
            // The shared D2 pad rolls around the bevel between two sticker planes.
            const local = new THREE.Vector3();
            for (const piece of readDiagnosticPieces(cube)) {
              const inverse = piece.matrix.clone().invert();
              const depth = Math.max(...surface.map(({ point }) => {
                local.copy(point).applyMatrix4(inverse);
                return beveledPieceDepth(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z));
              }));
              expect(depth, move + ' little finger at ' + deg).toBeLessThanOrEqual(1e-6);
            }
          } else expect(measured.penetration.depthU).toBeLessThan(.1);
          if (deg >= 90) expect(measured.contacts.map(hit => hit.stickerId), move + ' at ' + deg).toContain(sticker);
        }
        if (order === 3) {
          for (const track of tracks) expect(track.peak, move + ' ' + track.joint.name).toBeLessThan(2);
        }
        group.drop();
      } finally { rig.dispose(); cube.dispose(); }
    }
  });

  const bottomWideRelays = [['Dw2', 'L', 'B8', ['R8', 'R5']], ["Dw2'", 'R', 'B6', ['L6', 'L3']]] as const;
  it.each(bottomWideRelays.flatMap(([move, hand, firstSticker, seam]) =>
    (['home', 'down'] as const).map(grip => ({ move, hand, firstSticker, seam, grip }))))(
    'loads the rear corner then the rear seam in $move with $grip support', async ({ move, hand, firstSticker, seam, grip }) => {
      const rig = new HandsRig(), cube = new Cube(3);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        rig.setGrips(gripQuat(hand === 'L' ? grip : 'home'), gripQuat(hand === 'R' ? grip : 'home'));
        rig.tick(0);
        const support = frame.models[hand === 'L' ? 'R' : 'L'];
        const { root, mid, tip } = support.fingers.index;
        const fixed = [support.group, root, mid, tip].map(node => ({ node, rest: node.matrixWorld.clone() }));
        const thumb = support.fingers.thumb.tip;
        const thumbStart = thumb.getWorldPosition(new THREE.Vector3());
        const thumbJoints = [support.fingers.thumb.root, support.fingers.thumb.mid, thumb]
          .map(joint => ({ joint, rest: joint.quaternion.clone() }));
        const thumbPosition = new THREE.Vector3();
        const lifted = (['middle', 'ring', 'pinky'] as const).map(name => {
          const joint = support.fingers[name].tip;
          return { joint, rest: joint.getWorldPosition(new THREE.Vector3()) };
        });
        const turns = cube.table.convert(new TwistAction(move));
        const layers = turns.map(t => t.group.layer), dir = turns[0].twist > 0 ? 1 : -1;
        const supportSkin = new FingerSurfaceSampler(support);
        const local = new THREE.Vector3();
        const checkSupportClearance = (digit: 'thumb' | 'middle' | 'ring' | 'pinky', inverses: THREE.Matrix4[], phase: number | string) => {
          const surface = supportSkin.samplePoints(digit).concat(nailPoints(support, digit, new THREE.Matrix4(), true));
          let depth = 0;
          for (const inverse of inverses) for (const { point } of surface) {
            local.copy(point).applyMatrix4(inverse);
            depth = Math.max(depth, beveledPieceDepth(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z)));
          }
          expect(depth, move + ' resting ' + digit + ' at ' + phase).toBeLessThan(.1);
        };
        const restingPieces = readDiagnosticPieces(cube).map(piece => piece.matrix.clone().invert());
        const prepare = () => rig.prepareTwist('y', layers, dir, 2);
        for (let i = 0; i < 150 && prepare(); i++) {
          rig.tick(8);
          checkSupportClearance('thumb', restingPieces, 'preparation');
        }
        expect(prepare()).toBe(false);
        expect(layers.slice().sort()).toEqual([0, 1]);
        const model = frame.models[hand], skin = new FingerSurfaceSampler(model);
        const trace = new GestureContactTrace();
        const half = 32 * (1 - cube.instancedRenderer.stickerGap);
        for (const { group } of turns) group.drag();
        for (let degrees = 0; degrees <= 180; degrees++) {
          for (const { group } of turns) group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, degrees));
          rig.tick(8);
          expect(frame.active?.gesture).toMatchObject({ hand, finger: 'pinky', finger2: 'ring' });
          expect(frame.wideSupport).toMatchObject({ hand, fingers: ['index', 'thumb'], shift: [0, 0, 0] });
          for (const { node, rest } of fixed) {
            node.updateWorldMatrix(true, false);
            expect(Math.max(...node.matrixWorld.elements.map((v, i) => Math.abs(v - rest.elements[i])))).toBeLessThan(1e-5);
          }
          const rise = thumb.getWorldPosition(thumbPosition).y - thumbStart.y;
          expect(rise, move + ' thumb lift at ' + degrees).toBeGreaterThan(25);
          for (const { joint, rest } of lifted) {
            const travel = joint.getWorldPosition(new THREE.Vector3()).distanceTo(rest);
            expect(travel).toBeGreaterThan(1);
            expect(travel).toBeLessThan(9);
          }
          const pieces = readDiagnosticPieces(cube);
          const inverses = pieces.map(piece => piece.matrix.clone().invert());
          for (const digit of ['thumb', 'middle', 'ring', 'pinky'] as const)
            checkSupportClearance(digit, inverses, degrees);
          const ring = skin.sampleWithNail('ring'), pinky = skin.sampleWithNail('pinky');
          expect(new FingerObstacle(ring).intersections(pinky), move + ' handoff at ' + degrees).toBe(0);
          trace.observe(frame, cube);
          const drivers = trace.read().filter(p => p.atMs === frame.atMs && p.driving);
          if (degrees > 45 && degrees < 90 || degrees > 135) {
            expect(drivers).toHaveLength(0);
            continue;
          }
          const digit = degrees < 90 ? 'pinky' : 'ring';
          const pad = degrees < (digit === 'pinky' ? 40 : 120);
          expect(drivers.map(sample => [sample.finger, sample.surface]), move + ' at ' + degrees)
            .toEqual([[digit, pad ? 'pad' : 'nail']]);
          const points = pad
            ? skin.samplePoints(digit).filter(p => p.pad) : nailPoints(model, digit, new THREE.Matrix4());
          const hits = measureIndexContact(points, pieces, half).contacts;
          const ids = hits.map(hit => hit.stickerId);
          if (degrees === 90) expect(ids, move + ' seam at handoff').toEqual(expect.arrayContaining([...seam]));
          expect((digit === 'pinky' ? [firstSticker] : seam).some(id => ids.includes(id)), move + ' at ' + degrees).toBe(true);
        }
        for (const { group } of turns) group.drop();
        for (let i = 0; i < 150; i++) {
          rig.tick(8);
          checkSupportClearance('thumb', restingPieces, 'return');
        }
        for (const { joint, rest } of thumbJoints) expect(joint.quaternion.angleTo(rest)).toBeLessThan(1e-5);
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([
    ['F2', 'R', 'index', 'middle'], ["F2'", 'L', 'index', 'middle'],
    ['Fw2', 'R', 'index', 'middle'], ["Fw2'", 'L', 'index', 'middle'],
    ['D2', 'L', 'ring', 'pinky'], ["D2'", 'R', 'ring', 'pinky'],
    ['B', 'L', 'ring', undefined], ["B'", 'R', 'ring', undefined],
    ['B2', 'L', 'ring', 'pinky'], ["B2'", 'R', 'ring', 'pinky'],
    ['Uw', 'R', 'index', undefined], ["Uw'", 'L', 'index', undefined],
  ] as const)('seats, drives and restores the two home wrists for %s', async (move, side, first, second) => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      rig.tick(0);
      const turns = cube.table.convert(new TwistAction(move));
      const [{ group, twist }] = turns, layers = turns.map(t => t.group.layer);
      const axis = group.axis as 'y' | 'z', dir = twist > 0 ? 1 : -1;
      const back = move.startsWith('B'), front = move.startsWith('F'), wide = axis === 'y' && layers.length === 2;
      const bottomBackCorner = move.startsWith('D2');
      const backRingRelay = back && first === 'ring' && second === 'pinky';
      const backSingle = back && !second;
      const other = side === 'R' ? 'L' : 'R', model = frame.models[side], skin = new FingerSurfaceSampler(model);
      const bottomDigits = bottomBackCorner ? (['pinky', 'ring'] as const).map(name => {
        const finger = model.fingers[name], joints = [finger.root, finger.mid, finger.tip];
        const lengths = () => joints.map(bone => bone.getWorldPosition(new THREE.Vector3())
          .distanceTo(bone.parent!.getWorldPosition(new THREE.Vector3())));
        return { strain: knuckleStrain(model, name), inside: fingerSkeletonContained(model, name),
          contour: jointSkinContour(model, name, 'root'), lengths, rest: lengths(), root: finger.root, home: finger.root.quaternion.clone() };
      }) : [];
      const pinkyMiddleContour = bottomBackCorner ? jointSkinContour(model, 'pinky', 'mid') : null;
      const pinkyDistalContour = bottomBackCorner ? jointSkinContour(model, 'pinky', 'tip') : null;
      const ringMiddleContour = bottomBackCorner ? jointSkinContour(model, 'ring', 'mid') : null;
      const ringJoints = model.fingers.ring;
      let previousRingFlexion: number[] | undefined;
      let releaseKnuckleFlex = 0, startingRingPip = 0, startingPinkyFlex = 0;
      const pinkyJoints = model.fingers.pinky;
      const pinkyCenter = pinkyJoints.mid.getWorldPosition(new THREE.Vector3());
      const distalCenter = pinkyJoints.tip.getWorldPosition(new THREE.Vector3());
      const sampleJoint = (center: THREE.Vector3, radius: number) => bottomBackCorner
        ? skin.samplePoints('pinky').flatMap(({ point }, i) => point.distanceTo(center) < radius ? [i] : []) : [];
      const releaseSkin = sampleJoint(pinkyCenter, .55 * pinkyJoints.segLens[0]);
      const distalSkinSamples = sampleJoint(distalCenter, .55 * pinkyJoints.segLens[1]);
      const releaseSamples = [...releaseSkin, ...distalSkinSamples];
      const releaseWindows = [135.5, 135.75, 136, ...Array.from({ length: 51 }, (_, i) => 150.5 + i / 4)];
      const releaseFrames: THREE.Vector3[][] = [];
      const pinkyHinges = () => [pinkyJoints.mid, pinkyJoints.tip].map(bone =>
        -THREE.MathUtils.radToDeg(new THREE.Euler().setFromQuaternion(bone.quaternion, 'YZX').y));
      const startingSlots = bottomBackCorner ? readDiagnosticPieces(cube) : [];
      let highestApproach = -Infinity, seatedHinges: number[] = [];
      let waitingTip: THREE.Vector3 | undefined;
      let frameFourRoll = 0, frameFourHeight = 0;
      const oppositeSkin = bottomBackCorner ? new FingerSurfaceSampler(frame.models[other]) : null;
      const prepare = () => rig.prepareTwist(axis, layers, dir, Math.abs(twist));
      const y0 = { L: frame.models.L.group.position.y, R: frame.models.R.group.position.y };
      const lowerFingersClear = () => {
        if (wide || front) return;
        const shape = (finger: 'pinky' | 'ring') => skin.sample(finger).concat(
          nailFacesFromPoints(model.nailMeshes!.find(mesh => mesh.userData.nail.finger === finger)!));
        const ring = shape('ring'), pinky = shape('pinky');
        expect(new FingerObstacle(ring).intersections(pinky), move + ' at ' + frame.active?.angle).toBe(0);
        if (bottomBackCorner) {
          const middle = new FingerObstacle(skin.sampleWithNail('middle'));
          expect(middle.intersections(ring) + middle.intersections(pinky), 'D2 middle clearance at ' + frame.active?.angle).toBe(0);
        }
      };
      const checkLowerFingerDepth = (at: number | string) => {
        const inverse = readDiagnosticPieces(cube).map(piece => piece.matrix.clone().invert());
        for (const digit of ['ring', 'pinky'] as const) {
          const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!;
          const surface = skin.samplePoints(digit).map(p => p.point).concat(nailVertices(nail));
          let depth = 0;
          for (const matrix of inverse) for (const point of surface) {
            const local = point.clone().applyMatrix4(matrix);
            depth = Math.max(depth, beveledPieceDepth(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z)));
          }
          expect(depth, move + ' ' + digit + ' at ' + at).toBeLessThan(.1);
        }
      };
      for (let i = 0; i < 200 && prepare(); i++) {
        rig.tick(8);
        lowerFingersClear();
      }
      expect(prepare()).toBe(false);
      expect(frame.grips).toMatchObject({ [side]: axis === 'z' ? 'down' : 'home', [other]: 'home' });
      if (wide) for (const hand of ['L', 'R'] as const)
        expect(frame.models[hand].group.position.y - y0[hand]).toBeCloseTo(-35.6, 0);

      const axisVector = new THREE.Vector3(0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0);
      const half = 32 * (1 - cube.instancedRenderer.stickerGap);
      const outside = (x: number) => Math.max(0, Math.abs(x) - half);
      const gap = (finger: typeof first | NonNullable<typeof second>, angle: number) => {
        const points = skin.samplePoints(finger).filter(v => v.pad).map(v => v.point);
        const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === finger)!;
        return Math.min(...points.concat(nailVertices(nail)).map(p => {
          p.applyAxisAngle(axisVector, dir * THREE.MathUtils.degToRad(angle));
          if (bottomBackCorner) return Math.hypot(outside(p.x - dir * 64), outside(p.y + 64), p.z + 96);
          if (back) return Math.hypot(outside(p.x - dir * 64), p.y - 96, outside(p.z + 64));
          const dx = outside(p.x - dir * 64);
          if (wide) return Math.hypot(dx, outside(p.y), p.z + 96);
          if (front) return Math.hypot(dx, p.y - 96, outside(p.z - 64));
          return Math.hypot(dx, p.y + 96, outside(p.z + 64));
        }));
      };
      for (const t of turns) t.group.drag();
      // Measure world transforms so a wrist translation cannot hide behind fixed finger angles.
      const fixedBones = backRingRelay ? ([side, other] as const).flatMap(hand => {
        const model = frame.models[hand];
        return [model.group, ...FINGER_NAMES.filter(name => hand !== side || (name !== first && name !== second))
          .flatMap(name => {
            const { meta, root, mid, tip } = model.fingers[name];
            return meta ? [meta, root, mid, tip] : [root, mid, tip];
          })];
      }) : [];
      const fixedMatrices = fixedBones.map(bone => {
        bone.updateWorldMatrix(true, false);
        return bone.matrixWorld.clone();
      });
      const firstStrokeRoots = bottomBackCorner
        ? [model.fingers.ring.root, model.fingers.pinky.root].map(joint => ({ joint, position: joint.getWorldPosition(new THREE.Vector3()) }))
        : [];
      const seatedKnuckles = bottomBackCorner ? ([side, other] as const).flatMap(hand => {
        const palm = frame.models[hand].group;
        return FINGER_NAMES.filter(name => hand !== side || name !== 'ring' && name !== 'pinky').map(name => {
          const joint = frame.models[hand].fingers[name].root;
          const anchor = palm.worldToLocal(joint.getWorldPosition(new THREE.Vector3()));
          return { joint, palm, anchor };
        });
      }) : [];
      const currentPivot = new THREE.Vector3();
      const singleRingHinges = backSingle ? [ringJoints.mid, ringJoints.tip].map(joint => ({
        joint, down: joint.quaternion.clone(),
      })) : [];
      const firstLoadEnd = bottomBackCorner || back ? 45 : 90;
      const drivingEnd = bottomBackCorner || backRingRelay ? 135 : front && second === 'middle' ? 150 : 180;
      const coastTrace = new GestureContactTrace();
      const angles = Array.from({ length: Math.abs(twist) * 90 + 1 }, (_, i) => i);
      if (bottomBackCorner) {
        angles.push(30.5, 32.7, 40.3, 76.5, 81.9, 130.6, 139.2, 143.2, 146.9, 150.5, 152.875, 154.25);
        angles.push(...releaseWindows.filter(angle => !angles.includes(angle)));
        angles.sort((a, b) => a - b);
      }
      for (const deg of angles) {
        for (const t of turns) t.group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, deg));
        rig.tick(8);
        expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand: side, finger: first, ...(second && { finger2: second }) });
        for (const [i, bone] of fixedBones.entries()) {
          bone.updateWorldMatrix(true, false);
          const drift = Math.max(...bone.matrixWorld.elements.map((v, j) => Math.abs(v - fixedMatrices[i].elements[j])));
          expect(drift, move + ' stationary bone at ' + deg).toBeLessThan(1e-7);
        }
        if (deg <= 45) for (const { joint, position } of firstStrokeRoots)
          expect(joint.getWorldPosition(currentPivot).distanceTo(position), 'D2 first stroke pivot at ' + deg).toBeLessThan(1e-7);
        for (const { joint, palm, anchor } of seatedKnuckles)
          expect(palm.worldToLocal(joint.getWorldPosition(currentPivot)).distanceTo(anchor), 'D2 knuckle moved in palm at ' + deg).toBeLessThan(1e-7);
        if (deg <= firstLoadEnd) {
          expect(gap(first, deg), move + ' first finger at ' + deg).toBeLessThan(2.5);
        }
        if (backSingle) {
          // A single stroke releases without the deep ring tuck used to seat the little finger.
          for (const { joint, down } of singleRingHinges) {
            expect(THREE.MathUtils.radToDeg(joint.quaternion.angleTo(down)), move + ' ring hinge at ' + deg)
              .toBeLessThan(deg === 90 ? 12 : 30);
          }
          coastTrace.observe(frame, cube);
          const hits = coastTrace.read().filter(hit => hit.atMs === frame.atMs && hit.driving);
          expect(hits.map(hit => [hit.finger, hit.surface, hit.geometry.contact?.sticker]), move + ' at ' + deg)
            .toEqual(deg > 45 ? [] : [['ring', deg < 30 ? 'pad' : 'nail', side === 'L' ? 'U0' : 'U2']]);
        }
        if (second && deg >= 90 && deg <= drivingEnd)
          expect(gap(second, deg - 90), move + ' relay at ' + deg).toBeLessThan(2.5);
        if (deg > (backRingRelay ? 165 : drivingEnd)) {
          if (backRingRelay && second) expect(gap(second, deg - 90)).toBeGreaterThan(2.5);
          coastTrace.observe(frame, cube);
          expect(coastTrace.read().some(p => p.atMs === frame.atMs && p.driving)).toBe(false);
        }
        if (backRingRelay && deg % 5 === 0) {
          const brace = measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube), half);
          expect(brace.contacts.map(hit => hit.stickerId), move + ' fixed down-grip index support at ' + deg)
            .toContain(side === 'R' ? 'U8' : 'U6');
        }
        if ((backRingRelay || bottomBackCorner) && deg > firstLoadEnd && deg < 90) {
          coastTrace.observe(frame, cube);
          expect(coastTrace.read().some(p => p.atMs === frame.atMs && p.driving)).toBe(false);
        }
        if (backRingRelay && (deg === 0 || deg === 45 || deg === 90 || deg === 135)) {
          const digit = deg < 90 ? 'ring' : 'pinky';
          const sticker = deg < 90 ? (side === 'L' ? 'U0' : 'U2') : (side === 'L' ? 'R2' : 'L0');
          const surface = skin.samplePoints(digit).concat(nailPoints(model, digit, new THREE.Matrix4(), true));
          const contacts = measureIndexContact(surface, readDiagnosticPieces(cube), half).contacts;
          expect(contacts.map(hit => hit.stickerId), move + ' physical sticker at ' + deg).toContain(sticker);
        }
        if (bottomBackCorner && [0, 29, 30, 45, 90, 129, 130, 135].includes(deg)) {
          coastTrace.observe(frame, cube);
          const drivers = coastTrace.read().filter(p => p.atMs === frame.atMs && p.driving);
          const finger = deg < 90 ? 'ring' : 'pinky';
          const surface = deg >= (finger === 'ring' ? 30 : 130) ? 'nail' : 'pad';
          expect(drivers.map(p => [p.finger, p.surface]), 'D2 loaded surface at ' + deg).toEqual([[finger, surface]]);
        }
        if (bottomBackCorner) {
          const { ring, pinky } = frame.hands[side].finalPose!.fingers;
          const pip = -THREE.MathUtils.radToDeg(ringJoints.mid.rotation.y);
          const roll = ring.knuckleLine.axialTwist ?? NaN;
          if (deg === 0) startingRingPip = pip;
          if (deg === 32.7) {
            expect(pip - startingRingPip, 'ring PIP participates in the first stroke').toBeGreaterThan(12);
            frameFourRoll = roll;
            frameFourHeight = ringJoints.tip.getWorldPosition(currentPivot).y;
          }
          if (deg === 40.3) {
            expect(Math.abs(roll - frameFourRoll), 'ring roll between replay frames 4 and 5').toBeLessThan(6);
            const height = ringJoints.tip.getWorldPosition(currentPivot).y;
            expect(Math.abs(height - frameFourHeight), 'ring distal hinge height change').toBeLessThan(12);
          }
          if (deg >= 45 && deg <= 90) {
            const tip = pinkyJoints.tip.localToWorld(pinkyJoints.tipOffset!.clone());
            highestApproach = Math.max(highestApproach, tip.y);
            if (deg >= 78) {
              waitingTip ??= tip;
              expect(tip.distanceTo(waitingTip), 'pinky waits at the incoming B8 slot').toBeLessThan(1e-5);
            }
            if (deg === 81.9) {
              const pad = skin.samplePoints('pinky');
              expect(measureIndexContact(pad, startingSlots).contacts.map(hit => hit.stickerId)).toContain(side === 'L' ? 'B8' : 'B6');
            }
            if (deg === 90) {
              expect(highestApproach - tip.y, 'little fingertip stays at the height of the incoming corner').toBeLessThan(1.5);
              seatedHinges = pinkyHinges();
              startingPinkyFlex = pinky.knuckleLine.flex;
            }
          }
          if (deg >= 90 && deg <= 135) {
            expect(Math.min(...pinkyHinges()), 'little finger hinges stay on the palm side during drive').toBeGreaterThan(0);
          }
          if (deg === 135) pinkyHinges().forEach((angle, i) =>
            expect(angle - seatedHinges[i], 'both little finger IP hinges flex into the second stroke').toBeGreaterThan(8));
          if (deg === 130)
            expect(pinky.knuckleLine.flex - startingPinkyFlex, 'pinky flexes about its seated MCP').toBeGreaterThan(8);
        }
        if (bottomBackCorner && deg >= 45) {
          const relative = ringJoints.rootBase.clone().invert().multiply(ringJoints.root.quaternion);
          const knuckleFlex = -THREE.MathUtils.radToDeg(new THREE.Euler().setFromQuaternion(relative, 'YZX').y);
          if (deg === 45) releaseKnuckleFlex = knuckleFlex;
          if (deg === 52) expect(knuckleFlex - releaseKnuckleFlex, 'D2 ring knuckle curls on release').toBeGreaterThan(4);
          const flexion = [ringJoints.mid, ringJoints.tip].map((joint, i) => THREE.MathUtils.radToDeg(
            (ringJoints.restBend?.[i] ?? 0) - new THREE.Euler().setFromQuaternion(joint.quaternion, 'YZX').y));
          if (previousRingFlexion) flexion.forEach((angle, i) =>
            expect(angle + 1e-5, 'D2 ring reopening at ' + deg).toBeGreaterThanOrEqual(previousRingFlexion![i]));
          previousRingFlexion = flexion;
          if (deg >= 90) {
            expect(knuckleFlex, 'D2 ring MCP stays flexed during the pinky stroke').toBeGreaterThan(60);
            expect(flexion[0], 'D2 ring PIP stays curled into the palm').toBeGreaterThan(80);
            expect(flexion[1], 'D2 ring DIP stays curled into the palm').toBeGreaterThan(78);
            const palm = model.fingers.middle.meta!.getWorldPosition(new THREE.Vector3())
              .lerp(model.fingers.middle.root.getWorldPosition(new THREE.Vector3()), .5);
            const ringTip = ringJoints.tip.localToWorld(ringJoints.tipOffset!.clone());
            expect(ringTip.distanceTo(palm) / ringJoints.segLens[0], 'D2 ring stays folded toward the palm').toBeLessThan(1.05);
          }
          if (deg >= 70) {
            // Local +Z points away from the palm. Include both sides of the distal skin and the free nail edge.
            const toPalm = model.group.matrixWorld.clone().invert();
            const distalDepths = (name: 'ring' | 'pinky') => skin.samplePoints(name, 'distal')
              .concat(nailPoints(model, name, new THREE.Matrix4(), true))
              .map(({ point }) => point.applyMatrix4(toPalm).z);
            const clearance = Math.min(...distalDepths('pinky')) - Math.max(...distalDepths('ring'));
            expect(clearance, 'D2 ring stays inside the pinky at ' + deg).toBeGreaterThan(1);
          }
        }
        if (bottomBackCorner) {
          if (second && (deg === 52 || deg === 142))
            expect(gap(deg === 52 ? first : second, deg === 52 ? deg : deg - 90), 'D2 physical withdrawal').toBeGreaterThan(2.5);
          if (releaseWindows.includes(deg)) {
            const points = skin.samplePoints('pinky');
            releaseFrames.push(releaseSamples.map(i => points[i].point.clone()));
            if (releaseFrames.length === 3) {
              // Equal quarter-degree spacing measures local skin recoil independently of playback rate.
              const [firstFrame, middleFrame, lastFrame] = releaseFrames;
              const recoil = firstFrame.map((p, i) => p.add(lastFrame[i]).addScaledVector(middleFrame[i], -2).length());
              expect(releaseSkin.length).toBeGreaterThan(0);
              expect(distalSkinSamples.length).toBeGreaterThan(0);
              const middlePeak = Math.max(...recoil.slice(0, releaseSkin.length));
              expect(middlePeak, 'D2 PIP skin recoil at ' + deg).toBeLessThan(deg === 136 ? .0535 : .048);
              if (deg === 136) releaseFrames.length = 0;
              else {
                const distalPeak = Math.max(...recoil.slice(releaseSkin.length));
                expect(distalPeak, 'D2 DIP skin recoil at ' + deg).toBeLessThan(.039);
                releaseFrames.shift();
              }
            }
          }
          if (deg >= 130 && deg <= 151) {
            const pip = pinkyJoints.mid.getWorldPosition(new THREE.Vector3()), closest = new THREE.Vector3();
            const thickness = Math.min(...skin.sample('pinky').map(({ triangle }) =>
              triangle.closestPointToPoint(pip, closest).distanceTo(pip)));
            expect(thickness / pinkyJoints.segLens[0], 'D2 skin around the little PIP at ' + deg).toBeGreaterThan(.11);
            const pipSkin = pinkyMiddleContour!();
            expect(pipSkin.stretch, 'D2 little PIP material edge stretch at ' + deg).toBeLessThan(1.138);
            expect(pipSkin.fold, 'D2 little PIP skin crease at ' + deg).toBeLessThan(6.0);
            const distalSkin = pinkyDistalContour!();
            if (deg === 130.6) {
              expect(pipSkin.stretch, 'D2 PIP stretch at frame 20').toBeLessThan(1.131);
              expect(pipSkin.fold, 'D2 nail roll at frame 20').toBeLessThan(5.6);
            }
            if (deg === 139.2) expect(distalSkin.stretch, 'D2 distal recoil at frame 22').toBeLessThan(1.157);
            if (deg === 150.5) expect(distalSkin.fold, 'D2 distal crease at frame 25').toBeLessThan(5.5);
            expect(distalSkin.stretch, 'D2 little DIP stretch at ' + deg).toBeLessThan(1.18);
            expect(distalSkin.minAreaRatio, 'D2 little DIP skin area at ' + deg).toBeGreaterThan(.85);
          }
          expect(ringMiddleContour!().fold, 'D2 ring middle-joint crease at ' + deg).toBeLessThan(40);
          for (const digit of bottomDigits) {
            expect(digit.contour().fold, 'D2 knuckle crease at ' + deg).toBeLessThan(16);
            if (deg % 5 === 0 || deg === 43) expect(digit.inside(), 'D2 bones inside skin at ' + deg).toBe(true);
            expect(THREE.MathUtils.radToDeg(digit.root.quaternion.angleTo(digit.home)), 'D2 knuckle at ' + deg).toBeLessThan(30);
            digit.lengths().forEach((length, i) => expect(length).toBeCloseTo(digit.rest[i], 7));
            const strain = digit.strain();
            expect(strain.max).toBeLessThan(1.17);
            expect(strain.min, 'D2 compressed knuckle at ' + deg).toBeGreaterThan(.85);
          }
          if (deg % 5 === 0) {
            const pieces = readDiagnosticPieces(cube);
            for (const [support, sticker] of [[skin, side === 'L' ? 'B2' : 'B0'], [oppositeSkin!, side === 'L' ? 'B0' : 'B2']] as const) {
              const hits = measureIndexContact(support.samplePoints('index'), pieces, half).contacts;
              expect(hits.map(hit => hit.stickerId), 'D2 index support at ' + deg).toContain(sticker);
            }
          }
        }
        if (bottomBackCorner && (deg <= firstLoadEnd || deg === 89 || deg >= 90 && deg <= drivingEnd)) {
          const digit = deg <= firstLoadEnd ? 'ring' : 'pinky';
          const onNail = digit === 'ring' ? deg >= 30 : deg >= 130;
          const surface = onNail ? nailPoints(model, digit, new THREE.Matrix4(), true) : skin.samplePoints(digit);
          const ids = measureIndexContact(surface, readDiagnosticPieces(cube), half).contacts.map(hit => hit.stickerId);
          expect(ids, 'D2 ' + digit + ' material sticker at ' + deg).toContain(digit === 'ring' ? (side === 'L' ? 'B8' : 'B6') : (side === 'L' ? 'R8' : 'L6'));
        }
        if (front && layers.length === 2) {
          const pieces = readDiagnosticPieces(cube);
          for (const digit of FINGER_NAMES) {
            const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!;
            const surface = skin.samplePoints(digit).concat(nailSurface(nail));
            expect(measureIndexContact(surface, pieces).penetration.depthU, move + ' ' + digit + ' at ' + deg)
              .toBeLessThan(.1);
          }
        }
        if (bottomBackCorner || back) {
          checkLowerFingerDepth(deg);
        }
        lowerFingersClear();
      }
      for (const t of turns) t.group.drop();
      for (let i = 0; i < 120; i++) {
        rig.tick(8);
        lowerFingersClear();
        if (bottomBackCorner || backSingle) checkLowerFingerDepth('recovery frame ' + i);
      }
      expect(frame.grips).toEqual({ L: 'home', R: 'home' });
      expect(rig.isRegripping || rig.isReachRetreating).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });

  const sidePushCases = [2, 3, 4].flatMap(order =>
    ([["D'", 'L'], ['D', 'R'], ["U'", 'R'], ['U', 'L']] as const).map(([move, side]) =>
      ({ order, move, side, marked: false, supportGrip: 'home' as 'home' | 'up' | 'down', label: `pushes ${move}p from the outer side sticker through a quarter turn on ${order}×${order}` })));
  for (const [move, side] of [['U', 'L'], ["U'", 'R']] as const) {
    for (const supportGrip of ['home', 'up', 'down'] as const) {
      sidePushCases.push({ order: 3, move, side, marked: true, supportGrip, label: `underlined ${move} with ${supportGrip} support` });
    }
  }
  for (const [move, side] of [['D', 'R'], ["D'", 'L']] as const) {
    for (const supportGrip of ['home', 'down'] as const) {
      sidePushCases.push({ order: 3, move, side, marked: true, supportGrip, label: `underlined ${move} with ${supportGrip} support` });
    }
  }
  it.each(sidePushCases)('$label', async ({ order, move, side, marked, supportGrip }) => {
    const rig = new HandsRig(), cube = new Cube(order);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const [{ group, twist }] = cube.table.convert(new TwistAction(move));
      const dir = twist > 0 ? 1 : -1;
      const upper = move.startsWith('U');
      const finger = upper ? 'index' : 'ring';
      const prepare = () => rig.prepareTwist('y', [upper ? order - 1 : 0], dir, 1, !marked, undefined, false, marked ? { contact: 'nail' } : undefined);
      const rightGrip = side === 'L' ? supportGrip : 'home';
      const leftGrip = side === 'R' ? supportGrip : 'home';
      rig.setGrips(gripQuat(rightGrip), gripQuat(leftGrip), undefined, !marked);
      rig.tick(0);
      const model = frame.models[side], skin = new FingerSurfaceSampler(model);
      const nail = model.nailMeshes!.find(m => m.userData.nail.finger === finger)!;
      const yAxis = new THREE.Vector3(0, 1, 0);
      const cubieHalf = 32 * cube.scale.x;
      const half = cubieHalf * (1 - cube.instancedRenderer.stickerGap);
      const row = (upper ? 1 : -1) * (96 - cubieHalf);
      const column = order === 3 ? 0 : cubieHalf;
      const toCube = cube.matrix.clone().invert();
      const point = new THREE.Vector3();
      const wrists = [frame.models.L.group, frame.models.R.group];
      const wristStarts = wrists.map(wrist => wrist.matrixWorld.clone());
      const stationaryMiddleJoints = [frame.models.L, frame.models.R].flatMap(hand => {
        const { meta, root, mid, tip } = hand.fingers.middle;
        return (meta ? [meta, root, mid, tip] : [root, mid, tip]).map(joint => [joint, joint.quaternion.clone()] as const);
      });
      const checkSupportPose = () => {
        for (const [joint, start] of stationaryMiddleJoints) expect(joint.quaternion.equals(start)).toBe(true);
        wrists.forEach((wrist, i) => {
          wrist.updateWorldMatrix(true, false);
          // The complete transform fixes both the position and the orientation.
          wrist.matrixWorld.elements.forEach((value, j) =>
            expect(value).toBeCloseTo(wristStarts[i].elements[j], 6));
        });
      };
      const checkLowerPushTip = order === 3 && !upper && !marked;
      const distal = model.fingers.ring;
      const distalBend = () => (distal.restBend?.[1] ?? 0) - distal.tip.rotation.y;
      let previousBend = Infinity;
      const beforeTransfer = new THREE.Quaternion();
      const pushPaths: Record<'knuckle' | 'middle joint' | 'fingertip', THREE.Vector3[]> = { knuckle: [], 'middle joint': [], fingertip: [] };
      let sharedContact = false;
      const checkSideContact = (angle: number) => {
        const degrees = THREE.MathUtils.radToDeg(Math.abs(angle));
        const gap = (vertices: THREE.Vector3[]) => Math.min(...vertices
          .map(p => p.applyAxisAngle(yAxis, angle))
          .filter(p => Math.abs(p.y - row) <= half && Math.abs(p.z - column) <= half)
          .map(p => -dir * p.x - 96));
        const pad = gap(skin.samplePoints(finger).filter(v => v.pad).map(v => v.point));
        const plate = gap(nailVertices(nail));
        const seated = (distance: number) => distance >= .4 && distance < 2.5;
        const label = move + ' contact at ' + degrees + '° (nail ' + plate + ', pad ' + pad + ')';
        if (marked && !upper) {
          if (degrees <= 40 + 1e-7) {
            expect(seated(plate), label).toBe(true);
            expect(plate, label).toBeLessThan(pad);
          } else {
            if (seated(pad)) expect(plate, label).toBeLessThan(pad);
            if (degrees >= 63) expect(Math.min(plate, pad), label).toBeGreaterThan(2.5);
          }
          return;
        }
        expect(seated(plate) || seated(pad), label).toBe(true);
        if (degrees <= 45) {
          expect(seated(plate), label).toBe(true);
          expect(plate, label).toBeLessThan(pad);
        } else if (degrees >= 60) {
          expect(seated(pad), label).toBe(true);
          expect(pad, label).toBeLessThan(plate);
        } else if (seated(plate) && seated(pad)) {
          sharedContact = true;
        }
        if (degrees < 1) expect(pad).toBeGreaterThan(2.5);
        if (degrees > 89) expect(plate).toBeGreaterThan(2.5);
      };
      const support = frame.models[side === 'L' ? 'R' : 'L'];
      const supportSkin = new FingerSurfaceSampler(support);
      const checkClearance = (phase: string, sampleOthers: boolean) => {
        const inverses = readDiagnosticPieces(cube).map(piece => piece.matrix.clone().invert().multiply(toCube));
        const points = skin.samplePoints(finger).map(v => v.point).concat(nailVertices(nail));
        let depth = 0;
        for (const matrix of inverses) for (const vertex of points) {
          point.copy(vertex).applyMatrix4(matrix);
          depth = Math.max(depth, cube.scale.x * beveledPieceDepth(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)));
        }
        const ringPushStroke = order === 3 && !upper && !marked && phase.startsWith('turn ');
        expect(depth, move + ' ' + phase).toBeLessThanOrEqual(ringPushStroke ? 0 : .5);
        const shape = (name: 'index' | 'middle' | 'pinky' | 'ring') => skin.sample(name).concat(nailFacesFromPoints(
          model.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!));
        const activeFinger = new FingerObstacle(shape(finger));
        expect(activeFinger.intersections(shape('middle')), phase).toBe(0);
        if (!upper) expect(activeFinger.intersections(shape('pinky')), phase).toBe(0);
        if (sampleOthers) {
          expect(new FingerObstacle(shape('middle')).intersections(shape(upper ? 'ring' : 'index')), phase).toBe(0);
          for (const [hand, surface] of [[model, skin], [support, supportSkin]] as const) {
            for (const digit of FINGER_NAMES) {
              if (hand === model && digit === finger) continue;
              const otherNail = hand.nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!;
              const vertices = surface.samplePoints(digit).map(v => v.point).concat(nailVertices(otherNail));
              let inside = 0;
              for (const mat of inverses) for (const vertex of vertices) {
                point.copy(vertex).applyMatrix4(mat);
                inside = Math.max(inside, cube.scale.x * beveledPieceDepth(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)));
              }
              const label = move + ' ' + phase + ' ' + (hand === model ? 'active ' : 'support ') + digit;
              expect(inside, label).toBeLessThanOrEqual(.5);
              expect(activeFinger.intersections(surface.sample(digit).concat(nailFacesFromPoints(otherNail))), label).toBe(0);
            }
          }
        }
      };
      for (let i = 0; i < 200 && prepare(); i++) {
        rig.tick(8);
        checkSupportPose();
        checkClearance('prepare ' + i, i % 5 === 0);
      }
      expect(prepare()).toBe(false);
      checkSideContact(0);
      const supportStart = support.fingers.thumb.tip.getWorldPosition(new THREE.Vector3());
      group.drag();
      for (let degree = 0; degree <= 90; degree += .5) {
        group.angle = dir * THREE.MathUtils.degToRad(Math.max(.001, degree));
        rig.tick(8);
        expect(frame.active?.gesture).toMatchObject({ hand: side, finger, style: upper ? 'upPush' : marked ? 'lowerRingNail' : 'lowerPush' });
        if (order !== 2 || upper) expect(support.fingers.thumb.tip.getWorldPosition(point).distanceTo(supportStart)).toBeLessThan(.5);
        checkSupportPose();
        checkClearance('turn ' + degree, degree % 5 === 0);
        checkSideContact(group.angle);
        if (checkLowerPushTip && degree >= 42) {
          const current = distal.tip.getWorldQuaternion(new THREE.Quaternion());
          if (degree === 42) beforeTransfer.copy(current).invert();
          const roll = segmentAxialRotation(current.premultiply(beforeTransfer), distal.tipOffset!);
          expect(Math.abs(roll ?? Infinity), move + ' nail roll at ' + degree)
            .toBeLessThan(THREE.MathUtils.degToRad(2));
        }
        if (checkLowerPushTip && degree >= 60 && degree <= 80 && degree % 2 === 0) {
          pushPaths.knuckle.push(distal.root.getWorldPosition(new THREE.Vector3()));
          pushPaths['middle joint'].push(distal.mid.getWorldPosition(new THREE.Vector3()));
          pushPaths.fingertip.push(distal.tip.localToWorld(distal.tipOffset!.clone()));
        }
        if (checkLowerPushTip && degree >= 66) {
          const bend = distalBend();
          expect(bend, move + ' distal rebound at ' + degree).toBeLessThanOrEqual(previousBend + 1e-6);
          if (degree === 90) expect(Math.abs(bend)).toBeLessThan(THREE.MathUtils.degToRad(3));
          previousBend = bend;
        }
      }
      // A smooth fingertip can mask a reversal of the knuckle underneath the skin.
      for (const [joint, path] of Object.entries(pushPaths)) {
        for (let i = 2; i < path.length; i++) {
          const velocityChange = path[i].clone().add(path[i - 2]).addScaledVector(path[i - 1], -2);
          expect(velocityChange.length(), move + ' uneven ' + joint + ' travel at ' + (60 + 2 * i) + '°').toBeLessThan(1.5);
        }
      }
      if (upper || !marked) expect(sharedContact).toBe(true);
      group.drop();
      for (let i = 0; i < 120; i++) {
        rig.tick(8);
        if (checkLowerPushTip) expect(Math.abs(distalBend()), move + ' distal curl on return')
          .toBeLessThan(THREE.MathUtils.degToRad(3));
        if (rig.isReachRetreating) checkSupportPose();
        checkClearance('release ' + i, i % 5 === 0 && i <= 45);
      }
      expect(frame.grips).toEqual({ L: leftGrip, R: rightGrip });
      expect(rig.isReachRetreating).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('keeps explicit push, FTN and finger constraints ahead of the ordinary home rule', async () => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      expect(rig.prepareTwist('z', [0], -1, 2, true)).toBe(true);
      expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
      expect(rig.prepareTwist('z', [0], -1, 2, false, undefined, false, undefined, undefined, true)).toBe(true);
      expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
      expect(rig.prepareTwist('z', [0], -1, 2, false, undefined, false, { finger: 'thumb' })).toBe(true);
      expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
      for (const extra of [{ finger: 'middle' }, { contact: 'nail' }] as const) {
        expect(rig.prepareTwist('y', [0], 1, 1, true, undefined, false, extra)).toBe(true);
        expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
      }
      expect(rig.prepareTwist('y', [0], 1, 1, true, undefined, false, undefined, undefined, true)).toBe(true);
      expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
      rig.setGrips(gripQuat('up'), gripQuat('home'));
      expect(rig.prepareTwist('y', [0], 1, 1, true)).toBe(true);
      expect(rig.getMarkedMotionProblem()).toBe('unsupported-grip');
      expect(rig.isRegripping).toBe(false);
      expect(rig.activeGesture).toBeNull();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['L', -1, 58, 360], ['R', 1, 61, 362]] as const)(
    'folds the %s index toward the palm without lifting or crossing the middle finger during the U relay',
    async (side, direction, c, d) => {
      const rig = new HandsRig(), cube = new Cube(3);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } } });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        rig.tick(0);
        // These are the welded MANO triangles that pinched as the lead
        // finger withdrew. The UV copies differ on the mirrored hand.
        const mesh = frame.models[side].meshes[0] as THREE.SkinnedMesh;
        const position = mesh.geometry.getAttribute('position');
        const vertices = [60, 64, c, d];
        const points = vertices.map(() => new THREE.Vector3());
        const edge = new THREE.Vector3(), first = new THREE.Vector3(), second = new THREE.Vector3();
        const angle = () => {
          vertices.forEach((vertex, i) => mesh.applyBoneTransform(vertex, points[i].fromBufferAttribute(position, vertex)));
          edge.subVectors(points[1], points[0]);
          first.crossVectors(edge, points[2].sub(points[0]));
          second.crossVectors(points[3].sub(points[0]), edge);
          return THREE.MathUtils.radToDeg(first.angleTo(second));
        };
        const surface = new FingerSurfaceSampler(frame.models[side]);
        const nailMesh = (name: typeof FINGER_NAMES[number]) =>
          frame.models[side].nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!;
        const driving = ['index', 'middle'] as const;
        const nailInHand = (name: typeof driving[number]) => frame.models[side].group.matrixWorld.clone().invert().multiply(nailMesh(name).matrixWorld);
        const restingNails = driving.map(nailInHand);
        const nailEdge = (finger: typeof driving[number]) => {
          const nail = nailMesh(finger);
          return new THREE.Vector3().fromBufferAttribute(nail.geometry.getAttribute('position'), side === 'R' ? 686 : 678)
            .applyMatrix4(nail.matrixWorld);
        };
        const edgeInHand = (name: typeof driving[number]) => frame.models[side].group.worldToLocal(nailEdge(name));
        const homeEdge = edgeInHand('middle'), homeIndexEdge = edgeInHand('index');
        const indexBeforeRelease = new THREE.Vector3();
        let releaseDistance = 0, previousIndexDistance = 0;
        // Track the same rendered skin vertices in hand coordinates through release.
        // Their motion can reverse briefly even with smooth bone rotations.
        const trackKnuckle = (name: 'index' | 'middle') => {
          const digit = frame.models[side].fingers[name];
          const rootCenter = digit.root.getWorldPosition(new THREE.Vector3());
          const rootRadius = .55 * rootCenter.distanceTo(digit.mid.getWorldPosition(new THREE.Vector3()));
          const knuckleMotion = surface.samplePoints(name).flatMap(({ point }, i) =>
            point.distanceTo(rootCenter) < rootRadius
              ? [{ i, previous: new THREE.Vector3(), velocity: new THREE.Vector3() }] : []);
          expect(knuckleMotion.length).toBeGreaterThan(0);
          const handInverse = new THREE.Matrix4(), localPoint = new THREE.Vector3(), velocity = new THREE.Vector3();
          return (points: ReturnType<typeof surface.samplePoints>) => {
            handInverse.copy(frame.models[side].group.matrixWorld).invert();
            let change = 0;
            for (const sample of knuckleMotion) {
              localPoint.copy(points[sample.i].point).applyMatrix4(handInverse);
              velocity.subVectors(localPoint, sample.previous);
              change = Math.max(change, velocity.distanceTo(sample.velocity));
              sample.previous.copy(localPoint);
              sample.velocity.copy(velocity);
            }
            return change / digit.segLens[0];
          };
        };
        const knuckleAcceleration = trackKnuckle('middle');
        const indexAcceleration = trackKnuckle('index');
        const checkSeparation = (phase: string, returning = false) => {
          const digits = FINGER_NAMES.map(name => {
            const faces = surface.sample(name).concat(nailFacesFromPoints(nailMesh(name)));
            const bounds = new THREE.Box3();
            for (const face of faces) bounds.union(face.box);
            return { name, faces, bounds };
          });
          for (const name of driving) {
            const finger = digits.find(digit => digit.name === name)!;
            if (returning) {
              // The cube is aligned again after the half turn. Check the full skin and nail shell.
              let depth = 0;
              for (const { triangle } of finger.faces) {
                for (const p of [triangle.a, triangle.b, triangle.c]) {
                  depth = Math.max(depth, 96 - Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)));
                }
              }
              expect(depth, phase + ' ' + name + ' / cube').toBeLessThanOrEqual(.5);
            }
            for (const other of digits) {
              if (other.name === name || (name === 'middle' && other.name === 'index')) continue;
              if (!finger.bounds.intersectsBox(other.bounds)) continue;
              expect(new FingerObstacle(other.faces).intersections(finger.faces),
                phase + ' ' + name + ' / ' + other.name).toBe(0);
            }
          }
        };
        const index = frame.models[side].fingers.index;
        const mcp = new THREE.Vector3(), pip = new THREE.Vector3();
        const elevation = () => {
          index.root.getWorldPosition(mcp);
          index.mid.getWorldPosition(pip);
          return THREE.MathUtils.radToDeg(Math.asin(pip.sub(mcp).normalize().y));
        };
        const skeletonInside = indexSkeletonContained(frame.models[side]);
        const indexSkinStrain = knuckleStrain(frame.models[side], 'index');
        const webReach = indexWebReach(frame.models[side]);
        const shaftSpan = fingerShaftSpan(frame.models[side], 'index');
        const middleSpan = fingerShaftSpan(frame.models[side], 'middle');
        const rootContours = driving.map(name => jointSkinContour(frame.models[side], name, 'root'));
        const contours = [
          { measure: rootContours[0], stretch: 1.31, fold: 40 },
          { measure: jointSkinContour(frame.models[side], 'index', 'mid'), stretch: 1.21, fold: 40 },
          { measure: jointSkinContour(frame.models[side], 'index', 'tip'), stretch: 1.21, fold: 40 },
          { measure: jointSkinContour(frame.models[side], 'middle', 'mid'), stretch: 1.65, fold: 41 },
          { measure: jointSkinContour(frame.models[side], 'middle', 'tip'), stretch: 1.35, fold: 45 },
          { measure: rootContours[1], stretch: 1.15, unloadedStretch: 1.006, fold: 40 },
        ];
        const segmentLengths = (name: typeof FINGER_NAMES[number]) => {
          const centers = frame.hands[side].finalPose!.fingers[name].centers;
          return centers.slice(1).map((center, i) =>
            new THREE.Vector3(...center).distanceTo(new THREE.Vector3(...centers[i])));
        };
        const knuckleSpan = () => {
          const { index, middle } = frame.hands[side].finalPose!.fingers;
          return new THREE.Vector3(...index.centers[1]).distanceTo(new THREE.Vector3(...middle.centers[1]));
        };
        const skeleton = await vi.importActual<typeof import('@/app/[lang]/sim/engine/hands/handSkeleton')>(
          '@/app/[lang]/sim/engine/hands/handSkeleton');
        const handModel = frame.models[side];
        const materials = skeleton.makeHandSkeletonMats(handModel.side);
        skeleton.addHandSkeleton(handModel, materials);
        const palmSections = Object.values(handModel.fingers).flatMap(finger =>
          (finger.meta?.children ?? []).filter((node): node is THREE.Mesh => node instanceof THREE.Mesh && node.material === materials.line));
        // Each of the four metacarpals now has one full-length bone.
        expect(palmSections).toHaveLength(4);
        const phalanges = driving.flatMap(name => {
          const { root, mid, tip } = handModel.fingers[name];
          return [root, mid, tip].flatMap(joint => joint.children.filter((node): node is THREE.Mesh =>
            node instanceof THREE.Mesh && node.material === materials[name] && node.renderOrder === palmSections[0].renderOrder));
        });
        expect(phalanges).toHaveLength(6);
        const displayLengths = phalanges.map(bone => bone.scale.x);
        const middleJoint = handModel.fingers.middle.mid.children.find((node): node is THREE.Mesh =>
          node instanceof THREE.Mesh && node.material === materials.middle && node.geometry.type === 'SphereGeometry')!;
        const markerSize = new THREE.Vector3();
        const middleWidth = () => {
          middleJoint.geometry.computeBoundingBox();
          middleJoint.geometry.boundingBox!.getSize(markerSize).multiply(middleJoint.scale);
          return Math.min(markerSize.x, markerSize.y, markerSize.z);
        };
        const restingWidth = middleWidth();
        const checkDisplayLengths = () => {
          handModel.updatePalmLinks!();
          phalanges.forEach((bone, i) => expect(bone.scale.x).toBeCloseTo(displayLengths[i], 5));
          expect(middleWidth(), 'middle PIP marker inside its crease').toBeGreaterThan(.75 * restingWidth);
        };
        const middleShaft = new THREE.Vector3(), nextShaft = new THREE.Vector3();
        let lastDisplayBend: number | undefined;
        const checkMiddleBend = (degrees: number) => {
          handModel.updatePalmLinks!();
          handModel.group.updateMatrixWorld(true);
          middleShaft.set(1, 0, 0).transformDirection(phalanges[3].matrixWorld);
          nextShaft.set(1, 0, 0).transformDirection(phalanges[4].matrixWorld);
          const bend = THREE.MathUtils.radToDeg(middleShaft.angleTo(nextShaft));
          const motor = frame.hands[side].finalPose!.fingers.middle.middle.flex;
          expect(Math.abs(bend - motor), 'displayed middle PIP versus its driver at ' + degrees).toBeLessThan(30);
          if (lastDisplayBend !== undefined)
            expect(Math.abs(bend - lastDisplayBend), 'middle bone jump per degree at ' + degrees).toBeLessThan(12);
          lastDisplayBend = bend;
        };
        const sectionLengths = palmSections.map(section => section.scale.x);
        const restingSpan = knuckleSpan();
        const restingLengths = FINGER_NAMES.map(segmentLengths);
        const checkContour = (unloaded: boolean, phase: string) => {
          FINGER_NAMES.forEach((name, i) => segmentLengths(name).forEach((length, j) =>
            expect(length, name + ' palm or finger bone length').toBeCloseTo(restingLengths[i][j], 3)));
          for (const { measure, stretch, unloadedStretch, fold } of contours) {
            const contour = measure();
            const limit = unloaded ? unloadedStretch ?? stretch : stretch;
            if (unloaded && unloadedStretch !== undefined)
              expect(contour.minAreaRatio, 'middle knuckle skin stays open on return').toBeGreaterThan(.30);
            expect(contour.stretch, 'joint surface length relative to home ' + phase).toBeLessThan(limit);
            expect(contour.fold, 'increase in the crease angle from home').toBeLessThan(fold);
          }
        };
        const restingDistal = frame.hands[side].finalPose!.fingers.index.distal.flex;
        const resting = angle(), upper = cube.table.groups.y[2];
        rig.prepareTwist('y', [2], direction, 2);
        upper.drag();
        const trace = new GestureContactTrace();
        const jointFlex = () => [index.rootBase.clone().invert().multiply(index.root.quaternion), index.mid.quaternion, index.tip.quaternion]
          .map(q => -new THREE.Euler().setFromQuaternion(q, 'YZX').y);
        const startFlex = jointFlex();
        const startDistal = index.tip.quaternion.clone().invert();
        const distalShaft = index.tipOffset!;
        // Measure relative to the starting grip along the oblique MANO shaft.
        const checkDistalRoll = (phase: string) => {
          const localBend = startDistal.clone().multiply(index.tip.quaternion);
          const roll = segmentAxialRotation(localBend, distalShaft);
          expect(roll, phase).not.toBeNull();
          expect(Math.abs(THREE.MathUtils.radToDeg(roll!)), phase).toBeLessThan(.1);
        };
        const previousIndexTip = new THREE.Quaternion();
        let clearanceRoll = 0;
        const model = frame.models[side];
        const middleTip = model.fingers.middle.tip;
        const middleBearing = () => fingerBearing(model, 'middle', model.group.matrixWorld.clone().invert());
        const homeBearing = middleBearing();
        const homePlaneNormal = homeBearing.distal.cross(homeBearing.pad).normalize();
        const lastOrientation = new THREE.Quaternion(), lastStep = new THREE.Quaternion();
        let lastRoll = 0, rollTravel = 0, middleStartFlex = 0;
        let handoffKnuckleFlex = 0;
        const handoffRoot = new THREE.Vector3();
        let handoffHeights: number[] = [];
        let handoffFlex: number[] = [];
        let lastMiddle = nailEdge('middle');
        for (let degrees = 1; degrees <= 180; degrees++) {
          if (degrees >= 85 && degrees <= 110) {
            // Sample the handoff on the forward stroke. The first two poses seed
            // the second difference without revisiting the first flick after release.
            for (let angle = degrees - .75; angle < degrees; angle += .25) {
              upper.angle = direction * THREE.MathUtils.degToRad(angle);
              rig.tick(0);
              const pad = surface.samplePoints('middle');
              const acceleration = knuckleAcceleration(pad);
              const pieces = readDiagnosticPieces(cube);
              expect(measureIndexContact([...pad, ...nailSurface(nailMesh('middle'))], pieces).penetration.depthU,
                'middle clearing the moving corner at ' + angle).toBeLessThanOrEqual(.1);
              expect(measureIndexContact(pad, pieces).contacts.some(c => c.stickerId === (direction > 0 ? 'L0' : 'R2')),
                'incoming pad stays seated at ' + angle).toBe(true);
              if (angle >= 90) expect(acceleration, 'handoff skin per quarter degree at ' + angle).toBeLessThan(.00155);
            }
          }
          upper.angle = direction * THREE.MathUtils.degToRad(degrees);
          rig.tick(0);
          if (degrees >= 90 && degrees <= 110)
            expect(knuckleAcceleration(surface.samplePoints('middle')), 'handoff skin per quarter degree at ' + degrees)
              .toBeLessThan(.00155);
          expect(middleSpan(), 'middle shaft length during preparation and flick at ' + degrees).toBeLessThanOrEqual(1.01);
          checkDistalRoll('DIP roll at ' + degrees);
          const tipFrame = index.tip.getWorldQuaternion(new THREE.Quaternion());
          if (degrees > 90) {
            const step = previousIndexTip.clone().invert().multiply(tipFrame);
            clearanceRoll += THREE.MathUtils.radToDeg(segmentAxialRotation(step, distalShaft)!);
            // Keep the nail facing along the first tuck, then allow the palm to open for clearance.
            const rollLimit = degrees <= 105 ? 6 : 16;
            expect(Math.abs(clearanceRoll), 'index nail roll since handoff at ' + degrees).toBeLessThan(rollLimit);
          }
          previousIndexTip.copy(tipFrame);
          const pieces = readDiagnosticPieces(cube);
          const indexPad = surface.samplePoints('index'), indexNail = nailSurface(nailMesh('index'));
          expect(measureIndexContact([...indexPad, ...indexNail], pieces).penetration.depthU,
            'index / moving layer at ' + degrees).toBeLessThanOrEqual(.1);
          if (degrees <= 90) {
            const lead = measureIndexContact(degrees < 60 ? indexPad : indexNail, pieces);
            expect(lead.contacts.some(c => c.stickerId === (direction > 0 ? 'B0' : 'B2')),
              'lead contact at ' + degrees).toBe(true);
            const middle = nailEdge('middle');
            expect(middle.distanceTo(lastMiddle), 'middle approach per degree').toBeLessThan(3.5);
            lastMiddle = middle;
            const points = [...surface.samplePoints('middle'), ...nailSurface(nailMesh('middle'))];
            expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU,
              'approaching middle / moving corner at ' + degrees).toBeLessThanOrEqual(.1);
          }
          // Measure against the resting hand, including the approach to the sticker.
          const fingers = frame.hands[side].finalPose!.fingers;
          expect(fingers.index.middle.flex, 'index PIP during the relay at ' + degrees).toBeLessThan(80);
          expect(fingers.middle.distal.flex, 'middle DIP during the relay at ' + degrees).toBeLessThan(75);
          const lateralFacing = Math.abs(middleBearing().pad.dot(homePlaneNormal));
          expect(lateralFacing, 'middle pad out of its home plane at ' + degrees)
            .toBeLessThan(Math.sin(THREE.MathUtils.degToRad(degrees < 90 ? 6 : 2)));
          trace.observe(frame, cube);
          // Losing sticker contact alone used to leave the middle moving away
          // from its grip all the way to 180°. Measure the visible nail itself.
          // The low index arc slows at the change of direction. A fast final
          // outward step just before release read as a one-frame flick back.
          if (degrees === 147) indexBeforeRelease.copy(edgeInHand('index'));
          if (degrees === 150)
            expect(edgeInHand('index').distanceTo(indexBeforeRelease), 'index speed at the turnaround').toBeLessThan(1.5);
          if (degrees >= 150) {
            const remaining = edgeInHand('middle').distanceTo(homeEdge);
            const indexDistance = edgeInHand('index').distanceTo(homeIndexEdge);
            if (degrees >= 153 && degrees <= 175)
              expect(indexDistance, 'index continues home beside the unloaded middle').toBeLessThan(previousIndexDistance);
            previousIndexDistance = indexDistance;
            if (degrees === 150) releaseDistance = remaining;
            if (degrees === 165) expect(remaining).toBeLessThan(.7 * releaseDistance);
            if (degrees >= 175) expect(remaining).toBeLessThan(.2 * releaseDistance);
            if (degrees === 180) expect(remaining).toBeLessThan(.035 * releaseDistance);
          }
          if (degrees === 140) {
            const load = trace.read().at(-1);
            expect(load).toMatchObject({ hand: side, finger: 'middle', surface: 'nail', quarter: 1,
              geometry: { contact: { sticker: direction > 0 ? 'L0' : 'R2' } } });
            expect(Math.abs(load!.angle)).toBeCloseTo(THREE.MathUtils.degToRad(140));
          }
          if (degrees >= 90) {
            expect(skeletonInside(), 'index skeleton at ' + degrees).toBe(true);
            expect(knuckleSpan() / restingSpan, 'palm spread during handoff').toBeLessThan(1.70);
            const indexPose = frame.hands[side].finalPose!.fingers.index;
            const orientation = middleTip.getWorldQuaternion(new THREE.Quaternion());
            const middlePose = frame.hands[side].finalPose!.fingers.middle;
            const roll = middlePose.root.axialTwist;
            expect(roll).toBeTypeOf('number');
            if (degrees === 90) {
              middleStartFlex = middlePose.middle.flex;
              handoffKnuckleFlex = indexPose.knuckleLine.flex;
              model.group.worldToLocal(index.root.getWorldPosition(handoffRoot));
              handoffHeights = indexPose.centers.slice(1).map(center => center[1]);
              handoffFlex = jointFlex();
              expect(handoffFlex[1] - startFlex[1], 'PIP leads the first flick')
                .toBeGreaterThan(handoffFlex[0] - startFlex[0]);
            } else {
              rollTravel += Math.abs(roll! - lastRoll);
              const step = lastOrientation.clone().invert().multiply(orientation);
              if (degrees > 91) expect(THREE.MathUtils.radToDeg(step.angleTo(lastStep)),
                'change in middle fingertip rotation per degree').toBeLessThan(.3);
              lastStep.copy(step);
            }
            lastOrientation.copy(orientation);
            lastRoll = roll!;
            if (degrees === 105 || degrees === 150 || degrees === 156) checkDisplayLengths();
            if (degrees >= 146 && degrees <= 156) checkMiddleBend(degrees);
            if (degrees === 150) expect(middlePose.middle.flex - middleStartFlex, 'PIP flexion before the earlier release')
              .toBeGreaterThan(11);
            // Check MCP, PIP, DIP and fingertip separately: a curled tip can
            // stay low even while the proximal phalanx lifts out of the way.
            indexPose.centers.slice(1).forEach((center, i) =>
              expect(center[1], 'lead index height at ' + degrees).toBeLessThanOrEqual(handoffHeights[i] + .1));
            // Measure relative to the actual metacarpal line and the distal
            // binding angle. Positive authored curl alone can hide back-bending.
            expect(indexPose.knuckleLine.flex).toBeGreaterThan(0);
            expect(Math.abs(indexPose.knuckleLine.flex - handoffKnuckleFlex),
              'lead MCP deviation from the first flick').toBeLessThan(4);
            const rootTravel = model.group.worldToLocal(index.root.getWorldPosition(mcp)).distanceTo(handoffRoot);
            expect(rootTravel / index.segLens[0], 'lead MCP travel relative to the proximal phalanx')
              .toBeLessThan(degrees <= 130 ? .45 : .93);
            // The first flick already loads the web. Once folded, its skin
            // should relax even as the two knuckles move farther apart.
            expect(shaftSpan(), 'longitudinal skin span during index clearance').toBeLessThanOrEqual(1.01);
            expect(webReach(), 'web to PIP during the handoff').toBeLessThan(1.09);
            expect(indexSkinStrain().max, 'lead knuckle skin relative to the resting grip')
              .toBeLessThan(degrees < 103 ? 1.6 : 1.35);
            expect(indexPose.middle.flex).toBeGreaterThan(0);
            expect(indexPose.distal.flex).toBeGreaterThanOrEqual(0);
            expect(Math.abs(indexPose.knuckleLine.splay)).toBeLessThan(15);
            if (degrees >= 120) {
              const [, pip, dip] = jointFlex().map((flex, i) => THREE.MathUtils.radToDeg(flex - handoffFlex[i]));
              expect(pip, 'PIP gives the middle finger clearance').toBeGreaterThan(2);
              expect(dip, 'distal hinge folds after the middle takes load').toBeGreaterThan(19);
              expect(indexPose.middle.flex).toBeLessThan(76);
              expect(indexPose.distal.flex).toBeLessThan(28);
            }
            const pad = surface.samplePoints('middle'), nail = nailSurface(nailMesh('middle'));
            if (degrees >= 149 && degrees <= 165) {
              const acceleration = knuckleAcceleration(pad);
              if (degrees >= 151) expect(acceleration, 'middle knuckle skin acceleration at ' + degrees)
                .toBeLessThan(.0115);
            }
            const sticker = direction > 0 ? 'L0' : 'R2';
            if (degrees <= 140) expect(measureIndexContact(pad, pieces).contacts.some(c => c.stickerId === sticker)).toBe(true);
            if (degrees >= 140) {
              const load = measureIndexContact(nail, pieces);
              if (degrees <= 150) expect(load.contacts.some(c => c.stickerId === sticker)).toBe(true);
              if (degrees >= 153) expect(load.contacts, 'free middle nail at ' + degrees).toHaveLength(0);
            }
            if (degrees > 150) expect(trace.read().some(sample => sample.role === 'active'
              && Math.abs(sample.angle) > THREE.MathUtils.degToRad(150) + 1e-7)).toBe(false);
            expect(measureIndexContact([...pad, ...nail], pieces).penetration.depthU,
              'middle pad or nail entering the cube at ' + degrees + '°').toBeLessThanOrEqual(.1);
          }
          if (degrees === 140 || degrees === 150)
            expect(rootContours[1]().stretch, 'middle MCP at nail contact and release').toBeLessThan(1.14);
          if (degrees >= 85 && degrees <= 110) {
            expect(rootContours[0]().stretch, 'outgoing index knuckle at ' + degrees).toBeLessThan(1.13);
            expect(rootContours[1]().stretch, 'incoming middle knuckle at ' + degrees).toBeLessThan(1.08);
          }
          checkContour(degrees >= 150, degrees + '°');
          checkSeparation('turn at ' + degrees);
          if (degrees >= 84 && degrees <= 105) {
            // Measure both sides of the web as the middle pad takes the load.
            rootContours.forEach((measure, i) => expect(measure().fold,
              driving[i] + ' MCP crease at ' + degrees).toBeLessThan(26));
          }
          if (degrees >= 84 && degrees < 90) {
            const incoming = measureIndexContact(surface.samplePoints('middle'), readDiagnosticPieces(cube)).contacts;
            expect(incoming.map(hit => hit.stickerId), 'prepared middle pad at ' + degrees)
              .toContain(direction > 0 ? 'L0' : 'R2');
          }
          if (degrees >= 90) expect(elevation(), 'lead clearance at ' + degrees).toBeLessThan(27);
          expect(angle() - resting, 'turn at ' + degrees).toBeLessThan(40);
        }
        // Start two samples before unload so the first second difference at
        // 60° of the second flick uses only equal angular steps.
        for (let degrees = 149.5; degrees <= 180; degrees += .25) {
          upper.angle = direction * THREE.MathUtils.degToRad(degrees);
          rig.tick(0);
          const acceleration = knuckleAcceleration(surface.samplePoints('middle'));
          if (degrees >= 150) expect(acceleration, 'returning knuckle skin per quarter degree at ' + degrees)
            .toBeLessThan(side === 'R' ? .0022 : .00196);
        }
        // Rewind within the same 15° diagnostic bucket. The nail must bear
        // again on the original sticker, and then unload on a forward drag.
        for (const degrees of [176.3, 154, 149, 154, 180]) {
          upper.angle = direction * THREE.MathUtils.degToRad(degrees);
          rig.tick(0);
          if (degrees === 176.3) {
            expect(knuckleSpan() / restingSpan, 'frame 36 palm spread').toBeLessThan(1.56);
            handModel.updatePalmLinks!();
            palmSections.forEach((section, i) =>
              expect(section.scale.x, 'frame 36 palm section ' + i).toBeLessThanOrEqual(sectionLengths[i] + 1e-6));
          }
          const count = trace.read().length;
          trace.observe(frame, cube);
          const load = trace.read().slice(count).find(sample => sample.role === 'active');
          if (degrees === 149) expect(load).toMatchObject({ finger: 'middle', surface: 'nail',
            geometry: { contact: { sticker: direction > 0 ? 'L0' : 'R2' } } });
          else expect(load).toBeUndefined();
          expect(skeletonInside()).toBe(true);
        }
        expect(rollTravel, 'middle MCP axial travel during the second flick').toBeLessThan(6);
        expect(frame.active?.gesture).toMatchObject({ style: 'downPush', finger: 'index', finger2: 'middle' });
        upper.drop();
        let returning = 0, indexJitterSq = 0, middleJitterSq = 0;
        let lastIndex = nailEdge('index');
        for (let ms = 0; ms < 400; ms++) {
          rig.tick(1);
          expect(middleSpan(), 'middle shaft length on return at ' + ms).toBeLessThanOrEqual(1.01);
          checkDistalRoll('DIP roll on return at ' + ms);
          if (ms === 24 || ms === 300) checkDisplayLengths();
          const tip = nailEdge('index'), travel = tip.distanceTo(lastIndex);
          // Limit the entire arc, including the first stable frame after release.
          expect(travel, 'index travel per millisecond').toBeLessThan(2.1);
          if (ms >= 299) expect(travel, 'index settling into the grip').toBeLessThan(.1);
          lastIndex = tip;
          if (frame.hands[side].phase === 'returning') {
            returning++;
            expect(skeletonInside(), 'index skeleton on return at ' + ms).toBe(true);
            const withdrawn = frame.hands[side].finalPose!.fingers.index;
            expect(withdrawn.knuckleLine.flex).toBeGreaterThan(0);
            expect(shaftSpan(), 'longitudinal skin span on return').toBeLessThanOrEqual(1.01);
            expect(webReach(), 'web to PIP on return').toBeLessThan(1.09);
            expect(indexSkinStrain().max, 'lead knuckle skin on return').toBeLessThan(1.35);
            expect(withdrawn.knuckleLine.flex, 'lead MCP on return').toBeLessThan(58);
            expect(withdrawn.middle.flex).toBeGreaterThan(0);
            expect(withdrawn.distal.flex).toBeGreaterThanOrEqual(restingDistal - .01);
            checkContour(true, ms + ' ms');
            const elapsed = ms + 1;
            const middleChange = knuckleAcceleration(surface.samplePoints('middle'));
            const indexChange = indexAcceleration(surface.samplePoints('index'));
            if (elapsed >= 95 && elapsed <= 125) {
              middleJitterSq += middleChange ** 2;
              const middle = rootContours[1]();
              expect(middle.fold, 'middle MCP release crease').toBeLessThan(27);
              expect(middle.minAreaRatio, 'compressed middle MCP faces').toBeGreaterThan(.45);
            }
            if (elapsed >= 180 && elapsed <= 210) {
              indexJitterSq += indexChange ** 2;
              expect(rootContours[0]().fold, 'index MCP settling crease').toBeLessThan(18);
            }
            checkSeparation('return at ' + ms, true);
            expect(elevation(), 'lead return at ' + ms).toBeLessThan(50);
          }
          expect(angle() - resting, 'return at ' + ms).toBeLessThan(40);
        }
        // RMS change of skin velocity over each 31-sample window, in proximal
        // phalanx lengths per millisecond squared. Wrist travel is excluded.
        expect(Math.sqrt(indexJitterSq / 31)).toBeLessThan(.00032);
        expect(Math.sqrt(middleJitterSq / 31)).toBeLessThan(.000135);
        expect(returning).toBeGreaterThan(210);
        expect(frame.hands[side].phase).toBe('stable');
        driving.forEach((name, i) => nailInHand(name).elements.forEach((v, j) =>
          expect(v).toBeCloseTo(restingNails[i].elements[j], 5)));
      } finally { rig.dispose(); cube.dispose(); }
    },
  );

  it.each([['R', 1, 'B0'], ['L', -1, 'B2']] as const)('home %s index rolls to the nail on the same sticker', async (side, direction, sticker) => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; }); rig.tick(0);
      rig.prepareTwist('y', [2], direction);
      const u = cube.table.groups.y[2], model = frame.models[side];
      const surface = new FingerSurfaceSampler(model);
      const nail = model.nailMeshes!.find(n => n.userData.nail.finger === 'index')!;
      const half = 32 * (1 - cube.instancedRenderer.stickerGap);
      const index = model.fingers.index;
      const knuckle = jointSkinContour(model, 'index', 'root');
      const lastRoot = index.root.quaternion.clone();
      let incomingRoll = 0;
      const incomingPad = new THREE.Vector3();
      const padDirection = new THREE.Vector3();
      const distalRotation = new THREE.Quaternion();
      u.drag();
      for (let degrees = .25; degrees <= 90; degrees += .25) {
        u.angle = direction * THREE.MathUtils.degToRad(degrees); rig.tick(0);
        if (degrees >= 38 && degrees <= 70) {
          expect(lastRoot.angleTo(index.root.quaternion), 'MCP step at ' + degrees).toBeLessThan(THREE.MathUtils.degToRad(1.2));
          expect(knuckle().fold, 'MCP skin at ' + degrees).toBeLessThan(21);
        }
        lastRoot.copy(index.root.quaternion);
        if (degrees >= 31 && degrees <= 70) {
          index.tip.getWorldQuaternion(distalRotation);
          padDirection.set(0, 0, 1).applyQuaternion(distalRotation);
          const local = index.rootBase.clone().invert().multiply(index.root.quaternion);
          const roll = segmentAxialRotation(local, index.mid.position)!;
          if (degrees === 31) {
            incomingPad.copy(padDirection);
            incomingRoll = roll;
          }
          if (degrees <= 46) {
            expect(Math.abs(roll - incomingRoll), 'knuckle roll at ' + degrees).toBeLessThan(THREE.MathUtils.degToRad(1));
            expect(padDirection.angleTo(incomingPad), 'pad roll at ' + degrees).toBeLessThan(THREE.MathUtils.degToRad(1));
          } else {
            // The sticker travels around the vertical axis. Allow heading to follow it
            // while preserving pad elevation as the nail edge takes load.
            const tilt = Math.asin(padDirection.y) - Math.asin(incomingPad.y);
            expect(Math.abs(tilt), 'pad tilt at ' + degrees).toBeLessThan(THREE.MathUtils.degToRad(1.5));
            expect(Math.abs(roll - incomingRoll), 'loaded knuckle roll at ' + degrees).toBeLessThan(THREE.MathUtils.degToRad(2.5));
          }
        }
        const pieces = readDiagnosticPieces(cube);
        const pad = measureIndexContact(surface.samplePoints('index'), pieces, half);
        const shell = measureIndexContact(nailSurface(nail), pieces, half);
        expect(Math.max(pad.penetration.depthU, shell.penetration.depthU), String(degrees)).toBeLessThanOrEqual(.1);
        if (degrees >= 78) expect([...pad.contacts, ...shell.contacts].some(c => c.stickerId === sticker),
          'released original sticker at ' + degrees).toBe(false);
        if (degrees <= 45) expect(pad.contacts.some(c => c.stickerId === sticker), 'pad at ' + degrees).toBe(true);
        if (degrees >= 45 && degrees <= 70) expect(shell.contacts.some(c => c.stickerId === sticker), 'nail at ' + degrees).toBe(true);
      }
      u.drop(); rig.tick(0);
      const pieces = readDiagnosticPieces(cube);
      for (let i = 0; i < 100; i++) {
        rig.tick(4);
        expect(knuckle().fold, 'MCP skin on return').toBeLessThan(15);
        const points = [...surface.samplePoints('index'), ...nailSurface(nail)];
        expect(measureIndexContact(points, pieces, half).penetration.depthU, 'return at ' + i).toBeLessThanOrEqual(.1);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('clears the right ring on a pocket B-prime without snapping its knuckle', async () => {
    const cube = new Cube(2), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 2, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let model!: HandDiagnosticFrame['models']['R'];
      const off = rig.subscribeDiagnostics(frame => { model = frame.models.R; });
      rig.tick(0);
      off();
      const action = new TwistAction("B'");
      const [{ group, twist }] = cube.table.convert(action);
      const prepare = () => rig.prepareTwist('z', [group.layer], twist > 0 ? 1 : -1, 1);
      for (let i = 0; i < 500 && prepare(); i++) rig.tick(2);
      expect(prepare()).toBe(false);
      const knuckle = model.fingers.ring.root, prior = knuckle.quaternion.clone();
      expect(cube.twister.twist(action, false, false, 60)).toBe(true);
      let peak = 0;
      for (let i = 0; i < 850; i++) {
        if (cube.busy) tweener.update(.12);
        rig.tick(2);
        peak = Math.max(peak, prior.angleTo(knuckle.quaternion));
        prior.copy(knuckle.quaternion);
      }
      expect(cube.busy).toBe(false);
      expect(THREE.MathUtils.radToDeg(peak)).toBeLessThan(8);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([1, -1] as const)('stages the pocket relay continuously during an unhinted drag in direction %i', async direction => {
    const rig = new HandsRig(), cube = new Cube(2);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      rig.tick(0);
      for (const side of ['L', 'R'] as const) {
        const model = frame.models[side], skin = new FingerSurfaceSampler(model);
        const surface = (name: 'middle' | 'ring') => skin.sample(name).concat(nailFacesFromPoints(
          model.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!));
        expect(new FingerObstacle(surface('ring')).intersections(surface('middle'))).toBe(0);
      }
      const group = cube.table.groups.y[1];
      group.drag();
      const side = direction > 0 ? 'R' : 'L';
      const sample = (degrees: number) => {
        group.angle = direction * THREE.MathUtils.degToRad(degrees);
        rig.tick(16);
        expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'index', finger2: 'middle' });
        return frame.models[side].fingers.middle.root.quaternion.clone();
      };
      const before = sample(89.9), after = sample(90.1);
      expect(before.angleTo(after)).toBeLessThan(.04);
      expect(sample(165).angleTo(after)).toBeGreaterThan(.1);
      expect(sample(89.9).angleTo(before)).toBeLessThan(.001);
      group.drop();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([-1, 1] as const)('lowers the pocket palm before D2 and hands its lower sticker to the ring in direction %i', async dir => {
    const rig = new HandsRig(), cube = new Cube(2);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 2, table: { groups: { x, y, z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      rig.tick(0);
      const side = dir < 0 ? 'L' : 'R', model = frame.models[side], skin = new FingerSurfaceSampler(model);
      const supportModel = frame.models[side === 'L' ? 'R' : 'L'];
      const supportSkin = new FingerSurfaceSampler(supportModel);
      const start = model.group.position.y;
      for (let i = 0; i < 100 && rig.prepareTwist('y', [0], dir, 2); i++) rig.tick(8);
      expect(model.group.position.y).toBeLessThan(start - 5);
      expect(y[0].angle).toBe(0);
      y[0].drag();
      cube.updateMatrixWorld(true);
      const point = new THREE.Vector3();
      const ringAtRoll = new Map<number, THREE.Quaternion>();
      for (let degrees = 1; degrees <= 180; degrees += degrees >= 152 && degrees < 154 ? .25 : 1) {
        y[0].angle = dir * THREE.MathUtils.degToRad(degrees);
        rig.tick(8);
        expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'pinky', finger2: 'ring' });
        if (degrees >= 60 && degrees <= 102 && degrees % 3 === 0) {
          for (const name of ['thumb', 'index', 'middle'] as const) {
            const held = supportSkin.sample(name).concat(nailFacesFromPoints(
              supportModel.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!));
            const moving = skin.sample(name).concat(nailFacesFromPoints(
              model.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!));
            expect(new FingerObstacle(held).intersections(moving), 'hands overlap at ' + degrees).toBe(0);
          }
        }
        const digit = degrees <= 90 ? 'pinky' : 'ring';
        const corner = (degrees <= 90) === (side === 'L') ? 0 : 1;
        const target = readDiagnosticPieces(cube).find(piece => piece.initial === corner)!;
        const inverse = cube.matrixWorld.clone().multiply(target.matrix).invert();
        const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!;
        const skinPoints = skin.samplePoints(digit);
        const pad = skinPoints.filter(v => v.pad).map(v => v.point);
        const plate = nailVertices(nail);
        const half = 32 * (1 - cube.instancedRenderer.stickerGap);
        const stickerGap = (vertices: THREE.Vector3[]) => {
          let gap = Infinity;
          for (const vertex of vertices) {
            point.copy(vertex).applyMatrix4(inverse);
            gap = Math.min(gap, Math.hypot(point.y + 32, Math.max(0, Math.abs(point.x) - half),
              Math.max(0, Math.abs(point.z) - half)) * cube.scale.x);
          }
          return gap;
        };
        const skinGap = stickerGap(skinPoints.map(v => v.point));
        const nailGap = stickerGap(plate);
        expect(Math.min(skinGap, nailGap), digit + ' on the rotating D sticker at ' + degrees).toBeLessThan(3);
        if (degrees > 90) {
          const ring = model.fingers.ring;
          if (degrees >= 152 && degrees <= 154) {
            const q = ring.tip.getWorldQuaternion(new THREE.Quaternion());
            const last = ringAtRoll.get(degrees - .25), previous = ringAtRoll.get(degrees - .5);
            if (previous && last) {
              const incoming = previous.clone().invert().multiply(last);
              const outgoing = last.clone().invert().multiply(q);
              expect(THREE.MathUtils.radToDeg(incoming.angleTo(outgoing)), 'ring roll at ' + degrees)
                .toBeLessThan(3.5);
            }
            ringAtRoll.set(degrees, q);
          }
          const flex = (ring.restBend?.[1] ?? 0) - ring.tip.rotation.y;
          expect(THREE.MathUtils.radToDeg(flex), 'distal extension at ' + degrees).toBeGreaterThan(-10);
          if (degrees < 154) expect(stickerGap(pad), 'ring pad at ' + degrees).toBeLessThan(3);
          if (degrees >= 160) {
            const { freeEdgeVertexStart, nailPlateVertexCount } = nail.geometry.userData;
            const rim = plate.slice(freeEdgeVertexStart - nailPlateVertexCount, nailPlateVertexCount)
              .concat(plate.slice(freeEdgeVertexStart));
            expect(stickerGap(rim), 'ring nail free edge at ' + degrees).toBeLessThan(3);
          }
        }
      }
      y[0].drop();
      for (let i = 0; i < 100; i++) rig.tick(8);
      expect(frame.grips[side]).toBe('home');
      expect(Math.abs(model.group.position.y - start)).toBeLessThan(2);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([2, 3, 4])('plays the written three-layer U2 arc and the grip-selected even-order arc on order %i', async order => {
    const rig = new HandsRig(), cube = new Cube(order), reference = new Cube(order);
    try {
      const { x, y, z } = cube.table.groups;
      const top = order - 1;
      rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      for (const [right, left] of [['up', 'home'], ['down', 'home'], ['half', 'home'], ['halfDown', 'home'], ['home', 'home'],
        ['up', 'down'], ['up', 'up'], ['up', 'half'], ['up', 'halfDown']] as const) {
        cube.history.clear();
        rig.setGrips(gripQuat(right), gripQuat(left));
        // Exercise both prepared playback and a direct timed turn with no hint.
        if (right === 'up' || right === 'half') {
          for (let i = 0; i < 100 && rig.prepareTwist('y', [top], 1, 2); i++) rig.tick(16);
          expect(rig.prepareTwist('y', [top], 1, 2)).toBe(false);
        }
        const move = new TwistAction('U2');
        expect(cube.twister.twist(move, false, false)).toBe(true);
        const sign = order === 3 || right === 'home' ? 1 : -1;
        const side = sign === 1 ? 'R' : 'L';
        expect(y[top].targetAngle).toBeCloseTo(sign * Math.PI);
        const poseAt = (degrees: number) => {
          y[top].angle = sign * THREE.MathUtils.degToRad(degrees);
          rig.tick(16);
          expect(frame.grips.R).toBe(order === 3 ? 'home' : right);
          expect(frame.grips.L).toBe(order === 3 ? left : order === 2 && left === 'up' ? 'up' : 'home');
          expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'index', finger2: 'middle' });
          const { index, middle } = frame.models[side].fingers;
          return [index.root.quaternion.clone(), middle.root.quaternion.clone()];
        };
        const start = poseAt(2);
        if (order !== 3 && (right === 'half' || right === 'halfDown')) {
          const model = frame.models.R, skin = new FingerSurfaceSampler(model);
          const point = new THREE.Vector3();
          cube.updateMatrixWorld(true);
          for (const degrees of [18, 32, 42, 68, 84]) {
            poseAt(degrees);
            const pieces = readDiagnosticPieces(cube).map(piece => cube.matrixWorld.clone().multiply(piece.matrix).invert());
            for (const name of ['thumb', 'middle', 'ring'] as const) {
              const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!;
              const vertices = skin.samplePoints(name).map(s => s.point).concat(nailVertices(nail));
              let deepest = 0;
              for (const inverse of pieces) for (const vertex of vertices) {
                point.copy(vertex).applyMatrix4(inverse);
                deepest = Math.max(deepest, beveledPieceDepth(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)));
              }
              expect(deepest * cube.scale.x, right + ' ' + name + ' at ' + degrees).toBeLessThanOrEqual(.5);
            }
          }
        }
        const handoff = poseAt(90);
        if (side === 'L') {
          const model = frame.models.L;
          const skin = new FingerSurfaceSampler(model);
          const surface = (name: 'index' | 'middle') => skin.sample(name).concat(
            nailFacesFromPoints(model.nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!));
          expect(new FingerObstacle(surface('index')).intersections(surface('middle'))).toBe(0);
        }
        const end = poseAt(178);
        expect(start[0].angleTo(handoff[0])).toBeGreaterThan(.1);
        expect(handoff[1].angleTo(end[1])).toBeGreaterThan(.1);
        cube.twister.finish();
        rig.tick(16);
        reference.twister.twist(move, true, true);
        expect(cube.history.last.value).toBe('U2');
        expect(cube.serializePictureFacelets()).toEqual(reference.serializePictureFacelets());
        for (let i = 0; i < 100 && rig.waitForRegrip(); i++) rig.tick(16);
        expect(rig.waitForRegrip()).toBe(false);
        expect(frame.grips).toMatchObject({ R: right, L: left });
      }
      for (const right of ['half', 'halfDown'] as const) {
        for (const left of ['up', 'down', 'half', 'halfDown'] as const) {
          rig.setGrips(gripQuat(right), gripQuat(left));
          const move = new TwistAction('U2');
          expect(cube.twister.twist(move, false, false)).toBe(true);
          expect(y[top].targetAngle).toBeCloseTo(Math.PI);
          y[top].angle = Math.PI / 4;
          rig.tick(16);
          expect(frame.grips).toMatchObject({ R: order === 3 ? 'home' : right, L: left });
          expect(frame.active?.gesture).toMatchObject({ hand: 'R' });
          cube.twister.finish();
          rig.tick(16);
        }
      }
    } finally { rig.dispose(); cube.dispose(); reference.dispose(); }
  });

  it.each(['home', 'down'] as const)('drives both fingers through a pocket U2-prime from left %s grip', async grip => {
    const rig = new HandsRig(), cube = new Cube(2);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 2, table: { groups: { x, y, z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('up'), gripQuat(grip));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      rig.prepareTwist('y', [1], -1, 2);
      y[1].drag();
      const poseAt = (degrees: number) => {
        y[1].angle = -THREE.MathUtils.degToRad(degrees);
        rig.tick(0);
        const { index, middle } = frame.models.L.fingers;
        return { index: index.root.quaternion.clone(), middle: middle.root.quaternion.clone() };
      };
      const start = poseAt(1), handoff = poseAt(90), finish = poseAt(179);
      expect(frame.active?.gesture).toMatchObject({ hand: 'L', finger: 'index', finger2: 'middle' });
      expect(start.index.angleTo(handoff.index)).toBeGreaterThan(.1);
      expect(handoff.middle.angleTo(finish.middle)).toBeGreaterThan(.1);
      expect(frame.hands.L.flickAngle).toBeCloseTo(-THREE.MathUtils.degToRad(179));
      y[1].drop();
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['half', 'home', 'y', 1, 1, 'R', 'thumb', 1],
    ['half', 'home', 'y', 1, 1, 'L', 'index', 1],
    ['halfDown', 'home', 'y', 1, 1, 'L', 'ring', 0],
    ['halfDown', 'home', 'y', 1, 1, 'R', 'thumb', 0],
    ['half', 'home', 'z', 1, 2, 'L', 'thumb', 1],
    ['home', 'home', 'y', 1, 1, 'R', 'ring', 0],
    ['home', 'home', 'y', -1, 1, 'L', 'ring', 0],
    ['half', 'home', 'z', -1, 2, 'L', 'index', 0],
    ['half', 'home', 'z', -1, 2, 'L', 'middle', 0],
    ['half', 'home', 'z', -1, 2, 'L', 'ring', 0],
    ['half', 'home', 'z', -1, 2, 'L', 'pinky', 0],
    ['home', 'half', 'z', 1, 2, 'R', 'middle', 0],
    ['home', 'half', 'z', 1, 2, 'R', 'ring', 0],
    ['home', 'half', 'z', 1, 2, 'R', 'pinky', 0],
    ['home', 'up', 'y', -1, 2, 'L', 'middle', 1],
    ['up', 'home', 'y', 1, 2, 'R', 'middle', 1],
    ['home', 'down', 'y', 1, 2, 'R', 'middle', 1],
    ['home', 'down', 'z', 1, 2, 'L', 'index', 1],
    ['up', 'home', 'y', -1, 2, 'L', 'middle', 1],
    ['down', 'home', 'y', 1, 1, 'R', 'index', 1],
    ['up', 'down', 'y', -1, 1, 'L', 'index', 1],
  ] as const)('pocket grips %s/%s, %s × %i × %i keep %s %s clear of corner bevels',
    async (right, left, axis, direction, quarters, side, digit, layer) => {
      const rig = new HandsRig(), cube = new Cube(2);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: cube.order, table: { groups: { x, y, z } } });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(right), gripQuat(left));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        rig.tick(0);
        cube.updateMatrixWorld(true);
        const surface = new FingerSurfaceSampler(frame.models[side]);
        const nail = frame.models[side].nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!;
        const group = cube.table.groups[axis][layer];
        const upperRelay = digit === 'middle' && axis === 'y' && (side === 'L' ? left : right) === 'up';
        const checkRelay = (phase: string) => {
          const faces = (name: typeof FINGER_NAMES[number]) => surface.sample(name).concat(nailFacesFromPoints(
            frame.models[side].nailMeshes!.find(mesh => mesh.userData.nail.finger === name)!));
          const middle = new FingerObstacle(faces('middle'));
          expect(middle.intersections(faces('index')), phase + ' lead / relay').toBe(0);
          expect(middle.intersections(faces('ring')), phase + ' relay / support').toBe(0);
        };
        const probe = new THREE.Vector3();
        const measure = () => {
          const points = surface.samplePoints(digit).map(sample => sample.point).concat(nailVertices(nail));
          let worst = -Infinity, stickerGap = Infinity, drivenDepth = -Infinity;
          const stickerHalf = 32 * (1 - cube.instancedRenderer.stickerGap);
          for (const piece of readDiagnosticPieces(cube)) {
            const inverse = cube.matrixWorld.clone().multiply(piece.matrix).invert();
            const rotating = group.cubelets.some(c => c.initial === piece.initial);
            for (const point of points) {
              probe.copy(point).applyMatrix4(inverse);
              const x = Math.abs(probe.x), y = Math.abs(probe.y), z = Math.abs(probe.z);
              // After 90°, the left sticker of the original upper-back-left corner
              // faces backwards. The middle finger carries it through the next quarter.
              if (piece.initial === (side === 'L' ? 3 : 2)) {
                const distance = Math.hypot(probe.x + (side === 'L' ? -32 : 32), Math.max(0, y - stickerHalf), Math.max(0, z - stickerHalf));
                stickerGap = Math.min(stickerGap, distance * cube.scale.x);
              }
              const inside = beveledPieceDepth(x, y, z);
              worst = Math.max(worst, inside * cube.scale.x);
              if (rotating) drivenDepth = Math.max(drivenDepth, inside * cube.scale.x);
            }
          }
          return { penetration: worst, stickerGap, drivenDepth };
        };
        for (let i = 0; i < 120 && rig.prepareTwist(axis, [layer], direction, quarters); i++) {
          rig.tick(8);
          if (right === 'halfDown') expect(measure().penetration, 'preparing D-prime at ' + i).toBeLessThanOrEqual(.5);
        }
        group.drag();
        for (let degrees = 0; degrees <= quarters * 90; degrees += .5) {
          group.angle = direction * THREE.MathUtils.degToRad(degrees);
          rig.tick(16);
          const { penetration, stickerGap, drivenDepth } = measure();
          expect(penetration, 'layer angle ' + degrees).toBeLessThanOrEqual(.5);
          if (upperRelay && Number.isInteger(degrees)) checkRelay('upper relay at ' + degrees);
          const homeLeftRelay = side === 'L' && left === 'home' && right === 'up'
            && axis === 'y' && digit === 'middle' && direction === -1;
          if (degrees >= 90 && (upperRelay || (homeLeftRelay && degrees <= 150))) {
            expect(stickerGap, 'driven sticker at ' + degrees).toBeLessThan(2.5);
          }
          if (axis === 'z' && layer === 0 && quarters === 2 && degrees > 0) {
            expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'ring', finger2: 'pinky' });
            expect(frame.grips[side === 'L' ? 'R' : 'L']).toBe('half');
            if ((digit === 'ring' && degrees <= 70) || (digit === 'pinky' && degrees >= 90 && degrees <= 155)) {
              expect(drivenDepth, 'rear relay contact at ' + degrees).toBeGreaterThan(-2.8);
            }
          } else if (side === 'L' && (right === 'half' || right === 'halfDown') && degrees > 0
            && (axis === 'y' || (digit === 'middle' ? degrees >= 90 : degrees <= 90))) {
            expect(frame.grips.R).toBe(right);
            expect(drivenDepth, 'opposite hand on moving layer at ' + degrees).toBeGreaterThan(-2.8);
          }
          if (digit === 'thumb' && right === 'half' && axis === 'y') {
            expect(penetration, 'thumb support at ' + degrees).toBeGreaterThan(-2.5);
          }
        }
        group.drop();
        for (let i = 0; i < 45; i++) {
          rig.tick(12);
          expect(measure().penetration, 'release frame ' + i).toBeLessThanOrEqual(.5);
          if (upperRelay) checkRelay('release frame ' + i);
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([1, -1] as const)('seats the pocket marked middle relay and follows both moving stickers, direction %i', async dir => {
    const rig = new HandsRig(), cube = new Cube(2);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 2, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const side = dir > 0 ? 'R' : 'L';
      const prepare = () => rig.prepareTwist('y', [1], dir, 2, false, undefined, false, { finger: 'middle' });
      for (let i = 0; i < 150 && prepare(); i++) rig.tick(16);
      expect(prepare()).toBe(false);
      expect(rig.gripNames()[side]).toBe('up');
      cube.updateMatrixWorld(true);
      const group = cube.table.groups.y[1], model = frame.models[side], sampler = new FingerSurfaceSampler(model);
      const half = 32 * (1 - cube.instancedRenderer.stickerGap);
      group.drag();
      for (let degree = 0; degree <= 180; degree++) {
        group.angle = dir * THREE.MathUtils.degToRad(degree || .02);
        rig.tick(16);
        expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'index', finger2: 'middle', style: 'topPush' });
        for (const digit of ['index', 'middle'] as const) {
          if (digit === 'index' ? degree > 90 : degree < 90) continue;
          const first = digit === 'index';
          const id = (dir > 0) === first ? 3 : 2;
          const matrix = new THREE.Matrix4();
          cube.instancedRenderer.getCubeletRenderMatrix(id, matrix);
          const inverse = cube.matrixWorld.clone().multiply(matrix).invert();
          const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === digit)!;
          const points = sampler.samplePoints(digit).map(p => p.point).concat(nailVertices(nail));
          const gap = Math.min(...points.map(point => {
            const {x,y,z} = point.applyMatrix4(inverse);
            return Math.hypot(first ? z + 32 : x + dir * 32, Math.max(0, Math.abs(y) - half),
              Math.max(0, Math.abs(first ? x : z) - half)) * cube.scale.x;
          }));
          expect(gap, digit + ' at ' + degree).toBeLessThan(2.5);
        }
      }
      group.drop();
      for (let i = 0; i < 120; i++) rig.tick(16);
      expect(rig.gripNames()).toEqual({ L: 'home', R: 'home' });
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['R', 1, 3, false], ['L', -1, 2, false], ['R', 1, 3, true], ['L', -1, 2, true]] as const)(
    '2×2 %s index follows the original back corner from pad to nail (direction %i, corner %i, marked %s)', async (side, direction, corner, marked) => {
      const rig = new HandsRig(), cube = new Cube(2);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: cube.order, table: { groups: { x, y, z } } });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        rig.tick(0);
        const finger = new FingerSurfaceSampler(frame.models[side]);
        const nail = frame.models[side].nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
        cube.updateMatrixWorld(true);
        const toCube = cube.matrixWorld.clone().invert();
        const stickerHalf = 32 * (1 - cube.instancedRenderer.stickerGap);
        const upper = cube.table.groups.y[1];
        expect(rig.prepareTwist('y', [1], direction, 1, false, undefined, false, marked ? { contact: 'nail' } : undefined)).toBe(false);
        upper.drag();
        for (let degrees = 0; degrees <= 90; degrees++) {
          upper.angle = direction * THREE.MathUtils.degToRad(degrees);
          rig.tick(0);
          const skin = finger.samplePoints('index'), shell = nailSurface(nail);
          const points = [...skin, ...shell];
          for (const sample of points) sample.point.applyMatrix4(toCube);
          // Inspect the actual cubie's local B sticker while it travels.
          const pieces = readDiagnosticPieces(cube);
          const collision = measureIndexContact(points, pieces, stickerHalf);
          expect(collision.penetration.depthU * cube.scale.x, String(degrees)).toBeLessThanOrEqual(.1);
          const driving = degrees < 65 ? skin : degrees > 65 ? shell : points;
          const contact = measureIndexContact(driving, pieces, stickerHalf).contacts.find(c =>
            c.pieceInitial === corner && c.localFace === 'B');
          expect(contact, String(degrees)).toBeDefined();
          expect(contact!.gapU * cube.scale.x, String(degrees)).toBeLessThanOrEqual(2.5);
        }
        upper.drop();
      } finally { rig.dispose(); cube.dispose(); }
    },
  );

  it('only anticipates a plain single R with a U continuation, and releases an abandoned handoff', async () => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      rig.attachCube({ order: 3, table: { groups: { x: cube.table.groups.x, y: cube.table.groups.y, z: cube.table.groups.z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      expect(rig.prepareTwist('x', [2], 1)).toBe(false);
      expect(rig.isReachPreparing).toBe(false);
      expect(rig.prepareTwist('x', [2], -1, 1, false, undefined, true)).toBe(false);
      expect(rig.prepareTwist('x', [2], 1, 2, false, undefined, true)).toBe(false);
      // The opposite thumb seats for a wide turn; the driving hand does
      // not prepare the R-to-U index handoff.
      rig.prepareTwist('x', [1, 2], 1, 1, false, undefined, true);
      for (let i = 0; i < 9; i++) rig.tick(20);
      rig.tick(19);
      expect(rig.prepareTwist('x', [1, 2], 1, 1, false, undefined, true)).toBe(true);
      expect(cube.table.groups.x[2].angle).toBe(0);
      rig.tick(1);
      expect(rig.prepareTwist('x', [1, 2], 1, 1, false, undefined, true)).toBe(false);
      expect(rig.isReachPreparing).toBe(false);
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      expect(rig.prepareTwist('x', [2], 1, 1, false, undefined, true)).toBe(true);
      for (let i = 0; i < 100; i++) rig.tick(4);
      // Editing the next move / stepping elsewhere must not leave a held index.
      expect(rig.prepareTwist('x', [2], -1)).toBe(true);
      expect(rig.isReachRetreating).toBe(true);
      for (let i = 0; i < 200; i++) rig.tick(4);
      expect(rig.isReachRetreating).toBe(false);
      expect(rig.prepareTwist('x', [2], -1)).toBe(false);
      rig.setGrips(gripQuat('up'), gripQuat('home'));
      expect(rig.prepareTwist('x', [2], 1, 1, false, undefined, true)).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });
  it('aligns the upper-grip U stroke with home while rolling onto the nail at 40 degrees', async () => {
    async function sampleStroke(grip: 'home' | 'up') {
      const rig = new HandsRig(), cube = new Cube(3);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        const pose = simulateGrips([{ side: 'R', grip }], 3);
        rig.setGrips(pose.R, pose.L, pose.wristAngles);
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { frame = f; });
        for (let tick = 0; tick < 40; tick++) rig.tick(16);
        for (let tick = 0; tick < 900 && rig.prepareTwist('y', [2], 1, 1); tick++) rig.tick(4);
        const model = frame.models.R, skin = new FingerSurfaceSampler(model);
        const toCube = cube.matrixWorld.clone().invert();
        const samples: { bearing: THREE.Vector3; point: THREE.Vector2 }[] = [];
        const u = y[2];
        u.drag();
        for (let degrees = 0; degrees <= 90; degrees += 5) {
          u.angle = THREE.MathUtils.degToRad(degrees);
          rig.tick(0);
          const pieces = readDiagnosticPieces(cube);
          const findContact = (points: ReturnType<typeof skin.samplePoints>) =>
            measureIndexContact(points, pieces).contacts.find(c => c.stickerId === 'B0');
          const pad = findContact(skin.samplePoints('index'));
          const nail = findContact(nailPoints(model, 'index', toCube));
          if (grip === 'up') {
            if (degrees <= 40) expect(pad, 'pad at ' + degrees).toBeDefined();
            if (degrees >= 40) expect(nail, 'nail at ' + degrees).toBeDefined();
          }
          if (grip === 'home' && degrees > 70) {
            // The home finger unloads B0 before the upper grip finishes its stroke.
            if (degrees >= 80) expect(pad ?? nail).toBeUndefined();
            continue;
          }
          const contact = grip === 'up' && degrees >= 40 ? nail : pad ?? nail;
          expect(contact).toBeDefined();
          samples.push({ bearing: fingerBearing(model, 'index', toCube).distal.clone(),
            point: new THREE.Vector2(...contact!.uvU) });
        }
        u.drop();
        return samples;
      } finally { rig.dispose(); cube.dispose(); }
    }
    const home = await sampleStroke('home'), upper = await sampleStroke('up');
    const angles = home.map((p, i) => THREE.MathUtils.radToDeg(p.bearing.angleTo(upper[i].bearing)));
    expect(angles[0]).toBeLessThan(5);
    expect(angles.reduce((sum, v) => sum + v, 0) / angles.length).toBeLessThan(15);
    const offsets = home.map((p, i) => p.point.distanceTo(upper[i].point));
    expect(offsets.reduce((sum, v) => sum + v, 0) / offsets.length).toBeLessThan(14);
  });

  it.each([
    ['home', 'down', 1], ['home', 'half', 1], ['home', 'halfDown', 1],
    ['up', 'home', -1], ['down', 'home', -1], ['half', 'home', -1], ['halfDown', 'home', -1],
  ] as const)('releases the original side sticker continuously with left %s, right %s, direction %d',
    async (left, right, dir) => {
      const rig = new HandsRig(), cube = new Cube(3);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
        rig.setGrips(gripQuat(right), gripQuat(left));
        rig.tick(16);
        const side = dir === 1 ? 'L' : 'R', sticker = side + '1';
        const skin = new FingerSurfaceSampler(frame.models[side]);
        const contact = () => measureIndexContact(skin.samplePoints('index'), readDiagnosticPieces(cube))
          .contacts.find(hit => hit.stickerId === sticker);
        for (let i = 0; i < 120 && rig.prepareTwist('y', [2], dir); i++) rig.tick(1000 / 60);
        expect(rig.prepareTwist('y', [2], dir)).toBe(false);
        cube.twister.setAnimationPaused(true);
        expect(cube.twister.twist(new TwistAction(dir === 1 ? 'U' : "U'"), false, false, 42)).toBe(true);
        const layer = cube.table.groups.y[2];
        const gaps: number[] = [];
        while (cube.busy) {
          layer.advancePausedAnimation(1);
          rig.tick(1000 / 60);
          if (cube.busy && Math.abs(layer.angle) < THREE.MathUtils.degToRad(89.75)) continue;
          if (cube.busy) expect(frame.active?.upperEntry).toBe('side-push');
          const hit = contact();
          expect(hit, sticker + ' before and through commit').toBeDefined();
          gaps.push(hit!.gapU);
        }
        expect(gaps).toHaveLength(3);
        expect(gaps[1]).toBeGreaterThanOrEqual(gaps[0]);
        expect(gaps[2]).toBeGreaterThanOrEqual(gaps[1]);
        rig.tick(1000 / 60);
        expect(contact()).toBeUndefined();
      } finally { rig.dispose(); cube.dispose(); }
    });

  it('reads the seated pad after switching entry grips before the next render', async () => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { if (value.event === 'frame') frame = value; });
      const upper = y[2];
      for (const driverGrip of [...gripNames, 'home'] as const) {
        rig.setGrips(gripQuat(driverGrip), gripQuat(driverGrip === 'home' ? 'up' : 'home'));
        rig.tick(16, false, false);
        let waits = 0;
        while (rig.prepareTwist('y', [2], 1)) {
          expect(++waits).toBeLessThan(120);
          rig.tick(16, false, false);
        }
        upper.drag(); upper.angle = .1; rig.tick(0);
        if (driverGrip === 'home') {
          expect(frame.active?.upperEntry).toBe('back-pad');
          expect(frame.active?.gesture).toMatchObject({ hand: 'R', finger: 'index', style: 'indexHook' });
        }
        upper.drop(); rig.tick(0);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each(['home', 'up', 'down', 'half', 'halfDown'] as const)('holds U8 through R and hands off at B0 with left %s', async left => {
    const rig = new HandsRig(), cube = new Cube(3);
    const recorder = new UContactRecorder(() => cube);
    try {
      rig.attachCube({ order: 3, table: { groups: {
        x: cube.table.groups.x, y: cube.table.groups.y, z: cube.table.groups.z,
      } } }); rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const pose = simulateGrips([{ side: 'L', grip: left }], 3);
      rig.setGrips(pose.R, pose.L, pose.wristAngles);
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; }); rig.tick(0);
      const sampler = new IndexSkinSampler(frame.models.R);
      const surface = new FingerSurfaceSampler(frame.models.R);
      const measure = () => measureIndexContact(sampler.sample(cube), readDiagnosticPieces(cube));
      const checkPad = (contact: NonNullable<ReturnType<typeof measure>['nearest']>) => {
        const direction = new THREE.Vector3(0, 0, 1)
          .transformDirection(frame.models.R.fingers.index.tip.matrixWorld)
          .transformDirection(cube.matrixWorld.clone().invert());
        expect(direction.dot(new THREE.Vector3(...contact.normalCube)), 'pad must face the sticker').toBeLessThan(-.5);
        const nail = frame.models.R.nailMeshes!.find(m => m.userData.nail.finger === 'index')!;
        const attr = nail.geometry.getAttribute('position');
        const toCube = cube.matrixWorld.clone().invert().multiply(nail.matrixWorld);
        const points = Array.from({ length: attr.count }, (_, vertex) => ({ vertex, pad: true,
          point: new THREE.Vector3().fromBufferAttribute(attr, vertex).applyMatrix4(toCube) }));
        const measured = measureIndexContact(points, readDiagnosticPieces(cube));
        expect(measured.contacts, 'nail must stay away from stickers').toEqual([]);
        expect(measured.penetration.depthU, 'nail must stay outside the cube').toBeLessThanOrEqual(.1);
      };
      const knuckleContour = jointSkinContour(frame.models.R, 'index', 'root');
      const middleContour = jointSkinContour(frame.models.R, 'index', 'mid');
      const rootNormalStep = indexRootNormalStep(frame.models.R);
      const shaftSpan = fingerShaftSpan(frame.models.R, 'index');
      const finger = frame.models.R.fingers.index;
      const boneLengths = () => {
        const chain = [finger.root, finger.mid, finger.tip].map(bone => bone.getWorldPosition(new THREE.Vector3()));
        chain.push(finger.tip.localToWorld(finger.tipOffset!.clone()));
        return chain.slice(1).map((point, i) => point.distanceTo(chain[i]));
      };
      const originalLengths = boneLengths();
      const checkLengths = () => boneLengths().forEach((length, i) => expect(length).toBeCloseTo(originalLengths[i], 6));
      let worstPen = 0;
      expect(rig.prepareTwist('x', [2], 1, 1, false, undefined, true)).toBe(true);
      for (let i = 0; i < 100 && rig.isReachPreparing; i++) {
        rig.tick(4);
        checkLengths();
        expect(shaftSpan(), 'proximal skin during approach').toBeLessThan(1.003);
        worstPen = Math.max(worstPen, measure().penetration.depthU);
      }
      expect(rig.prepareTwist('x', [2], 1, 1, false, undefined, true)).toBe(false);
      const start = measure().contacts.find(c => c.stickerId === 'U8');
      expect(start).toBeDefined();
      checkPad(start!);
      const anchoredPad = contactAnchor({ ...measure(), contacts: [start!] });
      expect(start!.edgeMarginU).toBeGreaterThan(3);
      expect(shaftSpan(), 'seated proximal skin length').toBeCloseTo(1, 5);
      const jointHeight = (part: THREE.Object3D) => cube.worldToLocal(part.getWorldPosition(new THREE.Vector3())).y;
      expect(jointHeight(finger.mid) - jointHeight(finger.tip), 'arched U8 seat').toBeGreaterThan(8);
      const mcp = finger.root.getWorldPosition(new THREE.Vector3());
      const pip = finger.mid.getWorldPosition(new THREE.Vector3());
      const dip = finger.tip.getWorldPosition(new THREE.Vector3());
      const distal = finger.tip.localToWorld(finger.tipOffset!.clone()).sub(dip);
      const intermediate = dip.clone().sub(pip);
      expect(pip.sub(mcp).angleTo(intermediate)).toBeGreaterThan(THREE.MathUtils.degToRad(62));
      expect(intermediate.angleTo(distal)).toBeGreaterThan(THREE.MathUtils.degToRad(19));
      const seatedRoot = knuckleContour();
      expect(Math.abs(seatedIndexGrooveDepth(frame.models.R)) / originalLengths[0],
        'depth of the U8 side crease relative to the proximal phalanx').toBeLessThan(.006);
      expect(rootNormalStep(), 'surface normal change across the seated MCP').toBeLessThan(32);
      expect(seatedRoot.fold, 'crease at the seated MCP').toBeLessThan(11.5);
      expect(seatedRoot.stretch, 'skin stretch at the seated MCP').toBeLessThan(1.77);
      expect(middleContour().fold, 'crease at the seated PIP').toBeLessThan(10);
      const r = cube.table.groups.x[2]; r.drag();
      for (let degrees = 1; degrees <= 90; degrees++) {
        r.angle = degrees * Math.PI / 180; rig.tick(0);
        checkLengths();
        const m = measure(), contact = m.contacts.find(c => c.stickerId === 'U8');
        expect(contact, `R ${degrees}: ${JSON.stringify(m.nearest)}`).toBeDefined();
        checkPad(contact!);
        expect(new THREE.Vector3(...contact!.pointPiece).distanceTo(new THREE.Vector3(...start!.pointPiece))).toBeLessThan(.01);
        worstPen = Math.max(worstPen, m.penetration.depthU);
      }
      r.drop(); rig.tick(0);
      expect(frame.grips).toEqual({ R: 'up', L: left });
      expect(measure().contacts.find(c => c.stickerId === 'U8')?.currentSlot).toBe('B0');
      const beforeU = sampler.sample(cube);
      recorder.bind(rig); recorder.start();
      expect(rig.prepareTwist('y', [2], 1)).toBe(false);
      rig.tick(0);
      const afterU = sampler.sample(cube);
      expect(Math.max(...afterU.map((p, i) => p.point.distanceTo(beforeU[i].point)))).toBeLessThan(.01);
      const thumbJoints = frame.models.R.fingers.thumb;
      const thumbParts = [thumbJoints.root, thumbJoints.mid, thumbJoints.tip,
        frame.models.R.nailMeshes!.find(m => m.userData.nail.finger === 'thumb')!];
      const thumbPose = thumbParts.map(p => p.matrixWorld.elements.slice());
      const thumbPoints = surface.samplePoints('thumb');
      const thumbMeasurement = measureIndexContact(thumbPoints, readDiagnosticPieces(cube));
      expect(thumbMeasurement.nearest?.currentSlot).toBe('U5');
      const assertThumbHeld = () => {
        // Lock the actual joints and nail, including their world position. MANO
        // corrective skin near the web can deform slightly with another finger;
        // that surface is checked independently for collision below.
        for (const [i, part] of thumbParts.entries()) expect(part.matrixWorld.elements).toEqual(thumbPose[i]);
        // The frozen home thumb has a small existing ideal-box boundary overlap
        // during the layer sweep. Do not move it to hide that baseline; require
        // this motion to preserve the frozen-thumb result at the same layer angle.
        const pieces = readDiagnosticPieces(cube);
        const baseline = measureIndexContact(thumbPoints, pieces).penetration.depthU;
        expect(measureIndexContact(surface.samplePoints('thumb'), pieces).penetration.depthU).toBeLessThanOrEqual(baseline + .001);
      };
      const thumbFaces = surface.sample('thumb');
      const indexNail = frame.models.R.nailMeshes!.find(m => m.userData.nail.finger === 'index')!;
      const nailPoints = () => nailVertices(indexNail);
      const nailFaces = () => nailFacesFromPoints(indexNail, nailPoints());
      const thumbBox = new THREE.Box3();
      for (const face of thumbFaces) thumbBox.union(face.box);
      let underpassSamples = 0;
      const assertUnderThumb = () => {
        const ray = new THREE.Ray(), hit = new THREE.Vector3();
        const points = [...sampler.sample(cube), ...nailPoints().map(point => ({ point }))];
        for (const p of points) {
          if (p.point.x < thumbBox.min.x || p.point.x > thumbBox.max.x || p.point.z < thumbBox.min.z || p.point.z > thumbBox.max.z) continue;
          ray.set(new THREE.Vector3(p.point.x, -500, p.point.z), new THREE.Vector3(0, 1, 0));
          let underside = Infinity;
          for (const face of thumbFaces) {
            if (p.point.x < face.box.min.x || p.point.x > face.box.max.x || p.point.z < face.box.min.z || p.point.z > face.box.max.z) continue;
            if (ray.intersectTriangle(face.triangle.a, face.triangle.b, face.triangle.c, false, hit)) underside = Math.min(underside, hit.y);
          }
          if (Number.isFinite(underside)) {
            underpassSamples++;
            expect(underside - p.point.y, 'index must pass below the fixed thumb').toBeGreaterThan(.5);
          }
        }
      };
      const toCube = cube.matrixWorld.clone().invert();
      const model = frame.models.R, indexRoot = model.fingers.index.root;
      const lastRootRotation = indexRoot.quaternion.clone();
      const rootCenter = indexRoot.getWorldPosition(new THREE.Vector3());
      const toPalm = model.group.matrixWorld.clone().invert();
      // Follow the same material points on the knuckle throughout the turn.
      const knuckle = surface.samplePoints('index').flatMap(({ point }, i) =>
        point.distanceTo(rootCenter) < 34 ? [{ i, last: point.applyMatrix4(toPalm), velocity: new THREE.Vector3() }] : []);
      let maxRootStep = 0, maxKnuckleAcceleration = 0;
      let leastSplayAfterHandoff = Infinity;
      let lastBearing = fingerBearing(frame.models.R, 'index', toCube).distal;
      let lastDelta: THREE.Vector3 | undefined;
      let maxDirectionStep = 0, maxDirectionAcceleration = 0;
      const u = cube.table.groups.y[2]; u.drag();
      const angleStep = left === 'home' ? .25 : 1;
      for (let degrees = angleStep; degrees <= 90; degrees += angleStep) {
        u.angle = degrees * Math.PI / 180; rig.tick(0);
        const m = measure();
        assertThumbHeld();
        const { flex, splay } = frame.hands.R.finalPose!.fingers.index.knuckleLine;
        if (degrees === 30 || degrees === 40) expect(flex).toBeGreaterThan(degrees === 30 ? 81 : 86);
        if (degrees >= 40 && degrees <= 75) {
          // A second outward swing here used to take the index around the fixed thumb.
          leastSplayAfterHandoff = Math.min(leastSplayAfterHandoff, splay);
          expect(splay - leastSplayAfterHandoff).toBeLessThan(1);
        }
        if (left === 'home') {
          if (degrees <= 40) {
            const slip = measureMaterialSlip(anchoredPad, sampler.sample(cube), readDiagnosticPieces(cube), m);
            expect(slip?.tangentialDisplacementU, 'seated pad travel across the sticker').toBeLessThan(1.5);
          }
          maxRootStep = Math.max(maxRootStep, lastRootRotation.angleTo(indexRoot.quaternion));
          lastRootRotation.copy(indexRoot.quaternion);
          const points = surface.samplePoints('index');
          toPalm.copy(model.group.matrixWorld).invert();
          for (const witness of knuckle) {
            const point = points[witness.i].point.applyMatrix4(toPalm);
            const velocity = point.clone().sub(witness.last);
            if (degrees > angleStep) maxKnuckleAcceleration = Math.max(maxKnuckleAcceleration, velocity.distanceTo(witness.velocity));
            witness.velocity.copy(velocity);
            witness.last.copy(point);
          }
          const bearing = fingerBearing(frame.models.R, 'index', toCube).distal;
          const delta = bearing.clone().sub(lastBearing);
          maxDirectionStep = Math.max(maxDirectionStep, lastBearing.angleTo(bearing));
          if (lastDelta) maxDirectionAcceleration = Math.max(maxDirectionAcceleration, delta.distanceTo(lastDelta));
          lastBearing = bearing;
          lastDelta = delta;
        }
        const measuredNail = measureIndexContact(nailSurface(frame.models.R.nailMeshes!.find(n => n.userData.nail.finger === 'index')!), readDiagnosticPieces(cube));
        if (degrees <= 40) expect(m.contacts.some(c => c.stickerId === 'U8'), 'U pad ' + degrees).toBe(true);
        if (degrees >= 40) expect(measuredNail.contacts.some(c => c.stickerId === 'U8'), 'U nail ' + degrees).toBe(true);
        expect(measuredNail.penetration.depthU).toBeLessThanOrEqual(.1);
        if (left === 'home' && degrees % 5 === 0) {
          assertUnderThumb();
          const skin = surface.sample('index');
          const nail = nailFaces();
          for (const finger of FINGER_NAMES.filter(f => f !== 'index')) {
            const obstacle = new FingerObstacle(surface.sample(finger));
            expect(obstacle.intersections(skin), `index / ${finger} at ${degrees}`).toBe(0);
            expect(obstacle.intersections(nail), `index nail / ${finger} at ${degrees}`).toBe(0);
          }
        }
        worstPen = Math.max(worstPen, m.penetration.depthU);
      }
      if (left === 'home') {
        expect(underpassSamples).toBeGreaterThan(0);
        expect(knuckle.length).toBeGreaterThan(10);
        expect(THREE.MathUtils.radToDeg(maxRootStep)).toBeLessThan(.35);
        expect(maxKnuckleAcceleration).toBeLessThan(.12);
        // Bearing change and its second difference per quarter-degree of cube travel.
        expect(THREE.MathUtils.radToDeg(maxDirectionStep)).toBeLessThan(1.3);
        expect(THREE.MathUtils.radToDeg(maxDirectionAcceleration)).toBeLessThan(.3);
      }
      u.drop(); rig.tick(0);
      for (let i = 0; i < 200; i++) {
        rig.tick(4); worstPen = Math.max(worstPen, measure().penetration.depthU);
        if (frame.hands.R.phase === 'returning') assertThumbHeld();
        if (left === 'home' && frame.hands.R.phase === 'returning' && i % 5 === 0) {
          const obstacle = new FingerObstacle(surface.sample('thumb'));
          expect(obstacle.intersections(surface.sample('index')), 'return index / fixed thumb').toBe(0);
          expect(obstacle.intersections(nailFaces()), 'return index nail / fixed thumb').toBe(0);
          const toCube = cube.matrixWorld.clone().invert();
          const points = nailPoints().map((point, vertex) => ({ point: point.applyMatrix4(toCube), vertex, pad: false }));
          expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU,
            'return nail must stay outside the cube').toBeLessThanOrEqual(.1);
        }
      }
      expect(worstPen).toBeLessThanOrEqual(.1);
      expect(recorder.read().records.at(-1)?.status).toBe('complete');
      const checkpoints = recorder.read().records.at(-1)?.checkpoints;
      expect(checkpoints?.start?.surface).toBe('pad');
      for (const key of ['45deg', '90deg'] as const) {
        expect(checkpoints?.[key]?.surface).toBe('nail');
        expect(checkpoints?.[key]?.measurement.contacts.some(c => c.stickerId === 'U8')).toBe(true);
      }
      expect(recorder.read().records.at(-1)?.missingCheckpoints).toEqual([]);
    } finally { recorder.dispose(); rig.dispose(); cube.dispose(); }
  }, 30000);
  const basicGrips = ['home', 'up', 'down'] as const;
  const mixedUpperRelays = basicGrips.flatMap(R => basicGrips.filter(L => R !== 'home' || L !== 'home')
    .flatMap(L => ([1, -1] as const).map(dir => ({ R, L, dir }))));
  it.each(mixedUpperRelays)('preserves both MCP creases during the U relay from R=$R L=$L, direction $dir',
    async ({ R, L, dir }) => {
      const rig = new HandsRig(), cube = new Cube(3);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        rig.tick(0);
        const side = dir === 1 ? 'R' : 'L';
        const model = frame.models[side];
        const bearing = () => fingerBearing(model, 'middle', model.group.matrixWorld.clone().invert());
        const resting = bearing();
        const planeNormal = resting.distal.cross(resting.pad).normalize();
        rig.setGrips(gripQuat(R), gripQuat(L));
        rig.tick(0);
        for (let i = 0; i < 120 && rig.prepareTwist('y', [2], dir, 2); i++) rig.tick(8);
        expect(rig.prepareTwist('y', [2], dir, 2)).toBe(false);
        expect(frame.grips).toEqual({ R, L, [side]: 'home' });
        const contours = (['index', 'middle'] as const).map(name => jointSkinContour(model, name, 'root'));
        const surface = new FingerSurfaceSampler(model);
        const indexNail = model.nailMeshes!.find(nail => nail.userData.nail.finger === 'index')!;
        const middleNail = model.nailMeshes!.find(nail => nail.userData.nail.finger === 'middle')!;
        const leadSticker = dir === 1 ? 'B0' : 'B2';
        const receiverSticker = dir === 1 ? 'L0' : 'R2';
        const upper = cube.table.groups.y[2];
        upper.drag();
        for (const degrees of [1, 59, 60, 84, 87.25, 88.5, 89.75, 90, 90.25, 96, 105, 139, 140, 146, 150]) {
          upper.angle = dir * THREE.MathUtils.degToRad(degrees);
          rig.tick(0);
          expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'index', finger2: 'middle' });
          expect(frame.hands[side].finalPose!.fingers.middle.distal.flex, 'middle DIP at ' + degrees).toBeLessThan(75);
          expect(Math.abs(bearing().pad.dot(planeNormal)), 'middle pad bearing at ' + degrees)
            .toBeLessThan(Math.sin(THREE.MathUtils.degToRad(degrees < 90 ? 6 : 2)));
          const pieces = readDiagnosticPieces(cube);
          if (degrees <= 90) {
            const lead = degrees < 60 ? surface.samplePoints('index') : nailSurface(indexNail);
            expect(measureIndexContact(lead, pieces).contacts.map(c => c.stickerId)).toContain(leadSticker);
          }
          if (degrees >= 84) {
            const receiver = degrees < 140 ? surface.samplePoints('middle') : nailSurface(middleNail);
            expect(measureIndexContact(receiver, pieces).contacts.map(c => c.stickerId)).toContain(receiverSticker);
          }
          if (degrees === 140)
            expect(contours[1]().minAreaRatio, 'middle MCP at nail contact').toBeGreaterThan(.30);
          if (degrees >= 84 && degrees <= 105) {
            const [index, middle] = contours.map(measure => measure());
            expect(Math.max(index.fold, middle.fold)).toBeLessThan(20);
            expect(middle.minAreaRatio).toBeGreaterThan(.65);
          }
        }
        upper.angle = dir * Math.PI;
        rig.tick(0);
        upper.drop();
        for (let t = 5; t <= 800; t += 5) {
          rig.tick(5);
          if (t === 110 || t === 195) {
            const middle = contours[1]();
            expect(middle.fold, 'returning middle MCP at ' + t).toBeLessThan(t === 110 ? 26 : 19);
          }
        }
        expect(frame.grips).toEqual({ R, L });
        expect(rig.isRegripping || rig.isReachRetreating).toBe(false);
      } finally { rig.dispose(); cube.dispose(); }
    });

  it('clears the incoming upper corner and returns before R-prime in upper-grip U2', async () => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat('up'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      rig.tick(0);
      const model = frame.models.R, surface = new FingerSurfaceSampler(model);
      const opposite = new FingerSurfaceSampler(frame.models.L);
      const nail = model.nailMeshes!.find(m => m.userData.nail.finger === 'index')!;
      const finger = model.fingers.index;
      const homeIndex = [finger.meta!, finger.root, finger.mid, finger.tip].map(bone => bone.quaternion.clone());
      expect(rig.prepareTwist('y', [2], 1, 2)).toBe(true);
      rig.tick(0);
      const check = (phase: string, driving: boolean, triangles: boolean) => {
        const skin = surface.samplePoints('index'), points = nailVertices(nail);
        const pieces = readDiagnosticPieces(cube);
        const contact = measureIndexContact(skin, pieces);
        const axial = frame.hands.R.finalPose!.fingers.index.root.axialTwist;
        expect(axial, phase + ' defined MCP axis').not.toBeNull();
        expect(Math.abs(axial!), phase + ' binding-axis MCP roll').toBeLessThan(86);
        expect(contact.penetration.depthU, phase + ' skin').toBeLessThanOrEqual(.1);
        expect(measureIndexContact(points.map((point, vertex) => ({ point, vertex, pad: false })), pieces).penetration.depthU,
          phase + ' nail').toBeLessThanOrEqual(.1);
        if (driving) {
          const actual = Math.abs(frame.hands.R.flickAngle) >= Math.PI / 3
            ? measureIndexContact(nailSurface(nail, points), pieces) : contact;
          expect(actual.contacts.some(c => c.stickerId === 'B0'), phase + ' original sticker').toBe(true);
        }
        if (frame.active?.gesture && triangles) {
          const brace = measureIndexContact(opposite.samplePoints('ring'), pieces);
          expect(brace.contacts.some(c => c.stickerId === 'B8'), phase + ' stationary ring support').toBe(true);
        }
        if (triangles) {
          const obstacles = [...FINGER_NAMES.filter(f => f !== 'index').map(f => ({ name: f, faces: surface.sample(f) })),
            ...FINGER_NAMES.map(f => ({ name: 'opposite ' + f, faces: opposite.sample(f) }))];
          // One index surface is shared by all nine pairwise checks in this frame.
          const moving = new FingerObstacle([...surface.sample('index'), ...nailFacesFromPoints(nail, points)]);
          for (const { name, faces } of obstacles) expect(moving.intersections(faces), phase + ' / ' + name).toBe(0);
        }
      };
      for (let ms = 0; ms < 1600 && rig.prepareTwist('y', [2], 1, 2); ms += 4) rig.tick(4);
      expect(rig.prepareTwist('y', [2], 1, 2)).toBe(false);
      y[2].drag();
      for (let i = 1; i <= 720; i++) {
        y[2].angle = i * Math.PI / 720;
        rig.tick(0);
        check('turn ' + i / 4, i <= 360, true);
        const degrees = i / 4;
        if (degrees >= 90 && degrees <= 150) {
          const second = degrees < 140 ? surface.samplePoints('middle')
            : nailSurface(model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'middle')!);
          expect(measureIndexContact(second, readDiagnosticPieces(cube)).contacts.some(c => c.stickerId === 'L0')).toBe(true);
        }
      }
      y[2].drop(); rig.tick(0);
      expect(rig.prepareTwist('x', [2], -1)).toBe(true);
      for (let ms = 0; ms < 1600 && rig.prepareTwist('x', [2], -1); ms += 4) {
        rig.tick(4);
        if (frame.hands.R.phase === 'returning') check('return ' + ms, false, true);
      }
      expect(frame.grips).toEqual({ L: 'home', R: 'up' });
      expect(rig.prepareTwist('x', [2], -1)).toBe(false);
      for (const [i, bone] of [finger.meta!, finger.root, finger.mid, finger.tip].entries()) {
        expect(bone.quaternion.angleTo(homeIndex[i])).toBeLessThan(1e-6);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });
});

describe.runIf(haveBothHands)('single U and U-prime home-index contact', () => {
  it.each(['R', 'L'] as const)('rolls the %s index from pad to nail on its original corner, then clears the committed cube', async side => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: cube.order, table: { groups: { x, y, z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      // Gc reaches U in double home and U-prime with the supporting right hand down.
      rig.setGrips(gripQuat(side === 'L' ? 'down' : 'home'), gripQuat('home'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      const dir = side === 'R' ? 1 : -1;
      rig.prepareTwist('y', [2], dir);
      rig.tick(0);
      const model = frame.models[side], surface = new FingerSurfaceSampler(model);
      const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
      const vertices = nail.geometry.getAttribute('position');
      const sticker = side === 'R' ? 'B0' : 'B2';
      const upper = cube.table.groups.y[2];
      const finger = model.fingers.index;
      const homeIndex = finger.root.quaternion.clone(), homeMeta = finger.meta!.quaternion.clone();
      const strain = knuckleStrain(model, 'index');
      const middleNail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'middle')!;
      const checkAdjacentFinger = () => {
        const middle = new FingerObstacle([...surface.sample('middle'), ...nailFacesFromPoints(middleNail, nailVertices(middleNail))]);
        expect(middle.intersections(surface.sample('index')), 'index / middle skin').toBe(0);
        expect(middle.intersections(nailFacesFromPoints(nail, nailVertices(nail))), 'index nail / middle').toBe(0);
      };
      upper.drag();
      const check = (angle: number, pushing: boolean) => {
        const skin = surface.samplePoints('index');
        expect(THREE.MathUtils.radToDeg(homeMeta.angleTo(finger.meta!.quaternion))).toBeLessThan(15);
        const q = finger.mid.quaternion;
        const offHinge = 2 * Math.atan2(Math.hypot(q.x, q.z), Math.hypot(q.y, q.w));
        expect(THREE.MathUtils.radToDeg(offHinge)).toBeLessThan(10);
        expect(strain().max, 'index knuckle stretch').toBeLessThan(1.50);
        const matrix = new THREE.Matrix4().makeRotationY(-angle)
          .multiply(new THREE.Matrix4().makeTranslation(dir * 64, 64, -64));
        const moving = { initial: side === 'R' ? 8 : 6, faces: [4 as const], matrix };
        const degrees = Math.abs(THREE.MathUtils.radToDeg(angle));
        if (pushing && degrees <= 45 + 1e-7) expect(measureIndexContact(skin, [moving]).contacts.some(c => c.stickerId === sticker),
          'original sticker under pad at ' + degrees).toBe(true);
        if (pushing && degrees >= 45 - 1e-7 && degrees <= 70 + 1e-7) expect(measureIndexContact(nailSurface(nail), [moving]).contacts.some(c => c.stickerId === sticker),
          'original sticker under nail at ' + degrees).toBe(true);
        const points = skin.map(v => v.point);
        for (let i = 0; i < vertices.count; i++)
          points.push(new THREE.Vector3().fromBufferAttribute(vertices, i).applyMatrix4(nail.matrixWorld));
        const c = Math.cos(angle), s = Math.sin(angle);
        let depth = -Infinity;
        for (const p of points) {
          const x = c * p.x + s * p.z, z = -s * p.x + c * p.z;
          depth = Math.max(depth, Math.min(96 - Math.abs(x), 32 - Math.abs(p.y - 64), 96 - Math.abs(z)),
            Math.min(96 - Math.abs(p.x), 64 - Math.abs(p.y + 32), 96 - Math.abs(p.z)));
        }
        expect(depth).toBeLessThanOrEqual(.1);
      };
      for (let i = 0; i <= 360; i++) {
        upper.angle = dir * i * Math.PI / 720;
        rig.tick(0);
        check(upper.angle, true);
        if (i >= 40 * 4 && i <= 90 * 4 && i % 2 === 0) checkAdjacentFinger();
      }
      upper.drop();
      for (let ms = 0; ms <= 300; ms++) { rig.tick(1); check(0, false); }
      expect(model.fingers.index.root.quaternion.angleTo(homeIndex)).toBeLessThan(1e-6);
    } finally { rig.dispose(); cube.dispose(); }
  });
});

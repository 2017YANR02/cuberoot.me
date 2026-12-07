import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { addHandSkeleton, skeletonTipOffset } from '@/app/[lang]/sim/engine/hands/handSkeleton';
import { knuckleStrain } from './handKnuckleStrain';
import { FACE } from '@cuberoot/puzzle-render-core/engine/define';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import HandsRig, { gripQuat, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { segmentAxialRotation } from '@/app/[lang]/sim/engine/hands/handModel';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { FingerObstacle, FingerSurfaceSampler, FINGER_NAMES } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { GestureContactTrace, nailPoints } from '@/app/[lang]/sim/engine/hands/gestureContactTrace';
import { measureIndexContact, readDiagnosticPieces } from '@/app/[lang]/sim/engine/hands/uContactGeometry';

const asset = (side: number) => new URL(`../public/sim/hands/mano/${side === -1 ? 'right' : 'left'}.mano.json`, import.meta.url);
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

describe.skipIf(!existsSync(asset(1)))('3×3 M in the two-hand home grip', () => {
  it('plays both half-turn spellings toward the back pad while preserving notation and cube state', async () => {
    for (const token of ['M2', "M2'"]) {
      const cube = new Cube(3), expected = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        const move = new TwistAction(token);
        expected.twister.twist(move, true, true);
        expect(cube.twister.twist(move, false, false)).toBe(true);
        expect(x[1].targetAngle).toBeCloseTo(Math.PI);
        expect(cube.history.last.value).toBe(move.value);
        cube.twister.finish();
        expect(cube.serializePictureFacelets()).toEqual(expected.serializePictureFacelets());
      } finally {
        rig.dispose();
        cube.dispose();
        expected.dispose();
      }
    }
  });

  it.each([
    { move: 'M2', double: true },
    { move: 'underlined M', double: false },
  ])('keeps the loaded joint from flicking back during $move', async ({ double }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const annotation = double ? undefined : { contact: 'nail' as const };
      for (let i = 0; i < 100 && rig.prepareTwist('x', [1], -1, double ? 2 : 1, false, undefined, false, annotation); i++) rig.tick(4);
      expect(cube.twister.twist(new TwistAction(double ? 'M2' : 'M'), false, false, 60)).toBe(true);
      const hand = frame.models.L.fingers;
      const joint = double ? hand.pinky.root : hand.ring.tip;
      const a = joint.quaternion.clone(), b = a.clone();
      let samples = 0;
      while (cube.busy) {
        tweener.update(1);
        rig.tick(1000 / 60);
        const angle = THREE.MathUtils.radToDeg(Math.abs(cube.table.groups.x[1].angle));
        const c = joint.quaternion;
        if (double ? angle >= 92 && angle <= 99 : angle > 0 && angle <= 12) {
          // Half the excess path is the angle travelled twice on a reversal.
          const backtrack = (a.angleTo(b) + b.angleTo(c) - a.angleTo(c)) / 2;
          expect(THREE.MathUtils.radToDeg(backtrack), String(angle)).toBeLessThan(5);
          samples++;
        }
        a.copy(b);
        b.copy(c);
      }
      expect(samples).toBeGreaterThan(1);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it('keeps the ring fingertip travelling forward while M starts on D7', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const dt = 1000 / 60, layer = cube.table.groups.x[1];
      cube.twister.setAnimationPaused(true);
      for (let i = 0; i < 100 && rig.prepareTwist('x', [1], -1, 1); i++) rig.tick(dt);
      expect(cube.twister.twist(new TwistAction('M'), false, false, 42)).toBe(true);
      const identity = new THREE.Matrix4();
      let previousPoint: THREE.Vector3 | undefined, previousStep: THREE.Vector3 | undefined;
      let samples = 0;
      while (cube.busy) {
        layer.advancePausedAnimation(1);
        rig.tick(dt);
        const degrees = THREE.MathUtils.radToDeg(Math.abs(layer.angle));
        if (degrees > 10) break;
        const edge = nailPoints(frame.models.L, 'ring', identity, true)[0].point;
        const step = previousPoint && edge.clone().sub(previousPoint);
        if (degrees >= 2 && step && previousStep) {
          expect(THREE.MathUtils.radToDeg(step.angleTo(previousStep)), String(degrees)).toBeLessThan(45);
          expect(step.distanceTo(previousStep) * 56 / 192, String(degrees)).toBeLessThan(1.2);
          samples++;
        }
        previousStep = step;
        previousPoint = edge;
      }
      expect(samples).toBeGreaterThanOrEqual(5);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    { move: 'M′', token: "M'", dir: 1, release: 70, minLoadedFrames: 25 },
    { move: 'underlined M', token: 'M', dir: -1, release: 42, minLoadedFrames: 15 },
  ] as const)('keeps $move fingertip roll continuous at playback speed', async ({ token, dir, release, minLoadedFrames }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const dt = 1000 / 60, group = cube.table.groups.x[1];
      cube.twister.setAnimationPaused(true);
      const annotation = dir < 0 ? { contact: 'nail' as const } : undefined;
      for (let i = 0; i < 100 && rig.prepareTwist('x', [1], dir, 1, false, undefined, false, annotation); i++) rig.tick(dt);
      const left = frame.models.L, ring = left.fingers.ring;
      const skin = new FingerSurfaceSampler(left);
      const previous = ring.tip.getWorldQuaternion(new THREE.Quaternion());
      const current = new THREE.Quaternion(), relative = new THREE.Quaternion();
      const identity = new THREE.Matrix4();
      let lastPoint = nailPoints(frame.models.L, 'ring', identity)[0].point;
      let lastStep: THREE.Vector3 | undefined;
      let loadedFrames = 0;
      expect(cube.twister.twist(new TwistAction(token), false, false, 42)).toBe(true);
      while (cube.busy) {
        group.advancePausedAnimation(1);
        rig.tick(dt);
        ring.tip.getWorldQuaternion(current);
        const angle = THREE.MathUtils.radToDeg(Math.abs(group.angle));
        const nail = nailPoints(left, 'ring', identity, dir < 0);
        const point = nail[0].point;
        if (dir < 0 && angle > 0) {
          const pieces = readDiagnosticPieces(cube);
          const contact = measureIndexContact(nail, pieces);
          if (angle <= release) expect(contact.contacts.map(c => c.stickerId), String(angle)).toContain('D7');
          expect(Math.max(contact.penetration.depthU, measureIndexContact(skin.samplePoints('ring'), pieces).penetration.depthU),
            String(angle)).toBeLessThan(1);
        }
        const step = point.clone().sub(lastPoint);
        if (angle > 0 && lastStep)
          expect(step.distanceTo(lastStep) * 56 / 192, String(angle)).toBeLessThan(3);
        lastPoint = point;
        lastStep = step;
        if (angle > 0 && angle <= release) {
          relative.copy(previous).invert().multiply(current);
          const roll = segmentAxialRotation(relative, ring.tipOffset!)!;
          expect(THREE.MathUtils.radToDeg(Math.abs(roll)), String(angle)).toBeLessThan(11);
          loadedFrames++;
        }
        previous.copy(current);
      }
      expect(loadedFrames).toBeGreaterThan(minLoadedFrames);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each(['home', 'up'] as const)('keeps the timed M2 pinky on its incoming U1 sticker with the right hand %s', async grip => {
    const actual = await vi.importActual<typeof import('@/app/[lang]/sim/engine/hands/handSkeleton')>('@/app/[lang]/sim/engine/hands/handSkeleton');
    vi.mocked(addHandSkeleton).mockImplementationOnce(actual.addHandSkeleton).mockImplementationOnce(actual.addHandSkeleton);
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      rig.setGrips(gripQuat(grip), gripQuat('home'));
      for (let i = 0; i < 32; i++) rig.tick(16);
      const skin = new FingerSurfaceSampler(frame.models.L);
      for (let i = 0; i < 600 && rig.prepareTwist('x', [1], -1, 2); i++) rig.tick(4);
      rig.stageFollowing({ axis: 'x', layers: [1], dir: -1, quarters: 2 });
      expect(cube.twister.twist(new TwistAction('M2'), false, false, 60)).toBe(true);
      const model = frame.models.L, pinky = model.fingers.pinky;
      const mesh = model.meshes[0] as THREE.SkinnedMesh;
      const vertices = Array.from({ length: mesh.geometry.attributes.position.count }, () => new THREE.Vector3());
      const ids = mesh.geometry.index!, ray = new THREE.Ray(), hit = new THREE.Vector3();
      // Oblique rays avoid the duplicate hits from a ray lying on a seam.
      ray.direction.set(.73, .41, .55).normalize();
      const relayBones = [model.fingers.ring, pinky].flatMap(f => [f.meta!, f.root, f.mid, f.tip]);
      const segmentLengths = relayBones.map(j => j.position.length());
      let nextProbe = 1, samples = 0;
      for (let i = 0; cube.busy && i < 600; i++) {
        tweener.update(.24);
        rig.tick(4);
        const degrees = THREE.MathUtils.radToDeg(Math.abs(x[1].angle));
        if (degrees >= nextProbe) {
          nextProbe += 1;
          if (degrees >= 19 && degrees <= 25)
            expect(new FingerObstacle(skin.sampleWithNail('ring')).intersections(skin.sampleWithNail('pinky'))).toBe(0);
          model.updatePalmLinks!(true);
          model.group.updateMatrixWorld(true);
          vertices.forEach((p, j) => mesh.getVertexPosition(j, p).applyMatrix4(mesh.matrixWorld));
          for (const [boneIndex, joint] of relayBones.entries()) {
            const length = joint.getWorldPosition(hit).distanceTo(joint.parent!.getWorldPosition(ray.origin));
            expect(length).toBeCloseTo(segmentLengths[boneIndex], 6);
            const shaft = joint.children.find(c => c.renderOrder === 8)!;
            for (let j = 1; j <= 8; j++) {
              ray.origin.set(j / 8 - .5, 0, 0).applyMatrix4(shaft.matrixWorld);
              let crossings = 0;
              for (let k = 0; k < ids.count; k += 3) {
                if (ray.intersectTriangle(vertices[ids.getX(k)], vertices[ids.getX(k + 1)],
                  vertices[ids.getX(k + 2)], false, hit)) crossings++;
              }
              expect(crossings % 2, `M2 ${boneIndex < 4 ? 'ring' : 'pinky'} at ${degrees}°, segment ${boneIndex % 4}`).toBe(1);
            }
          }
          const end = pinky.tip.children.filter(c => c.renderOrder === 10)[1].getWorldPosition(hit);
          expect(end.distanceTo(pinky.tip.localToWorld(skeletonTipOffset(pinky)))).toBeLessThanOrEqual(.15 * pinky.segLens[2] + 1e-6);
        }
        if (degrees < 90) continue;
        const contact = measureIndexContact(skin.samplePoints('pinky'), readDiagnosticPieces(cube));
        expect(contact.contacts.some(c => c.stickerId === 'U1'), `M2 ${degrees}°`).toBe(true);
        samples++;
      }
      expect(cube.busy).toBe(false);
      expect(samples).toBeGreaterThan(80);
      for (let i = 0; i < 60 && !frame.releasedFingers?.some(f => f.finger === 'pinky' && f.phase === 'held'); i++)
        rig.tick(1000 / 60, false, false);
      expect(frame.releasedFingers).toContainEqual({ hand: 'L', finger: 'pinky', phase: 'held' });
      const padPositions = () => skin.samplePoints('pinky', 'distal').map(p => p.point);
      const held = padPositions();
      for (let i = 0; i < 12; i++) {
        rig.tick(1000 / 60, false, false);
        expect(Math.max(...padPositions().map((p, j) => p.distanceTo(held[j])))).toBeLessThan(1e-6);
        expect(new FingerObstacle(skin.sampleWithNail('ring')).intersections(skin.sampleWithNail('pinky'))).toBe(0);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['M', -1, 1], ['underlined M', -1, 1], ['M′', 1, 1], ['M2', 1, 2]] as const)(
    '%s seats the correct surface and keeps the other fingertips at their grip points', async (_move, sign, quarters) => {
      const rig = new HandsRig(), cube = new Cube(3);
      const groups = cube.table.groups;
      try {
        rig.attachCube({ order: 3, table: { groups: { x: groups.x, y: groups.y, z: groups.z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        // The parser supplies the negative x direction for plain M2.
        const inputDirection = quarters === 2 ? -1 : sign;
        const markedNail = _move === 'underlined M';
        const prepare = () => rig.prepareTwist('x', [1], inputDirection, quarters, false, undefined, false,
          markedNail ? { contact: 'nail' } : undefined);
        expect(prepare()).toBe(true);
        rig.tick(0);
        const left = frame.models.L, skin = new FingerSurfaceSampler(left);
        const identity = new THREE.Matrix4();
        const rightHome = frame.models.R.group.position.clone();
        const leftHome = left.group.position.clone();

        const right = frame.models.R;
        const plainM = _move === 'M', reverseM = _move === 'M′';
        const ringTip = left.fingers.ring.tip;
        const shaft = left.fingers.ring.tipOffset!;
        const gripOrientation = ringTip.getWorldQuaternion(new THREE.Quaternion()).invert();
        const resting = FINGER_NAMES.filter(name => name !== 'ring' && (quarters === 1 || name !== 'pinky')
          && !(plainM && (name === 'middle' || name === 'pinky')) && !(reverseM && name === 'pinky'));
        const joints = FINGER_NAMES.flatMap(name => {
          const chain = (model: typeof left) => {
            const { meta, root, mid, tip } = model.fingers[name];
            return meta ? [meta, root, mid, tip] : [root, mid, tip];
          };
          return [...chain(right), ...(quarters === 1 && name !== 'ring' ? chain(left) : [])];
        });
        const homeRotations = joints.map(joint => joint.quaternion.clone());
        function padCenter(name: typeof FINGER_NAMES[number]) {
          const pad = skin.samplePoints(name).filter(p => p.pad);
          return pad.reduce((center, sample) => center.add(sample.point), new THREE.Vector3()).divideScalar(pad.length);
        }
        const homePads = resting.map(padCenter);
        const ringHome = padCenter('ring');
        const ringLengths = () => {
          const { root, mid, tip, tipOffset } = left.fingers.ring;
          const points = [root, mid, tip].map(bone => bone.getWorldPosition(new THREE.Vector3()));
          points.push(tip.localToWorld(tipOffset!.clone()));
          return points.slice(1).map((point, i) => point.distanceTo(points[i]));
        };
        const gripLengths = ringLengths();
        const ringStrain = knuckleStrain(left, 'ring');
        const single = quarters === 1;
        const startSticker = sign === -1 ? 'D7' : 'B7';
        const release = markedNail ? 42 : 70;
        const degreeStep = single ? .125 : .25;
        const mmPerUnit = 56 / 192;
        const trace = new GestureContactTrace();
        let lastNail: THREE.Vector3 | undefined;
        const pinkyApproach: THREE.Vector3[] = [];

        function check(phase: 'prepare' | 'turn' | 'return', progress: number) {
          expect(frame.grips).toEqual({ L: 'home', R: 'home' });
          expect(frame.models.R.group.position.distanceTo(rightHome)).toBeLessThan(1e-6);
          const at = `${_move} ${phase} ${progress}`;
          if (markedNail) {
            expect(left.group.position.distanceTo(leftHome), at).toBeLessThan(1e-6);
            ringLengths().forEach((length, i) => expect(length, at).toBeCloseTo(gripLengths[i], 6));
          }
          joints.forEach((joint, i) => {
            const limit = plainM && joint === left.fingers.middle.meta ? THREE.MathUtils.degToRad(3.5)
              : (plainM || reverseM) && joint === left.fingers.pinky.root ? THREE.MathUtils.degToRad(plainM ? 7.01 : 6.01) : 1e-6;
            expect(joint.quaternion.angleTo(homeRotations[i]), at).toBeLessThan(limit);
          });
          // MANO pose correctives can move a neighbouring skin vertex slightly even on a fixed bone.
          resting.forEach((name, i) => expect(padCenter(name).distanceTo(homePads[i]), `${at} ${name} grip`)
            .toBeLessThan(quarters === 2 ? 2 : .05));
          if (plainM) {
            // Include the orientation inherited from the knuckle and PIP.
            const fromGrip = gripOrientation.clone().multiply(ringTip.getWorldQuaternion(new THREE.Quaternion()));
            expect(Math.abs(segmentAxialRotation(fromGrip, shaft)!), at).toBeLessThan(THREE.MathUtils.degToRad(5));
          }
          const strain = ringStrain();
          expect(strain.max, at).toBeLessThan(quarters === 2 ? 3.3 : 2.4);
          expect(strain.min, at).toBeGreaterThan(.12);
          const pieces = readDiagnosticPieces(cube);
          const measurements = FINGER_NAMES.map(name => {
            const skinPoints = skin.samplePoints(name), nailSurface = nailPoints(left, name, identity, single && sign === -1 && name === 'ring');
            return { name, skinPoints, nailSurface, pad: measureIndexContact(skinPoints, pieces),
              nail: measureIndexContact(nailSurface, pieces) };
          });
          for (const f of measurements) {
            // At 56 mm cube scale one model unit is 0.29 mm. Include skin and nail.
            expect(Math.max(f.pad.penetration.depthU, f.nail.penetration.depthU), `${at} ${f.name}`).toBeLessThan(1);
          }
          if (phase === 'turn') {
            const ring = measurements.find(f => f.name === 'ring')!;
            const pinky = measurements.find(f => f.name === 'pinky')!;
            if (markedNail && progress <= release) {
              expect(ring.nail.contacts.some(c => c.stickerId === 'D7'), at).toBe(true);
            } else if (single && !markedNail) {
              const stickerIds = sign === -1 ? ['D7', 'D4'] : ['B7'];
              if (progress === 0 || progress === 15 || progress === 45)
                expect(ring.pad.contacts.map(c => c.stickerId), at).toContain(startSticker);
              if (progress <= 60) {
                // Rectangle distance also covers the brief unloading across the D7/D4 seam.
                const strip = pieces.filter(p => p.initial === 1 || (sign === -1 && p.initial === 10))
                  .map(p => ({ ...p, faces: [sign === -1 ? FACE.D : FACE.B] }));
                const nearest = measureIndexContact([...ring.skinPoints, ...ring.nailSurface], strip).nearest;
                expect(nearest!.distanceToRectangleU * mmPerUnit, at).toBeLessThan(2);
              }
              if ((plainM && progress <= release) || (reverseM && progress <= 54))
                expect(ring.pad.contacts.some(c => stickerIds.includes(c.stickerId)), at).toBe(true);
              if (!plainM && progress >= 60 && progress <= release)
                expect(ring.nail.contacts.some(c => stickerIds.includes(c.stickerId)), at).toBe(true);
              if (progress >= release + 1)
                expect([...ring.pad.contacts, ...ring.nail.contacts].some(c => stickerIds.includes(c.stickerId)), at).toBe(false);
            }
            const nail = ring.nailSurface[0].point;
            if (lastNail) {
              const duringRoll = single && progress > 54 && progress <= 60;
              const travelMm = nail.distanceTo(lastNail) * mmPerUnit;
              expect(travelMm, at).toBeLessThan((duringRoll ? 8 : 12) * degreeStep);
            }
            lastNail = nail;
            if (quarters === 2 && progress <= 43)
              expect(ring.pad.contacts.map(c => c.stickerId), at).toContain('B7');
            if (quarters === 2) {
              if (progress <= 90) pinkyApproach.push(padCenter('pinky'));
              if (progress === 90) {
                const target = pinkyApproach[pinkyApproach.length - 1];
                const initialDistance = pinkyApproach[0].distanceTo(target);
                expect(Math.max(...pinkyApproach.map(p => p.distanceTo(target))), at).toBeLessThan(initialDistance + 2);
              }
              if (progress >= 90) {
                expect(padCenter('ring').distanceTo(ringHome), at).toBeLessThan(2);
                const contact = pinky.pad.contacts.find(c => c.stickerId === 'U1');
                expect(contact, at).toBeDefined();
                if (progress === 90) expect(contact!.currentSlot).toBe('B7');
              }
              expect(measurements[0].pad.contacts.map(c => c.stickerId), at).toContain('F3');
              expect(measurements[1].pad.contacts.map(c => c.stickerId), at).toContain('B2');
            }
          }
          const surface = (name: 'ring' | 'middle' | 'pinky') =>
            single ? skin.sampleWithNail(name) : skin.sample(name);
          const ringSurface = new FingerObstacle(surface('ring'));
          expect(ringSurface.intersections(surface('middle')), at).toBe(0);
          const ringWithNail = single ? ringSurface : new FingerObstacle(skin.sampleWithNail('ring'));
          expect(ringWithNail.intersections(skin.sampleWithNail('pinky')), at).toBe(0);
        }

        for (let t = 0; t <= 100; t += 4) {
          rig.tick(t ? 8 : 0);
          check('prepare', t);
        }
        expect(prepare()).toBe(false);
        const group = groups.x[1], leftSeated = left.group.position.clone();
        group.drag();
        const angles = Array.from({ length: 90 * quarters / degreeStep + 1 }, (_, i) => i * degreeStep);
        // Include the two nail-edge passes and the first loaded pad samples
        // between quarter-degree stops.
        if (!single) angles.push(24.375, 40.625, 90.05, 102.375);
        for (const degree of angles.sort((a, b) => a - b)) {
          group.angle = sign * degree * Math.PI / 180;
          rig.tick(0);
          check('turn', degree);
          trace.observe(frame, cube);
          expect(left.group.position.distanceTo(leftSeated)).toBeLessThan(1e-6);
        }
        if (quarters === 2) {
          for (const [finger, start] of [['ring', 0], ['pinky', 90]] as const) {
            expect(trace.read().some(sample => sample.role === 'active' && sample.finger === finger
              && Math.abs((sample.review60?.strokeDegrees ?? 0) - 60) < .01
              && Math.abs(THREE.MathUtils.radToDeg(Math.abs(sample.angle)) - start - 60) < .01)).toBe(true);
          }
        }
        if (single) {
          const active = trace.read().filter(p => p.role === 'active' && p.finger === 'ring');
          expect(active.some(p => p.surface === 'pad' && p.anchor?.stickerId === startSticker)).toBe(!markedNail);
          const last = active.at(-1)!;
          expect(last.surface).toBe(plainM ? 'pad' : 'nail');
          expect(last.anchor?.stickerId).toBe(markedNail ? 'D7' : sign === -1 ? 'D4' : 'B7');
          expect(last.contacts).toContain(last.anchor!.stickerId);
          expect(THREE.MathUtils.radToDeg(Math.abs(last.angle))).toBeCloseTo(release);
        }
        if (single) {
          // Playback commits between rendered frames and can end just shy of 90°.
          group.angle = sign * THREE.MathUtils.degToRad(89.99);
          rig.tick(0);
          lastNail = nailPoints(left, 'ring', identity, sign === -1)[0].point;
        }
        group.drop();
        const returnStep = single ? 1 : 4;
        for (let t = 0; t <= 100; t += returnStep) {
          rig.tick(t ? 3 * returnStep : 0);
          check('return', t);
          if (single) {
            const nail = nailPoints(left, 'ring', identity, sign === -1)[0].point;
            expect(nail.distanceTo(lastNail!) * mmPerUnit, 'continuous release across commit').toBeLessThan(t ? 1.25 : .001);
            lastNail = nail;
          }
        }
        if (single) expect(padCenter('ring').distanceTo(ringHome) * mmPerUnit).toBeLessThan(.3);
        expect(left.group.position.distanceTo(leftHome)).toBeLessThan(1e-6);
      } finally {
        rig.dispose();
        cube.dispose();
      }
    },
  );
});

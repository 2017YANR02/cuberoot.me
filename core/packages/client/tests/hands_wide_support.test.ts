import { TurningSlabs } from '@/app/[lang]/sim/engine/hands/fourLayerContact';
import { firstWebContour } from './handKnuckleStrain';
import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import HandsRig, { gripQuat, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { segmentAxialRotation } from '@/app/[lang]/sim/engine/hands/handModel';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { readDiagnosticPieces, measureIndexContact } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { FINGER_NAMES, FingerObstacle, FingerSurfaceSampler } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { supportFaces } from '@/app/[lang]/sim/engine/hands/nextFingerPreparation';
import { nailPoints } from '@/app/[lang]/sim/engine/hands/gestureContactTrace';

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

const cases = (['x', 'y', 'z'] as const).flatMap(axis =>
  ([false, true] as const).flatMap(high =>
    (['home', 'up', 'down', 'half', 'halfDown'] as const).flatMap(grip =>
      ([1, -1] as const).flatMap(dir => (axis === 'x' || axis === 'z' && high ? [1, 2] : [1])
        .map(quarters => ({ axis, high, grip, dir, quarters }))))));

describe.skipIf(!existsSync(asset(-1)) || !existsSync(asset(1)))('wide-turn stationary layer', () => {
  const relays = [
    { order: 2, axis: 'z', layers: [1] },
    { order: 3, axis: 'z', layers: [1, 2] },
    { order: 3, axis: 'y', layers: [1, 2] },
    { order: 4, axis: 'y', layers: [2, 3] },
    { order: 4, axis: 'y', layers: [1, 2, 3] },
  ] as const;
  it.each(relays.flatMap(move => ([1, -1] as const).map(dir => ({ ...move, dir }))))(
    'keeps the unloaded index clear and the first web open on $order $axis $layers, direction $dir',
    async ({ order, axis, layers, dir }) => {
      const cube = new Cube(order), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        const prepare = () => rig.prepareTwist(axis, [...layers], dir, 2);
        for (let i = 0; i < 250 && prepare(); i++) rig.tick(8);
        expect(prepare()).toBe(false);
        rig.tick(0);
        const side = dir > 0 ? 'R' : 'L', model = frame.models[side];
        const web = firstWebContour(model), surface = new FingerSurfaceSampler(model);
        const groups = layers.map(layer => cube.table.groups[axis][layer]);
        for (const group of groups) group.drag();
        for (const degrees of [90, 103, 120, 126, 140, 150, 161, 170, 180]) {
          for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(degrees);
          rig.tick(0);
          expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'index', finger2: 'middle' });
          const middle = new FingerObstacle(surface.sampleWithNail('middle'));
          expect(middle.intersections(surface.sampleWithNail('index')), 'handoff at ' + degrees).toBe(0);
          if (degrees >= 120) {
            const contour = web();
            expect(contour.fold).toBeLessThan(order === 3 && axis === 'y' ? 110 : 65);
            expect(contour.minAreaRatio).toBeGreaterThan(.18);
          }
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  const backSeams = [
    { token: 'Bw', dir: -1, driver: 'L', idle: 'R', index: 'U6', thumb: 'D0', seam: ['U0', 'U3'] },
    { token: "Bw'", dir: 1, driver: 'R', idle: 'L', index: 'U8', thumb: 'D2', seam: ['U2', 'U5'] },
  ] as const;
  const backTurns = backSeams.flatMap(move => ([1, 2] as const).flatMap(quarters =>
    (['home', 'down'] as const).map(entry => ({ ...move, quarters, entry,
      token: quarters === 1 ? move.token : move.token.replace('Bw', 'Bw2') }))));
  it.each(backTurns)(
    'braces $token on its stationary strip from $entry', async ({ token, dir, driver, idle, entry, index, thumb, seam, quarters }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const starting = { R: 'home', L: 'home', [driver]: entry } as const;
      rig.setGrips(gripQuat(starting.R), gripQuat(starting.L));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      rig.tick(0);
      const restingHand = frame.models[idle], restingThumb = restingHand.fingers.thumb;
      const resting = [restingHand.group, restingThumb.root, restingThumb.mid, restingThumb.tip].map(node => {
        node.updateWorldMatrix(true, false);
        return { node, matrix: node.matrixWorld.clone() };
      });
      const lifted = (['index', 'middle', 'ring', 'pinky'] as const).map(name => {
        const tip = restingHand.fingers[name].tip;
        return { tip, start: tip.getWorldPosition(new THREE.Vector3()) };
      });
      const prepare = () => rig.prepareTwist('z', [0, 1], dir, quarters);
      for (let i = 0; i < 200 && prepare(); i++) rig.tick(8);
      expect(prepare()).toBe(false);
      expect(rig.gripNames()).toEqual({ ...starting, [driver]: 'down' });
      const skin = new FingerSurfaceSampler(frame.models[driver]);
      const relay = quarters === 2;
      const drive = relay ? { finger: 'pinky', finger2: 'ring' } : { finger: 'ring' };
      const support = ['index', 'thumb', 'middle'] as const;
      const seated = support.map(name => skin.samplePoints(name).find(point => point.pad)!.point.clone());
      const groups = [z[0], z[1]];
      for (const group of groups) group.drag();
      for (let degrees = 0; degrees <= quarters * 90; degrees++) {
        for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(degrees || .00001);
        rig.tick(4);
        expect(frame.active?.gesture).toMatchObject({ hand: driver, ...drive, style: 'backWideSeam' });
        for (const { node, matrix } of resting) {
          node.updateWorldMatrix(true, false);
          expect(Math.max(...node.matrixWorld.elements.map((v, i) => Math.abs(v - matrix.elements[i])))).toBeLessThan(1e-5);
        }
        for (const { tip, start } of lifted) {
          const travel = tip.getWorldPosition(new THREE.Vector3()).distanceTo(start);
          expect(travel).toBeGreaterThan(1);
          expect(travel).toBeLessThan(9);
        }
        const pieces = readDiagnosticPieces(cube);
        for (const [name, sticker] of [['index', index], ['thumb', thumb]] as const)
          expect(measureIndexContact(skin.samplePoints(name), pieces).contacts.map(hit => hit.stickerId)).toContain(sticker);
        if (relay && degrees % 3 === 0) {
          support.forEach((name, i) => {
            const pad = skin.samplePoints(name).find(point => point.pad)!.point;
            expect(pad.distanceTo(seated[i]), name + ' at ' + degrees).toBeLessThan(.01);
          });
          const ring = new FingerObstacle(skin.sampleWithNail('ring'));
          expect(ring.intersections(skin.sampleWithNail('pinky')), 'relay at ' + degrees).toBe(0);
        }
        if (degrees % 3 === 0) {
          const middle = new FingerObstacle(skin.sampleWithNail('middle'));
          for (const neighbor of ['index', 'ring'] as const)
            expect(middle.intersections(skin.sampleWithNail(neighbor)), neighbor + ' at ' + degrees).toBe(0);
        }
        const second = relay && degrees >= 90;
        const strokeAngle = degrees - (second ? 90 : 0);
        if (strokeAngle <= 45) {
          const little = relay && !second, name = little ? 'pinky' : 'ring';
          const points = strokeAngle < (little ? 40 : 30) ? skin.samplePoints(name) : nailPoints(frame.models[driver], name, new THREE.Matrix4());
          const contacts = measureIndexContact(points, pieces).contacts.map(hit => hit.stickerId);
          const slots = second ? driver === 'L' ? ['R2', 'R1'] : ['L0', 'L1'] : little ? [seam[0]] : seam;
          if (!strokeAngle) expect(contacts).toEqual(expect.arrayContaining([...slots]));
          expect(slots.some(id => contacts.includes(id)), 'load at ' + degrees).toBe(true);
        }
      }
      for (const group of groups) group.drop();
      for (let i = 0; i < 150; i++) rig.tick(8);
      expect(rig.gripNames()).toEqual(starting);
      expect(cube.twister.twist(new TwistAction(token), false, false)).toBe(true);
      for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(4);
      rig.tick(8);
      expect(frame.active?.gesture).toMatchObject({ hand: driver, ...drive, style: 'backWideSeam' });
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([1, -1] as const)('keeps the Fw2 relay on the F2 driving stickers in direction %i', async dir => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      const layers = [1, 2], side = dir > 0 ? 'R' : 'L';
      const prepare = () => rig.prepareTwist('z', layers, dir, 2);
      for (let i = 0; i < 250 && prepare(); i++) rig.tick(8);
      expect(prepare()).toBe(false);
      rig.tick(0);
      const model = frame.models[side], skin = new FingerSurfaceSampler(model);
      const thumbSticker = dir > 0 ? 'D8' : 'D6';
      const checkThumb = (pieces: ReturnType<typeof readDiagnosticPieces>, degrees: number) => {
        const thumb = measureIndexContact(skin.samplePoints('thumb'), pieces);
        expect(thumb.contacts.map(hit => hit.stickerId), 'thumb at ' + degrees).toContain(thumbSticker);
        expect(thumb.penetration.depthU, 'thumb at ' + degrees).toBeLessThanOrEqual(.1);
      };
      checkThumb(readDiagnosticPieces(cube), 0);
      const groups = layers.map(layer => cube.table.groups.z[layer]);
      for (const group of groups) group.drag();
      const inverse = new THREE.Matrix4();
      for (let degrees = 1; degrees <= 180; degrees++) {
        for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(degrees);
        rig.tick(4);
        const pieces = readDiagnosticPieces(cube);
        checkThumb(pieces, degrees);
        for (const finger of ['index', 'middle'] as const) {
          const pad = measureIndexContact(skin.samplePoints(finger), pieces);
          const nail = measureIndexContact(nailPoints(model, finger, inverse), pieces);
          expect(Math.max(pad.penetration.depthU, nail.penetration.depthU), finger + ' at ' + degrees).toBeLessThanOrEqual(.1);
          const first = finger === 'index';
          const sticker = first ? (dir > 0 ? 'U8' : 'U6') : (dir > 0 ? 'L2' : 'R0');
          if (!first && degrees >= 153)
            expect(nail.contacts.map(hit => hit.stickerId), 'unloaded at ' + degrees).not.toContain(sticker);
          if (first && degrees > 90 || !first && (degrees < 90 || degrees > 150)) continue;
          const contact = degrees < (first ? 40 : 140) ? pad : nail;
          expect(contact.contacts.map(hit => hit.stickerId), finger + ' at ' + degrees).toContain(sticker);
        }
      }
      for (const group of groups) group.drop();
      for (let elapsed = 0; elapsed < 700; elapsed += 8) {
        rig.tick(8);
        const pieces = readDiagnosticPieces(cube);
        for (const finger of ['index', 'middle'] as const) {
          const points = [...skin.samplePoints(finger), ...nailPoints(model, finger, inverse)];
          expect(measureIndexContact(points, pieces).penetration.depthU, finger + ' return ' + elapsed).toBeLessThanOrEqual(.1);
        }
      }
      // A keyboard half turn supplies its target angle without a preparation call.
      rig.setGrips(gripQuat('home'), gripQuat('home'));
      expect(cube.twister.twist(new TwistAction(dir > 0 ? 'Fw2' : "Fw2'"), false, false)).toBe(true);
      for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(4);
      rig.tick(8);
      expect(frame.grips[side]).toBe('down');
      expect(frame.active?.gesture).toMatchObject({ hand: side, finger: 'index', finger2: 'middle', style: 'downPush' });
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ...[1, -1, 2, -2].map(signed => ({ signed, nail: false })),
    ...[1, -1].map(signed => ({ signed, nail: true })),
  ])('seats both hands before a middle-finger upper wide turn ($signed quarters, nail=$nail)', async ({ signed, nail }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      rig.tick(0, false, false);
      const sides = ['L', 'R'] as const;
      const palms = () => sides.map(side => frame.models[side].group.position.y);
      const start = palms(), dir = signed > 0 ? 1 : -1, quarters = Math.abs(signed);
      const bracingBones = sides.flatMap(side => (['ring', 'pinky'] as const).flatMap(name => {
        const finger = frame.models[side].fingers[name];
        return [finger.meta!, finger.root, finger.mid, finger.tip];
      }));
      const entryTransforms = bracingBones.map(bone => {
        bone.updateWorldMatrix(true, false);
        return bone.matrixWorld.clone();
      });
      const checkFixedFingers = () => {
        for (const [i, bone] of bracingBones.entries()) {
          bone.updateWorldMatrix(true, false);
          const drift = Math.max(...bone.matrixWorld.elements.map((v, j) => Math.abs(v - entryTransforms[i].elements[j])));
          expect(drift, bone.name + ' moved from its entry pose').toBeLessThan(1e-6);
        }
      };
      const hand = (dir > 0) === nail ? 'L' : 'R';
      const support = hand === 'R' ? 'L' : 'R';
      const freeTipHeights = () => [
        frame.models[support].fingers.index, frame.models[support].fingers.middle,
        ...(quarters === 1 ? [frame.models[hand].fingers.index] : []),
      ].map(finger => finger.tip.localToWorld(finger.tipOffset!.clone()).y);
      const tips = nail ? sides.flatMap(side => FINGER_NAMES.map(name => {
        const finger = frame.models[side].fingers[name];
        return { finger, label: side + ' ' + name, entry: finger.tip.getWorldQuaternion(new THREE.Quaternion()).invert() };
      })) : [];
      const checkNailRoll = () => {
        for (const { finger, label, entry } of tips) {
          const delta = finger.tip.getWorldQuaternion(new THREE.Quaternion()).premultiply(entry);
          const roll = segmentAxialRotation(delta, finger.tipOffset!);
          expect(roll, label).not.toBeNull();
          expect(Math.abs(THREE.MathUtils.radToDeg(roll!)), label + ' axial roll').toBeLessThan(1.3);
        }
      };
      const pads = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
      const groups = cube.table.groups.y.slice(1);
      const surface = pads[hand];
      const checkPinchClearance = () => {
        checkNailRoll();
        checkFixedFingers();
        const index = new FingerObstacle(surface.sampleWithNail('index'));
        expect(index.intersections(surface.sampleWithNail('middle')), hand + ' index/middle').toBe(0);
        for (const side of sides) {
          const ring = new FingerObstacle(pads[side].sampleWithNail('ring'));
          for (const neighbor of ['middle', 'pinky'] as const)
            expect(ring.intersections(pads[side].sampleWithNail(neighbor)), side + ' ring/' + neighbor).toBe(0);
        }
      };
      const entryHeights = freeTipHeights();
      const prepare = () => rig.prepareTwist('y', [1, 2], dir, quarters, false, undefined, false, { finger: 'middle', contact: nail ? 'nail' : undefined });
      for (let t = 0; t < 180 && prepare(); t++) {
        rig.tick(5, false, false);
        expect(palms()).toEqual(start);
        if (nail) checkPinchClearance();
        else checkFixedFingers();
      }
      expect(prepare()).toBe(false);
      const seated = palms();
      expect(seated).toEqual(start);
      if (quarters === 1)
        expect(frame.marked?.profile).toBe(nail ? 'middle-nail-wide-pinch' : 'middle-pad-wide-pinch');
      freeTipHeights().forEach((height, i) => {
        expect(height - entryHeights[i]).toBeGreaterThan(0);
        expect(height - entryHeights[i]).toBeLessThan(8);
      });
      const middleHinge = frame.models[hand].fingers.middle.mid;
      const previousHinge = middleHinge.quaternion.clone();
      for (const g of groups) g.drag();
      const angleStep = nail ? .5 : 1;
      for (let a = angleStep; a <= 90 * quarters; a += angleStep) {
        for (const g of groups) g.angle = dir * THREE.MathUtils.degToRad(a);
        rig.tick(0, false, false);
        expect(palms()).toEqual(seated);
        checkPinchClearance();
        const pieces = readDiagnosticPieces(cube);
        for (const side of sides) {
          for (const [finger, slot] of [['thumb', side === 'L' ? 'F6' : 'F8'], ['ring', side === 'L' ? 'B8' : 'B6']] as const) {
            const contact = measureIndexContact(pads[side].samplePoints(finger), pieces);
            expect(contact.contacts.map(c => c.currentSlot), side + ' ' + finger + ' at ' + a).toContain(slot);
          }
        }
        if (quarters === 1) {
          if (!nail && a <= 24) {
            // During pad contact the PIP should flex continuously through the opening stroke.
            expect(previousHinge.angleTo(middleHinge.quaternion), hand + ' middle PIP at ' + a)
              .toBeLessThan(THREE.MathUtils.degToRad(1.5));
            previousHinge.copy(middleHinge.quaternion);
          }
          const middleContact = measureIndexContact([...surface.samplePoints('middle'),
            ...nailPoints(frame.models[hand], 'middle', new THREE.Matrix4())], pieces);
          if (nail && a <= 30) {
            const nailContact = measureIndexContact(nailPoints(frame.models[hand], 'middle', new THREE.Matrix4()), pieces);
            expect(nailContact.contacts.map(c => c.stickerId), hand + ' nail at ' + a).toContain(hand === 'L' ? 'L3' : 'R5');
          } else if (nail && a >= 35) {
            expect(middleContact.contacts, hand + ' released at ' + a).toHaveLength(0);
          } else if (!nail) {
            expect(middleContact.contacts.map(c => c.stickerId), 'driving sticker at ' + a).toContain(dir > 0 ? 'B3' : 'B5');
          }
          expect(middleContact.penetration.depthU, 'middle through cube at ' + a).toBeLessThanOrEqual(.1);
        }
        const strokeAngle = a - 90 * (quarters - 1);
        if (!nail && strokeAngle >= 45) {
          const middle = frame.models[hand].fingers.middle;
          const bend = (middle.restBend?.[1] ?? 0) - middle.tip.rotation.y;
          expect(bend, `distal flexion at ${a}°`).toBeGreaterThan(THREE.MathUtils.degToRad(8));
          const obstacle = new FingerObstacle(surface.sample('middle'));
          for (const neighbor of ['index', 'ring'] as const)
            expect(obstacle.intersections(surface.sample(neighbor)), `middle/${neighbor} at ${a}°`).toBe(0);
        }
        if (quarters === 2 && a <= 90) {
          const points = [...surface.samplePoints('index'), ...nailPoints(frame.models[hand], 'index', new THREE.Matrix4())];
          const contact = measureIndexContact(points, pieces);
          expect(contact.contacts.map(c => c.stickerId), 'first stroke at ' + a).toContain(dir > 0 ? 'B0' : 'B2');
        }
        if (quarters === 2 && (a === 130 || a === 170 || a === 180)) {
          const nail = nailPoints(frame.models[hand], 'middle', new THREE.Matrix4());
          const { contacts } = measureIndexContact(nail, readDiagnosticPieces(cube));
          if (a === 180) expect(contacts).toHaveLength(0);
          else expect(contacts.map(c => c.stickerId)).toContain(dir > 0 ? 'L0' : 'R2');
        }
        if (a === 90 && quarters === 2) {
          expect(frame.active?.gesture).toMatchObject({ hand, finger: 'index', finger2: 'middle' });
          const contact = measureIndexContact(surface.samplePoints('middle'), readDiagnosticPieces(cube));
          expect(contact.contacts.map(c => c.stickerId)).toContain(dir > 0 ? 'L0' : 'R2');
        }
      }
      for (const g of groups) g.drop();
      for (let i = 0; i < 200; i++) {
        rig.tick(5, false, false);
        expect(palms()).toEqual(start);
        checkPinchClearance();
        if (quarters === 1) {
          const points = [...surface.samplePoints('middle'), ...nailPoints(frame.models[hand], 'middle', new THREE.Matrix4())];
          expect(measureIndexContact(points, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThanOrEqual(.1);
        }
        if (!rig.isReachRetreating) break;
        if (quarters === 2) {
          const pieces = readDiagnosticPieces(cube);
          for (const name of ['index', 'middle'] as const) {
            const points = [...surface.samplePoints(name), ...nailPoints(frame.models[hand], name, new THREE.Matrix4())];
            expect(measureIndexContact(points, pieces).penetration.depthU).toBeLessThanOrEqual(.1);
          }
        }
      }
      expect(palms()).toEqual(start);
    } finally { rig.dispose(); cube.dispose(); }
  });

  const frontStrokes = [
    { dir: 1, side: 'L', surface: 'nail' }, { dir: -1, side: 'R', surface: 'nail' },
    { dir: -1, side: 'L', surface: 'pad' }, { dir: 1, side: 'R', surface: 'pad' },
  ] as const;
  it.each((['home', 'up', 'down'] as const).flatMap(grip => frontStrokes.map(stroke => ({ ...stroke, grip }))))('drags the front wide turn from the $grip grip with the $side middle $surface with the thumb anchored through release', async ({ dir, side, surface, grip }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      // Scramble the bottom corners so their physical IDs differ from the D6/D8 slots.
      if (grip === 'down') cube.twister.twist(new TwistAction('D2'), true, false);
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const sticker = side === 'L' ? 'L1' : 'R1';
      const other = side === 'L' ? 'R' : 'L';
      const supportGrip = grip === 'down' ? 'down' : 'home';
      rig.setGrips(gripQuat(side === 'R' ? grip : supportGrip), gripQuat(side === 'L' ? grip : supportGrip));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      rig.tick(0, false, false);
      const model = frame.models[side], sampler = new FingerSurfaceSampler(model);
      const entryGrips = rig.gripNames();
      const prepare = () => rig.prepareTwist('z', [1, 2], dir, 1, false, undefined, false, { finger: 'middle', contact: surface === 'nail' ? 'nail' : undefined });
      if (grip !== 'down') {
        expect(prepare()).toBe(true);
        expect(rig.isRegripping).toBe(true);
        for (let i = 0; i < 180 && rig.isRegripping; i++) {
          rig.tick(8, false, false);
          expect(frame.marked).toBeUndefined();
          expect(z[1].angle).toBe(0);
          expect(z[2].angle).toBe(0);
        }
        expect(rig.isRegripping).toBe(false);
      }
      expect(rig.gripNames()).toEqual({ ...entryGrips, [side]: 'down' });
      const ring = model.fingers.ring, thumb = model.fingers.thumb.tip;
      const position = (node: THREE.Object3D) => node.getWorldPosition(new THREE.Vector3());
      const anchors = [frame.models.L.group, frame.models.R.group, ring.root, ring.mid, ring.tip];
      const start = anchors.map(node => {
        node.updateWorldMatrix(true, false);
        return node.matrixWorld.clone();
      });
      const initialThumb = position(thumb);
      const thumbs = [{ sampler, slot: side === 'L' ? 'D6' : 'D8' }];
      if (supportGrip === 'down')
        thumbs.push({ sampler: new FingerSurfaceSampler(frame.models[other]), slot: other === 'L' ? 'D6' : 'D8' });
      const checkThumbContacts = () => {
        const pieces = readDiagnosticPieces(cube);
        for (const { sampler, slot } of thumbs) {
          const thumb = measureIndexContact(sampler.samplePoints('thumb'), pieces);
          const contact = thumb.contacts.find(c => c.currentSlot === slot);
          const stickerId = grip === 'down' ? (slot === 'D6' ? 'D2' : 'D0') : slot;
          expect(contact?.stickerId).toBe(stickerId);
          expect(contact!.gapU).toBeLessThan(1.6);
          expect(contact!.edgeMarginU).toBeGreaterThan(3);
          expect(thumb.penetration.depthU).toBeLessThanOrEqual(.1);
        }
      };
      const checkGrip = () => {
        anchors.forEach((node, i) => {
          node.updateWorldMatrix(true, false);
          expect(Math.max(...node.matrixWorld.elements.map((v, j) => Math.abs(v - start[i].elements[j])))).toBeLessThan(1e-5);
        });
        expect(position(thumb).y - initialThumb.y).toBeLessThan(.5);
      };
      const checkNeighbors = () => {
        const middle = new FingerObstacle(sampler.sample('middle'));
        for (const neighbor of ['thumb', 'ring', 'index'] as const) expect(middle.intersections(sampler.sample(neighbor))).toBe(0);
      };
      for (let i = 0; i < 180 && prepare(); i++) {
        rig.tick(8, false, false);
        checkGrip();
        checkNeighbors();
      }
      expect(prepare()).toBe(false);
      expect(frame.marked?.profile).toBe(`middle-${surface}-front-wide`);
      expect(initialThumb.z - position(thumb).z).toBeGreaterThan(4);
      checkThumbContacts();
      const orientation = () => model.fingers.middle.tip.getWorldQuaternion(new THREE.Quaternion()).normalize();
      const entryFacing = orientation();
      const middle = model.fingers.middle;
      const seatedHinge = middle.tip.quaternion.clone();
      const lastRoot = middle.root.quaternion.clone(), lastPip = middle.mid.quaternion.clone();
      const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh) as THREE.SkinnedMesh;
      // Same palmar PIP face on the two MANO assets. Its area collapsed at nail release.
      const crease = side === 'L' ? [508, 509, 510] : [511, 512, 509];
      const face = new THREE.Triangle();
      const corners = [face.a, face.b, face.c];
      crease.forEach((v, i) => corners[i].fromArray(model.bindSurface!, v * 3));
      const bindArea = face.getArea();
      const fingertip = () => middle.tip.localToWorld(middle.tipOffset!.clone());
      let highestTip = fingertip().y;
      // Track the same three crowns along the skinned MANO fingertip, from base to tip.
      const padVertices = [599, 615, side === 'L' ? 565 : 567];
      const toCube = rig.matrixWorld.clone().invert();
      const padDirection = () => {
        const normal = new THREE.Vector3();
        for (const vertex of padVertices) normal.add(sampler.vertexNormal('middle', vertex, toCube)!);
        return normal.normalize();
      };
      const seatedPad = padDirection();
      const down = new THREE.Vector3(0, -1, 0);
      let facing = entryFacing;
      const groups = [cube.table.groups.z[1], cube.table.groups.z[2]];
      for (const group of groups) group.drag();
      for (let angle = 1; angle <= 90; angle++) {
        for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(angle);
        rig.tick(0, false, false);
        checkGrip();
        checkThumbContacts();
        if (surface === 'nail') {
          const pieces = readDiagnosticPieces(cube);
          const pad = measureIndexContact(sampler.samplePoints('middle'), pieces);
          const nail = measureIndexContact(nailPoints(model, 'middle', new THREE.Matrix4(), true), pieces);
          expect(frame.marked?.contact).toBe(angle < 36 ? 'pad' : 'nail');
          expect(frame.marked?.releaseDegrees).toBe(38);
          if (angle >= 33 && angle <= 42) {
            expect(lastRoot.angleTo(middle.root.quaternion)).toBeLessThan(THREE.MathUtils.degToRad(6));
            expect(lastPip.angleTo(middle.mid.quaternion)).toBeLessThan(THREE.MathUtils.degToRad(5));
          }
          lastRoot.copy(middle.root.quaternion);
          lastPip.copy(middle.mid.quaternion);
          if (angle === 38) {
            crease.forEach((v, i) => mesh.getVertexPosition(v, corners[i]));
            expect(face.getArea() / bindArea, 'palmar PIP skin at release').toBeGreaterThan(.45);
          }
          const padFacing = padDirection();
          expect(padFacing.angleTo(down), `pad facing D at ${angle}°`).toBeLessThan(THREE.MathUtils.degToRad(25));
          expect(padFacing.angleTo(seatedPad), `pad swing at ${angle}°`).toBeLessThan(THREE.MathUtils.degToRad(8));
          const current = orientation();
          expect(middle.tip.quaternion.angleTo(seatedHinge), `DIP at ${angle}°`).toBeLessThan(1e-5);
          if (angle <= 38) {
            const height = fingertip().y;
            highestTip = Math.max(highestTip, height);
            expect(highestTip - height, `fingertip bob at ${angle}°`).toBeLessThan(.25);
            const relative = entryFacing.clone().invert().multiply(current);
            const twist = segmentAxialRotation(relative, model.fingers.middle.tipOffset!);
            expect(Math.abs(twist ?? Infinity), `distal roll at ${angle}°`).toBeLessThan(THREE.MathUtils.degToRad(2));
            expect(current.angleTo(facing)).toBeLessThan(THREE.MathUtils.degToRad(1.2));
          }
          facing = current;
          expect(Math.max(pad.penetration.depthU, nail.penetration.depthU), `middle at ${angle}°`).toBeLessThanOrEqual(.1);
          if (angle <= 38) {
            const loaded = angle < 36 ? pad : nail;
            expect(loaded.contacts.map(c => c.stickerId), `loaded sticker at ${angle}°`).toContain(sticker);
          } else if (angle >= 44) {
            expect([...nail.contacts, ...pad.contacts], `released at ${angle}°`).toHaveLength(0);
          }
        } else {
          if (angle === 60) facing = orientation();
          if (angle >= 60) expect(orientation().angleTo(facing)).toBeLessThan(THREE.MathUtils.degToRad(.5));
        }
        checkNeighbors();
      }
      for (const group of groups) group.drop();
      for (let elapsed = 0; elapsed < 800;) {
        // Sample the passage around the committed corner densely enough to catch a short nail scrape.
        const dt = surface === 'pad' && elapsed >= 125 && elapsed <= 210 ? 1 : 8;
        rig.tick(dt, false, false);
        elapsed += dt;
        if (rig.isRegripping) break;
        checkGrip();
        const shell = nailPoints(model, 'middle', new THREE.Matrix4(), true);
        expect(measureIndexContact(shell, readDiagnosticPieces(cube)).penetration.depthU).toBeLessThanOrEqual(.1);
        checkNeighbors();
      }
      expect(frame.marked).toBeUndefined();
      expect(rig.isRegripping).toBe(grip !== 'down');
      for (let i = 0; i < 180 && rig.isRegripping; i++) rig.tick(8, false, false);
      expect(rig.isRegripping).toBe(false);
      expect(rig.gripNames()).toEqual(entryGrips);
    } finally { rig.dispose(); cube.dispose(); }
  });

  const upperToColumn = (['R', 'L'] as const).flatMap(driver => {
    const opposite = driver === 'R' ? 'L' : 'R';
    const face = driver === 'R' ? 'r' : 'l';
    const cases = [
      { flick: opposite, grip: 'up', wide: face + (driver === 'R' ? "'" : ''), speeds: [24, 60, 120] },
      { flick: opposite, grip: 'up', wide: face + (driver === 'R' ? '' : "'"), speeds: [60] },
      { flick: opposite, grip: 'down', wide: face, speeds: [60] },
      { flick: opposite, grip: 'home', wide: face + '2', speeds: [60] },
      { flick: driver, grip: 'home', wide: face, speeds: [60] },
      { flick: opposite, grip: 'up', wide: face + (driver === 'R' ? "'" : ''), relay: true, speeds: [24, 60, 120] },
      { flick: opposite, grip: 'home', wide: face + '2', relay: true, speeds: [60] },
      { flick: opposite, grip: 'down', wide: face, relay: true, speeds: [60] },
    ] as const;
    return cases.flatMap(test => test.speeds.map(duration => ({
      ...test, driver, duration, relay: 'relay' in test, upper: 'U' + ('relay' in test ? '2' : '') + (test.flick === 'L' ? "'" : ''),
    })));
  });
  it.each(upperToColumn)('prepares the column grip during $upper before $wide ($grip) in $duration frames',
    async ({ upper, wide, driver, flick, duration, grip, relay }) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(driver === 'R' ? grip : 'home'), gripQuat(driver === 'L' ? grip : 'home'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        rig.tick(0);
        const hands = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
        const turn = new TwistAction(upper), next = new TwistAction(wide);
        const dir = cube.table.convert(turn)[0].twist > 0 ? 1 : -1;
        const rotation = cube.table.convert(next), layers = rotation.map(r => r.group.layer);
        const nextDir = rotation[0].twist > 0 ? 1 : -1;
        const quarters = relay ? 2 : 1;
        for (let i = 0; i < 100 && rig.prepareTwist('y', [2], dir, quarters); i++) rig.tick(16);
        rig.stageFollowing({ axis: 'y', layers: [2], dir, quarters }, { axis: 'x', layers, dir: nextDir, quarters: Math.abs(rotation[0].twist) });
        const wrist = frame.models[driver].group.position, start = wrist.x;
        const corner = flick === 'L' ? 'B2' : 'B0';
        let travel = 0;
        let firstSticker: string | undefined, secondSticker: string | undefined;
        expect(cube.twister.twist(turn, false, false, duration)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(16);
          const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active?.angle ?? quarters * Math.PI / 2));
          const distance = Math.abs(wrist.x - start);
          if (degrees <= (relay ? 90 : driver === flick ? 70 : 45)) expect(distance).toBeCloseTo(0, 6);
          else if (degrees < quarters * 90) expect(distance).toBeGreaterThan(travel);
          travel = distance;
          const pieces = readDiagnosticPieces(cube);
          for (const hand of ['L', 'R'] as const) for (const finger of FINGER_NAMES) {
            const pad = measureIndexContact(hands[hand].samplePoints(finger), pieces);
            const nail = measureIndexContact(nailPoints(frame.models[hand], finger, new THREE.Matrix4(), true), pieces);
            expect(Math.max(pad.penetration.depthU, nail.penetration.depthU), hand + finger + ' at ' + degrees).toBeLessThanOrEqual(.1);
            if (relay && hand === flick && finger === 'index' && degrees < 40) {
              firstSticker ??= pad.contacts[0]?.stickerId;
              expect(firstSticker).toBeDefined();
              expect(pad.contacts.map(c => c.stickerId)).toContain(firstSticker);
            }
            if (relay && hand === flick && finger === 'middle' && degrees > 95 && degrees < 135) {
              secondSticker ??= pad.contacts[0]?.stickerId;
              expect(secondSticker).toBeDefined();
              expect(pad.contacts.map(c => c.stickerId)).toContain(secondSticker);
            }
            if (!relay && hand === flick && finger === 'index' && degrees <= 70) {
              const loaded = degrees < 45 ? pad : nail;
              expect(loaded.contacts.map(c => c.stickerId), hand + finger + degrees).toContain(corner);
            }
            if (hand !== driver && (finger === 'ring' || finger === 'thumb')) {
              const fixed = finger === 'ring' ? (hand === 'L' ? 'B8' : 'B6') : (hand === 'L' ? 'F3' : 'F5');
              expect(pad.contacts.map(c => c.currentSlot), hand + finger + degrees).toContain(fixed);
            }
          }
        }
        if (relay) expect(secondSticker).toBeDefined();
        expect(travel).toBeGreaterThan(60);
        expect(frame.wideSupport?.progress).toBe(1);
        const thumb = measureIndexContact(hands[driver].samplePoints('thumb'), readDiagnosticPieces(cube));
        const face = grip === 'up' ? 'U' : grip === 'down' ? 'D' : 'F';
        expect(thumb.contacts.map(c => c.currentSlot)).toEqual(expect.arrayContaining([face + '4', face + (driver === 'R' ? '5' : '3')]));
        const loaded = thumb.contacts.filter(c => c.currentSlot === face + '4' || c.currentSlot === face + (driver === 'R' ? '5' : '3')).map(c => c.stickerId);
        // A paused boundary and the first wide frames must retain the earned grip.
        rig.tick(16);
        expect(frame.wideSupport?.progress).toBe(1);
        if (relay) {
          for (let wait = 0; rig.prepareTwist('x', layers, nextDir, Math.abs(rotation[0].twist)); wait++) {
            expect(wait).toBeLessThan(40);
            rig.tick(16);
            expect(frame.wideSupport?.progress).toBe(1);
          }
        } else expect(rig.prepareTwist('x', layers, nextDir, Math.abs(rotation[0].twist))).toBe(false);
        expect(cube.twister.twist(next, false, false, duration)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(16);
          if (!frame.active) continue;
          expect(frame.wideSupport?.progress).toBe(1);
          const pieces = readDiagnosticPieces(cube);
          const pad = measureIndexContact(hands[driver].samplePoints('thumb'), pieces);
          expect(pad.contacts.map(c => c.stickerId)).toEqual(expect.arrayContaining(loaded));
          const fixed = driver === 'R' ? 'L' : 'R';
          for (const digit of ['thumb', 'ring'] as const) {
            const slot = digit === 'thumb' ? (fixed === 'L' ? 'F3' : 'F5') : (fixed === 'L' ? 'B8' : 'B6');
            const brace = measureIndexContact(hands[fixed].samplePoints(digit), pieces);
            expect(brace.penetration.depthU, fixed + digit).toBeLessThanOrEqual(.1);
            expect(brace.contacts.map(c => c.currentSlot), fixed + digit).toContain(slot);
          }
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each([['U', 'f'], ["U'", "f'"], ['U', "f'"], ["U'", 'f']])(
    'seats the back support during %s before %s', async (upper, wide) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        rig.tick(0);
        const index = upper === 'U' ? 'R' : 'L', support = wide === 'f' ? 'L' : 'R';
        const corner = index === 'R' ? 'B0' : 'B2', brace = support === 'L' ? 'B8' : 'B6';
        const hands = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
        const turn = new TwistAction(upper), next = new TwistAction(wide);
        const dir = cube.table.convert(turn)[0].twist > 0 ? 1 : -1;
        const nextDir = cube.table.convert(next)[0].twist > 0 ? 1 : -1;
        for (let i = 0; i < 100 && rig.prepareTwist('y', [2], dir); i++) rig.tick(16);
        rig.stageFollowing({ axis: 'y', layers: [2], dir, quarters: 1 }, { axis: 'z', layers: [1, 2], dir: nextDir, quarters: 1 });
        expect(cube.twister.twist(turn, false, false, 60)).toBe(true);
        let advanced = false;
        while (cube.busy) {
          tweener.update(1);
          rig.tick(16);
          const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active?.angle ?? Math.PI / 2));
          if (degrees < 90 && (frame.wideSupport?.progress ?? 0) > 0) advanced = true;
          const pieces = readDiagnosticPieces(cube);
          for (const side of ['L', 'R'] as const) for (const finger of FINGER_NAMES) {
            const pad = measureIndexContact(hands[side].samplePoints(finger), pieces);
            const nail = measureIndexContact(nailPoints(frame.models[side], finger, new THREE.Matrix4(), true), pieces);
            expect(Math.max(pad.penetration.depthU, nail.penetration.depthU), side + finger + degrees).toBeLessThanOrEqual(.1);
            if (side === index && finger === 'index' && degrees <= 70)
              expect((degrees < 45 ? pad : nail).contacts.map(c => c.stickerId)).toContain(corner);
            if (side === support && finger === 'ring') expect(pad.contacts.map(c => c.currentSlot)).toContain(brace);
          }
        }
        expect(advanced).toBe(true);
        expect(frame.wideSupport?.progress).toBe(1);
        for (let i = 0; i < 90 && rig.prepareTwist('z', [1, 2], nextDir); i++) rig.tick(16);
        expect(rig.prepareTwist('z', [1, 2], nextDir)).toBe(false);
        const driver = support === 'L' ? 'R' : 'L';
        const contact = measureIndexContact(hands[driver].samplePoints('index'), readDiagnosticPieces(cube));
        expect(contact.contacts.map(c => c.currentSlot)).toContain(driver === 'R' ? 'U8' : 'U6');
      } finally { rig.dispose(); cube.dispose(); }
    });

  it('seats the receiving index before the opening U′ → f of OLL 3 variant 2', async () => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      await cube.twister.setupAsync("F U R U' R' F' U f U R U' R' f' U");
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const neutral = new THREE.Quaternion();
      rig.setGrips(neutral, neutral, undefined, false, "U'");
      for (let i = 0; i < 22; i++) rig.tick(1000 / 60);
      const upper = new TwistAction("U'"), front = new TwistAction('f');
      const dir = cube.table.convert(upper)[0].twist > 0 ? 1 : -1;
      const frontDir = cube.table.convert(front)[0].twist > 0 ? 1 : -1;
      expect(rig.prepareTwist('y', [2], dir)).toBe(false);
      rig.stageFollowing({ axis: 'y', layers: [2], dir, quarters: 1 }, { axis: 'z', layers: [1, 2], dir: frontDir, quarters: 1 });
      expect(cube.twister.twist(upper, false, false, 24)).toBe(true);
      while (cube.busy) { tweener.update(1); rig.tick(1000 / 60); }
      let waits = 0;
      while (waits < 24 && rig.prepareTwist('z', [1, 2], frontDir)) { rig.tick(1000 / 60); waits++; }
      expect(waits).toBeLessThan(24);
      const pad = new FingerSurfaceSampler(frame.models.R).samplePoints('index');
      expect(measureIndexContact(pad, readDiagnosticPieces(cube)).contacts.map(c => c.currentSlot)).toContain('U8');
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    { upper: 'U2', marked: false },
    { upper: 'U', marked: true },
  ])('keeps the native preparation for $upper before a column turn (marked: $marked)', async ({ upper, marked }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      rig.tick(0);
      const turn = new TwistAction(upper), quarters = upper === 'U2' ? 2 : 1;
      for (let i = 0; i < 100 && rig.prepareTwist('y', [2], 1, quarters); i++) rig.tick(16);
      rig.stageFollowing({ axis: 'y', layers: [2], dir: 1, quarters }, {
        axis: 'x', layers: [1, 2], dir: 1, quarters: 1, annotation: marked ? { contact: 'nail' } : undefined,
      });
      expect(cube.twister.twist(turn, false, false, 24)).toBe(true);
      while (cube.busy) {
        tweener.update(1);
        rig.tick(16);
        expect(frame.wideSupport).toBeUndefined();
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([
    ['R', 'r', "U2'", "r'", false], ['L', "l'", 'U2', 'l', false],
    ['R', 'r', "U'", "r'", true], ['L', "l'", 'U', 'l', true],
    ['R', 'r', "U2'", "r'", true], ['L', "l'", 'U2', 'l', true],
    ['R', 'R', "U'", "r'", true], ['L', "L'", 'U', 'l', true],
  ] as const)('uses the %s column grip for %s %s %s (marked: %s)', async (side, first, upper, last, marked) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      let fingers: FingerSurfaceSampler | undefined;
      const alreadyWide = first === first.toLowerCase();
      rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
      const checkMarkedFrame = () => {
        const f = frame;
        if (f.marked?.profile !== 'middle-pad-upper') return;
        fingers ??= new FingerSurfaceSampler(f.models[f.marked.hand]);
        const middle = new FingerObstacle(fingers.sampleWithNail('middle'));
        const phase = f.marked.preparing ? 'prepare' : f.marked.returning ? 'return' : f.active?.angle;
        expect(middle.intersections(fingers.sampleWithNail('index')), 'index/middle at ' + phase).toBe(0);
        if (alreadyWide) {
          const pieces = readDiagnosticPieces(cube);
          for (const finger of ['thumb', 'ring'] as const) {
            const pad = measureIndexContact(fingers.samplePoints(finger), pieces);
            expect(pad.contacts.map(c => c.currentFace), finger + ' support at ' + phase).toContain(finger === 'thumb' ? 'F' : 'B');
          }
        }
      };
      const steps = [first, upper, last].map((token, i) => {
        const action = new TwistAction(token), turns = cube.table.convert(action);
        return { action, axis: turns[0].group.axis as 'x' | 'y', layers: turns.map(t => t.group.layer),
          dir: Math.sign(turns[0].twist) as 1 | -1, quarters: action.times, annotation: marked && i === 1 ? { finger: 'middle' as const } : undefined, wideColumnHold: alreadyWide && i === 1 ? side : undefined };
      });
      const checkReturn = marked && steps[1].quarters === 1;
      const returningTips = { index: [] as THREE.Vector3[], middle: [] as THREE.Vector3[] };
      let palmX = 0;
      for (const [i, step] of steps.entries()) {
        const ready = () => !rig.prepareTwist(step.axis, step.layers, step.dir, step.quarters,
          false, undefined, false, step.annotation, undefined, false, undefined, step.wideColumnHold);
        if (alreadyWide && i === 2 && checkReturn) expect(ready(), 'wrist ready on the first poll').toBe(true);
        for (let k = 0; k < 180 && !ready(); k++) {
          rig.tick(16);
          checkMarkedFrame();
          if (alreadyWide && i > 0) expect(frame.wideSupport?.progress).toBe(1);
        }
        expect(ready()).toBe(true);
        if (alreadyWide && i === 0) palmX = frame.hands[side].position[0];
        if (step.annotation && step.quarters === 1) {
          expect(frame.marked).toMatchObject({ hand: side === 'R' ? 'L' : 'R', finger: 'middle', contact: 'pad' });
          const contact = measureIndexContact(fingers!.samplePoints('middle'), readDiagnosticPieces(cube));
          expect(contact.contacts.map(c => c.currentSlot)).toContain(side === 'R' ? 'B2' : 'B0');
        }
        rig.stageFollowing(step, steps[i + 1]);
        expect(cube.twister.twist(step.action, false, false, 24)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(16);
          checkMarkedFrame();
          if (checkReturn && i === 2 && cube.busy) {
            const model = frame.models[side === 'R' ? 'L' : 'R'];
            const pieces = readDiagnosticPieces(cube);
            for (const name of ['index', 'middle'] as const) {
              const finger = model.fingers[name];
              returningTips[name].push(model.group.worldToLocal(finger.tip.localToWorld(finger.tipOffset!.clone())));
            }
            for (const name of ['thumb', 'ring'] as const) {
              if (alreadyWide) {
                const pad = measureIndexContact(fingers!.samplePoints(name), pieces);
                expect(pad.contacts.map(c => c.currentFace)).toContain(name === 'thumb' ? 'F' : 'B');
              } else {
                const faces = supportFaces(model, name, rig.matrixWorld.clone().invert(), step, 3, frame.active!.angle, false, 3);
                expect(faces & (name === 'thumb' ? 32 : 16)).toBeTruthy();
              }
            }
            const middle = new FingerObstacle(fingers!.sampleWithNail('middle'));
            expect(middle.intersections(fingers!.sampleWithNail('index'))).toBe(0);
          }
          if (alreadyWide && i === 1) expect(frame.hands[side].position[0]).toBeCloseTo(palmX, 3);
          if ((alreadyWide || i === 2) && (i < 2 || cube.busy)) expect(frame.wideSupport?.progress).toBe(1);
        }
      }
      if (checkReturn) for (const tips of Object.values(returningTips)) {
        expect(tips.length).toBeGreaterThan(2);
        expect(tips[0].distanceTo(tips[tips.length - 1])).toBeGreaterThan(10);
      }
    } finally { rig.dispose(); cube.dispose(); }
  });

  const upperColumnReturns = (['L', 'R'] as const).flatMap(side => {
    const opposite = side === 'R' ? 'L' : 'R';
    const face = side === 'R' ? 'r' : 'l';
    const cases = [
      { flick: side, start: 'down', reverse: side === 'L', speeds: [24, 60, 120] },
      { flick: side, start: 'up', reverse: side === 'R', speeds: [60] },
      { flick: opposite, start: 'down', reverse: side === 'L', speeds: [120] },
      { flick: opposite, start: 'home', reverse: false, speeds: [60] },
      { flick: opposite, start: 'home', reverse: true, speeds: [60] },
    ] as const;
    return cases.flatMap(test => test.speeds.map(duration => ({
      ...test, side, duration, wide: face + (test.reverse ? "'" : ''), upper: test.flick === 'R' ? 'U' : "U'",
    })));
  });
  it.each(upperColumnReturns)('returns to one column during $wide → $upper ($start) in $duration frames',
    async ({ side, flick: flickHand, wide, upper, start: startGrip, duration }) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(side === 'R' ? startGrip : 'home'), gripQuat(side === 'L' ? startGrip : 'home'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        rig.tick(0);
        const support = side === 'R' ? 'L' : 'R';
        const hands = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
        const turn = new TwistAction(wide), flick = new TwistAction(upper);
        const rotation = cube.table.convert(turn), layers = rotation.map(r => r.group.layer);
        const dir = rotation[0].twist > 0 ? 1 : -1;
        const nextDir = cube.table.convert(flick)[0].twist > 0 ? 1 : -1;
        for (let i = 0; i < 100 && rig.prepareTwist('x', layers, dir); i++) rig.tick(16);
        rig.stageFollowing({ axis: 'x', layers, dir, quarters: 1 }, { axis: 'y', layers: [2], dir: nextDir, quarters: 1 });
        expect(cube.twister.twist(turn, false, false, 60)).toBe(true);
        while (cube.busy) { tweener.update(1); rig.tick(16); }
        // The next playback tick can already drive the top layer from the two-column pinch.
        expect(rig.prepareTwist('y', [2], nextDir)).toBe(false);
        expect(frame.wideSupport?.progress).toBe(1);
        const corner = flickHand === 'R' ? 'B0' : 'B2';
        const fixedThumb = side === 'R' ? 'F3' : 'F5', fixedRing = side === 'R' ? 'B8' : 'B6';
        const entry = measureIndexContact(hands[flickHand].samplePoints('index'), readDiagnosticPieces(cube))
          .contacts.find(c => c.currentSlot === corner);
        expect(entry).toBeDefined();
        const wrist = frame.models[side].group.position;
        const startX = wrist.x;
        let previousTravel = 0;
        expect(cube.twister.twist(flick, false, false, duration)).toBe(true);
        while (cube.busy) {
          tweener.update(1);
          rig.tick(16);
          const degrees = THREE.MathUtils.radToDeg(Math.abs(frame.active?.angle ?? Math.PI / 2));
          const travel = Math.abs(wrist.x - startX);
          if (degrees < 25) {
            expect(travel).toBeGreaterThan(previousTravel);
            expect(frame.wideSupport?.progress).toBeGreaterThan(0);
          } else {
            expect(frame.wideSupport).toBeUndefined();
            expect(travel).toBeGreaterThan(60);
          }
          previousTravel = travel;
          const pieces = readDiagnosticPieces(cube);
          for (const hand of [side, support] as const) for (const finger of FINGER_NAMES) {
            const pad = measureIndexContact(hands[hand].samplePoints(finger), pieces);
            const nail = measureIndexContact(nailPoints(frame.models[hand], finger, new THREE.Matrix4()), pieces);
            expect(Math.max(pad.penetration.depthU, nail.penetration.depthU), hand + finger + ' at ' + degrees).toBeLessThanOrEqual(.1);
            if (degrees <= 45 && hand === flickHand && finger === 'index') {
              expect(pad.contacts.map(c => c.stickerId)).toContain(entry!.stickerId);
            } else if (hand === support && (finger === 'thumb' || finger === 'ring')) {
              expect(pad.contacts.map(c => c.currentSlot), hand + finger + degrees).toContain(finger === 'thumb' ? fixedThumb : fixedRing);
            }
          }
        }
      } finally { rig.dispose(); cube.dispose(); }
    });

  const columnHandoffs = (['home', 'up', 'down', 'half', 'halfDown'] as const).flatMap(grip => [
    { front: "F'", wide: 'r', driver: 'R', support: 'L', grip } as const,
    { front: 'F', wide: "l'", driver: 'L', support: 'R', grip } as const,
  ]);
  it.each(columnHandoffs)('prepares the palm for $front → $wide during index withdrawal, $grip',
    async ({ front, wide, driver, support, grip }) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(driver === 'R' ? grip : 'home'), gripQuat(driver === 'L' ? grip : 'home'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { if (f.event === 'frame') frame = f; });
        rig.tick(0);
        const turn = new TwistAction(front), rotations = cube.table.convert(new TwistAction(wide));
        const dir = cube.table.convert(turn)[0].twist > 0 ? 1 : -1;
        const layers = rotations.map(r => r.group.layer), nextDir = rotations[0].twist > 0 ? 1 : -1;
        for (let i = 0; i < 90 && rig.prepareTwist('z', [2], dir); i++) rig.tick(16);
        rig.stageFollowing({ axis: 'z', layers: [2], dir, quarters: 1 },
          { axis: 'x', layers, dir: nextDir, quarters: 1, step: 3 });
        expect(cube.twister.twist(turn, false, false, 32)).toBe(true);
        while (cube.busy) { tweener.update(1); rig.tick(16); }
        const palm = frame.models[driver].group.position;
        const start = palm.x;
        const skin = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
        const pieces = readDiagnosticPieces(cube);
        let overlap = false, progressed = 0;
        const prepare = () => rig.prepareTwist('x', layers, nextDir);
        for (let i = 0; i < 90 && prepare(); i++) {
          rig.tick(16);
          const progress = frame.wideSupport?.progress ?? 0;
          expect(progress).toBeGreaterThanOrEqual(progressed);
          progressed = progress;
          overlap ||= frame.hands[support].phase === 'returning' && Math.abs(palm.x - start) > 1;
          for (const side of [driver, support]) for (const finger of FINGER_NAMES) {
            const contact = measureIndexContact(skin[side].samplePoints(finger), pieces);
            const nail = measureIndexContact(nailPoints(frame.models[side], finger, new THREE.Matrix4()), pieces);
            expect(Math.max(contact.penetration.depthU, nail.penetration.depthU), front + ' ' + i + ' ' + side + finger).toBeLessThanOrEqual(.1);
            if (side === support && (finger === 'ring' || finger === 'thumb' && Math.abs(palm.x - start) > .01)) {
              expect(contact.contacts.some(c => pieces.find(p => p.initial === c.pieceInitial)!.matrix.elements[12]
                * (driver === 'R' ? -1 : 1) > 32)).toBe(true);
            }
          }
        }
        expect(overlap).toBe(true);
        expect(prepare()).toBe(false);
        expect(progressed).toBe(1);
        const thumb = measureIndexContact(skin[driver].samplePoints('thumb'), pieces);
        const face = grip === 'home' ? 'F' : grip === 'up' ? 'U' : grip === 'down' ? 'D' : 'B';
        const outer = (face === 'B') === (driver === 'R') ? 3 : 5;
        expect(thumb.contacts.map(c => c.currentSlot)).toEqual(expect.arrayContaining([face + '4', face + outer]));
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each((['L', 'R'] as const).flatMap(side => (['up', 'down', 'half', 'halfDown'] as const).flatMap(from =>
    ([1, -1] as const).map(dir => ({ side, from, dir })))))(
    'lands the $side wrist from $from directly on the upper-wide support, direction $dir', async ({ side, from, dir }) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } } });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(side === 'R' ? from : 'home'), gripQuat(side === 'L' ? from : 'home'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(f => { frame = f; });
        rig.tick(0, false, false);
        const support = frame.models[side], surface = new FingerSurfaceSampler(support);
        const pieces = readDiagnosticPieces(cube);
        rig.regrip('home', side);
        rig.prepareRegripLanding('y', [1, 2], dir, 1);
        let overlapping = 0;
        for (let i = 0; i < 150 && rig.isRegripping; i++) {
          rig.tick(5, false, false);
          const progress = frame.wideSupport?.progress ?? 0;
          if (rig.isRegripping && progress > 0 && progress < 1) overlapping++;
          for (const name of FINGER_NAMES) {
            const points = surface.samplePoints(name).concat(nailPoints(support, name, new THREE.Matrix4()));
            expect(measureIndexContact(points, pieces).penetration.depthU, name + ' at ' + i).toBeLessThanOrEqual(.1);
          }
        }
        expect(overlapping).toBeGreaterThan(1);
        expect(rig.isRegripping).toBe(false);
        expect(frame.wideSupport?.progress).toBe(1);
        for (const name of ['thumb', 'middle', 'ring'] as const) {
          const hits = measureIndexContact(surface.samplePoints(name), pieces).contacts;
          expect(hits.some(hit => pieces.find(p => p.initial === hit.pieceInitial)!.matrix.elements[13] < -32), name).toBe(true);
        }
        expect(rig.prepareTwist('y', [1, 2], dir, 1)).toBe(false);
      } finally { rig.dispose(); cube.dispose(); }
    });

  const upperHolds = [
    { wide: false, grip: 'up' }, { wide: false, grip: 'down' },
    { wide: false, grip: 'up', quarters: 2 }, { wide: false, grip: 'down', quarters: 2 },
    { wide: true, grip: 'down' }, { wide: true, grip: 'down', bothDown: true },
    { wide: true, grip: 'down', mark: 'middle' }, { wide: true, grip: 'down', mark: 'nail' },
  ] as const;
  it.each(upperHolds.flatMap(c => ([1, -1] as const).map(dir => ({ ...c, dir }))))(
    'holds the incoming $grip hand for upper turn $dir (wide=$wide, case %#)', async spec => {
      const { wide, grip, dir } = spec;
      const quarters = 'quarters' in spec ? spec.quarters : 1;
      const nail = 'mark' in spec && spec.mark === 'nail';
      const driver = (dir > 0) !== nail ? 'R' : 'L';
      const support = driver === 'L' ? 'R' : 'L';
      const workingGrip = 'bothDown' in spec ? 'down' : 'home';
      const rig = new HandsRig(), cube = new Cube(3);
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.setGrips(gripQuat(driver === 'R' ? workingGrip : grip), gripQuat(driver === 'L' ? workingGrip : grip));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        rig.tick(0, false, false);
        const model = frame.models[support];
        const mesh = model.meshes.find(m => (m as THREE.SkinnedMesh).isSkinnedMesh)! as THREE.SkinnedMesh;
        model.group.updateMatrixWorld(true);
        const point = new THREE.Vector3();
        const vertex = (i: number) => mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
        const entry = Array.from({ length: mesh.geometry.getAttribute('position').count }, (_, i) => vertex(i).clone());
        const slabs = new TurningSlabs();
        const nails = FINGER_NAMES.flatMap(finger => nailPoints(model, finger, new THREE.Matrix4()).map(v => v.point));
        const check = (phase: string) => {
          model.group.updateMatrixWorld(true);
          let drift = 0;
          for (let i = 0; i < entry.length; i++) drift = Math.max(drift, vertex(i).distanceTo(entry[i]));
          expect(drift, phase + ' whole hand including knuckle skin').toBeLessThan(1e-5);
        };
        const layers = wide ? [1, 2] : [2];
        const annotation = 'mark' in spec ? { finger: 'middle' as const, contact: nail ? 'nail' as const : undefined } : undefined;
        const prepare = () => rig.prepareTwist('y', layers, dir, quarters, false, undefined, false, annotation);
        for (let i = 0; i < 250 && prepare(); i++) { rig.tick(8, false, false); check('prepare ' + i); }
        expect(prepare()).toBe(false);
        const groups = layers.map(layer => y[layer]);
        for (const group of groups) group.drag();
        for (let degrees = 1; degrees <= 90 * quarters; degrees++) {
          for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(degrees);
          rig.tick(8, false, false);
          expect(frame.active?.gesture).toMatchObject({ kind: 'flick', hand: driver });
          if (quarters === 2) expect(frame.active?.gesture).toMatchObject({ finger: 'index', finger2: 'middle' });
          check('turn ' + degrees);
          slabs.set({ axis: 'y', layers, angle: groups[0].angle }, 3);
          const depth = Math.max(...entry.map(v => slabs.cubeletDepth(v)), ...nails.map(v => slabs.cubeletDepth(v)));
          expect(depth, 'support clearance at ' + degrees).toBeLessThanOrEqual(.1);
        }
        for (const group of groups) group.drop();
      } finally { rig.dispose(); cube.dispose(); }
    });

  // A down-grip brace on u/u′ stays at its original contacts. All other
  // combinations below still validate the fitted wide support seat.
  const fittedCases = cases.filter(c => !(c.axis === 'y' && c.high && c.grip === 'down' && c.quarters === 1));
  it.each(fittedCases.flatMap(c => c.axis === 'z' && c.high && c.grip === 'up' && c.quarters === 1
    ? [{ ...c, mixedFront: false }, { ...c, mixedFront: true }] : [{ ...c, mixedFront: false }]))(
    '$axis high=$high dir=$dir quarters=$quarters with $grip hands (mixed front=$mixedFront)', async ({ axis, high, grip, dir, quarters, mixedFront }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      rig.attachCube({ order: 3, table: { groups: { x: cube.table.groups.x, y: cube.table.groups.y, z: cube.table.groups.z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(mixedFront && dir > 0 ? 'home' : grip), gripQuat(mixedFront && dir < 0 ? 'home' : grip));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(f => { frame = f; });
      rig.tick(0);
      const layers = high ? [1, 2] : [0, 1];
      const groups = layers.map(layer => cube.table.groups[axis][layer]);
      const prepare = () => rig.prepareTwist(axis, layers, dir, quarters);
      prepare();
      rig.tick(0);
      // A wide turn can require an initial regrip before its stationary hand is selected.
      for (let i = 0; i < 200 && !frame.wideSupport && prepare(); i++) rig.tick(8);
      expect(frame.wideSupport, 'support after the initial regrip').toBeDefined();
      const plan = frame.wideSupport!;
      const model = frame.models[plan.hand], sampler = new FingerSurfaceSampler(model);
      const frontHome = axis === 'z' && high && grip === 'home';
      const startPalm = model.group.position.clone(), startWrist = model.group.quaternion.clone().normalize();
      const homeJoints = frontHome || mixedFront ? FINGER_NAMES.flatMap(name => {
        const f = model.fingers[name];
        return [f.root, f.mid, f.tip].map(joint => ({ name, joint, start: joint.quaternion.clone().normalize() }));
      }) : [];
      const driver = high ? 'R' : 'L';
      const upperIndex = axis === 'y' && high && grip === 'home' && quarters === 1;
      const otherSide = plan.hand === 'L' ? 'R' : 'L';
      const driverSurface = upperIndex ? new FingerSurfaceSampler(frame.models[otherSide]) : null;
      const drivingThumb = axis === 'x' ? new FingerSurfaceSampler(frame.models[driver]) : null;
      const thumbFace = grip === 'home' ? 'F' : grip === 'up' ? 'U' : grip === 'down' ? 'D' : 'B';
      const outerColumn = (thumbFace === 'B') === high ? 3 : 5;
      const held = new Map<string, string[]>();
      const inspect = (phase: string, holding: boolean) => {
        if (mixedFront && frame.wideSupport) {
          expect(model.group.position.distanceTo(startPalm), phase).toBeLessThan(1e-6);
          expect(model.group.quaternion.clone().normalize().angleTo(startWrist), phase).toBeLessThan(1e-6);
          for (const { name, joint, start } of homeJoints) if (name === 'index' || name === 'pinky')
            expect(joint.quaternion.clone().normalize().angleTo(start), phase + name).toBeLessThan(1e-6);
        }
        if (frontHome && frame.wideSupport) {
          const palm = model.group.position;
          expect(palm.x, phase).toBeCloseTo(startPalm.x, 5);
          expect(palm.z, phase).toBeCloseTo(startPalm.z, 5);
          expect(palm.y - startPalm.y, phase).toBeLessThanOrEqual(2.001);
          if (holding) expect(palm.y - startPalm.y, phase).toBeCloseTo(2, 5);
          expect(model.group.quaternion.clone().normalize().angleTo(startWrist), phase).toBeLessThan(1e-6);
          for (const { name, joint, start } of homeJoints)
            expect(joint.quaternion.clone().normalize().angleTo(start), phase + ' ' + name).toBeLessThan(name === 'thumb' ? .0041 : 1e-6);
        }
        if (axis === 'y' && high && grip === 'up' && !holding) {
          const middle = new FingerObstacle(sampler.sample('middle'));
          for (const neighbor of ['index', 'ring'] as const) {
            expect(middle.intersections(sampler.sample(neighbor)), phase + ' middle/' + neighbor).toBe(0);
          }
        }
        const pieces = readDiagnosticPieces(cube);
        if (driverSurface) {
          for (const [side, surface] of [[otherSide, driverSurface], [plan.hand, sampler]] as const) {
            const middle = measureIndexContact(surface.samplePoints('middle'), pieces);
            expect(middle.penetration.depthU, phase + side).toBeLessThanOrEqual(.1);
            if (holding) expect(middle.contacts.map(c => c.stickerId), phase + side).toContain(side === 'L' ? 'B8' : 'B6');
            const obstacle = new FingerObstacle(surface.sampleWithNail('middle'));
            for (const neighbor of ['ring', 'index'] as const)
              expect(obstacle.intersections(surface.sampleWithNail(neighbor)), phase + side + neighbor).toBe(0);
          }
        }
        if (drivingThumb && holding) {
          const contact = measureIndexContact(drivingThumb.samplePoints('thumb'), pieces);
          const stickers = contact.contacts.map(c => c.stickerId);
          expect(stickers, phase + ' moving thumb on both columns').toEqual(
            expect.arrayContaining([thumbFace + '4', thumbFace + outerColumn]));
          expect(contact.penetration.depthU, phase + ' moving thumb').toBeLessThanOrEqual(.1);
        }
        for (const finger of FINGER_NAMES) {
          const skin = measureIndexContact(sampler.samplePoints(finger), pieces);
          const nail = measureIndexContact(nailPoints(model, finger, new THREE.Matrix4()), pieces);
          expect(Math.max(skin.penetration.depthU, nail.penetration.depthU), phase + ' ' + finger).toBeLessThanOrEqual(.1);
          if (!holding || !plan.fingers.includes(finger)) continue;
          const stable = skin.contacts.filter(c => {
            const piece = pieces.find(p => p.initial === c.pieceInitial)!;
            const center = new THREE.Vector3().setFromMatrixPosition(piece.matrix);
            return center[axis] * (high ? -1 : 1) > 32;
          }).map(c => c.stickerId);
          const start = held.get(finger);
          if (start) expect(stable.some(id => start.includes(id)), phase + ' ' + finger).toBe(true);
          else { expect(stable.length, phase + ' ' + finger).toBeGreaterThan(0); held.set(finger, stable); }
        }
      };
      for (let i = 0; i < 200 && prepare(); i++) {
        rig.tick(8);
        if (i % 2 === 0) inspect('prepare ' + i, false);
      }
      expect(prepare()).toBe(false);
      expect(plan.fingers.length).toBeGreaterThanOrEqual(2);
      if (upperIndex) expect(plan.fingers).toContain('middle');
      if (axis === 'x') expect(plan.fingers).toContain('ring');
      if (axis === 'x' && (grip === 'home' || grip === 'up' || grip === 'down')) expect(plan.shift).toEqual([0, 0, 0]);
      inspect('seated', true);
      const palm = model.group.position.clone();
      for (const group of groups) group.drag();
      for (let angle = 2; angle <= quarters * 90; angle += 2) {
        for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(angle);
        rig.tick(0);
        expect(model.group.position.distanceTo(palm)).toBeLessThan(.001);
        inspect('turn ' + angle, true);
      }
      if (drivingThumb && grip === 'home' && quarters === 2) {
        // Scrubbing back across zero still carries the very same pair of columns.
        for (const angle of [64, 1, -.5, -60, 180]) {
          for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(angle);
          rig.tick(8);
          inspect('drag reversal ' + angle, true);
        }
      }
      for (const group of groups) group.drop();
      for (let i = 0; i < 75; i++) { rig.tick(8); if (i % 2 === 0) inspect('return ' + i, false); }
      expect(frame.wideSupport).toBeUndefined();
    } finally {
      rig.dispose();
      cube.dispose();
    }
  });
});

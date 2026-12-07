import { firstWebContour } from './handKnuckleStrain';
import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import HandsRig, { gripQuat, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { segmentAxialRotation } from '@/app/[lang]/sim/engine/hands/handModel';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { readDiagnosticPieces, measureIndexContact } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { FINGER_NAMES, FingerObstacle, FingerSurfaceSampler } from '@/app/[lang]/sim/engine/hands/fingerCollision';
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
      const groups = layers.map(layer => cube.table.groups.z[layer]);
      for (const group of groups) group.drag();
      const inverse = new THREE.Matrix4();
      for (let degrees = 1; degrees <= 180; degrees++) {
        for (const group of groups) group.angle = dir * THREE.MathUtils.degToRad(degrees);
        rig.tick(4);
        const pieces = readDiagnosticPieces(cube);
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

  it.each(cases)('$axis high=$high dir=$dir quarters=$quarters with $grip hands', async ({ axis, high, grip, dir, quarters }) => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      rig.attachCube({ order: 3, table: { groups: { x: cube.table.groups.x, y: cube.table.groups.y, z: cube.table.groups.z } } });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      rig.setGrips(gripQuat(grip), gripQuat(grip));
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
      const homeJoints = frontHome ? FINGER_NAMES.flatMap(name => {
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

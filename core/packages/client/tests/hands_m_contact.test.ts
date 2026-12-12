import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { addHandSkeleton, skeletonTipOffset } from '@/app/[lang]/sim/engine/hands/handSkeleton';
import { firstWebContour, jointSkinContour, knuckleStrain } from './handKnuckleStrain';
import { FACE, SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import HandsRig, { gripQuat, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { segmentAxialRotation } from '@/app/[lang]/sim/engine/hands/handModel';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { FingerObstacle, FingerSurfaceSampler, FINGER_NAMES } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { TurningSlabs } from '@/app/[lang]/sim/engine/hands/fourLayerContact';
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
    for (const token of ['M2', "M2'", 'M2′', 'M2’']) {
      const cube = new Cube(3), expected = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: token === 'M2′' ? undefined : cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        if (token === 'M2’') {
          // A queued M2 and M2′ share the same animated arc on three layers.
          // Preparing one spelling must work when the other starts instead.
          for (let i = 0; i < 120 && rig.prepareTwist('x', [1], -1, 2); i++) rig.tick(4);
        }
        const move = new TwistAction(token);
        expected.twister.twist(move, true, true);
        expect(cube.twister.twist(move, false, false)).toBe(true);
        expect(x[1].writtenDirection).toBe(token === 'M2' ? -1 : 1);
        expect(x[1].targetAngle).toBeCloseTo(Math.PI);
        expect(cube.history.last.value).toBe(move.value);
        tweener.update(4);
        rig.tick(1000 / 60);
        expect(frame.active?.gesture).toMatchObject({ finger: 'ring', finger2: 'middle' });
        cube.twister.finish();
        expect(cube.serializePictureFacelets()).toEqual(expected.serializePictureFacelets());
      } finally {
        rig.dispose();
        cube.dispose();
        expected.dispose();
      }
    }
  });

  it.each(['M2', 'M2′'])('hands %s from the left ring to the middle finger with a small downward palm seat', async token => {
    const cube = new Cube(3), rig = new HandsRig();
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      rig.tick(4);
      const left = frame.models.L;
      const homePalm = left.group.position.clone(), orientation = left.group.quaternion.clone();
      const { ring, middle, index } = left.fingers;
      const tipOf = (f: typeof middle) => f.tip.localToWorld(f.tipOffset!.clone());
      const spanOf = (f: typeof middle) => f.root.getWorldPosition(new THREE.Vector3()).distanceTo(tipOf(f));
      const homeMiddle = tipOf(middle);
      const ringSpan = spanOf(ring), middleSpan = spanOf(middle);
      const checkGrip = () => {
        const offset = left.group.position.clone().sub(homePalm);
        expect(offset.y).toBeGreaterThan(-SIZE * .35);
        expect(offset.y).toBeLessThan(.02);
        expect(Math.abs(offset.z), 'wrist stays at its home depth').toBeLessThan(SIZE * .04);
        expect(left.group.quaternion.angleTo(orientation)).toBeLessThan(THREE.MathUtils.degToRad(9));
        for (const digit of [ring, middle, index]) {
          expect(digit.meta!.quaternion.angleTo(new THREE.Quaternion()), 'palm arch').toBeLessThan(THREE.MathUtils.degToRad(8));
        }
        expect(spanOf(ring)).toBeLessThan(ringSpan + SIZE * .25);
        expect(spanOf(middle)).toBeLessThan(middleSpan + SIZE * .25);
      };
      const indexKnuckle = jointSkinContour(left, 'index', 'root');
      const thumbWeb = firstWebContour(left, 'saddle');
      for (let i = 0; i < 200 && rig.prepareTwist('x', [1], token === 'M2' ? -1 : 1, 2); i++) {
        rig.tick(4);
        checkGrip();
        const knuckle = indexKnuckle();
        expect(knuckle.fold, 'index MCP fold during M2′ preparation').toBeLessThan(20);
        expect(knuckle.minAreaRatio, 'index MCP skin retains its area').toBeGreaterThan(.50);
        expect(thumbWeb().fold, 'thumb web follows the supporting index').toBeLessThan(36);
      }
      rig.stageFollowing({ axis: 'x', layers: [1], dir: token === 'M2' ? -1 : 1, quarters: 2 });
      const layer = cube.table.groups.x[1];
      cube.twister.setAnimationPaused(true);
      expect(cube.twister.twist(new TwistAction(token), false, false, 60)).toBe(true);
      const skin = new FingerSurfaceSampler(frame.models.L);
      checkGrip();
      const seatedPalm = left.group.position.clone(), seatedOrientation = left.group.quaternion.clone();
      const seatedMiddle = tipOf(middle);
      expect(homePalm.y - seatedPalm.y).toBeGreaterThan(.1 * SIZE);
      const normal = (q: THREE.Quaternion) => new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      expect(normal(seatedOrientation).y).toBeGreaterThan(normal(orientation).y);
      expect(normal(seatedOrientation).x).toBeGreaterThan(0);
      const identity = new THREE.Matrix4();
      const slabs = new TurningSlabs();
      let release: THREE.Vector3 | undefined, parked: THREE.Vector3 | undefined;
      const trace = new GestureContactTrace(true);
      let sawLead = false, sawHandoff = false, checked114 = false, sawReturn = false;
      // Test the skin inside the lower band of each physical sticker in its starting frame.
      const onLowerEdge = (finger: 'thumb' | 'ring' | 'middle', angle: number) => {
        const points = skin.samplePoints(finger).filter(p => {
          const v = p.point.clone();
          if (finger !== 'thumb') v.applyAxisAngle(new THREE.Vector3(1, 0, 0), angle);
          const tangent = finger === 'middle' ? v.z : v.y;
          const center = finger === 'thumb' ? 0 : -SIZE;
          return tangent >= center - 28 && tangent <= center - 16;
        });
        const sticker = finger === 'thumb' ? 'F3' : finger === 'ring' ? 'B7' : 'U1';
        return measureIndexContact(points, readDiagnosticPieces(cube)).contacts.some(c => c.stickerId === sticker);
      };
      expect(onLowerEdge('thumb', 0)).toBe(true);
      expect(onLowerEdge('ring', 0)).toBe(true);
      // At a sticker edge two neighbouring vertices may straddle the rectangle.
      // Subdivide the actual skin and nail triangles only if the pad/plate samples
      // missed it. A nearby stationary corner cannot substitute for B7 or U1.
      function touchesMovingSticker(name: 'ring' | 'middle', degrees: number) {
        const sticker = name === 'ring' ? 'B7' : 'U1';
        const moving = readDiagnosticPieces(cube).filter(piece => Math.abs(piece.matrix.elements[12]) < .01);
        const touches = (points: ReturnType<typeof skin.samplePoints>) =>
          measureIndexContact(points, moving).contacts.some(c => c.stickerId === sticker);
        const surface = degrees >= 107.5 ? nailPoints(left, name, identity, true) : skin.samplePoints(name);
        if (touches(surface)) return true;
        const samples: ReturnType<typeof skin.samplePoints> = [];
        for (const { triangle: { a, b, c } } of skin.sampleWithNail(name)) {
          for (let i = 1; i < 10; i++) for (let j = 0; j < 10 - i; j++) {
            const point = a.clone().multiplyScalar(i / 10).addScaledVector(b, j / 10).addScaledVector(c, 1 - (i + j) / 10);
            samples.push({ vertex: -1, pad: true, point });
          }
        }
        return touches(samples);
      }
      const lastTips = { ring: tipOf(ring), middle: tipOf(middle) };
      for (let i = 0; cube.busy && i < 1200; i++) {
        // Densely sample the moving corner where the pad used to clip at 114°.
        const previous = THREE.MathUtils.radToDeg(layer.angle);
        let step = .24;
        if (previous > 89 && previous < 131) step = .07;
        if (previous > 112 && previous < 117) step = .012;
        layer.advancePausedAnimation(step);
        rig.tick(4);
        const angle = THREE.MathUtils.radToDeg(layer.angle);
        if (angle <= 0) continue;
        for (const name of ['ring', 'middle'] as const) {
          const tip = tipOf(left.fingers[name]);
          expect(tip.distanceTo(lastTips[name]) / (angle - previous), name + ' travel per degree at ' + angle)
            .toBeLessThan(name === 'ring' ? 5 : 8.5);
          lastTips[name].copy(tip);
        }
        checkGrip();
        const middleSkin = skin.sampleWithNail('middle');
        const ringSkin = skin.sampleWithNail('ring');
        const middleObstacle = new FingerObstacle(middleSkin);
        expect(middleObstacle.intersections(skin.sampleWithNail('index')), `index / middle at ${angle}°`).toBe(0);
        expect(middleObstacle.intersections(ringSkin), `middle / ring at ${angle}°`).toBe(0);
        expect(new FingerObstacle(ringSkin).intersections(skin.sampleWithNail('pinky')), `ring / pinky at ${angle}°`).toBe(0);
        const pieces = readDiagnosticPieces(cube);
        const tip = ring.tip.localToWorld(ring.tipOffset!.clone());
        if (angle <= 28) release = tip.clone();
        slabs.set({ axis: 'x', layers: [1], angle: layer.angle }, 3);
        const pads = skin.samplePoints('middle');
        const nails = nailPoints(left, 'middle', identity, true);
        const middleSurface = pads.concat(nails);
        expect(Math.max(...middleSurface.map(p => slabs.cubeletDepth(p.point))), 'middle skin / cube at ' + angle).toBeLessThan(.01);
        if (angle > 43) {
          const surface = skin.samplePoints('ring').concat(nailPoints(left, 'ring', identity, true));
          expect(measureIndexContact(surface, pieces).penetration.depthU, 'ring below the slice at ' + angle).toBe(0);
        }
        if (angle >= 90) {
          expect(tip.distanceTo(release!), 'compact ring withdrawal').toBeLessThan(1.6 * SIZE);
          expect(tip.y).toBeLessThan(-1.5 * SIZE);
          parked ??= tip.clone();
          expect(tip.distanceTo(parked), 'ring waits below D through the second stroke').toBeLessThan(1);
        }
        expect(left.group.position.distanceTo(seatedPalm), 'steady wrist during the relay').toBeLessThan(.02);
        expect(left.group.quaternion.angleTo(seatedOrientation)).toBeLessThan(.001);
        if (angle <= 28) expect(touchesMovingSticker('ring', angle), 'ring / B7 at ' + angle).toBe(true);
        if (angle >= 90 && angle <= 110) expect(touchesMovingSticker('middle', angle), 'middle / U1 at ' + angle).toBe(true);
        if (angle >= 12 && angle < 23) sawLead ||= onLowerEdge('ring', layer.angle);
        if (angle >= 90 && angle < 96) sawHandoff ||= onLowerEdge('middle', layer.angle);
        if (angle >= 89 && angle < 91) expect(onLowerEdge('thumb', layer.angle)).toBe(true);
        if (angle > 108 && angle < 109) {
          trace.observe(frame, cube);
          const driver = trace.read().filter(sample => sample.role === 'active').at(-1);
          expect(driver, 'nail contact at ' + angle + '°, stickers ' + driver?.contacts.join(',')).toMatchObject({ finger: 'middle', surface: 'nail', driving: true });
        }
        if (!checked114 && Math.abs(angle - 114) < .1) {
          expect(frame.active?.gesture).toMatchObject({ hand: 'L', finger: 'ring', finger2: 'middle' });
          expect(tipOf(middle).y).toBeLessThan(homeMiddle.y - SIZE);
          trace.clear();
          trace.observe(frame, cube);
          expect(trace.read().some(sample => sample.role === 'active')).toBe(false);
          checked114 = true;
        }
        if (angle >= 155) {
          expect(tipOf(middle).distanceTo(seatedMiddle)).toBeLessThan(.05);
          sawReturn = true;
        }
      }
      expect({ sawLead, sawHandoff, checked114, sawReturn }).toEqual({ sawLead: true, sawHandoff: true, checked114: true, sawReturn: true });
      expect(cube.busy).toBe(false);

      const pieces = readDiagnosticPieces(cube);
      const restingRing = tipOf(ring), restingMiddle = tipOf(middle);
      for (let elapsed = 0; elapsed < 350; elapsed += 4) {
        rig.tick(4);
        expect(tipOf(ring).distanceTo(restingRing), 'unloaded ring stays parked').toBeLessThan(.05);
        expect(tipOf(middle).distanceTo(restingMiddle), 'unloaded middle stays parked').toBeLessThan(.05);
        const ringObstacle = new FingerObstacle(skin.sampleWithNail('ring'));
        const middleSurface = skin.sampleWithNail('middle');
        expect(ringObstacle.intersections(middleSurface), 'ring / middle returning').toBe(0);
        expect(new FingerObstacle(middleSurface).intersections(skin.sampleWithNail('pinky')), 'middle / pinky returning').toBe(0);
        expect(ringObstacle.intersections(skin.sampleWithNail('pinky')), 'ring / pinky returning').toBe(0);
        for (const name of ['ring', 'middle'] as const) {
          const surface = skin.samplePoints(name).concat(nailPoints(left, name, identity, true));
          expect(measureIndexContact(surface, pieces).penetration.depthU, name + ' returning').toBeLessThan(.01);
        }
      }
      expect(left.group.quaternion.angleTo(seatedOrientation)).toBeLessThan(.001);
      expect(left.group.position.distanceTo(seatedPalm)).toBeLessThan(.05);
    } finally { rig.dispose(); cube.dispose(); }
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
      const joint = double ? hand.middle.root : hand.ring.tip;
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

  it.each(['home', 'up'] as const)('checks the timed M2 middle-finger handoff on U1 with the right hand %s', async grip => {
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
      const model = frame.models.L, middle = model.fingers.middle;
      const mesh = model.meshes[0] as THREE.SkinnedMesh;
      const vertices = Array.from({ length: mesh.geometry.attributes.position.count }, () => new THREE.Vector3());
      const ids = mesh.geometry.index!, ray = new THREE.Ray(), hit = new THREE.Vector3();
      // Oblique rays avoid the duplicate hits from a ray lying on a seam.
      ray.direction.set(.73, .41, .55).normalize();
      const relayBones = [model.fingers.ring, middle].flatMap(f => [f.meta!, f.root, f.mid, f.tip]);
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
              expect(crossings % 2, `M2 ${boneIndex < 4 ? 'ring' : 'middle'} at ${degrees}°, segment ${boneIndex % 4}`).toBe(1);
            }
          }
          const end = middle.tip.children.filter(c => c.renderOrder === 10)[1].getWorldPosition(hit);
          expect(end.distanceTo(middle.tip.localToWorld(skeletonTipOffset(middle)))).toBeLessThanOrEqual(.15 * middle.segLens[2] + 1e-6);
        }
        if (degrees < 90 || degrees > 96) continue;
        const contact = measureIndexContact(skin.samplePoints('middle'), readDiagnosticPieces(cube));
        if (contact.contacts.some(c => c.stickerId === 'U1')) samples++;
      }
      expect(cube.busy).toBe(false);
      expect(samples, 'middle pad catches U1 at handoff').toBeGreaterThan(0);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each([['M', -1], ['underlined M', -1], ['M′', 1]] as const)(
    '%s seats the correct surface and keeps the other fingertips at their grip points', async (_move, sign) => {
      const rig = new HandsRig(), cube = new Cube(3);
      const groups = cube.table.groups;
      try {
        rig.attachCube({ order: 3, table: { groups: { x: groups.x, y: groups.y, z: groups.z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        const markedNail = _move === 'underlined M';
        const prepare = () => rig.prepareTwist('x', [1], sign, 1, false, undefined, false,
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
        const resting = FINGER_NAMES.filter(name => name !== 'ring'
          && !(plainM && (name === 'middle' || name === 'pinky')) && !(reverseM && name === 'pinky'));
        const joints = FINGER_NAMES.flatMap(name => {
          const chain = (model: typeof left) => {
            const { meta, root, mid, tip } = model.fingers[name];
            return meta ? [meta, root, mid, tip] : [root, mid, tip];
          };
          return [...chain(right), ...(name !== 'ring' ? chain(left) : [])];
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
        const startSticker = sign === -1 ? 'D7' : 'B7';
        const release = markedNail ? 42 : 70;
        const degreeStep = .125;
        const mmPerUnit = 56 / 192;
        const trace = new GestureContactTrace();
        let lastNail: THREE.Vector3 | undefined;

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
            .toBeLessThan(.05));
          if (plainM) {
            // Include the orientation inherited from the knuckle and PIP.
            const fromGrip = gripOrientation.clone().multiply(ringTip.getWorldQuaternion(new THREE.Quaternion()));
            expect(Math.abs(segmentAxialRotation(fromGrip, shaft)!), at).toBeLessThan(THREE.MathUtils.degToRad(5));
          }
          const strain = ringStrain();
          expect(strain.max, at).toBeLessThan(2.4);
          expect(strain.min, at).toBeGreaterThan(.12);
          const pieces = readDiagnosticPieces(cube);
          const measurements = FINGER_NAMES.map(name => {
            const skinPoints = skin.samplePoints(name), nailSurface = nailPoints(left, name, identity, sign === -1 && name === 'ring');
            return { name, skinPoints, nailSurface, pad: measureIndexContact(skinPoints, pieces),
              nail: measureIndexContact(nailSurface, pieces) };
          });
          for (const f of measurements) {
            // At 56 mm cube scale one model unit is 0.29 mm. Include skin and nail.
            expect(Math.max(f.pad.penetration.depthU, f.nail.penetration.depthU), `${at} ${f.name}`).toBeLessThan(1);
          }
          if (phase === 'turn') {
            const ring = measurements.find(f => f.name === 'ring')!;
            if (markedNail && progress <= release) {
              expect(ring.nail.contacts.some(c => c.stickerId === 'D7'), at).toBe(true);
            } else if (!markedNail) {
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
              const duringRoll = progress > 54 && progress <= 60;
              const travelMm = nail.distanceTo(lastNail) * mmPerUnit;
              expect(travelMm, at).toBeLessThan((duringRoll ? 8 : 12) * degreeStep);
            }
            lastNail = nail;
          }
          const ringSurface = new FingerObstacle(skin.sampleWithNail('ring'));
          expect(ringSurface.intersections(skin.sampleWithNail('middle')), at).toBe(0);
          expect(ringSurface.intersections(skin.sampleWithNail('pinky')), at).toBe(0);
        }

        for (let t = 0; t <= 100; t += 4) {
          rig.tick(t ? 8 : 0);
          check('prepare', t);
        }
        expect(prepare()).toBe(false);
        const group = groups.x[1], leftSeated = left.group.position.clone();
        group.drag();
        const angles = Array.from({ length: 90 / degreeStep + 1 }, (_, i) => i * degreeStep);
        for (const degree of angles) {
          group.angle = sign * degree * Math.PI / 180;
          rig.tick(0);
          check('turn', degree);
          trace.observe(frame, cube);
          expect(left.group.position.distanceTo(leftSeated)).toBeLessThan(1e-6);
        }
        const active = trace.read().filter(p => p.role === 'active' && p.finger === 'ring');
        expect(active.some(p => p.surface === 'pad' && p.anchor?.stickerId === startSticker)).toBe(!markedNail);
        const last = active.at(-1)!;
        expect(last.surface).toBe(plainM ? 'pad' : 'nail');
        expect(last.anchor?.stickerId).toBe(markedNail ? 'D7' : sign === -1 ? 'D4' : 'B7');
        expect(last.contacts).toContain(last.anchor!.stickerId);
        expect(THREE.MathUtils.radToDeg(Math.abs(last.angle))).toBeCloseTo(release);
        // Playback commits between rendered frames and can end just shy of 90°.
        group.angle = sign * THREE.MathUtils.degToRad(89.99);
        rig.tick(0);
        lastNail = nailPoints(left, 'ring', identity, sign === -1)[0].point;
        group.drop();
        for (let t = 0; t <= 100; t++) {
          rig.tick(t ? 3 : 0);
          check('return', t);
          const nail = nailPoints(left, 'ring', identity, sign === -1)[0].point;
          expect(nail.distanceTo(lastNail!) * mmPerUnit, 'continuous release across commit').toBeLessThan(t ? 1.25 : .001);
          lastNail = nail;
        }
        expect(padCenter('ring').distanceTo(ringHome) * mmPerUnit).toBeLessThan(.3);
        expect(left.group.position.distanceTo(leftHome)).toBeLessThan(1e-6);
      } finally {
        rig.dispose();
        cube.dispose();
      }
    },
  );
});

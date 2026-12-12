import { describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import HandsRig, { gripQuat, type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { IndexSkinSampler, readDiagnosticPieces, measureIndexContact } from '@/app/[lang]/sim/engine/hands/uContactGeometry';
import { FingerSurfaceSampler, FingerObstacle, FINGER_NAMES } from '@/app/[lang]/sim/engine/hands/fingerCollision';
import { SLICE_INDEX_CONTACT } from '@/app/[lang]/sim/engine/hands/sliceIndexFollow';
import { sliceIndexPose } from '@/app/[lang]/sim/engine/hands/sliceIndexMotion';
import { GestureContactTrace, nailPoints as sampleNail } from '@/app/[lang]/sim/engine/hands/gestureContactTrace';
import { homeRight } from '@/app/[lang]/sim/engine/hands/handPoses';

// Check the rule against the rendered hand independently of the motion table.
const nailAt = 45, unloadAt = 80;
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

function attachRenderedCube(rig: HandsRig, cube: Cube) {
  const { x, y, z } = cube.table.groups;
  rig.attachCube({ order: cube.order, table: { groups: { x, y, z } }, instancedRenderer: cube.instancedRenderer });
}

describe.skipIf(!existsSync(asset(-1)) || !existsSync(asset(1)))('home S / S-prime presses U5 / U3 with the index pad', () => {
  it('limits root and palm twist, and avoids joint-speed spikes through press and release', () => {
    // The former contact-to-90 path reached 3.10 rad of extra MCP twist.
    for (const [, c1, , , splay, twist, ...meta] of SLICE_INDEX_CONTACT) {
      expect(c1).toBeLessThanOrEqual(1.8);
      expect(Math.abs(splay)).toBeLessThanOrEqual(.45);
      expect(Math.abs(twist)).toBeLessThanOrEqual(1.1);
      expect(Math.max(...meta.map(Math.abs))).toBeLessThanOrEqual(.12);
    }
    const rig = new HandsRig(), pose = homeRight().fingers.index, step = .5;
    const home = [...pose.curl, pose.splay, 0, 0, 0, 0];
    let speed = 0, acceleration = 0, previous: number[] | undefined;
    let last = sliceIndexPose(0, 0, 1, home, rig.tuning.push);
    for (let angle = step; angle <= 90; angle += step) {
      const next = sliceIndexPose(angle, 0, 1, home, rig.tuning.push);
      const velocity = next.map((c, i) => (c - last[i]) / step);
      speed = Math.max(speed, ...velocity.map(Math.abs));
      if (previous) acceleration = Math.max(acceleration, ...velocity.map((v, j) => Math.abs(v - previous![j]) / step));
      previous = velocity; last = next;
    }
    expect(speed).toBeLessThan(.09);
    expect(acceleration).toBeLessThan(.1);
    // The first part of the reach lifts clear of the edge. Traversing it
    // at sweep speed used to snap the MCP home on the last few frames.
    for (const hz of [60, 120, 144]) {
      const frames = Math.ceil(.38 * hz);
      let from = sliceIndexPose(90, 1, 1, home, rig.tuning.push);
      for (let i = 1; i <= frames; i++) {
        const to = sliceIndexPose(90, 1, 1 - i / frames, home, rig.tuning.push);
        expect(Math.max(...to.map((channel, j) => Math.abs(channel - from[j]))) * hz).toBeLessThan(8);
        from = to;
      }
    }
    rig.dispose();
  });
  it('retracts before changing a prepared U5 contact to the F-layer U8 contact', async () => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      attachRenderedCube(rig, cube);
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      expect(rig.prepareTwist('z', [1], 1)).toBe(true);
      for (let i = 0; i < 55; i++) rig.tick(4);
      expect(rig.prepareTwist('z', [1], 1)).toBe(false);
      const prepared = frame.models.R.fingers.index.tip.matrixWorld.elements.slice();
      expect(rig.prepareTwist('z', [2], 1)).toBe(true);
      rig.tick(0);
      expect(frame.models.R.fingers.index.tip.matrixWorld.elements).toEqual(prepared);
      expect(rig.isReachRetreating).toBe(true);
      for (let i = 0; i < 55; i++) rig.tick(4);
      expect(rig.isReachRetreating).toBe(false);
      expect(rig.prepareTwist('z', [2], 1)).toBe(true);
      // F includes a separate lift to clear the edge before approaching U8.
      for (let elapsed = 0; rig.isReachPreparing && elapsed < 240; elapsed += 4) rig.tick(4);
      expect(rig.prepareTwist('z', [2], 1)).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });
  it.each((['R', 'L'] as const).flatMap(side => [
    ...(['home', 'up', 'down', 'half'] as const).map(grip => ({ side, grip, cancelled: false, thick: true })),
    { side, grip: 'home' as const, cancelled: true, thick: false },
    { side, grip: 'home' as const, cancelled: false, thick: false },
  ]))(
    '$side presses then releases safely with supporting hand $grip (cancelled=$cancelled, thick=$thick)', async ({ side, grip, cancelled, thick }) => {
    const rig = new HandsRig(), cube = new Cube(3);
    cube.instancedRenderer.thickness = thick;
    const measure = (points: Parameters<typeof measureIndexContact>[0], pieces: ReturnType<typeof readDiagnosticPieces>) =>
      measureIndexContact(points, pieces, 32 * (1 - cube.instancedRenderer.stickerGap), cube.instancedRenderer.stickerSurfaceHeight);
    try {
      attachRenderedCube(rig, cube);
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      const other = side === 'R' ? 'L' : 'R', sign = side === 'R' ? 1 : -1;
      const sid = side === 'R' ? 'U5' : 'U3';
      rig.setGrips(gripQuat(side === 'R' ? 'home' : grip), gripQuat(side === 'L' ? 'home' : grip));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(value => { frame = value; });
      expect(rig.prepareTwist('z', [1], sign)).toBe(true);
      rig.tick(0);
      const model = frame.models[side], sampler = new IndexSkinSampler(model);
      const surface = new FingerSurfaceSampler(model), support = new FingerSurfaceSampler(frame.models[other]);
      const fixed = [model.group, ...FINGER_NAMES.filter(f => f !== 'index')
        .flatMap(f => [model.fingers[f].root, model.fingers[f].mid, model.fingers[f].tip])];
      const held = fixed.map(part => part.matrixWorld.elements.slice());
      const nail = model.nailMeshes!.find(m => m.userData.nail.finger === 'index')!;
      const nailPoints = () => {
        const p = nail.geometry.getAttribute('position');
        return Array.from({ length: p.count }, (_, vertex) => ({ vertex, pad: false,
          point: new THREE.Vector3().fromBufferAttribute(p, vertex).applyMatrix4(nail.matrixWorld) }));
      };
      const nailFaces = () => {
        const p = nailPoints(), index = nail.geometry.index!, faces = [];
        for (let i = 0; i < index.count; i += 3) {
          const triangle = new THREE.Triangle(p[index.getX(i)].point, p[index.getX(i + 1)].point, p[index.getX(i + 2)].point);
          faces.push({ triangle, box: new THREE.Box3().setFromPoints([triangle.a, triangle.b, triangle.c]) });
        }
        return faces;
      };
      const check = (phase: string, touching: boolean, fingers: boolean, rolling = false) => {
        const pieces = readDiagnosticPieces(cube), skinPoints = sampler.sample(cube);
        const skin = measure(skinPoints, pieces);
        expect(measureIndexContact(skinPoints, pieces).penetration.depthU, `${phase}: index / cube`).toBeLessThanOrEqual(.1);
        expect(measure(nailPoints(), pieces).penetration.depthU, `${phase}: nail / cube`).toBeLessThanOrEqual(.1);
        // Idle breathing resumes after the gesture has fully finished.
        if (frame.hands[side].phase !== 'stable') for (const [i, part] of fixed.entries()) {
          expect(part.matrixWorld.elements, `${phase}: fixed palm/finger`).toEqual(held[i]);
        }
        if (touching) {
          // Contact may roll between mesh vertices. Sample actual pad edges as
          // well; vertex-only proximity can report a gap through a touching face.
          let contact = skin.contacts.find(c => c.stickerId === sid);
          if (!contact) {
            const points = sampler.sample(cube), key = (p: THREE.Vector3) => p.toArray().map(v => v.toFixed(6)).join(',');
            const pad = new Set(points.filter(p => p.pad).map(p => key(p.point)));
            const samples = [], edges = new Set<string>();
            for (const { triangle } of surface.sample('index')) {
              const p = [triangle.a, triangle.b, triangle.c];
              for (let i = 0; i < 3; i++) {
                const a = p[i], b = p[(i + 1) % 3], edge = [key(a), key(b)].sort().join('|');
                if (!pad.has(key(a)) || !pad.has(key(b)) || edges.has(edge)) continue;
                edges.add(edge);
                for (let t = .125; t < 1; t += .125) samples.push({ vertex: -1, pad: true, point: a.clone().lerp(b, t) });
              }
            }
            contact = measure(samples, pieces).contacts.find(c => c.stickerId === sid);
          }
          expect(contact, `${phase}: ${JSON.stringify(skin.nearest)}`).toBeDefined();
          const normal = new THREE.Vector3(0, 0, 1).transformDirection(model.fingers.index.tip.matrixWorld);
          const patchNormal = surface.vertexNormal('index', contact!.witnessVertex, new THREE.Matrix4()) ?? normal;
          expect(patchNormal.dot(new THREE.Vector3(...contact!.normalCube)), `${phase}: loaded pad faces sticker`).toBeLessThan(-.5);
          if (!rolling) expect(measure(nailPoints().map(p => ({ ...p, pad: true })), pieces).contacts
            .filter(c => c.stickerId === sid), `${phase}: nail does not drive the sticker`).toEqual([]);
        }
        if (fingers) {
          const skinFaces = surface.sample('index'), nails = nailFaces();
          for (const hand of ['R', 'L'] as const) for (const finger of FINGER_NAMES) {
            if (hand === side && finger === 'index') continue;
            const obstacle = new FingerObstacle((hand === side ? surface : support).sample(finger));
            expect(obstacle.intersections(skinFaces), `${phase}: index / ${hand} ${finger}`).toBe(0);
            expect(obstacle.intersections(nails), `${phase}: nail / ${hand} ${finger}`).toBe(0);
          }
        }
        return skin;
      };
      for (let i = 0; i < 55; i++) { rig.tick(4); check(`prepare ${i}`, false, grip === 'home' && i % 5 === 0); }
      expect(rig.prepareTwist('z', [1], sign)).toBe(false);
      expect(check('start', true, true).contacts.find(c => c.stickerId === sid)?.currentSlot).toBe(sid);
      const s = cube.table.groups.z[1]; s.drag();
      const trace = new GestureContactTrace();
      const releaseTwist: number[] = [];
      const pressFrames: { tip: THREE.Vector3; distalBend: number }[] = [];
      const step = grip === 'home' ? .5 : 2;
      const angles = Array.from({ length: (cancelled ? 30 : 90) / step }, (_, i) => (i + 1) * step);
      if (cancelled) angles.push(...angles.slice(0, -1).reverse());
      else {
        // Include the frame-16 press, the pad-to-nail handoff and the start of withdrawal.
        for (const at of [12.4, 16.3, 20.2, 26.6, 26.7, 26.8, nailAt - 1, nailAt, unloadAt, unloadAt + 1]) if (!angles.includes(at)) angles.push(at);
        angles.sort((a, b) => a - b);
      }
      for (const degrees of angles) {
        s.angle = sign * degrees * Math.PI / 180; rig.tick(0);
        if (!cancelled && [12.4, 16.3, 20.2].includes(degrees)) {
          const finger = model.fingers.index;
          pressFrames.push({ tip: finger.tip.localToWorld(finger.tipOffset!.clone()),
            distalBend: finger.tip.quaternion.angleTo(new THREE.Quaternion()) });
        }
        if (degrees >= nailAt - 2 && degrees <= nailAt) {
          trace.observe(frame, cube);
          if (degrees === nailAt) {
            const sample = trace.read().at(-1);
            expect(sample?.surface).toBe('nail');
            expect(sample?.contacts).toContain(sid);
          }
        }
        const skin = check(`S ${degrees}`, degrees < nailAt, degrees % 5 === 0, degrees > nailAt - 5);
        if (degrees >= nailAt) releaseTwist.push(frame.hands[side].finalPose!.fingers.index.knuckleLine.axialTwist!);
        if (degrees >= nailAt) {
          const nail = measure(sampleNail(model, 'index', new THREE.Matrix4(), true), readDiagnosticPieces(cube));
          const stickers = nail.contacts.map(c => c.stickerId);
          if (degrees <= unloadAt) expect(stickers, `nail at ${degrees}`).toContain(sid);
          if (degrees >= unloadAt + 1) expect(stickers, `nail released at ${degrees}`).not.toContain(sid);
        }
        if (degrees >= unloadAt + 5) expect(skin.contacts.filter(c => c.stickerId === sid), `released ${degrees}`).toEqual([]);
      }
      if (!cancelled) {
        const [before, at, after] = pressFrames;
        // At playback frames 15–17 the distal joint flexes as the pad follows
        // the sticker. A sideways reversal used to kink the tip path here.
        expect(at.distalBend).toBeGreaterThan(before.distalBend + .005);
        expect(after.distalBend).toBeGreaterThan(at.distalBend + .005);
        const incoming = at.tip.clone().sub(before.tip), outgoing = after.tip.clone().sub(at.tip);
        expect(incoming.angleTo(outgoing)).toBeLessThan(THREE.MathUtils.degToRad(15));
      }
      s.drop(); rig.tick(0);
      if (!cancelled) expect(frame.hands[side].decay).toBe(0); // Already released; no extra hover pause.
      expect(rig.prepareTwist('x', [2], 1)).toBe(true); // Wait for index withdrawal before the next wrist turn.
      for (let i = 0; i < 200; i++) {
        rig.tick(4);
        check(`return ${i}`, false, i % 10 === 0);
        if (!cancelled) releaseTwist.push(frame.hands[side].finalPose!.fingers.index.knuckleLine.axialTwist!);
      }
      if (!cancelled) expect(Math.max(...releaseTwist) - Math.min(...releaseTwist)).toBeLessThan(20);
      expect(frame.grips).toEqual(side === 'R' ? { R: 'home', L: grip } : { L: 'home', R: grip });
      expect(rig.isReachRetreating).toBe(false);
      expect(frame.hands[side].phase).toBe('stable');
    } finally { rig.dispose(); cube.dispose(); }
  }, 30000);
});

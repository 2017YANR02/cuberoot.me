import { describe, expect, it, vi } from 'vitest';
import { jointSkinContour } from './handSkinContour';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import HandsRig, { type HandDiagnosticFrame } from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { TurningSlabs } from '@/app/[lang]/sim/engine/hands/fourLayerContact';
import { fingerHingeBounds } from '@/app/[lang]/sim/engine/hands/distalContact';
import { planCoaxialPlayback } from '@/app/[lang]/sim/coaxialPlayback';
import { parseNxnItems } from '@/app/[lang]/sim/nxnPlayItems';
import { FingerObstacle, FINGER_NAMES, FingerSurfaceSampler } from '@/app/[lang]/sim/engine/hands/fingerCollision';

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

describe.skipIf(!existsSync(asset(-1)) || !existsSync(asset(1)))('coaxial hand playback', () => {
  const cases = [
    ...["F S", "F S'", "F' S", "U2 D2'", "U2' D2", "U' D", "U' D2", "F2 S", "S2' F", "F2 S'", "S2 F"].map(alg => ({ alg, grips: [] as const })),
    { alg: "F B2'", grips: ['up', 'up'] },
    { alg: "F2 B2'", grips: ['up', 'up'] },
    { alg: "F' B2", grips: ['up', 'down'] },
    { alg: "F' B'", grips: ['down', 'up'] },
    { alg: "F2 B'", grips: ['down', 'down'] },
  ] as const;
  it.each(cases)('$alg with $grips clears the cube and neighbouring fingers through preparation, turning and return', async ({ alg, grips }) => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(next => { frame = next; });
      rig.tick(0);
      for (const [i, grip] of grips.entries()) {
        rig.regrip(grip, i === 0 ? 'L' : 'R');
        for (let j = 0; j < 24; j++) rig.tick(16);
      }
      const samplers = { L: new FingerSurfaceSampler(frame.models.L), R: new FingerSurfaceSampler(frame.models.R) };
      const pair = planCoaxialPlayback(parseNxnItems(alg)).fingerPairs.get(0)!;
      const groups = pair.moves.map(move => cube.table.convert(move)[0]);
      const axis = pair.family === 'UD' ? 'y' : 'z';
      const slab = new TurningSlabs();
      let checkedHandoffs = 0;
      function inspect(checkNeighbours = false, fraction = 0) {
        slab.set({axis, angle: 0, layers: [0, 1, 2]}, 3, cube.table.groups[axis].map(g =>
          ({sin: Math.sin(g.angle), cos: Math.cos(g.angle)})));
        const obstacles: FingerObstacle[] = [];
        for (const side of ['L', 'R'] as const) {
          for (const name of FINGER_NAMES) {
            const f = frame.models[side].fingers[name];
            for (const [i, joint] of [f.mid, f.tip].entries()) {
              const bend = (f.restBend?.[i] ?? 0) - new THREE.Euler().setFromQuaternion(joint.quaternion, 'YZX').y;
              const [lo, hi] = fingerHingeBounds(name === 'thumb', i === 1);
              expect(bend).toBeGreaterThanOrEqual(lo - 1e-6);
              expect(bend).toBeLessThanOrEqual(hi + 1e-6);
            }
            const faces = samplers[side].sampleWithNail(name);
            if (checkNeighbours) {
              for (const previous of obstacles) expect(previous.intersections(faces), side + name + ' at ' + fraction).toBe(0);
              obstacles.push(new FingerObstacle(faces));
            }
            let depth = 0;
            for (const {triangle} of faces) for (const p of [triangle.a, triangle.b, triangle.c]) {
              depth = Math.max(depth, slab.cubeletDepth(p));
            }
            expect(depth, side + name + ' at ' + fraction).toBeLessThan(.1);
          }
        }
        if (checkNeighbours) checkedHandoffs++;
      }
      expect(rig.prepareLayerPair(pair)).toBe('wait');
      const settleFrames = ["F S'", "F' S"].includes(alg) ? 20 : 12;
      for (let i = 0; i < settleFrames; i++) { rig.tick(1000 / 60); inspect(i === 7 || i === settleFrames - 1); }
      expect(rig.prepareLayerPair(pair)).toBe('ready');
      const heldUpper = alg === "U' D" || alg === "U' D2";
      rig.beginLayerPair(heldUpper);
      for (const { group } of groups) group.drag();
      const longest = Math.max(...groups.map(({ twist }) => Math.abs(twist)));
      const samples = new Set([1 / 15, .125, .25, .5, .75, 5 / 6, 1, 42 / (90 * longest), 72 / (90 * longest), 78 / (90 * longest)]);
      for (const fraction of [...samples].sort((a, b) => a - b)) {
        for (const { group, twist } of groups) {
          const progress = fraction * longest;
          group.angle = progress > Math.abs(twist) ? 0 : Math.sign(twist) * progress * Math.PI / 2;
        }
        rig.tick(0);
        inspect(true, fraction);
        if (heldUpper && fraction * longest >= 1) {
          const index = frame.models.L.fingers.index;
          for (const [joint, degrees] of [[index.mid, 35.5], [index.tip, 52]] as const) {
            const bend = new THREE.Euler().setFromQuaternion(joint.quaternion, 'YZX').y;
            expect(-THREE.MathUtils.radToDeg(bend)).toBeCloseTo(degrees, 0);
          }
        }
      }
      for (const { group } of groups) group.drop();
      for (let i = 0; i < settleFrames; i++) { rig.tick(1000 / 60); inspect(i === 7 || i === settleFrames - 1); }
      expect(checkedHandoffs).toBeGreaterThan(0);
    } finally { rig.dispose(); cube.dispose(); }
  });

  it.each(["F S'", "S' F", "F' S", "S F'"])('%s uses the single-turn index hinges on both hands and keeps both thumbs braced', async alg => {
    const rigs = [new HandsRig(), new HandsRig(), new HandsRig()];
    const cubes = rigs.map(() => new Cube(3));
    try {
      const frames: HandDiagnosticFrame[] = [];
      for (const [i, rig] of rigs.entries()) {
        const { x, y, z } = cubes[i].table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cubes[i].twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        rig.subscribeDiagnostics(frame => { frames[i] = frame; });
        rig.tick(0);
      }
      const pair = planCoaxialPlayback(parseNxnItems(alg)).fingerPairs.get(0)!;
      const turns = pair.moves.map((move, i) => {
        const { group, twist } = cubes[0].table.convert(move)[0];
        const single = cubes[i + 1].table.convert(move)[0].group;
        const layer = move.sign === 'F' ? 2 : 1;
        const sign = twist > 0 ? 1 : -1;
        const side = sign > 0 ? 'R' : 'L';
        const model = frames[0].models[side], index = model.fingers.index;
        const home = [index.root, index.mid, index.tip].map(j => j.quaternion.clone());
        const sampler = new FingerSurfaceSampler(model);
        const target = new THREE.Vector3(sign * 64, 0, 96);
        const thumb = sampler.samplePoints('thumb', 'distal').filter(p => p.pad)
          .reduce((a,b) => a.point.distanceToSquared(target) < b.point.distanceToSquared(target) ? a : b);
        expect(rigs[i + 1].prepareTwist('z', [layer], sign, 1)).toBe(true);
        const sticker = new THREE.Vector3(sign * 64, 96, layer === 1 ? 0 : 64);
        const nail = model.nailMeshes!.find(mesh => mesh.userData.nail.finger === 'index')!;
        return { group, single, sign, side, index, home, sampler, thumb, layer, sticker, nail, previousRoot: index.root.quaternion.clone(), contour: jointSkinContour(model, 'index', 'root') } as const;
      });
      expect(rigs[0].prepareLayerPair(pair)).toBe('wait');
      for (let i = 0; i < 22; i++) rigs.forEach(rig => rig.tick(1000 / 60));
      expect(rigs[0].prepareLayerPair(pair)).toBe('ready');
      rigs[0].beginLayerPair();
      for (const { group, single } of turns) { group.drag(); single.drag(); }
      const slabs = new TurningSlabs();
      for (let degrees = 1; degrees <= 90; degrees++) {
        for (const { group, single, sign } of turns) group.angle = single.angle = sign * THREE.MathUtils.degToRad(degrees);
        rigs.forEach(rig => rig.tick(0));
        slabs.set({ axis: 'z', layers: [0, 1, 2], angle: 0 }, 3, cubes[0].table.groups.z.map(g =>
          ({ sin: Math.sin(g.angle), cos: Math.cos(g.angle) })));
        for (const [i, { side, index, sampler, thumb, layer, sticker, nail, previousRoot, contour }] of turns.entries()) {
          const ordinary = frames[i + 1].models[side].fingers.index;
          // Clearance at the neighbouring layer may aim the MCP. The PIP
          // and DIP must execute exactly the same stroke as the single turn.
          for (const joint of ['mid', 'tip'] as const) {
            expect(index[joint].quaternion.angleTo(ordinary[joint].quaternion), alg + ' at ' + degrees).toBeLessThan(.00001);
          }
          if (degrees > 1 && degrees <= 80) expect(index.root.quaternion.angleTo(previousRoot)).toBeLessThan(.13);
          previousRoot.copy(index.root.quaternion);
          if (layer === 1 && [50, 60, 70, 80].includes(degrees)) {
            const positions = nail.geometry.attributes.position, point = new THREE.Vector3();
            let gap = Infinity;
            for (let j = 0; j < positions.count; j++) {
              point.fromBufferAttribute(positions, j).applyMatrix4(nail.matrixWorld);
              gap = Math.min(gap, slabs.distanceToPairedStickerSq(point, sticker));
            }
            expect(Math.sqrt(gap), alg + ' nail at ' + degrees).toBeLessThan(2.5);
          }
          let depth = 0;
          for (const {triangle} of sampler.sampleWithNail('index')) {
            for (const point of [triangle.a, triangle.b, triangle.c]) depth = Math.max(depth, slabs.cubeletDepth(point));
          }
          expect(depth, alg + ' ' + side + ' at ' + degrees).toBeLessThan(.1);
          expect(contour().fold).toBeLessThan(55);
          const pad = sampler.samplePoints('thumb', 'distal').find(p => p.vertex === thumb.vertex)!;
          expect(pad.point.distanceTo(thumb.point)).toBeLessThan(.5);
        }
      }
      for (const { group, single } of turns) { group.drop(); single.drop(); }
      for (let i = 0; i < 60; i++) rigs.forEach(rig => rig.tick(1000 / 60));
      for (const { index, home } of turns) {
        [index.root, index.mid, index.tip].forEach((j, i) => expect(j.quaternion.angleTo(home[i])).toBeLessThan(.00001));
      }
      expect(rigs[0].finishingPlayback).toBe(false);
    } finally {
      rigs.forEach(rig => rig.dispose());
      cubes.forEach(cube => cube.dispose());
    }
  });

  it.each([["F S'", 'R', 'L'], ["F' S", "L'", 'R']] as const)(
    '%s holds the free index while the final %s turns', async (alg, next, free) => {
      const cube = new Cube(3), rig = new HandsRig();
      try {
        const { x, y, z } = cube.table.groups;
        rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
        rig.setEnabled(true);
        await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
        let frame!: HandDiagnosticFrame;
        rig.subscribeDiagnostics(value => { frame = value; });
        const dt = 1000 / 60;
        rig.tick(dt);
        const pair = planCoaxialPlayback(parseNxnItems(alg)).fingerPairs.get(0)!;
        expect(rig.prepareLayerPair(pair)).toBe('wait');
        for (let i = 0; i < 20; i++) rig.tick(dt);
        expect(rig.prepareLayerPair(pair)).toBe('ready');
        rig.beginLayerPair(true);
        const turns = pair.moves.map(move => cube.table.convert(move)[0]);
        for (const { group } of turns) group.drag();
        for (let i = 1; i <= 30; i++) {
          for (const { group, twist } of turns) group.angle = twist * Math.PI / 2 * i / 30;
          rig.tick(dt);
        }
        const finger = frame.models[free].fingers.index;
        const joints = [finger.root, finger.mid, finger.tip];
        const landed = joints.map(j => j.quaternion.clone());
        for (const { group } of turns) group.drop();
        rig.tick(dt);
        expect(rig.layerPairReturning).toBeFalsy();
        const layers = [next === 'R' ? 2 : 0];
        const dir = cube.table.convert(new TwistAction(next))[0].twist > 0 ? 1 : -1;
        expect(rig.prepareTwist('x', layers, dir, 1)).toBe(false);
        rig.stageFollowing({ axis: 'x', layers, dir, quarters: 1 });
        expect(cube.twister.twist(new TwistAction(next), false, false, 30)).toBe(true);
        const skin = new FingerSurfaceSampler(frame.models[free]), slabs = new TurningSlabs();
        let movingFrames = 0;
        for (let i = 0; i < 100; i++) {
          const before = joints.map(j => j.quaternion.clone());
          tweener.update(1);
          rig.tick(dt);
          if (frame.active) {
            const change = Math.max(...joints.map((j, k) => j.quaternion.angleTo(before[k])));
            if (change > .001) movingFrames++;
            expect(change, 'return from the paired turn frame ' + i).toBeLessThan(.32);
            slabs.set({ axis: 'x', layers, angle: frame.active.angle }, 3);
            for (const { point } of skin.samplePoints('index')) expect(slabs.cubeletDepth(point)).toBeLessThan(.1);
            {
              const indexSkin = skin.sampleWithNail('index');
              for (const neighbor of ['thumb', 'middle'] as const) {
                const obstacle = new FingerObstacle(skin.sampleWithNail(neighbor));
                expect(obstacle.intersections(indexSkin), free + ' index against ' + neighbor).toBe(0);
              }
            }
          }
        }
        expect(movingFrames).toBe(0);
        expect(Math.max(...joints.map((j, k) => j.quaternion.angleTo(landed[k])))).toBeLessThan(.001);
        expect(frame.releasedFingers).toContainEqual(expect.objectContaining({ hand: free, finger: 'index', phase: 'held' }));
        expect(rig.finishingPlayback).toBe(false);
      } finally { rig.dispose(); cube.dispose(); }
    });

  it.each(['z', "z'", 'y', "y'", "z2'"])('%s keeps the two hands apart during the return', async alg => {
    const rig = new HandsRig(), cube = new Cube(3);
    try {
      const { x, y, z } = cube.table.groups;
      rig.attachCube({ order: 3, table: { groups: { x, y, z } }, twister: cube.twister });
      rig.setEnabled(true);
      await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
      let frame!: HandDiagnosticFrame;
      rig.subscribeDiagnostics(next => { frame = next; });
      rig.tick(0);
      const left = new FingerSurfaceSampler(frame.models.L), right = new FingerSurfaceSampler(frame.models.R);
      const cornerDigits = alg === 'z' ? ['index'] as const : alg === "z'" ? ['ring', 'pinky'] as const : FINGER_NAMES;
      expect(cube.twister.twist(new TwistAction(alg), false, false, 60)).toBe(true);
      let checked = 0;
      for (let i = 0; i < 260 && (cube.busy || rig.isRegripping); i++) {
        tweener.update(.96);
        rig.tick(16);
        if (cube.busy || !rig.isRegripping) continue;
        checked++;
        const obstacles = cornerDigits.map(name => new FingerObstacle(left.sampleWithNail(name)));
        for (const name of cornerDigits) {
          const surface = right.sampleWithNail(name);
          for (const [j, other] of obstacles.entries()) expect(other.intersections(surface),
            `${alg} return frame ${checked}: left ${cornerDigits[j]}, right ${name}`).toBe(0);
        }
      }
      expect(checked).toBeGreaterThan(0);
      expect(cube.busy || rig.isRegripping).toBe(false);
    } finally { rig.dispose(); cube.dispose(); }
  });
});

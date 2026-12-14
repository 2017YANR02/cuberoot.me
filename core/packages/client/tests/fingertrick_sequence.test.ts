import { expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Texture, type Material } from 'three';
import { SIZE } from '@/app/[lang]/sim/engine/define';
import Cube from '@/app/[lang]/sim/engine/nxn/cube';
import HandsRig from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { findPlans, readMoves, sampleAlg } from '@/app/[lang]/sim/fingertricks/search';
import { middle, sequence } from '@/app/[lang]/sim/fingertricks/sequence';

const alg = "U' r' R2 U' R2' D' R2 U R' U'D' R' U' R L' U' L R' U R U R' U2' R U R D R' U2 R D' R'";
const dir = process.env.SIM_MANO_DIR ?? fileURLToPath(new URL('../public/sim/hands/mano', import.meta.url));
const file = (side: number) => join(dir, side === -1 ? 'right.mano.json' : 'left.mano.json');
vi.mock('@/app/[lang]/sim/engine/hands/handModelMano', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handModelMano')>(),
  loadManoHand: async (side: 1 | -1, material: Material) =>
    buildManoHand(JSON.parse(readFileSync(file(side), 'utf8')), side, material),
}));
vi.mock('@/app/[lang]/sim/engine/hands/handModel', async original => ({
  ...await original<typeof import('@/app/[lang]/sim/engine/hands/handModel')>(), makeSkinDetailTexture: () => new Texture(),
}));
vi.mock('@/app/[lang]/sim/engine/hands/bakeHandTexture', () => ({
  bakeHandTextures: async () => ({ albedo: new Texture(), bump: new Texture(), rough: new Texture() }),
}));

it.skipIf(![1, -1].every(s => existsSync(file(s))))('drives the proposed fingers on the actual rig and finishes solved', async () => {
  const rig = new HandsRig();
  const cube = new Cube(3, false, { useStackKernel: false });
  const solved = cube.serialize();
  const player = sequence(cube, rig);
  try {
    const { x, y, z } = cube.table.groups;
    rig.attachCube({ order: 3, instancedRenderer: cube.instancedRenderer, table: { groups: { x, y, z } } });
    rig.setEnabled(true);
    await vi.waitFor(() => expect(rig.getLoadState().hands).toBe('ready'));
    const inputs = readMoves(sampleAlg);
    const auto = { L: 'auto', R: 'auto' } as const;
    const plans = findPlans(inputs, auto);
    plans.push(findPlans(inputs, auto, { 1: 'LIp', 9: 'RT' })[0]);
    for (const alg of ["U' r U' R' U R U r'", "U2 M2 D2' B S' E Rw' x y U z'", "F' U2 R U R' U2 F"]) {
      plans.push(findPlans(readMoves(alg), auto)[0]);
    }
    for (const alg of ["R' U R U R' U2' R U R D R' U2 R D' R'", "L' D L"]) {
      plans.push(findPlans(readMoves(alg), auto)[0]);
    }
    plans.push(findPlans(readMoves("R U R' U'"), { L: 'home', R: 'home' }, {}, { 2: { R: 'home', L: 'up' } })[0]);
    const regrip = vi.spyOn(rig, 'regrip');
    for (const plan of plans) {
      regrip.mockClear();
      for (const [index, step] of plan.steps.entries()) {
        const message = [index, step.take.move, step.code, step.entry.L, step.entry.R].join(' ');
        expect(player.sample(plan, index + .08), message).toBe(true);
        expect(player.sample(plan, middle(plan, index)), message).toBe(true);
        const g = step.driver;
        if (g.kind === 'flick' && g.style === 'lowerPush') expect(rig.activeGesture, message).toMatchObject(g);
        expect(rig.activeGesture, message).toMatchObject(g.kind === 'weld' ? g : { hand: g.hand, finger: g.finger });
        expect(player.sample(plan, index + 1)).toBe(true);
      }
      if (!plan.changes) expect(regrip).not.toHaveBeenCalled();
      player.release(true);
      expect(cube.serialize()).toBe(solved);
    }

    // Fixed-angle samples miss a return or reach compressed into the first turn frame.
    const playback = findPlans(readMoves(alg), auto)[0];
    expect(playback.changes).toBe(0);
    const demo = sequence(cube, rig, "U' L F L2 U' F L2 U R2 D B' F D' U2 R D R' x' z'");
    regrip.mockClear();
    expect(demo.sample(playback, 0)).toBe(true);
    let previous = rig.readHandGeometry()!;
    let position = 0;
    for (let frame = 0; position < playback.steps.length; frame++) {
      expect(frame).toBeLessThan(2400);
      const next = demo.advance(playback, position, 1000 / 60);
      if (next === null) throw Error('Cannot play at ' + position);
      const current = rig.readHandGeometry()!;
      for (const side of ['L', 'R'] as const) {
        for (const finger of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const) {
          const distance = current[side].fingers[finger].tip.distanceTo(previous[side].fingers[finger].tip);
          expect(distance, [position, side, finger].join(' ')).toBeLessThan(SIZE / 2);
        }
      }
      previous = current;
      position = next;
    }
    demo.release(true);
    expect(regrip).not.toHaveBeenCalled();
    expect(cube.complete).toBe(true);
  } finally {
    player.release();
    rig.dispose();
    cube.dispose();
  }
}, 40000);

it('keeps inspection out of the reconstruction search and uses the same 32 strokes as the workspace', async () => {
  const { fingertrickSolution } = await import('@/components/recon/fingertrickSolution');
  const { cleanReconAlgForPlayer } = await import('@cuberoot/shared/recon-completion');
  const { resolvePlans } = await import('@/app/[lang]/sim/fingertricks/plans');
  const full = cleanReconAlgForPlayer("x' z' // insp\n" + alg);
  const { solution, start, inspection } = fingertrickSolution(full);
  expect(start).toBe(2);
  expect(inspection).toBe("x' z'");
  expect(fingertrickSolution("y R y' U").solution).toBe("R y' U");
  const best = (text: string) => {
    const result = resolvePlans(text, { L: 'auto', R: 'auto' }, {});
    if (typeof result === 'string') throw Error(result);
    return result.plans[0];
  };
  const plan = best(solution);
  expect(plan.steps).toEqual(best(alg).steps);
  expect(plan.steps).toHaveLength(32);
  expect(plan.changes).toBe(0);
});

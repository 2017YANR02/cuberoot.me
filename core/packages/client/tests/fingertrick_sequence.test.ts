import { expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Texture, type Material } from 'three';
import Cube from '@/app/[lang]/sim/engine/nxn/cube';
import HandsRig from '@/app/[lang]/sim/engine/hands/handsRig';
import { buildManoHand } from '@/app/[lang]/sim/engine/hands/handModelMano';
import { findPlans, readMoves, sampleAlg } from '@/app/[lang]/sim/fingertricks/search';
import { middle, sequence } from '@/app/[lang]/sim/fingertricks/sequence';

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
    for (const plan of plans) {
      for (const [index, step] of plan.steps.entries()) {
        const message = [index, step.take.move, step.code, step.entry.L, step.entry.R].join(' ');
        expect(player.sample(plan, index + .08), message).toBe(true);
        expect(player.sample(plan, middle(plan, index)), message).toBe(true);
        const g = step.driver;
        expect(rig.activeGesture, message).toMatchObject(g.kind === 'weld' ? g : { hand: g.hand, finger: g.finger });
        expect(player.sample(plan, index + 1)).toBe(true);
      }
      player.release(true);
      expect(cube.serialize()).toBe(solved);
    }
  } finally {
    player.release();
    rig.dispose();
    cube.dispose();
  }
}, 20000);

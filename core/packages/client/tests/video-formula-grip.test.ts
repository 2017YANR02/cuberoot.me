import { afterEach, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { configureAlgFileLoader, type AlgFile } from '@cuberoot/shared/alg';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { conjugateSequence, facePermFor } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { analyzeVideoSolve, grips, observeVideoSolve } from '@/lib/video-recon/solve-analysis';

const libraries = JSON.parse(readFileSync(new URL('./fixtures/recon-workbook/libraries.json', import.meta.url), 'utf8')) as Record<string, AlgFile>;
const tPerm = "R U R' U' R' F R2 U' R' U' R U R' F'";
const sune = "R U R' U R U2 R'";
const reference = 'x';
const prefix = `F2 D' R2 L F B2 D R U R' L' U' L B U B' F' U' F ${sune}`;
const raw = [conjugateSequence(prefix, facePermFor("x'")), conjugateSequence(tPerm, facePermFor("y' x'"))].join(' ');
const yawMs = 333 + prefix.split(' ').length * 100 - 50;
const observation = () => {
  const steps = raw.split(' ').map((m, i) => ({frame_index: i * 3 + 10, state_moves: [m], geometry_option_index: 0}));
  const record = observeVideoSolve(invertMoveString(raw), steps, [], 30, 0, 5);
  record.estimatedGrip = grips.find(g => g.rotation === '')!;
  record.core.events = [{token: conjugateSequence('y', facePermFor("x'"))!, tMs: yawMs, angleRad: Math.PI / 2, regripOnly: true}];
  return record;
};
afterEach(() => configureAlgFileLoader(null));

it('uses the executed T perm after a measured yaw to recover a tilted opening', async () => {
  configureAlgFileLoader(async (_, set) => set === 'pll' ? libraries.pll : {...libraries[set], cases: []});
  const record = observation();
  const automatic = await analyzeVideoSolve(record, undefined, 'en');
  expect(automatic?.solved).toBe(true);
  expect(facePermFor(automatic!.cameraOpeningRotation)).toEqual(facePermFor(reference));
  const referenceSolve = await analyzeVideoSolve(record, reference, 'en');
  expect(automatic?.result.lines).toEqual(referenceSolve?.result.lines);
  expect(automatic?.result.lines.at(-1)?.label).toBe('PLL-T');
  expect((await analyzeVideoSolve(record, '', 'en'))?.cameraOpeningRotation).toBe('');
});

it('recovers the same opening from a non-identity camera estimate', async () => {
  configureAlgFileLoader(async (_, set) => libraries[set]);
  const record = observation();
  record.estimatedGrip = grips.find(g => g.rotation === 'z')!;
  const result = await analyzeVideoSolve(record, undefined, 'zh');
  expect(facePermFor(result!.cameraOpeningRotation)).toEqual(facePermFor(reference));
});

it('does not use a later formula to bridge an uncertain rotation', async () => {
  const record = observation();
  record.uncertain.push({startMs: 80, endMs: 160});
  configureAlgFileLoader(async () => { throw new Error('offline'); });
  const fallback = await analyzeVideoSolve(record, undefined, 'en');
  configureAlgFileLoader(async (_, set) => libraries[set]);
  const result = await analyzeVideoSolve(record, undefined, 'en');
  expect(result?.cameraOpeningRotation).toBe(fallback?.cameraOpeningRotation);
  expect(result?.cameraOpeningRotation).not.toBe(reference);
});

function useFormulas(oll: string[], pll: string[]) {
  configureAlgFileLoader(async (_, set) => {
    const file = libraries[set];
    const name = set === 'oll' ? 'OLL 27' : 'T';
    const entries = set === 'oll' ? oll : set === 'pll' ? pll : [];
    return {...file, cases: file.cases.filter(c => c.name === name).map(c =>
      ({...c, algs: [entries.map(alg => ({alg}))]}))};
  });
}

it('uses OLL to resolve two equally valid PLL orientations', async () => {
  const record = observation();
  const alternatives = [tPerm, conjugateSequence(tPerm, facePermFor('y2'))!];
  useFormulas([], alternatives);
  expect((await analyzeVideoSolve(record, undefined, 'en'))?.cameraOpeningRotation).toBe('');
  useFormulas([sune], alternatives);
  expect((await analyzeVideoSolve(record, undefined, 'en'))?.cameraOpeningRotation).toBe(reference);
});

it('keeps the estimate when OLL and PLL imply different openings', async () => {
  useFormulas([conjugateSequence(sune, facePermFor('y2'))!], [tPerm]);
  expect((await analyzeVideoSolve(observation(), undefined, 'en'))?.cameraOpeningRotation).toBe('');
});

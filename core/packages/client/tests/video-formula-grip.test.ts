import { afterEach, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { configureAlgFileLoader, type AlgFile } from '@cuberoot/shared/alg';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { conjugateSequence, facePermFor } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { axisAngle, multiply } from '@/lib/video-recon/engine/cube-motion';
import { buildColorTimeline, stateAtFrame } from '@/lib/video-recon/engine/cube-colors';
import type { MeasuredCubeFrame } from '@/lib/video-recon/engine/projected-cube';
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

function filmedSolve(yaw: number, tilt: number) {
  // Last pair goes in from F. The opposite grip would require B turns.
  const moves = `F2 D' R2 L F B2 D R U R' L' U' L L U L' F' U' F ${sune} ${tPerm}`;
  const scramble = invertMoveString(moves);
  const steps = moves.split(' ').map((m, i) => ({frame_index: 3 + i * 3, state_moves: [m], geometry_option_index: 0}));
  const track = buildColorTimeline(scramble, steps);
  const rotation = multiply(axisAngle([tilt * Math.PI / 180, 0, 0]), axisAngle([0, 0, yaw * Math.PI / 180]));
  const rows = Array.from({length: steps.length * 3 + 1}, (_, frame): MeasuredCubeFrame => ({
    frame, timestamp: frame / 30,
    pose: {rotation, state: stateAtFrame(track, frame, true)!, axis: 0, angles: [0, 0, 0]},
  }));
  return observeVideoSolve(scramble, steps, rows, 30, 0, 5);
}

it('keeps the front face through small camera yaw from the measured pose to final notation', async () => {
  useFormulas([], [tPerm]);
  for (const yaw of [-30, -1, 0, 1, 10, 25, 30]) {
    const record = filmedSolve(yaw, yaw % 2 ? 60 : 90);
    expect(record.estimatedGrip?.rotation).toBe('');
    const result = await analyzeVideoSolve(record, undefined, 'en');
    expect(result?.result.inspection).toBe('');
    expect(result?.result.lines.at(-1)?.moves.join(' ')).toBe(tPerm);
  }
});

it.each([
  {mode: 'multiple', yaw: 100},
  {mode: 'multiple', yaw: 180},
  {mode: 'conflict', yaw: 100},
])('scores verified alternatives for $mode formula matches at yaw $yaw', async ({mode, yaw}) => {
  const rotated = (moves: string) => conjugateSequence(moves, facePermFor('y2'))!;
  if (mode === 'multiple') useFormulas([], [tPerm, rotated(tPerm)]);
  else useFormulas([rotated(sune)], [tPerm]);
  const record = filmedSolve(yaw, 75);
  expect(record.estimatedGrip?.rotation).not.toBe('');
  const result = await analyzeVideoSolve(record, undefined, 'en');
  expect(result?.result.inspection).toBe('');
  expect(result?.result.lines.at(-1)?.moves.join(' ')).toBe(tPerm);
});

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

it('matches the PLL through an extra turn and undo, retaining both time points', async () => {
  useFormulas([], [tPerm]);
  const record = observation();
  const index = prefix.split(' ').length + 2;
  const extra = conjugateSequence("B B'", facePermFor("y' x'"))!.split(' ');
  const start = record.moves[index - 1].ts;
  record.moves.splice(index, 0, ...extra.map((m, i) => ({m, ts: start + 25 * (i + 1)})));
  const result = await analyzeVideoSolve(record, undefined, 'en');
  expect(result?.cameraOpeningRotation).toBe(reference);
  const line = result?.result.lines.at(-1);
  expect(line?.libraryCorrection?.algorithm).toBe(tPerm);
  const waste = line?.moveRanges?.filter((_, i) => line.wasteGroups?.[i] != null);
  expect(waste?.map(r => [r.token, r.ts + record.solveStartMs])).toEqual([['B', start + 25], ["B'", start + 50]]);
});

it('matches a normal F2L pair using the same library as the smart cube', async () => {
  configureAlgFileLoader(async (_, set) => set === 'f2l' ? libraries.f2l : {...libraries[set], cases: []});
  const result = await analyzeVideoSolve(observation(), reference, 'en');
  const pairs = result?.result.lines.filter(l => l.kind === 'f2l' && !l.label?.includes('/'));
  expect(pairs?.some(l => !!l.libraryCorrection)).toBe(true);
});

it('rewrites the Gc with its implicit final AUF', async () => {
  const gc = "R2 U' R U' R U R' U R2 D' U R U' R' D U'";
  configureAlgFileLoader(async (_, set) => ({...libraries[set], cases: set === 'pll'
    ? libraries.pll.cases.filter(c => c.name === 'Gc').map(c => ({...c, algs: [[{alg: gc}]]})) : []}));
  const first = "R2' U'";
  // The player regrips x before the wide turn. Subsequent notifications
  // are still named against the starting centers.
  const last = "Lw U' R U R' U R2 E B U' B' E'";
  const before = prefix + ' U ' + first;
  const tokens = (before + ' ' + conjugateSequence(last, facePermFor("x'"))).split(' ');
  const steps = tokens.map((m, i) => ({frame_index: 3 * (i + 1), state_moves: [m], geometry_option_index: 0}));
  const record = observeVideoSolve(invertMoveString(tokens.join(' ')), steps, [], 30, 0, 8);
  record.core.events = [{token: 'x', tMs: before.split(' ').length * 100 + 50, angleRad: Math.PI / 2, regripOnly: true}];
  const result = await analyzeVideoSolve(record, '', 'en');
  const line = result?.result.lines.at(-1);
  expect(line?.libraryCorrection?.implicitAuf?.after).toBe("U'");
  expect(line?.moves.join(' ')).toBe('U ' + gc);
  expect(line?.moveRanges?.at(-1)?.endTs).toBe(record.moves.at(-1)!.ts - record.solveStartMs);
});

it('writes a split-slice H perm as the library M turns with the recorded end time', async () => {
  const hPerm = 'M2 U M2 U2 M2 U M2';
  configureAlgFileLoader(async (_, set) => ({...libraries[set], cases: set === 'pll'
    ? libraries.pll.cases.filter(c => c.name === 'H').map(c => ({...c, algs: [[{alg: hPerm}]]})) : []}));
  const tokens = [...prefix.split(' '), 'U'];
  const events = [];
  for (const token of hPerm.split(' ')) {
    if (token === 'M2') {
      tokens.push('R2', 'L2');
      events.push({token: 'x2', tMs: tokens.length * 100 + 25, angleRad: Math.PI, regripOnly: true});
    } else {
      tokens.push(events.length % 2 ? token.replace('U', 'D') : token);
    }
  }
  const steps = tokens.map((m, i) => ({frame_index: 3 * (i + 1), state_moves: [m], geometry_option_index: 0}));
  const record = observeVideoSolve(invertMoveString(tokens.join(' ')), steps, [], 30, 0, 8);
  record.core.events = events;
  const result = await analyzeVideoSolve(record, '', 'en');
  const line = result?.result.lines.at(-1);
  expect(line?.libraryCorrection?.algorithm).toBe(hPerm);
  expect(line?.moves.join(' ')).toContain(hPerm);
  expect(line?.moveRanges?.at(-1)?.endTs).toBe(record.moves.at(-1)!.ts - record.solveStartMs + 25);
});

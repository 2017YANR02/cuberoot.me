import { expect, it } from 'vitest';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { gridFrame } from '@/lib/video-recon/multi/grid-observation';
import { observeGrid, outerActions } from '@/lib/video-recon/multi/grid-readout';
import { gridTrajectory } from '@/lib/video-recon/multi/grid-trajectory';
import { readLastLayerRows } from '@/lib/video-recon/multi/last-layer';
import { challengeLayer } from '@/lib/video-recon/multi/last-layer-challenge';
import { layerPlan } from '@/lib/video-recon/multi/last-layer-plans';
import { layerControls, renderLayer } from '../scripts/video-recon-data/last-layer-sim.mts';

const plan = (path: string) => layerPlan('test', 'U', path,
  path.split(' ').map(t => outerActions.find(a => a.token === t)!));
function observations(path: string) {
  return plan(path).states.map(s => {
    const votes = new Float32Array(54 * 6);
    s.forEach((c, i) => { votes[6 * i + c] = 1; });
    return votes;
  });
}

it('requires the actual intermediate state to order opposite layers', () => {
  const path = "R U D' F", candidate = plan(path);
  const hidden = observations(path);
  hidden[2].fill(0);
  expect(challengeLayer(candidate, observations(path))[1].swapped).toBeGreaterThan(0);
  expect(challengeLayer(candidate, observations("R D' U F"))[1].swapped).toBeLessThan(0);
  expect(challengeLayer(candidate, hidden)[1].swapped).toBe(0);
});

it('tests preceding observations even when later frames strongly support the same ending', () => {
  const candidate = plan('R U F L B R D');
  const votes = observations('R F U L B R D');
  for (const row of votes.slice(3)) for (let k = 0; k < row.length; k++) row[k] *= 10;
  expect(challengeLayer(candidate, votes)[1].leading).toBeLessThan(0);
});

const puzzle = cubeGeometry(5);
const base = "R U R' U' R' F R2 U' R' U' R U R' F'".split(' ');
const controls = layerControls(base);
const progress = () => {};

/** Use the actual simulator's mesh and recover the camera from RGBA. No
 * renderer matrix or token reaches the analyzer. The recovery control has
 * the exact same starting and solved states as the base sequence. */
function sample(tokens: string[]) {
  const frames = Array.from(renderLayer(puzzle, tokens, 7376), f => gridFrame(f, 384, undefined, 5));
  const track = gridTrajectory(frames, 5, progress);
  expect(track).toHaveLength(frames.length);
  return observeGrid(puzzle, track!);
}

it('reports only a timed suffix and ignores an unrelated full-solve scramble', () => {
  const rows = sample(base);
  const read = (text: string) => readLastLayerRows(rows, puzzle, text, progress, true);
  const result = read('');
  expect(result).toMatchObject({ status: 'partial', segment: { kind: 'suffix' } });
  const { moves, segment } = result!;
  expect(moves.map(m => m.token)).toEqual(base);
  expect(read("Uw R2 F' U2")?.moves).toEqual(moves);
  expect(playTurns(puzzle, [...puzzle.parse(segment!.setup), ...base])).toEqual(puzzle.solved);
  let start = 4 / 30;
  for (const [i, move] of moves.entries()) {
    const duration = (move.token.endsWith('2') ? 4 : 3) / 30;
    expect(move.start).toBeGreaterThanOrEqual(moves[i - 1]?.end ?? 0);
    expect(move.end).toBeGreaterThan(move.start);
    expect(Math.abs((move.start + move.end - duration) / 2 - start)).toBeLessThan(.11);
    start += duration;
  }
  expect(readLastLayerRows(rows.slice().reverse(), puzzle, '', progress, true)).toBeUndefined();
}, 15000);

it.each(['undo', 'swap', 'wide'] as const)('rejects the nominal PLL after a %s in the middle', key => {
  const rows = sample(controls[key]);
  expect(readLastLayerRows(rows, puzzle, '', progress, true)).toBeUndefined();
}, 15000);

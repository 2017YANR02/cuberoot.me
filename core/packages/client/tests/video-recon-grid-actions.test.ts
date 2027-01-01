import { expect, it } from 'vitest';
import { meetFrontiers, orientedBoardKey } from '@/lib/video-recon/multi/cube-frontier';
import { joinSweeps } from '@/lib/video-recon/multi/grid-sweep-verify';
import type { SweepPoint } from '@/lib/video-recon/multi/grid-sweep';
import { cubeGeometry, rigidOrientations } from '@/lib/video-recon/multi/cube-geometry';
import { applyTurn, playTurns } from '@/lib/video-recon/multi/geometry';
import { gridHalf, gridInverse, halfTurnLabel } from '@/lib/video-recon/multi/grid-actions';
import { outerActionsFor, reduced, type GridEvidence } from '@/lib/video-recon/multi/grid-readout';
import { gridSearch } from '@/lib/video-recon/multi/grid-search';
import { disambiguateGridAliases, gridSupport, reliableGridRange } from '@/lib/video-recon/multi/grid-verify';

// Exact colour observations, one frame apart, with no interpolated sweeps.
// The search receives only the observations, never the expected actions.
function observations(order: number, sequence: string) {
  const puzzle = cubeGeometry(order);
  const actions = outerActionsFor(order);
  const expected = puzzle.parse(sequence);
  let state = reduced.solved;
  const states = [state];
  for (const token of expected.slice().reverse()) {
    const action = actions.find(t => t.token === token)!;
    const current = state;
    state = Uint8Array.from(action.to, i => current[i]);
    states.unshift(state);
  }
  const rows = states.map((s, i) => {
    const fixed = new Float32Array(54 * 6).fill(-.62);
    for (let k = 0; k < 54; k++) fixed[6 * k + s[k]] = .38;
    return { frame: { time: i / 30 }, fixed, mass: 54, centerScore: 27,
      counts: new Float32Array(54).fill(1), visible: new Float32Array(54).fill(1) } as GridEvidence;
  });
  const solve = (penalty: number) => {
    const { layers } = gridSearch(rows, expected.length, () => {}, { actions, maximum: 1, penalty, prior: 0 });
    return gridSupport(rows, layers[0][0], actions);
  };
  return { rows, expected, primary: solve(2.1), alternate: solve(1.75) };
}

it.each([4, 5, 6, 7])('keeps successive perpendicular wide turns in the order %i confidence range', order => {
  const { rows, expected, primary, alternate } = observations(order, (order - 1) + 'Rw ' + (order - 1) + "Uw R F U L D");
  expect(primary.steps.map(s => s.token)).toEqual(expected);
  expect(reliableGridRange(rows, primary, alternate)?.first).toBe(0);
});

it.each([5, 6, 7])('accepts a single-frame middle block quarter turn on order %i', order => {
  const { expected, primary } = observations(order, '2-' + (order - 1) + "Rw 2-" + (order - 1) + "Uw' R F U");
  expect(primary.steps.map(s => s.token)).toEqual(expected);
});

function resolve(order: number, projection: string, observed: string) {
  const puzzle = cubeGeometry(order);
  const turn = puzzle.turns.find(t => t.token === puzzle.parse(observed)[0])!;
  const state = playTurns(puzzle, [turn.inverse]);
  const fullValues = new Float32Array(state.length * 6);
  const fullCounts = new Float32Array(state.length).fill(2);
  for (let i = 0; i < state.length; i++) fullValues[6 * i + state[i]] = 2;
  return disambiguateGridAliases(puzzle, [{ fullValues, fullCounts } as GridEvidence],
    [{ token: projection, from: 0, to: 1 }]).steps[0].token;
}

it('distinguishes the two inner slices of M on order 4', () => {
  expect(resolve(4, 'M', '2L')).toBe('2L');
  expect(resolve(4, 'M', "2R'")).toBe("2R'");
});

it('cannot replace an outer action with a different exact reduced permutation', () => {
  expect(resolve(4, 'R', '3Rw')).not.toBe('3Rw');
  expect(resolve(5, '4Rw', 'R')).toBe('4Rw');
});

it('uses the physical half turn for either sweep direction and leaves depth numbers intact', () => {
  const puzzle = cubeGeometry(6);
  const action = (token: string) => puzzle.turns.find(t => t.token === token)!;
  for (const root of ['2R', '2-5Rw', '3Uw']) {
    expect(gridHalf(action(root + "'"))).toBe(false);
    expect(halfTurnLabel(action(root + "'"))).toBe(root + '2');
    for (const suffix of ['2', "2'"]) {
      const turn = action(root + suffix);
      expect(gridHalf(turn)).toBe(true);
      expect(gridInverse(turn)).toBe(root + '2');
      expect(playTurns(puzzle, [turn.token, gridInverse(turn)])).toEqual(puzzle.solved);
    }
  }
});

it.each([2, 4, 5, 6, 7])('matches other grips but rejects a hidden sticker mismatch on order %i', order => {
  const puzzle = cubeGeometry(order);
  const rotations = rigidOrientations(puzzle);
  const key = orientedBoardKey(rotations, order);
  const start = { state: playTurns(puzzle, puzzle.parse("R U2 F'")) };
  const other = rotations.map(turn => ({ state: applyTurn(start.state, turn) }));
  expect(meetFrontiers([start], other, key, () => 1, rotations).matches).toBe(24);
  const bad = { state: start.state.slice() };
  bad.state[bad.state.length - 1] = (bad.state.at(-1)! + 1) % 6;
  // Deliberately collide the lookup keys. The full state must still be checked.
  expect(meetFrontiers([start], [bad], () => 0, () => 1, rotations).matches).toBe(0);
});

it('keeps the actual frame boundaries and direction when only lower-ranked camera paths join', () => {
  const cube = cubeGeometry(5);
  const frames = () => Array.from({ length: 8 }, (): SweepPoint[] => []);
  const front = frames(), back = frames();
  const state = (alg: string) => playTurns(cube, cube.parse(alg));
  const turn = (token: string) => cube.turns.find(t => t.token === token)!;
  const start = { index: 7, state: state('R U'), score: 0, gain: 0 };
  const finish = { index: 7, state: cube.solved, score: 0, gain: 0 };
  // Original frame 2 is frame 5 in the input read in reverse.
  front[5] = [{ ...start, index: 5, score: 9 },
    { index: 5, state: state('R'), next: start, score: 1, gain: 1, action: turn('U') }];
  back[2] = [{ ...finish, index: 2, score: 9 },
    { index: 2, state: state('R'), next: finish, score: 1, gain: 1, action: turn("R'") }];
  expect(joinSweeps(front, back)?.map(row => [row.index, row.token]))
    .toEqual([[0, "U'"], [2, "R'"], [7, undefined]]);
  back[2].pop();
  expect(joinSweeps(front, back)).toBeUndefined();
});

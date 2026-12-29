import { expect, it } from 'vitest';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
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

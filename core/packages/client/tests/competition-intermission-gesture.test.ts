import { describe, expect, it } from 'vitest';
import { cubeMove } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import { competitionIntermissionGesture } from '@/components/competitions/competition-intermission-gesture';

const adjacentFaces = { U: 'RFLB', R: 'UFDB', F: 'URDL', D: 'RFLB', L: 'UFDB', B: 'URDL' };
const cycle = (right: string, up: string) => [right, up, right + "'", up + "'"];
const undo = (right: string, up: string) => [up, right, up + "'", right + "'"];

describe('competition intermission gestures', () => {
  it.each([false, true])('recognizes the gesture with all 24 grips and returns to solved (next gesture enabled: %s)', allowNext => {
    for (const [right, adjacent] of Object.entries(adjacentFaces)) {
      for (const up of adjacent) {
        const observe = competitionIntermissionGesture(allowNext);
        const moves = [...cycle(right, up), ...undo(right, up)];
        let facelets = SOLVED_SMART_CUBE_FACELETS;
        expect(moves.map((move, idx) => {
          facelets = cubeMove(facelets, move);
          return observe(move, idx * 100, facelets === SOLVED_SMART_CUBE_FACELETS);
        })).toEqual([
          null, null, null, null, null, null, null, 'replay',
        ]);
        expect(facelets).toBe(SOLVED_SMART_CUBE_FACELETS);
      }
    }
  });

  it('rejects opposite faces, the old double cycle and a change of grip halfway through', () => {
    for (const moves of [
      [...cycle('F', 'B'), ...undo('F', 'B')],
      [...cycle('R', 'U'), ...cycle('R', 'U')],
      ['R', "U'", "R'", 'U', 'R', "U'", "R'", 'U'],
      [...cycle('R', 'U'), ...undo('F', 'D')],
    ]) {
      const observe = competitionIntermissionGesture(false);
      expect(moves.map((move, idx) => observe(move, idx * 100, false))).not.toContain('replay');
    }
  });

  it('restarts from the first turn after a pause or disconnect', () => {
    const fourTurns = cycle('B', 'R');
    for (const disconnect of [true, false]) {
      const observe = competitionIntermissionGesture(true);
      fourTurns.forEach((move, idx) => observe(move, idx * 100, false));
      if (disconnect) observe(null, 350, false);
      const start = disconnect ? 400 : 1400;
      const fullGesture = [...fourTurns, ...undo('B', 'R')];
      const results = fullGesture.map((move, idx) => observe(move, start + idx * 100, false));
      expect(results).toEqual([null, null, null, null, null, null, null, 'replay']);
    }
  });

  it('starts next only in Weekly Arena when the second turn leaves the cube solved', () => {
    const observe = competitionIntermissionGesture(true);
    expect(observe("L'", 100, false)).toBeNull();
    expect(observe('L', 250, false)).toBeNull();
    expect(observe('U', 400, false)).toBeNull();
    expect(observe("U'", 550, true)).toBe('next');
    const formal = competitionIntermissionGesture(false);
    expect(formal("L'", 100, false)).toBeNull();
    expect(formal('L', 250, true)).toBeNull();
  });
});

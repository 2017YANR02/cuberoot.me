import { expect, it } from 'vitest';
import { Alg } from 'cubing/alg';
import { MIDDLE_RIGHT } from '../app/[lang]/tutorial/lbl/content';
import { practiceNextMove, practiceCompletedMoves, practiceRecoveryMoves, practiceAlgFinished, practiceGoalAllowsCompletion } from '../app/[lang]/tutorial/lbl/practice-next-move';
import { practiceState, practiceTargetStates } from '../app/[lang]/tutorial/lbl/practice-state';

it('requires the final teaching move even if the piece goal is reached earlier', () => {
  const moves = MIDDLE_RIGHT.split(' ');
  expect(practiceAlgFinished(MIDDLE_RIGHT, moves.slice(0, -1).join(' '))).toBe(false);
  expect(practiceAlgFinished(MIDDLE_RIGHT, MIDDLE_RIGHT)).toBe(true);
  expect(practiceAlgFinished(MIDDLE_RIGHT, `${MIDDLE_RIGHT} F`)).toBe(false);
  expect(practiceAlgFinished(MIDDLE_RIGHT, `${MIDDLE_RIGHT} y`)).toBe(true);
});

it('allows off-path goals while preserving the final on-path teaching move', () => {
  const prefix = MIDDLE_RIGHT.split(' ').slice(0, -1).join(' ');
  expect(practiceGoalAllowsCompletion(MIDDLE_RIGHT, prefix)).toBe(false);
  expect(practiceGoalAllowsCompletion(MIDDLE_RIGHT, MIDDLE_RIGHT)).toBe(true);
  // Top-layer adjustments preserve the inserted middle edge and the lower layers.
  const alternative = `${MIDDLE_RIGHT} U2`;
  expect(practiceAlgFinished(MIDDLE_RIGHT, alternative)).toBe(false);
  expect(practiceGoalAllowsCompletion(MIDDLE_RIGHT, alternative)).toBe(true);
  // Exceeding the recovery limit must not veto a subsequently achieved goal.
  const errors = 'F D R B L U F D R B L U';
  expect(practiceRecoveryMoves(MIDDLE_RIGHT, `${MIDDLE_RIGHT} ${errors}`).length).toBeGreaterThanOrEqual(10);
  const longAlternative = `${MIDDLE_RIGHT} ${errors} ${new Alg(errors).invert()} U2`;
  expect(practiceGoalAllowsCompletion(MIDDLE_RIGHT, longAlternative)).toBe(true);
});

it('pops incorrect turns in reverse order and resumes the original alg', () => {
  const alg = "R U R' U'";
  expect(practiceRecoveryMoves(alg, 'R F D')).toEqual(["D'", "F'"]);
  expect(practiceRecoveryMoves(alg, "R F D D'")).toEqual(["F'"]);
  expect(practiceNextMove(alg, "R F D D'")).toBe("F'");
  expect(practiceRecoveryMoves(alg, "R F D D' F'")).toEqual([]);
  expect(practiceNextMove(alg, "R F D D' F'")).toBe('U');
  expect(practiceRecoveryMoves('R2 U', 'R')).toEqual([]);
  expect(practiceNextMove('R2 U', 'R')).toBe('R');
});

it('still accepts explicit rotations, without requiring them as the next action', () => {
  const moves = MIDDLE_RIGHT.split(' ');
  for (let i = 0; i <= moves.length; i++) {
    if (/^[xyz]/.test(moves[i] ?? '')) {
      expect(practiceNextMove(MIDDLE_RIGHT, moves.slice(0, i).join(' '))).not.toMatch(/^[xyz]/);
    } else expect(practiceNextMove(MIDDLE_RIGHT, moves.slice(0, i).join(' '))).toBe(moves[i]);
  }
});

it('finishes insertion and x/y/z examples using layer turns only', () => {
  const colors = Array.from({ length: 54 }, (_, i) => String(i));
  for (const alg of [MIDDLE_RIGHT, "x R U x' F", "y R U y' L", "z U R z' D", "y2 R2 U", "x' F U"]) {
    const history: string[] = [];
    for (let i = 0; i < 40; i++) {
      const move = practiceNextMove(alg, history.join(' '));
      if (!move) break;
      expect(move).not.toMatch(/^[xyz]/);
      history.push(move);
    }
    expect(practiceNextMove(alg, history.join(' '))).toBeUndefined();
    expect(practiceTargetStates(colors, alg).has(practiceState(colors, history.join(' ')))).toBe(true);
  }
});

it('confirms a skipped rotation only after the following turn', () => {
  expect(practiceCompletedMoves('R y U', 'R')).toBe(1);
  expect(practiceNextMove('R y U', 'R')).toBe('U');
  expect(practiceCompletedMoves('R y U', 'R U')).toBe(3);
});

it('guides the corner exercise rotation before its first turn', () => {
  const alg = "y' R U R' U'";
  const options = { showRotations: true };
  expect(practiceNextMove(alg, '', options)).toBe("y'");
  expect(practiceCompletedMoves(alg, '', options)).toBe(0);
  expect(practiceNextMove(alg, "y'", options)).toBe('R');
  expect(practiceCompletedMoves(alg, "y'", options)).toBe(1);
  const equivalentTurn = practiceNextMove(alg, '')!;
  expect(practiceRecoveryMoves(alg, equivalentTurn)).toEqual([]);
  expect(practiceCompletedMoves(alg, equivalentTurn, options)).toBe(2);
});

it.each([
  ['d', 'd', 'U'],
  ["d'", "d'", "U'"],
  ['d2', 'd2', 'U2'],
  ['Dw', 'd', 'U'],
])('shows %s as a wide turn and accepts the equivalent outer turn', (notation, hint, equivalent) => {
  const alg = `${notation} y' R2`;
  expect(practiceNextMove(alg, '')).toBe(hint);
  expect(practiceCompletedMoves(alg, equivalent)).toBe(1);
  expect(practiceRecoveryMoves(alg, equivalent)).toEqual([]);
});

it.each([
  ['d', 'D', 'E'],
  ['d', 'E', 'D'],
  ["d'", "D'", "E'"],
  ['r', "M'", 'R'],
  ['y f', 'R', "M'"],
])('accepts part of %s and points to the remaining layer', (alg, first, remaining) => {
  expect(practiceCompletedMoves(alg, first)).toBe(0);
  expect(practiceRecoveryMoves(alg, first)).toEqual([]);
  expect(practiceNextMove(alg, first)).toBe(remaining);
  expect(practiceAlgFinished(alg, `${first} ${remaining}`)).toBe(true);
});

it('tracks both layers of a wide half turn and keeps valid partial progress after a mistake', () => {
  expect(practiceRecoveryMoves('d2', "D' E")).toEqual([]);
  expect(practiceNextMove('d2', "D' E")).toBe("D'");
  expect(practiceNextMove('d2', 'D2 E')).toBe('E');
  expect(practiceRecoveryMoves('d2', 'D2 E F')).toEqual(["F'"]);
  expect(practiceNextMove('d2', "D2 E F F'")).toBe('E');
  expect(practiceAlgFinished('d2', 'D2 E E')).toBe(true);
  expect(practiceRecoveryMoves('d', "D'")).toEqual(['D']);
});

it('matches equivalent states and recovers an off-path turn without resetting', () => {
  expect(practiceNextMove(MIDDLE_RIGHT, "R R' U")).toBe('R');
  expect(practiceNextMove(MIDDLE_RIGHT, 'U F')).toBe("F'");
  expect(practiceNextMove(MIDDLE_RIGHT, "U F F'")).toBe('R');
  expect(practiceNextMove(MIDDLE_RIGHT, 'U R2')).toBe("R2'");
});

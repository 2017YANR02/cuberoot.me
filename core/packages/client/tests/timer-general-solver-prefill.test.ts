import { describe, expect, it } from 'vitest';
import { prefillGeneralSolverScramble } from '@cuberoot/timer-ui/TimerGeneralSolverModal';

describe('prefillGeneralSolverScramble', () => {
  it('prefills valid 3x3 face-turn scrambles for 3x3 and subset events', () => {
    const scramble = "R U R' U' F2 L D B2";
    expect(prefillGeneralSolverScramble('333', `  ${scramble}  `)).toBe(scramble);
    expect(prefillGeneralSolverScramble('333oh', scramble)).toBe(scramble);
    expect(prefillGeneralSolverScramble('zbll', scramble)).toBe(scramble);
    expect(prefillGeneralSolverScramble('custom', scramble)).toBe(scramble);
  });

  it('skips non-3x3 events and invalid or wide-turn scrambles', () => {
    expect(prefillGeneralSolverScramble('222', "R U' F2 R2 U'")).toBe('');
    expect(prefillGeneralSolverScramble('444', "R U Rw2 F'")).toBe('');
    expect(prefillGeneralSolverScramble('333bld', "R U F' Rw Uw2")).toBe('');
    expect(prefillGeneralSolverScramble('333', '   ')).toBe('');
  });
});

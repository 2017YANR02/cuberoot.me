import { describe, expect, it } from 'vitest';
import { withSolveTabScramble } from '@/app/[lang]/scramble/_components/SolveTabs';

describe('withSolveTabScramble', () => {
  it('appends underscore-encoded scramble to 3x3 solve tabs without losing existing query params', () => {
    expect(withSolveTabScramble('/scramble/analyzer?tool=cfop&event=333', " R U  R' U' "))
      .toBe("/scramble/analyzer?tool=cfop&event=333&scramble=R_U_R'_U'");
    expect(withSolveTabScramble('/scramble/solver?event=333', 'F2 L D'))
      .toBe('/scramble/solver?event=333&scramble=F2_L_D');
  });

  it('leaves href unchanged when scramble is empty or whitespace', () => {
    expect(withSolveTabScramble('/scramble/analyzer?tool=fmc&event=333', '')).toBe('/scramble/analyzer?tool=fmc&event=333');
    expect(withSolveTabScramble('/scramble/analyzer?tool=fmc&event=333', '   ')).toBe('/scramble/analyzer?tool=fmc&event=333');
  });
});

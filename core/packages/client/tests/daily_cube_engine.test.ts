import { describe, expect, it } from 'vitest';
import {
  ALL_MOVES,
  analyzeAlignment,
  applyMove,
  applyMoves,
  computeSmartHint,
  editionForDate,
  findOptimalSolutionUpTo,
  generateExactParScramble,
  getDailyChallenge,
  invertMoves,
  isExactOptimalDepth,
  isSolved,
  simplifyMoves,
  SOLVED_STATE,
  type MoveId,
} from '@/lib/daily-cube-engine';

describe('daily-cube-engine 3x3 mathematics', () => {
  it('satisfies group identities for all 18 HTM moves', () => {
    for (const move of ALL_MOVES) {
      const once = applyMove(SOLVED_STATE, move);
      expect(once).not.toBe(SOLVED_STATE);

      // Quarter turns have order 4; half turns have order 2.
      const order = move.endsWith('2') ? 2 : 4;
      let cur = SOLVED_STATE;
      for (let i = 0; i < order; i++) cur = applyMove(cur, move);
      expect(cur).toBe(SOLVED_STATE);
    }

    // Opposite faces commute.
    expect(applyMoves(SOLVED_STATE, ['R', 'L'])).toBe(applyMoves(SOLVED_STATE, ['L', 'R']));
    expect(applyMoves(SOLVED_STATE, ['U', "D'"])).toBe(applyMoves(SOLVED_STATE, ["D'", 'U']));
    expect(applyMoves(SOLVED_STATE, ['F2', 'B'])).toBe(applyMoves(SOLVED_STATE, ['B', 'F2']));

    // Adjacent faces do not commute.
    expect(applyMoves(SOLVED_STATE, ['R', 'U'])).not.toBe(applyMoves(SOLVED_STATE, ['U', 'R']));
  });

  it('matches known 3x3 algorithm orders (sexy move = 6, T-perm = 2, Sune = 6)', () => {
    const sexy: MoveId[] = ['R', 'U', "R'", "U'"];
    let cur = SOLVED_STATE;
    for (let i = 0; i < 6; i++) {
      if (i > 0) expect(isSolved(cur)).toBe(false);
      cur = applyMoves(cur, sexy);
    }
    expect(isSolved(cur)).toBe(true);

    const tPerm: MoveId[] = ['R', 'U', "R'", "U'", "R'", 'F', 'R2', "U'", "R'", "U'", 'R', 'U', "R'", "F'"];
    const once = applyMoves(SOLVED_STATE, tPerm);
    expect(isSolved(once)).toBe(false);
    expect(isSolved(applyMoves(once, tPerm))).toBe(true);

    const sune: MoveId[] = ['R', 'U', "R'", 'U', 'R', 'U2', "R'"];
    cur = SOLVED_STATE;
    for (let i = 0; i < 6; i++) cur = applyMoves(cur, sune);
    expect(isSolved(cur)).toBe(true);
  });

  it('simplifies redundant and commuting moves cleanly', () => {
    expect(simplifyMoves(['R', "R'"])).toEqual([]);
    expect(simplifyMoves(['R', 'R'])).toEqual(['R2']);
    expect(simplifyMoves(['R', 'L', "R'"])).toEqual(['L']);
    expect(simplifyMoves(['U', 'D', 'U2', "D'"])).toEqual(["U'"]);
  });

  it('verifies exact optimal depth and generates deterministic daily challenges', () => {
    expect(editionForDate('2026-01-01')).toBe(1);
    expect(editionForDate('2026-12-17')).toBe(351);

    const dayA = getDailyChallenge('2026-12-17');
    const dayB = getDailyChallenge('2026-12-17');
    expect(dayA).toEqual(dayB);
    expect(dayA.stages.map(s => s.par)).toEqual([3, 5, 7]);

    for (const stage of dayA.stages) {
      expect(stage.scramble).toHaveLength(stage.par);
      expect(stage.parSolution).toEqual(invertMoves(stage.scramble));
      expect(isSolved(applyMoves(stage.initialState, stage.parSolution))).toBe(true);
      expect(isExactOptimalDepth(stage.initialState, stage.par)).toBe(true);
    }

    // Also verify another date produces distinct exact-Par scrambles.
    const nextDay = getDailyChallenge('2026-12-18');
    expect(nextDay.stages[0].scramble).not.toEqual(dayA.stages[0].scramble);
    expect(isExactOptimalDepth(nextDay.stages[2].initialState, 7)).toBe(true);
  });

  it('computes smart hints that converge to solved optimally', () => {
    const stage2 = generateExactParScramble('hint-test-5', 5);
    let cur = stage2.initialState;
    const taken: MoveId[] = [];
    for (let step = 0; step < 5; step++) {
      const hint = computeSmartHint(cur, taken, stage2.parSolution);
      expect(hint).not.toBeNull();
      expect(hint!.kind).toBe('optimal');
      expect(hint!.remainingMoves).toBe(5 - step);
      cur = applyMove(cur, hint!.move);
      taken.push(hint!.move);
    }
    expect(isSolved(cur)).toBe(true);

    // Works even after a wrong detour move (distance 6 from solved).
    const detour = applyMove(stage2.initialState, 'B');
    const exact = findOptimalSolutionUpTo(detour, 6);
    expect(exact).not.toBeNull();
    expect(isSolved(applyMoves(detour, exact!))).toBe(true);
  });

  it('accurately measures sticker, face, and piece alignment', () => {
    const solved = analyzeAlignment(SOLVED_STATE);
    expect(solved.solvedStickers).toBe(54);
    expect(solved.solvedFaces).toBe(6);
    expect(solved.solvedPieces).toBe(20);
    expect(solved.progress).toBe(1);

    const afterR = analyzeAlignment(applyMove(SOLVED_STATE, 'R'));
    expect(afterR.solvedFaces).toBe(2); // R and L remain uniform
    expect(afterR.solvedPieces).toBe(12); // 20 - 8 pieces in R layer
  });

  it('exports bilingual page metadata for /daily', async () => {
    const { generateMetadata } = await import('@/app/[lang]/daily/layout');
    const zhMeta = await generateMetadata({ params: Promise.resolve({ lang: 'zh' }) });
    const enMeta = await generateMetadata({ params: Promise.resolve({ lang: 'en' }) });
    expect(zhMeta.title).toBe('每日一魔');
    expect(enMeta.title).toBe('Daily Cube');
  });
});

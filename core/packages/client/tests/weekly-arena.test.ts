import { describe, expect, it, vi } from 'vitest';
import { SOLVED_SMART_CUBE_FACELETS } from '@cuberoot/shared/smart-cube/cubie';
import { CompetitionCubeAttempt, COMPETITION_OBSERVATION_WINDOW_MS, COMPETITION_STAGE_LIMIT_MS } from '@cuberoot/shared/timer';
import {
  compareWeeklyArenaScores, currentUtcWeekKey, parseUtcWeekKey, targetSingleCs, utcWeekWindow,
  weeklyArenaScore, withinWeeklyArenaGrace,
} from '@cuberoot/shared/weekly-arena';

describe('Weekly Arena shared rules', () => {
  it('uses ISO years and Monday boundaries in UTC', () => {
    expect(currentUtcWeekKey(new Date('2021-01-01T23:30:00-08:00'))).toBe('2020-W53');
    expect(currentUtcWeekKey(new Date('2026-11-29T23:59:59.999Z'))).toBe('2026-W48');
    expect(currentUtcWeekKey(new Date('2026-11-30T00:00:00.000Z'))).toBe('2026-W49');
    expect(parseUtcWeekKey('2021-W53')).toBeNull();
    expect(parseUtcWeekKey('2026-W00')).toBeNull();
    expect(parseUtcWeekKey('2026-W48x')).toBeNull();
    const window = utcWeekWindow('2026-W48')!;
    expect(window.startsAt.toISOString()).toBe('2026-11-23T00:00:00.000Z');
    expect(window.endsAt.toISOString()).toBe('2026-11-30T00:00:00.000Z');
    expect(withinWeeklyArenaGrace(window.endsAt, new Date('2026-11-30T00:01:59.999Z'))).toBe(true);
    expect(withinWeeklyArenaGrace(window.endsAt, new Date('2026-11-30T00:02:00.000Z'))).toBe(false);
  });

  it('averages up to twenty effective times without removing either extreme', () => {
    expect(weeklyArenaScore([null])).toBeNull();
    expect(weeklyArenaScore([501, null, 502])).toMatchObject({ top20MeanCs: 502, top20SumCs: 1003 });
    expect(weeklyArenaScore([null, 2000, 903, 430, ...Array(18).fill(800)])).toEqual({
      bestSingleCs: 430, top20MeanCs: 787, top20SumCs: 15733, top20CutoffCs: 903,
    });
  });

  it('ranks displayed mean, then best single, then exact sum', () => {
    const score = { top20MeanCs: 830, bestSingleCs: 720, top20SumCs: 16604 };
    expect(compareWeeklyArenaScores(score, { ...score, top20MeanCs: 831, bestSingleCs: 600 })).toBeLessThan(0);
    expect(compareWeeklyArenaScores(score, { ...score, bestSingleCs: 719, top20SumCs: 16606 })).toBeGreaterThan(0);
    expect(compareWeeklyArenaScores(score, { ...score, top20SumCs: 16605 })).toBeLessThan(0);
  });

  it('returns the slowest effective single that meets the overtake target', () => {
    const mine = { top20MeanCs: 856, top20SumCs: 17120, bestSingleCs: 780, top20CutoffCs: 912 };
    const faster = { top20MeanCs: 855, top20SumCs: 17100, bestSingleCs: 770 };
    const rounded = (single: number) => Math.round((mine.top20SumCs - mine.top20CutoffCs + single) / 20);
    expect(targetSingleCs(mine, faster)).toBe(881);
    expect(rounded(881)).toBe(854);
    expect(rounded(882)).toBe(855);
    expect(targetSingleCs(mine, { ...mine, top20SumCs: 17115 })).toBe(906);
    expect(targetSingleCs(mine, { ...mine, bestSingleCs: 779 })).toBe(901);
    expect(targetSingleCs(mine, { top20MeanCs: 700, top20SumCs: 14000, bestSingleCs: 650 })).toBeNull();
  });

  it('allows a one-centisecond mean gap to close through either score tiebreak', () => {
    const mine = { top20MeanCs: 856, top20SumCs: 17120, bestSingleCs: 780, top20CutoffCs: 912 };
    const previous = { top20MeanCs: 855, top20SumCs: 17100, bestSingleCs: 790 };
    expect(targetSingleCs(mine, previous)).toBe(901);
    // With the same fastest single, an exact sum tie does not overtake the earlier result.
    expect(targetSingleCs(mine, { ...previous, bestSingleCs: 780 })).toBe(891);
  });

  it('keeps a displayed scramble available while waiting for or reconnecting a cube', () => {
    const finish = vi.fn();
    const cube = new CompetitionCubeAttempt(0, 'target', { change() {}, finish, device: () => ({}) },
      { firstTurnRequired: true, keepScrambleUntilAligned: true });
    const later = COMPETITION_STAGE_LIMIT_MS + 30_000;
    cube.tick(later);
    cube.disconnected(later + 10);
    expect(cube.phase.kind).toBe('scrambling');
    expect(finish).not.toHaveBeenCalled();
    cube.aligned('target', true, later + 100);
    expect(cube.phase.kind).toBe('confirming');
  });

  it('can abandon only a running smart-cube attempt and keeps its recorded move', () => {
    const finish = vi.fn();
    const cube = new CompetitionCubeAttempt(0, 'target', { change() {}, finish, device: () => ({}) });
    cube.abandon(10);
    cube.aligned('target', true, 100);
    cube.abandon(500);
    expect(finish).not.toHaveBeenCalled();
    cube.move({ move: 'R', at: 2000, facelets: 'partial' });
    cube.abandon(2600);
    cube.abandon(2700);
    expect(finish).toHaveBeenCalledExactlyOnceWith(
      { kind: 'finished', at: 2600, durationMs: 600, reason: 'abandoned' }, 1900,
      expect.objectContaining({ moves: [expect.objectContaining({ m: 'R' })] }),
    );
  });

  it('starts the Weekly Arena timer at the observation deadline and includes time before the first turn', () => {
    const finish = vi.fn();
    const cube = new CompetitionCubeAttempt(0, 'target', { change() {}, finish, device: () => ({}) },
      { keepScrambleUntilAligned: true });
    cube.aligned('target', true, 100);
    const deadline = 100 + COMPETITION_OBSERVATION_WINDOW_MS;
    cube.tick(deadline - 1);
    expect(cube.phase.kind).toBe('inspecting');
    cube.tick(deadline + 10);
    expect(cube.phase).toEqual({ kind: 'running', at: deadline, inspectionMs: COMPETITION_OBSERVATION_WINDOW_MS });
    expect(finish).not.toHaveBeenCalled();

    cube.move({ move: "R'", at: deadline + 3200, facelets: SOLVED_SMART_CUBE_FACELETS });
    expect(finish).toHaveBeenCalledExactlyOnceWith(
      { kind: 'finished', at: deadline + 3200, durationMs: 3200, reason: undefined },
      COMPETITION_OBSERVATION_WINDOW_MS, expect.objectContaining({ moves: [{ m: "R'", ts: 3200 }] }),
    );
  });

  it('requires a first turn before the observation deadline while preserving regular arena auto-start', () => {
    const make = (firstTurnRequired: boolean) => {
      const finish = vi.fn();
      const cube = new CompetitionCubeAttempt(0, 'target', { change() {}, finish, device: () => ({}) }, { firstTurnRequired });
      cube.aligned('target', true, 100);
      return { cube, finish };
    };
    const strict = make(true);
    strict.cube.tick(COMPETITION_OBSERVATION_WINDOW_MS + 100);
    expect(strict.cube.phase).toMatchObject({ kind: 'finished', reason: 'solve_timeout' });
    const normal = make(false);
    normal.cube.tick(COMPETITION_OBSERVATION_WINDOW_MS + 100);
    expect(normal.cube.phase.kind).toBe('running');
  });
});

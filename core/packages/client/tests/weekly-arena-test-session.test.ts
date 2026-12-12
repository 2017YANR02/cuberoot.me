import { describe, expect, it } from 'vitest';
import { WeeklyArenaTestSession } from '@/components/competitions/weekly-arena-test-session';

describe('Weekly Arena test session', () => {
  it('separates recent attempts from ranked times, counting each terminal event once', () => {
    const session = new WeeklyArenaTestSession();
    const first = session.next();
    expect(session.finish(first, 'disconnected', null)?.me.entry).toMatchObject({ validAttempts: 0, top20MeanCs: null });
    expect(session.finish(first, 1000, null)).toBeNull();
    for (let i = 0; i < 20; i++) session.finish(session.next(), 10009, null);
    expect(session.finish(session.next(), 10000, null)?.enteredTop20).toBe(false);
    const result = session.finish(session.next(), 8000, null)!;
    expect(result).toMatchObject({ enteredTop20: true, replacedCs: 1000, deltaMeanCs: -10, rank: null });
    expect(result.me.entry).toMatchObject({ qualified: true, totalAttempts: 23, validAttempts: 22, top20MeanCs: 990 });
    expect(result.me.recentAttempts).toHaveLength(20);
    expect(result.me.recentAttempts.at(-1)?.attemptNumber).toBe(4);
    expect(result.me.top20Attempts.map(item => item.attemptNumber).slice(0, 2)).toEqual([23, 2]);
  });

  it('keeps replays only for visible attempts in the current session', () => {
    const session = new WeeklyArenaTestSession();
    const first = session.next();
    const solve = { id: first.attemptId, timeMs: 15000, event: '333', penalty: 'ok', ts: 1, scramble: first.scramble } as const;
    session.finish(first, 15000, solve);
    expect(session.replay(first.attemptId)).toBe(solve);
    const another = new WeeklyArenaTestSession();
    expect(another.next().attemptNumber).toBe(1);
    expect(another.replay(first.attemptId)).toBeUndefined();
    for (let i = 0; i < 20; i++) session.finish(session.next(), 10000, null);
    expect(session.replay(first.attemptId)).toBeUndefined();
  });
});

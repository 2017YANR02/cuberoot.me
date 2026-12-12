import { scramble333, type Solve } from '@cuberoot/shared/timer';
import {
  WEEKLY_ARENA_SLOTS, weeklyArenaScore, type WeeklyArenaActiveAttempt, type WeeklyArenaAttempt,
  type WeeklyArenaDnf, type WeeklyArenaResult,
} from '@cuberoot/shared/weekly-arena';

/** One mount, one local set of scores. No official season, entry, location or device run IDs. */
export class WeeklyArenaTestSession {
  private last?: WeeklyArenaResult;
  private replays = new Map<string, Solve>();

  next(): WeeklyArenaActiveAttempt {
    const attemptNumber = (this.last?.attempt.attemptNumber ?? 0) + 1;
    return {
      attemptId: `weekly-test:${attemptNumber}`, attemptNumber, scramble: scramble333(Math.random),
      phase: 'scrambling', issuedAt: new Date().toISOString(), inspectAt: null, solveAt: null,
    };
  }

  replay(id: string) {
    return this.replays.get(id);
  }

  finish(active: WeeklyArenaActiveAttempt, outcome: number | WeeklyArenaDnf, replay: Solve | null): WeeklyArenaResult | null {
    const previous = this.last?.me;
    const before = previous?.entry;
    if (active.attemptNumber !== (before?.totalAttempts ?? 0) + 1) return null;
    const recordedAt = new Date().toISOString();
    const centiseconds = typeof outcome === 'number' ? Math.max(1, Math.floor(outcome / 10)) : null;
    const attempt: WeeklyArenaAttempt = {
      attemptId: active.attemptId, attemptNumber: active.attemptNumber, recordedAt, centiseconds,
      penalty: centiseconds === null ? 'DNF' : 'none', effectiveCs: centiseconds,
      dnfReason: typeof outcome === 'string' ? outcome : null, hasReplay: !!replay,
    };
    const recentAttempts = [attempt, ...(previous?.recentAttempts ?? [])].slice(0, WEEKLY_ARENA_SLOTS);
    const top20Attempts = [...(previous?.top20Attempts ?? []), attempt]
      .filter(item => item.effectiveCs !== null)
      .sort((a, b) => a.effectiveCs! - b.effectiveCs!)
      .slice(0, WEEKLY_ARENA_SLOTS);
    const score = weeklyArenaScore(top20Attempts.map(item => item.effectiveCs));
    const enteredTop20 = top20Attempts.includes(attempt);
    if (replay) this.replays.set(attempt.attemptId, replay);
    const retained = new Set([...recentAttempts, ...top20Attempts].map(item => item.attemptId));
    for (const id of this.replays.keys()) if (!retained.has(id)) this.replays.delete(id);
    this.last = {
      attempt, enteredTop20, rank: null, rankDelta: null,
      replacedCs: enteredTop20 && before?.qualified ? before.top20CutoffCs : null,
      deltaMeanCs: enteredTop20 && score && before?.top20MeanCs != null ? score.top20MeanCs - before.top20MeanCs : null,
      me: {
        serverNow: recordedAt, rank: null, prevCompetitor: null, activeAttempt: null, top20Attempts, recentAttempts,
        locationStatus: { countryIso2: null, regionCode: null, locked: false, canSyncFromProfile: false },
        entry: {
          entryId: 'weekly-test', totalAttempts: attempt.attemptNumber,
          validAttempts: (before?.validAttempts ?? 0) + Number(centiseconds !== null),
          qualified: top20Attempts.length === WEEKLY_ARENA_SLOTS,
          achievedAt: enteredTop20 ? recordedAt : before?.achievedAt ?? null,
          ...(score ?? { top20MeanCs: null, top20SumCs: null, top20CutoffCs: null, bestSingleCs: null }),
        },
      },
    };
    return this.last;
  }
}

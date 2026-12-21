import { stageFromAo5, type AssessmentStage } from '@cuberoot/shared/timer/stage-assessment';
import { parseTimerDatabaseJson } from '@cuberoot/shared/timer/persistence';
import { effectiveMs, type EventId, type Solve } from '@cuberoot/shared/timer/types';

export interface TimerEvidence {
  latestAt: number;
  count: number;
  medianMs: number;
}

export function evidenceFromTimerBackup(blob: string, event: EventId = '333'): TimerEvidence | null {
  const database = parseTimerDatabaseJson(blob, { nowMs: 0, sessionId: 'default' });
  if (!database) return null;
  // The timer decoder orders each session by timestamp. Only its newest valid
  // results can enter the global twelve. Keep ties in the original stable order.
  const latest: Solve[] = [];
  for (const events of Object.values(database.dataBySession)) {
    const solves = events[event] ?? [];
    const recent: Solve[] = [];
    for (let i = solves.length - 1; i >= 0; i--) {
      const solve = solves[i];
      if (recent.length >= 12 && solve.ts < recent[11].ts) break;
      if (solve.timeMs > 0 && Number.isFinite(effectiveMs(solve))) recent.push(solve);
    }
    for (const solve of recent.reverse()) latest.push(solve);
  }
  latest.sort((a, b) => b.ts - a.ts);
  if (latest.length < 5) return null;
  const times = latest.slice(0, 12).map(effectiveMs).sort((a, b) => a - b);
  const middle = Math.floor(times.length / 2);
  const medianMs = (times[middle]! + times[Math.floor((times.length - 1) / 2)]!) / 2;
  return { latestAt: latest[0].ts, count: times.length, medianMs };
}

export function stageFromTimerBackup(blob: string): AssessmentStage | null {
  const evidence = evidenceFromTimerBackup(blob);
  return evidence && stageFromAo5(evidence.medianMs);
}

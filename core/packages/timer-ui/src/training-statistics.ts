import { useMemo, useState } from 'react';
import type { EventId, Solve, RollingStatKey } from '@cuberoot/shared/timer';
import { timerSessionSummary } from '@cuberoot/shared/timer';
import { timerSupportsTrainingTiming, type TrainingStartMode } from '@cuberoot/shared/timer';
import { trainingSolveMetrics } from '@cuberoot/shared/timer/reconstruct/recon-text';

type PracticeChoices = { window?: RollingStatKey; streakMs?: number | null };

/** Remember the athlete's what-if choices across solves, without writing to
 * training settings or carrying a threshold over to a different event. */
export function useTimerPracticeChoices(sessionId: string, event: EventId, targetMs?: number | null) {
  const context = useMemo(() => ({ sessionId, event, targetMs }), [sessionId, event, targetMs]);
  const [state, setState] = useState<PracticeChoices & { context: typeof context }>({ context });
  return useMemo(() => ({
    window: state.context === context ? state.window : undefined,
    streakMs: state.context === context ? state.streakMs : undefined,
    update(patch: PracticeChoices) {
      setState(prev => ({ ...(prev.context === context ? prev : { context }), ...patch }));
    },
  }), [context, state]);
}

/** Observation/execution/total use one population; penalties apply to total only. */
export function timerTrainingSummaries(solves: Solve[], event: EventId, mode: TrainingStartMode) {
  if (!timerSupportsTrainingTiming(event)) return undefined;
  const samples = solves.filter(solve => solve.moves?.length
    && (solve.trainingStartMode ?? 'first-turn') === mode)
    .map(solve => ({ solve, metrics: trainingSolveMetrics(solve) }));
  return (['observationMs', 'executionMs', 'totalMs'] as const).map(key => timerSessionSummary(
    samples.map(({ solve, metrics }) => ({ ...solve, timeMs: metrics[key],
      penalty: key === 'totalMs' ? solve.penalty : solve.penalty === '+2' ? 'ok' as const : solve.penalty,
    })), event));
}

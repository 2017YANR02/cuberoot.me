'use client';

import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Waypoints } from 'lucide-react';
import type { LocalBattleRound, Solve } from '@cuberoot/shared/timer';
import { battlePlayerLabel } from './TimerBattlePlayer';
import type { ReconstructHost } from './reconstruct/ReconstructHost';
import SolveRecapPlaceholder from './reconstruct/SolveRecapPlaceholder';

const SolveRecap = lazy(() => import('./reconstruct/SolveRecap'));
const ReconstructModal = lazy(() => import('./reconstruct/ReconstructModal'));
type Attempt = LocalBattleRound['attempts'][number];

export interface TimerBattleRoundReplaysProps {
  round: LocalBattleRound;
  rounds: readonly LocalBattleRound[];
  language: 'en' | 'zh';
  host: ReconstructHost;
  findLegacySolve?(attempt: Attempt): Solve | null;
  onReplayCloseChange?(close: (() => void) | null): void;
}

export function TimerBattleRoundReplays({ round, ...props }: TimerBattleRoundReplaysProps) {
  return <div className="timer-battle-history-replays">{round.attempts.map(attempt =>
    <BattleAttemptReplay key={attempt.solve.id} attempt={attempt} {...props} />
  )}</div>;
}

function BattleAttemptReplay({ attempt, rounds, language, host, findLegacySolve, onReplayCloseChange }:
  Omit<TimerBattleRoundReplaysProps, 'round'> & { attempt: Attempt }) {
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const recorded = useMemo(() => attempt.solve.moves?.length ? attempt.solve : findLegacySolve?.(attempt), [attempt, findLegacySolve]);
  const history = useMemo(() => rounds.flatMap(round => round.attempts
    .filter(entry => entry.playerId === attempt.playerId && entry.solve.event === attempt.solve.event)
    .map(entry => entry.solve)), [rounds, attempt.playerId, attempt.solve.event]);
  useEffect(() => {
    if (!expanded || !recorded) return;
    onReplayCloseChange?.(() => setExpanded(false));
    return () => onReplayCloseChange?.(null);
  }, [expanded, recorded, onReplayCloseChange]);
  if (!recorded) return null;
  const isZh = language === 'zh';
  return <section className="timer-battle-history-replay">
    <h4>{battlePlayerLabel(attempt.playerId + 1, language)}</h4>
    {dismissed ? <button type="button" onClick={() => setDismissed(false)}>
      <Waypoints size={14} aria-hidden="true" />{{ zh: '复盘', en: 'Reconstruction' }[language]}
    </button> : <Suspense fallback={<SolveRecapPlaceholder />}>
      <SolveRecap solve={recorded} host={host} isZh={isZh} history={history}
        onFull={() => setExpanded(true)} onDismiss={() => setDismissed(true)} />
    </Suspense>}
    {expanded && <Suspense fallback={null}>
      <ReconstructModal solve={recorded} host={host} isZh={isZh} history={history} onClose={() => setExpanded(false)} />
    </Suspense>}
  </section>;
}

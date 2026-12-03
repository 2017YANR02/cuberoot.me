'use client';

import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import type { Solve } from '@cuberoot/shared/timer';
import { useT } from '@/hooks/useT';
import { getCompetitionAttemptReplay, getCompetitionDuelReplay } from '@/lib/online-competition-api';
import { CompetitionReplayDialog, replaySolve } from './CompetitionReconstruction';
import { competitionIntermissionGesture } from './competition-intermission-gesture';
import type { SubscribeCompetitionReplayTurns } from './useCompetitionCube';

export type CompetitionStageReplaySource = {
  key: string;
  solve?: Solve | null;
  entryId?: string;
  number: number;
  nextAt: number | null;
  keepOpenAfterNextScramble?: boolean;
  duel?: boolean;
};

export type CompetitionIntermissionAdvance = {
  key: string;
  start(): void;
};

export function CompetitionStageReplay({ source, advance, subscribe, children }: {
  source?: CompetitionStageReplaySource | null;
  advance?: CompetitionIntermissionAdvance;
  subscribe: SubscribeCompetitionReplayTurns;
  children: ReactNode;
}) {
  const t = useT();
  const { key, entryId, number, duel, solve: local, nextAt, keepOpenAfterNextScramble } = source ?? {};
  const [stored, setStored] = useState<{ key: string; solve: Solve | null }>();
  const [request, setRequest] = useState<string>();
  const [retained, setRetained] = useState<{ source: CompetitionStageReplaySource; solve: Solve }>();
  const solve = local ?? (stored?.key === key ? stored?.solve : null);
  const declined = stored?.key === key && stored?.solve === null;
  const opened = !!key && request === key;
  const dialog = retained ?? (source && opened && solve ? { source, solve } : undefined);
  const retainedKey = retained?.source.keepOpenAfterNextScramble ? retained.source.key : undefined;
  const showing = !!dialog && request === dialog.source.key && (opened || dialog.source.keepOpenAfterNextScramble);
  const nextScrambleReady = showing && !!dialog.source.keepOpenAfterNextScramble && dialog.source.key !== key;

  useEffect(() => {
    if (!key || !entryId || number === undefined || local) return;
    let active = true;
    const read = duel ? getCompetitionDuelReplay(entryId, number).then(result => result.own)
      : getCompetitionAttemptReplay(entryId, number, false).then(result => result.report);
    void read.then(report => {
      if (active) setStored({ key, solve: replaySolve(`${entryId}:${number}`, report) });
    }).catch(() => { if (active) setStored({ key, solve: null }); });
    return () => { active = false; };
  }, [key, entryId, number, duel, local]);

  // Keep the same report mounted until the shared dialog finishes its exit.
  useEffect(() => {
    if (!retained && source && opened && solve) setRetained({ source, solve });
  }, [retained, source, opened, solve]);

  const actOnGesture = useEffectEvent((action: 'next' | 'replay') => {
    if (nextAt != null && performance.now() >= nextAt) return;
    if (action === 'next') {
      setRequest(undefined);
      advance?.start();
      return;
    }
    if (!key || (dialog && (!showing || dialog.source.key !== key))) return;
    setRequest(previous => previous === key ? undefined : key);
  });

  useEffect(() => {
    setRequest(previous => previous === key || previous === retainedKey ? previous : undefined);
  }, [key, retainedKey]);
  const advanceKey = advance?.key;
  useEffect(() => {
    if (!key && !advanceKey) return;
    const observe = competitionIntermissionGesture(!!advanceKey);
    return subscribe((move, at, solved) => {
      const action = observe(move, at, solved);
      if (action) actOnGesture(action);
    });
  }, [key, advanceKey, subscribe]);

  useEffect(() => {
    if (nextAt == null || !key || keepOpenAfterNextScramble) return;
    const timeout = window.setTimeout(() => {
      setRequest(previous => previous === key ? undefined : previous);
    }, Math.max(0, nextAt - performance.now()));
    return () => window.clearTimeout(timeout);
  }, [key, nextAt, keepOpenAfterNextScramble]);

  const caption = opened && !showing
    ? declined ? t('复盘暂不可用', 'Replay unavailable') : t('正在加载复盘…', 'Loading replay…')
    : null;

  return <div className="competition-cube-replay">
    {children}
    {caption && <span className="competition-cube-replay-label" role="status">{caption}</span>}
    {dialog && <CompetitionReplayDialog key={dialog.source.key} own={dialog.solve} number={dialog.source.number} duel={dialog.source.duel}
      intermission={{
        closeRequested: !showing,
        nextAt: nextScrambleReady ? null : dialog.source.key === key ? nextAt ?? null : dialog.source.nextAt,
        waiting: nextScrambleReady ? t('下一把打乱已就绪', 'Next scramble ready')
          : dialog.source.duel ? t('等待对手完赛', 'Waiting for your opponent')
          : dialog.source.entryId ? t('等待本轮完赛', 'Waiting for this round to finish')
            : t('等待下一把打乱', 'Waiting for the next scramble'),
      }}
      onClose={() => { setRetained(undefined); setRequest(previous => previous === dialog.source.key ? undefined : previous); }} />}
  </div>;
}

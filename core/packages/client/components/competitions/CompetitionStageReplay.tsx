'use client';

import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import type { Solve } from '@cuberoot/shared/timer';
import { AutoRecapDismissGesture } from '@cuberoot/shared/timer/reconstruct/recap';
import { useT } from '@/hooks/useT';
import { getCompetitionAttemptReplay, getCompetitionDuelReplay } from '@/lib/online-competition-api';
import { CompetitionReplayDialog, replaySolve } from './CompetitionReconstruction';
import type { SubscribeCompetitionReplayTurns } from './useCompetitionCube';

const GESTURE_WINDOW_MS = 1000;

export type CompetitionStageReplaySource = {
  key: string;
  solve?: Solve | null;
  entryId?: string;
  number: number;
  nextAt: number | null;
  duel?: boolean;
};

export function CompetitionStageReplay({ source, subscribe, children }: {
  source?: CompetitionStageReplaySource | null;
  subscribe: SubscribeCompetitionReplayTurns;
  children: ReactNode;
}) {
  const t = useT();
  const { key, entryId, number, duel, solve: local, nextAt } = source ?? {};
  const [stored, setStored] = useState<{ key: string; solve: Solve | null }>();
  const [request, setRequest] = useState<string>();
  const [retained, setRetained] = useState<{ source: CompetitionStageReplaySource; solve: Solve }>();
  const solve = local ?? (stored?.key === key ? stored?.solve : null);
  const declined = stored?.key === key && stored?.solve === null;
  const opened = !!key && request === key;
  const dialog = retained ?? (source && opened && solve ? { source, solve } : undefined);
  const showing = !!dialog && opened && dialog.source.key === key;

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

  const toggle = useEffectEvent(() => {
    if (!key || (nextAt != null && performance.now() >= nextAt)) return;
    if (dialog && !showing) return;
    setRequest(previous => previous === key ? undefined : key);
  });

  useEffect(() => {
    setRequest(undefined);
    if (!key) return;
    const gesture = new AutoRecapDismissGesture();
    gesture.markDisplayed();
    let previousAt: number | undefined;
    return subscribe((move, at) => {
      if (move === null || (previousAt !== undefined && (at < previousAt || at - previousAt > GESTURE_WINDOW_MS))) {
        gesture.markDisplayed();
      }
      if (move === null) {
        previousAt = undefined;
        return;
      }
      previousAt = at;
      if (gesture.observe(move)) {
        gesture.markDisplayed();
        previousAt = undefined;
        toggle();
      }
    });
  }, [key, subscribe]);

  useEffect(() => {
    if (nextAt == null || !key) return;
    const timeout = window.setTimeout(() => {
      setRequest(previous => previous === key ? undefined : previous);
    }, Math.max(0, nextAt - performance.now()));
    return () => window.clearTimeout(timeout);
  }, [key, nextAt]);

  const caption = opened && !showing
    ? declined ? t('复盘暂不可用', 'Replay unavailable') : t('正在加载复盘…', 'Loading replay…')
    : null;

  return <div className="competition-cube-replay">
    {children}
    {caption && <span className="competition-cube-replay-label" role="status">{caption}</span>}
    {dialog && <CompetitionReplayDialog key={dialog.source.key} own={dialog.solve} number={dialog.source.number} duel={dialog.source.duel}
      intermission={{
        closeRequested: !showing,
        nextAt: dialog.source.key === key ? nextAt ?? null : dialog.source.nextAt,
        waiting: dialog.source.duel ? t('等待对手完赛', 'Waiting for your opponent')
          : dialog.source.entryId ? t('等待本轮完赛', 'Waiting for this round to finish')
            : t('等待下一把打乱', 'Waiting for the next scramble'),
      }}
      onClose={() => { setRetained(undefined); setRequest(previous => previous === dialog.source.key ? undefined : previous); }} />}
  </div>;
}

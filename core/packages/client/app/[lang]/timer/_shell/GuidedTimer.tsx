'use client';

import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from 'react';
import { formatTimerTimingDisplay, type EventId, type SolveResult } from '@cuberoot/shared/timer';
import type { AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import { TimerScrambleStrip, shouldIgnoreTimerTarget } from '@cuberoot/timer-ui';
import { createRandomScrambleClient } from '@cuberoot/timer-ui/random-scramble';
import { useT } from '@/hooks/useT';
import { assessmentInspectionSec } from './assessmentInspection';
import { getSettings, useSettings } from '../_lib/settings';
import { useTimer } from '../_shared/useTimer';
import '@cuberoot/timer-ui/scramble-strip.css';
import '@cuberoot/timer-ui/timer-penalty-actions.css';

const random = createRandomScrambleClient();

export function GuidedScramble({ event, scramble, onGenerated, drill, eventId, interactive = false }: {
  interactive?: boolean;
  event: EventId;
  drill?: string;
  eventId?: string;
  scramble?: string;
  onGenerated: (scramble: string) => void;
}) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const generated = useEffectEvent(onGenerated);
  useEffect(() => {
    if (scramble || failed) return;
    const controller = new AbortController();
    const { signal } = controller;
    const next = drill && drill !== 'full' && eventId
      ? import('./lessonDrillScramble').then(mod => mod.generateLessonDrill(eventId, drill, signal))
      : random.generate({ event, cnMode: 'none' }, signal).then(result => result.ok ? result.scramble : '');
    void next.then(value => {
      if (signal.aborted) return;
      if (value) generated(value);
      else setFailed(true);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [event, eventId, drill, scramble, failed]);

  const settings = useSettings();
  const holdToStart = interactive && settings.scrambleClickAction === 'start';
  if (scramble) return <TimerScrambleStrip scramble={formatScrambleForEvent(event, scramble)} timingEnabled={holdToStart}
    title={holdToStart ? t('按住打乱开始计时', 'Hold to start timing') : undefined}
    font={settings.scrambleFont} compact={settings.compactScramble} fontScale={settings.scrambleFontScale} copiedLabel={t('已复制打乱', 'Scramble copied')} verificationLabels={{ copiedCorrection: '' }} />;
  return <p role="status">{failed ? <>
    {t('暂时无法生成打乱。', 'Could not generate a scramble.')} <button type="button" onClick={() => setFailed(false)}>{t('重试', 'Retry')}</button>
  </> : t('正在生成打乱…', 'Generating scramble…')}</p>;
}

/** Guided runs own exactly one press and never attach the ordinary practice session. */
export function useGuidedTimer(record: (solve: AssessmentSolve) => void, enabled: boolean, latest?: AssessmentSolve, precision: 2 | 3 = 2) {
  const timer = useTimer((result: SolveResult) => record({
    ms: Math.min(86_400_000, Math.max(1, Math.round(result.timeMs))),
    penalty: result.autoPenalty === 'DNF' ? 'dnf' : result.autoPenalty,
  }), undefined, () => ({ inspectionSec: assessmentInspectionSec() }));
  const { onPressDown, onPressUp, cancelPress } = timer;
  const pressed = useRef<number | 'Space' | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const down = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || shouldIgnoreTimerTarget(event.target)) return;
      event.preventDefault();
      if (pressed.current !== null || event.repeat) return;
      pressed.current = 'Space';
      onPressDown();
    };
    const up = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || pressed.current !== 'Space') return;
      event.preventDefault();
      pressed.current = null;
      onPressUp();
    };
    const cancel = () => {
      if (pressed.current !== null) {
        pressed.current = null;
        cancelPress();
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', cancel);
    return () => {
      pressed.current = null;
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', cancel);
    };
  }, [enabled, onPressDown, onPressUp, cancelPress]);

  const cancelPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (pressed.current !== event.pointerId) return;
    pressed.current = null;
    cancelPress();
  };
  const input = {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (!enabled || event.button !== 0 || pressed.current !== null || shouldIgnoreTimerTarget(event.target)) return;
      pressed.current = event.pointerId;
      event.currentTarget.setPointerCapture(event.pointerId);
      onPressDown();
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      if (pressed.current !== event.pointerId) return;
      pressed.current = null;
      onPressUp();
    },
    onPointerCancel: cancelPointer,
    onLostPointerCapture: cancelPointer,
  };
  const stopped = latest && (timer.phase === 'idle' || timer.phase === 'stopped');
  const digits = formatTimerTimingDisplay({
    displayMs: stopped ? latest.ms : timer.displayMs, inspectionDisplayMs: timer.inspectionDisplayMs,
    inspectionLimitSec: timer.snapshot().inspectionSec ?? assessmentInspectionSec(), phase: stopped ? 'stopped' : timer.phase,
    timingEnabled: true, hideTime: false, precision, runningPrecision: getSettings().runningPrecision,
    lastPenalty: latest?.penalty === 'dnf' ? 'DNF' : latest?.penalty ?? 'ok',
  });
  return { timer, input, digits };
}

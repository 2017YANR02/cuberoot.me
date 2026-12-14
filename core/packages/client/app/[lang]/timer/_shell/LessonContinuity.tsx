'use client';

import { useSyncExternalStore } from 'react';
import { CircleCheck, RotateCcw } from '@app-foundation/icons/lucide';
import { formatMs } from '@cuberoot/shared/timer';
import type { PlatformTimerTask } from '@cuberoot/shared/platform';
import { useT } from '@/hooks/useT';
import { armSmartContinuity, beginContinuity, type ContinuityRun } from './LessonContinuityRun';
import styles from './LessonContinuity.module.css';

// Only the assignment-specific state and evidence live here. Solo owns the
// device, scramble guidance, live preview, timing surface and clock.
export function createLessonSensor(rule: PlatformTimerTask, scramble: string) {
  if (!['222', '333', '333oh'].includes(rule.eventId)) return;
  const initial = beginContinuity(rule.eventId, scramble, rule.drill);
  if (!initial) return;
  let active: ReturnType<typeof armSmartContinuity> = null;
  let current: ContinuityRun | null = null;
  const listeners = new Set<() => void>();
  const publish = (next: ContinuityRun | null) => {
    if (current !== next) {
      current = next;
      listeners.forEach(listener => listener());
    }
    return next;
  };
  const arm = (facelets: string) => {
    active = armSmartContinuity(initial, facelets, rule.maxGapMs);
    if (active) publish(initial);
  };
  return {
    snapshot: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    reset() {
      active = null;
      publish(null);
    },
    sync(facelets: string) {
      if (active && !active.matches(facelets)) {
        publish(active.interrupt());
        active = null;
      }
      if (!active && current?.status !== 'solved') arm(facelets);
    },
    move(...args: Parameters<NonNullable<typeof active>['move']>) {
      if (!active) {
        if (!args[3]?.futureHistory && current?.status !== 'solved') arm(args[2]);
        return null;
      }
      const next = active.move(...args);
      if (next.status !== 'active') active = null;
      return publish(next);
    },
  };
}

export type LessonSensor = NonNullable<ReturnType<typeof createLessonSensor>>;

export function LessonContinuity({ sensor, rule, onReset }: {
  sensor: LessonSensor; rule: PlatformTimerTask; onReset(): void;
}) {
  const run = useSyncExternalStore(sensor.subscribe, sensor.snapshot, sensor.snapshot);
  const t = useT();
  const { maxGapMs, minTps, maxTps } = rule;
  const tps = run?.metrics?.tps ?? 0;
  const gap = run?.metrics?.longestGapMs ?? 0;
  return <section data-no-timer className={styles.practice} aria-label={t('转动数据', 'Move data')}>
    {run?.status === 'active' ? <>
      {run.startedAt !== null && <dl className={styles.readout}>
        <div><dt>{t('步数', 'Moves')}</dt><dd>{run.trace.moves.length}</dd></div>
        <div><dt>{t('最长停顿', 'Longest pause')}</dt><dd data-over={maxGapMs !== undefined && gap > maxGapMs}>{run.trace.estimatedTime ? '—' : formatMs(gap, 3)}</dd></div>
        <div><dt>TPS</dt><dd data-over={(maxTps !== undefined && tps > maxTps) || (minTps !== undefined && !!run.trace.ms && tps < minTps)}>{run.trace.ms ? tps.toFixed(2) : '—'}</dd></div>
      </dl>}
      <div className={styles.status}>
        <small role="status" data-ready={run.startedAt === null || undefined}>
          {run.startedAt === null && <CircleCheck size={16} aria-hidden />}
          {run.startedAt === null ? t('打乱已核对，首步开始计时。', 'Scramble verified. Turn to start.')
            : t('达到目标后自动停表。', 'Timing stops at the target.')}
        </small>
        <button className={styles.reset} type="button" onClick={onReset}><RotateCcw size={14} aria-hidden />{t('重置本把', 'Reset attempt')}</button>
      </div>
    </> : run?.status === 'invalid'
      ? <small role="alert">{t('转动或设备时间不连续，本把无效。', 'Missing turns or device timing. This attempt is invalid.')}</small>
      : <small>{rule.eventId === '222'
        ? t('用三阶智能魔方按打乱转动，只核对角块。', 'Apply the scramble on a smart 3×3. Only corners count.')
        : t('按打乱转动，匹配后首步开表。', 'Apply the scramble. The first move after verification starts the timer.')}</small>}
  </section>;
}

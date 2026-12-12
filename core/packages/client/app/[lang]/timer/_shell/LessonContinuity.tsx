'use client';

import { lazy, Suspense, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react';
import { formatMs, timerEventIdFromSelector } from '@cuberoot/shared/timer';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { CubePreview } from '../_lib/cube';
import { useSettings } from '../_lib/settings';
import { beginContinuity, continuityTurn, type ContinuityResult, type ContinuityRun } from './LessonContinuityRun';
import styles from './LessonContinuity.module.css';

const SmartAttempt = lazy(() => import('./LessonContinuitySmart'));

export type LessonContinuityLive = {
  run: ContinuityRun;
  elapsedMs: number;
  cornerSlot: ReactNode;
  controls: ReactNode;
  scrambleSlot?: ReactNode;
  inputSelector?: ReactNode;
};

type Props = {
  disabled?: boolean;
  eventId: string;
  scramble: string;
  maxGapMs: number;
  maxTps: number;
  onFinish: (result: ContinuityResult) => void;
  children: (live: LessonContinuityLive) => ReactNode;
};

export type AttemptProps = Pick<Props, 'disabled' | 'scramble' | 'onFinish'> & {
  initial: ContinuityRun;
  children: (attempt: Pick<LessonContinuityLive, 'run' | 'controls' | 'scrambleSlot' | 'cornerSlot'>) => ReactNode;
};

function Readout({ run, controls, maxGapMs, maxTps, children, ...slots }:
  Pick<Props, 'maxGapMs' | 'maxTps' | 'children'> & Omit<LessonContinuityLive, 'elapsedMs'>) {
  const t = useT();
  const { trace, startedAt, status } = run;
  // Keep the timer and preview mounted across first turn and reset.
  const [tick, setTick] = useState<{ start: number; ms: number }>();
  useEffect(() => {
    if (startedAt === null || status !== 'active') return;
    const interval = window.setInterval(() => setTick({
      start: startedAt, ms: Math.round(performance.now() - startedAt),
    }), 30);
    return () => window.clearInterval(interval);
  }, [startedAt, status]);
  const elapsedMs = status === 'active' && tick?.start === startedAt ? Math.max(trace.ms, tick.ms) : trace.ms;
  const gap = Math.max(run.metrics?.longestGapMs ?? 0, elapsedMs - trace.ms);
  const tps = run.metrics?.tps ?? 0;
  return children({
    ...slots, run, elapsedMs,
    controls: <section data-no-timer className={styles.practice} aria-label={t('慢拧练习', 'Slow turning practice')}>
      <dl className={styles.readout}>
        <div><dt>{t('步数', 'Moves')}</dt><dd>{trace.moves.length}</dd></div>
        <div><dt>{t('最长停顿', 'Longest pause')}</dt><dd data-over={gap > maxGapMs}>{formatMs(gap, 3)}</dd></div>
        <div><dt>TPS</dt><dd data-over={tps > maxTps}>{trace.ms ? tps.toFixed(2) : '—'}</dd></div>
      </dl>
      {controls}
    </section>,
  });
}

function moveName(face: string, layers: number, suffix: string) {
  return (layers === 3 ? '3' : '') + face + (layers > 1 ? 'w' : '') + suffix;
}

function VirtualAttempt({ initial, onFinish, children, disabled }: AttemptProps) {
  const t = useT();
  const [run, setRun] = useState(initial);
  const [layers, setLayers] = useState(1);
  const latest = useRef(initial);
  const maxLayers = Math.floor(run.order / 2);
  function turn(move: string) {
    // Key and touch input may arrive before React commits the previous turn.
    if (disabled || latest.current.status !== 'active') return;
    const next = continuityTurn(latest.current, move, performance.now());
    latest.current = next;
    setRun(next);
    if (next.status === 'solved') onFinish(next.trace);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (disabled || event.defaultPrevented || event.repeat || event.isComposing || event.metaKey || event.ctrlKey || event.altKey
      || document.querySelector('dialog[open], [aria-modal="true"]')
      || (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select')))) return;
    const key = event.key.toUpperCase();
    if (/^[123]$/.test(key) && Number(key) <= maxLayers) setLayers(Number(key));
    else if (/^[URFDLB]$/.test(key)) turn(moveName(key, layers, event.shiftKey ? "'" : ''));
    else return;
    event.preventDefault();
  });
  useEffect(() => {
    if (run.status !== 'active') return;
    const handle = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [run.status]);

  function reset() {
    latest.current = initial;
    setRun(initial);
    setLayers(1);
  }

  const controls = <>
    {maxLayers > 1 && <LiquidGlassChips ariaLabel={t('转动层数', 'Layers to turn')}
      value={layers} onChange={setLayers} items={[
        { value: 1, label: t('单层', '1 layer') },
        { value: 2, label: t('两层', '2 layers') },
        { value: 3, label: t('三层', '3 layers') },
      ].slice(0, maxLayers)} />}
    <button type="button" className={styles.reset} disabled={disabled || !run.trace.moves.length || run.status === 'solved'}
      onClick={reset}>{t('重置本把', 'Reset attempt')}</button>
    <div className={styles.turns}>
      {['', "'", '2'].flatMap(suffix => ['U', 'R', 'F', 'D', 'L', 'B'].map(face => {
        const move = moveName(face, layers, suffix);
        return <button key={face + suffix} type="button" className={styles.turnButton} disabled={disabled || run.status !== 'active'}
          onClick={() => turn(move)}>{move}</button>;
      }))}
    </div>
    {run.status === 'invalid' ? <small role="alert">{t('无法计量这次转动，请重置后逐步转动。', 'Could not time this turn. Reset and turn one step at a time.')}</small>
      : <small>{t('点按转动，首步开始计时，复原后自动停止。', 'Tap a move to start. Timing stops when solved.')}</small>}
    <small className={styles.keys}>
      {t('键盘按面字母，按住 Shift 逆转', 'Use face letters and hold Shift to reverse')}
      {maxLayers > 1 && t(`，按 1–${maxLayers} 切换层数`, `. Press 1–${maxLayers} to change layers`)}
    </small>
  </>;
  return children({ run, controls, cornerSlot: null });
}

export function LessonContinuity(props: Props) {
  const t = useT();
  const { eventId, scramble, children, disabled, onFinish, maxGapMs, maxTps } = props;
  const { prefer3D } = useSettings();
  const [mode, setMode] = useState<'virtual' | 'smart'>('virtual');
  const initial = useMemo(() => beginContinuity(eventId, scramble), [eventId, scramble]);
  const event = timerEventIdFromSelector(eventId);
  if (!initial || !event) return <p role="alert">{t('当前打乱不适用于慢拧练习。', 'This scramble cannot be used for slow turning practice.')}</p>;
  const inputSelector = initial.order === 3 && <div data-no-timer>
    <LiquidGlassChips value={mode} onChange={setMode} ariaLabel={t('转动方式', 'Input')}
      items={[
        { value: 'virtual', label: t('虚拟魔方', 'Virtual cube') },
        { value: 'smart', label: t('智能魔方', 'Smart cube') },
      ]} />
  </div>;
  const renderAttempt: AttemptProps['children'] = ({ run, controls, cornerSlot, scrambleSlot }) => (
    <Readout run={run} maxGapMs={maxGapMs} maxTps={maxTps} inputSelector={inputSelector}
      controls={controls} scrambleSlot={scrambleSlot}
      cornerSlot={cornerSlot ?? <CubePreview event={event} fill visualization={prefer3D ? '3D' : '2D'}
        ariaLabel={t('当前魔方状态', 'Current cube state')} scramble={[scramble, ...run.trace.moves].join(' ')} />}>
      {children}
    </Readout>
  );
  const Attempt = initial.order === 3 && mode === 'smart' ? SmartAttempt : VirtualAttempt;
  return <Suspense fallback={renderAttempt({ run: initial, cornerSlot: null, controls: <small>{t('正在加载…', 'Loading…')}</small> })}>
    <Attempt key={eventId + scramble} initial={initial} scramble={scramble} onFinish={onFinish} disabled={disabled}>
      {renderAttempt}
    </Attempt>
  </Suspense>;
}

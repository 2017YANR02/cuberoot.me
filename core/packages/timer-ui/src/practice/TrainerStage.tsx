'use client';

import { Ellipsis } from 'lucide-react';
import { usePopoverDismiss } from '../usePopoverDismiss';
import { tr } from './messages';
import { useId, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode, type Ref, type RefObject } from 'react';
import type { TimerSoloLayoutSettings } from '@cuberoot/shared/timer/solo-layout';
import { soloLayoutStyle } from '../solo-spacing-fit';
import { TimerSoloLayoutEditor } from '../TimerSoloLayoutEditor';
import MoreToggle from '../MoreToggle';
import { formatTimerTimingDisplay, type TimerStoreSettings, type Penalty } from '@cuberoot/shared/timer';
import { SegmentTime } from '../SegmentTime';
import { TimerScrambleHintText, type TimerScrambleHint } from '../TimerScrambleStrip';
import './trainer-stage.css';

export function TrainerTimer({ state, ms, penalty, settings, interaction, font = 'lcd' }: {
  state: 'holding' | 'ready' | 'running' | 'stopping' | 'idle' | 'stopped' | 'inspecting';
  ms: number;
  penalty?: Penalty;
  settings: Pick<TimerStoreSettings, 'hideTime' | 'precision' | 'runningPrecision'>;
  interaction?: React.HTMLAttributes<HTMLDivElement>;
  font?: string;
}) {
  const cls = state === 'holding' ? 'is-awaiting' : state === 'stopped' ? 'is-idle' : 'is-' + state;
  const showResult = state === 'idle' || state === 'stopped' || state === 'stopping';
  const isDnf = showResult && penalty === 'DNF';
  const { hideTime, precision, runningPrecision } = settings;
  const text = formatTimerTimingDisplay({
    timingEnabled: true, hideTime, precision, runningPrecision,
    phase: showResult ? 'stopped' : state === 'running' ? 'running' : 'ready',
    displayMs: ms, lastPenalty: penalty ?? null, inspectionDisplayMs: 0, inspectionLimitSec: 0,
  });
  // 分钟冒号统一走 SegmentTime(Segment7 的 ':' 是横杠,换成 CSS 两点),与 /timer 共用。
  return (
    <div {...interaction} className={`trainer-timer tf-${font} ${cls}${isDnf ? ' is-dnf' : ''}`}>
      <SegmentTime text={text} />
    </div>
  );
}

/** 打乱正文。label(如「已复制」反馈)可选 —— 没有就只渲染打乱本身。 */
export function ScrambleHeader({ scramble, label, font = 'sans', placeholder, hint, concealed = false }: {
  scramble: string;
  hint?: TimerScrambleHint | null;
  concealed?: boolean;
  label?: string;
  font?: string;
  /** 打乱还没有时摆什么(虚拟集的打乱是现算的,要等上一两秒 —— 空着一条杠像坏了)。 */
  placeholder?: string;
}) {
  const textRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const text = textRef.current;
    if (!text || text.scrollHeight <= text.clientHeight) return;
    const current = text.querySelector('[data-hint="correction"], [data-hint="current"]');
    if (!current) {
      text.scrollTop = 0;
      return;
    }
    // Keep long corrections in view without scrolling the timer or its ancestors.
    const box = text.getBoundingClientRect();
    const move = current.getBoundingClientRect();
    if (move.top < box.top || move.bottom > box.bottom) {
      text.scrollTop += move.top - box.top - (box.height - move.height) / 2;
    }
  }, [scramble, hint]);
  return (
    <div data-timer-hide-ui={concealed ? '' : undefined}>
      {label && <div className="trainer-scramble-label" data-timer-hide-while-running>{label}</div>}
      <div ref={textRef} className={`trainer-scramble-text sf-${font}`} data-timer-hide-while-running>
        {hint ? <TimerScrambleHintText hint={hint} /> : scramble || placeholder || '—'}
      </div>
    </div>
  );
}

// Portaled editing handles alone must not keep a hidden preview editable.
const TRAINER_LAYOUT_REGIONS = {
  scrambleGap: '.trainer-scramble-line',
  timerGap: '.trainer-timer',
  cubeGap: '.trainer-layout-cube:has(> :not(.solo-layout-handles))',
};

export function trainerLayoutStyle(settings: TimerSoloLayoutSettings) {
  return {
    ...soloLayoutStyle(settings.soloLayout),
    '--solo-scramble-scale': settings.scrambleFontScale,
    '--solo-timer-scale': settings.timerFontScale,
  } as CSSProperties;
}

// Keep portals in their hosts, while sharing control order and the responsive toolbar.
/** Selection and recognition pages have no running controls or empty portal slots. */
export function TrainerToolbar({ home, children, run }: {
  home: ReactNode;
  children: ReactNode;
  run?: {
    solutionRef?: Ref<HTMLSpanElement>;
    device?: ReactNode;
    deviceRef?: Ref<HTMLDivElement>;
    deviceLocked?: boolean;
    more: { open: boolean; onOpenChange(open: boolean): void };
    contextRef: Ref<HTMLDivElement>;
    settingsRef: Ref<HTMLDivElement>;
  };
}) {
  const moreId = useId();
  const navigation = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const more = run?.more;
  const hasActions = !!more;
  const open = !!more?.open;
  const label = tr({ zh: '更多训练选项', en: 'More practice options' });
  usePopoverDismiss(open, () => more?.onOpenChange(false), panel, trigger);
  useLayoutEffect(() => {
    const row = navigation.current;
    if (!row || !hasActions || typeof ResizeObserver === 'undefined') return;
    // Measure the full row before folding. Measuring the shortened row would
    // keep toggling the menu at widths where only the shortened row fits.
    const fit = () => {
      row.removeAttribute('data-overflow');
      if (row.clientWidth && row.scrollWidth > row.clientWidth + 1) {
        row.setAttribute('data-overflow', '');
      }
    };
    const resize = new ResizeObserver(fit);
    resize.observe(row);
    // The solution, progress and settings portals can mount after the bar.
    const content = new MutationObserver(fit);
    content.observe(row, { childList: true, characterData: true, subtree: true });
    fit();
    return () => {
      resize.disconnect();
      content.disconnect();
      row.removeAttribute('data-overflow');
    };
  }, [hasActions]);
  useLayoutEffect(() => {
    const button = trigger.current;
    const actions = panel.current;
    if (!open || !button || !actions) return;
    // Portal clicks bubble through their owner's React tree, so listen on the DOM host.
    const closeAfterAction = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('button, a')) more?.onOpenChange(false);
    };
    actions.addEventListener('click', closeAfterAction);
    // The wide toolbar uses the same portal targets. Release the timer input
    // guard if rotation or a window resize removes the overflow trigger.
    const observer = new ResizeObserver(() => {
      if (!button.offsetWidth) more?.onOpenChange(false);
    });
    observer.observe(button);
    return () => {
      observer.disconnect();
      actions.removeEventListener('click', closeAfterAction);
    };
  }, [open, more]);
  return <div className="timer-training-workspace__toolbar" data-has-settings={run ? '' : undefined} data-no-timer>
    {home}
    <div className="timer-training-workspace__navigation" ref={navigation}>
      {run?.solutionRef && <span className="solver-trigger-slot" ref={run.solutionRef} />}
      {run && (run.deviceRef || run.device) && <div className="timer-training-workspace__settings"
        inert={run.deviceLocked} ref={run.deviceRef}>{run.device}</div>}
      {children}
      {run && <div className="trainer-more">
        <button type="button" ref={trigger} className="trainer-more-trigger" aria-label={label}
          aria-controls={moreId} aria-expanded={open} onClick={() => run.more.onOpenChange(!open)}>
          <Ellipsis size={22} aria-hidden="true" />
        </button>
        <div id={moreId} ref={panel} className="trainer-more-panel" data-open={open || undefined}
          data-site-surface={open ? 'popover' : undefined} role={open ? 'group' : undefined}
          aria-label={open ? label : undefined}>
          <div className="timer-training-workspace__context" ref={run.contextRef} />
          <div className="timer-training-workspace__settings timer-training-workspace__actions" ref={run.settingsRef} />
        </div>
      </div>}
    </div>
  </div>;
}

export function TrainerResultsToggle({ language, expanded, disabled, onClick }: {
  language: 'zh' | 'en'; expanded: boolean; disabled: boolean; onClick(): void;
}) {
  const copy = {
    zh: { results: '成绩', collapse: '收起', collapseResults: '收起成绩' },
    en: { results: 'Results', collapse: 'Collapse', collapseResults: 'Collapse results' },
  }[language];
  return <MoreToggle className="trainer-progress-link timer-training-stats-toggle" data-no-timer
    expanded={expanded} aria-controls={expanded ? 'trainer-results' : undefined}
    aria-label={expanded ? copy.collapseResults : copy.results}
    disabled={disabled} onClick={onClick}>
    {expanded ? copy.collapse : copy.results}
  </MoreToggle>;
}

/** 快速换题时保留最后一次完整题面，不能用半屏新题或短暂的加载提示替换它。
 * 首次进入和生成失败直接展示当前内容。计时数字和进度独立更新。 */
export function ScrambleFrame({ className, pending, failed, children, clock }: {
  className: string; pending: boolean; failed: boolean; children: ReactNode; clock?: ReactNode;
}) {
  const ready = useRef<ReactNode>(null);
  const [expired, setExpired] = useState(false);
  useLayoutEffect(() => {
    if (failed || expired) ready.current = null;
    else if (!pending) ready.current = children;
  });
  useLayoutEffect(() => {
    if (!pending || failed) {
      setExpired(false);
      return;
    }
    const timeout = setTimeout(() => setExpired(true), 300);
    return () => clearTimeout(timeout);
  }, [pending, failed]);
  const holding = pending && !failed && !expired && ready.current != null;
  return <div className={className} inert={holding}>{holding ? ready.current : children}{clock}</div>;
}

export function TrainerRun({ stageRef, head, clock, children, editor, left, right, sidebar, live, pending, failed, surface }: {
  stageRef: RefObject<HTMLDivElement | null>; head: ReactNode; children: ReactNode;
  editor?: Omit<ComponentProps<typeof TimerSoloLayoutEditor>, 'surfaceRef' | 'regionSelectors'>;
  left?: boolean; right?: boolean; sidebar?: ReactNode; live?: boolean; pending: boolean; failed: boolean; clock?: ReactNode;
  surface?: React.HTMLAttributes<HTMLDivElement>;
}) {
  return <div className={`trainer-run${left ? ' has-left' : ''}${right ? ' has-right' : ''}`}>
    <div {...surface} data-layout-editing={editor ? '' : undefined} ref={stageRef} className={`trainer-stage${pending ? ' is-loading' : ''}`}
      data-live-practice={live ? '' : undefined} aria-busy={pending}>
      <ScrambleFrame className="trainer-stage-head" pending={pending} failed={failed} clock={clock}>{head}</ScrambleFrame>
      <ScrambleFrame className="trainer-stage-body" pending={pending} failed={failed}>{children}</ScrambleFrame>
    </div>
    {editor && <TimerSoloLayoutEditor {...editor} surfaceRef={stageRef} regionSelectors={TRAINER_LAYOUT_REGIONS} />}
    {sidebar}
  </div>;
}

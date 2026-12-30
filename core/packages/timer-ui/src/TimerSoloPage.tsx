'use client';
import { useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import { Minimize, Settings } from 'lucide-react';
import { SolverTriggerContext } from './solver-trigger-context';
import { TimerTopbar, type TimerTopbarProps } from './TimerChrome';
import { TimerStageLayout, type TimerStageLayoutProps } from './TimerStageLayout';
import { TimerWorkspaceDivider, useTimerWideLayout } from './TimerWorkspace';
import './timer-solo-page.css';
import { TimerTools, type TimerToolsProps } from './TimerTools';
import TimingSurface from './TimingSurface';
import { useHostViewportLayout } from './host-viewport';

/** Let the newly selected toolbar item paint before session I/O or trainer navigation. */
export function afterTimerToolbarPaint(action: () => void): () => void {
  let task: ReturnType<typeof setTimeout>;
  const frame = requestAnimationFrame(() => { task = setTimeout(action, 0); });
  return () => { cancelAnimationFrame(frame); clearTimeout(task); };
}

export interface TimerSoloControlsProps {
  project?: ReactNode;
  content?: ReactNode;
  method?: ReactNode;
  source?: ReactNode;
  afterSource?: ReactNode;
  settings?: { label: string; disabled?: boolean; onOpen(anchor: HTMLButtonElement): void };
}

function markPracticeToolbar(selectors: HTMLDivElement | null) {
  const row = selectors?.parentElement;
  if (!row?.matches('.timer-solo-topbar > .shell-topbar-left')) return;
  row.setAttribute('data-practice-toolbar', '');
  return () => row.removeAttribute('data-practice-toolbar');
}

export function TimerPracticeControl({ children, inert }: { children: ReactNode; inert?: boolean }) {
  return children ? <span className="timer-practice-control" inert={inert}>{children}</span> : null;
}

export function TimerSoloControls({ project, content, method, source, afterSource, settings }: TimerSoloControlsProps) {
  const sourceControl = <TimerPracticeControl>{source}</TimerPracticeControl>;
  return <>
    <TimerPracticeControl>{project}</TimerPracticeControl>
    {method ? <div className="timer-solo-practice-selectors" ref={markPracticeToolbar}>
      {content}
      {method}
      {sourceControl}
    </div> : <>{content}{sourceControl}</>}
    {afterSource}
    {settings && <button type="button" className="timer-solo-control settings-popover-trigger" data-no-timer
      aria-label={settings.label} aria-haspopup="dialog" disabled={settings.disabled}
      onClick={event => settings.onOpen(event.currentTarget)}><Settings size={18} aria-hidden="true" /></button>}
  </>;
}

export interface TimerSoloPageProps {
  fullscreenExit?: { label: string; onExit: () => void };
  title?: string;
  resizeLabel?: string;
  topbar: Omit<TimerTopbarProps, 'actions'> & { liveStatus?: string };
  stage: Omit<TimerStageLayoutProps, 'children'>;
  keepPreviewInline?: boolean;
  timing: Omit<ComponentProps<typeof TimingSurface>, 'layout'>;
  solver?: ReactNode;
  capturePreview?: ReactNode;
  afterTiming?: ReactNode;
  narrowRecap?: ReactNode;
  hints?: ReactNode;
  history?: ReactNode;
  tools?: TimerToolsProps;
}
/** Canonical Solo view. Routing, stores and device transports stay with hosts;
 * this component owns responsive placement and renders exactly one solver. */
export function TimerSoloPage({ fullscreenExit, title, resizeLabel = 'Resize panel', topbar, stage, timing, keepPreviewInline, solver, capturePreview, afterTiming, narrowRecap, hints, history, tools }: TimerSoloPageProps) {
  const host = useHostViewportLayout();
  const hinge = host?.hinge;
  const wide = useTimerWideLayout();
  const fullHeightDock = wide && !hinge;
  const hideSolver = stage.fullscreen && !host?.flatFoldPortrait && !(hinge && hinge.width > hinge.height);
  const [solverTriggerSlot, setSolverTriggerSlot] = useState<HTMLSpanElement | null>(null);
  const [previewHost, setPreviewHost] = useState<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const { surfaceRef, onContextMenu, onMouseDown, onMouseUp, onPointerDown, onPointerUp, onPointerCancel, ...canvas } = timing;
  return <SolverTriggerContext.Provider value={solverTriggerSlot}>
    {/* Keep the solver mounted when a fold or resize moves its controls between layouts. */}
    <div className={hideSolver ? undefined : 'shell-rail timer-solver-rail'} hidden={hideSolver}
      data-full-height-dock={fullHeightDock && !stage.fullscreen ? '' : undefined} data-no-timer>{solver}</div>
    {fullHeightDock && <TimerWorkspaceDivider side="left" label={resizeLabel} />}
    <TimerTopbar brand={topbar.brand} availableTopBar={topbar.availableTopBar}
      actions={topbar.liveStatus && <span role="status" className="timer-live-watch-status">{topbar.liveStatus}</span>}
      className={`timer-solo-topbar${stage.fullscreen ? ' timer-solo-topbar--fullscreen' : ''}${topbar.className ? ` ${topbar.className}` : ''}`}
      controls={<>{solver && <span className="solver-trigger-slot" ref={setSolverTriggerSlot} />}{topbar.controls}</>} />
    <TimerStageLayout {...stage} quickPractice={timing.phase === 'idle' || timing.phase === 'stopped' ? stage.quickPractice : null}
      inputRef={surfaceRef} previewHostRef={timing.cornerSlot && !keepPreviewInline ? setPreviewHost : undefined}
      inputHandlers={{ onContextMenu, onMouseDown, onMouseUp, onPointerDown, onPointerUp, onPointerCancel }}
      className={`timer-solo-main timer-workspace-main timer-solver-stage${stage.className ? ` ${stage.className}` : ''}`}>
      {title && <h1 className="sr-only">{title}</h1>}
      <TimingSurface {...canvas} surfaceRef={canvasRef} layout="solo" previewHost={keepPreviewInline ? null : previewHost} />
      {stage.fullscreen && fullscreenExit && (timing.phase === 'idle' || timing.phase === 'stopped') &&
        <button type="button" data-no-timer className="timer-solo-exit-fullscreen"
          aria-label={fullscreenExit.label} onClick={fullscreenExit.onExit}>
          <Minimize size={20} aria-hidden="true" />
        </button>}
      {capturePreview && <div className="timer-solo-capture-preview" data-no-timer>{capturePreview}</div>}
      {!wide && narrowRecap && <div data-no-timer style={{ display: 'contents' }}>{narrowRecap}</div>}
      <div className="timer-solo-after-timing surface-chrome" data-no-timer hidden={stage.fullscreen}>
        {afterTiming}
        {hints}
      </div>
    </TimerStageLayout>
    {history}
    {tools && <TimerTools {...tools} />}
  </SolverTriggerContext.Provider>;
}
/** Solver sheets permit navigation keys; every other overlay blocks them. */
export function timerSoloModalState(blocking: boolean, solverSheet: boolean): 'blocking' | 'hints-only' | 'none' {
  return blocking ? 'blocking' : solverSheet ? 'hints-only' : 'none';
}

const compactQuery = '(max-width: 480px)';
function subscribeCompact(notify: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(compactQuery);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}
/** Matches the Web More menu's compact-only actions, independently of dock width. */
export function useTimerSoloCompactLayout() {
  return useSyncExternalStore(subscribeCompact, () => typeof window.matchMedia === 'function' && window.matchMedia(compactQuery).matches, () => false);
}

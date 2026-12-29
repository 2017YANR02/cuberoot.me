'use client';
import './solve-number.css';

import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import {
  effectiveMs,
  formatMs,
  timerEventUsesStopwatch,
  timerSolvePenalty,
  formatSolveResult,
  isMbldDnf,
  mbldPoints,
  sliceReconstruction,
  timerSolveDetailActionStates,
  timerSolveDetailBldTimes,
  timerSolveDetailStageRows,
  type Penalty,
  type Solve,
  type TimerHistoryLocalizedText,
  type TimerSolveDetailActionId,
  type TimerSolveDetailStageId,
} from '@cuberoot/shared/timer';
import { DetailScrambleSource, ScrambleCopyButton } from './ScrambleCopyButton';
import { browserClipboardTransport } from './browser-clipboard';
import { X } from 'lucide-react';
import { pllCommentName } from '@cuberoot/shared/recon/alg-case-display';
import {
  lazy, Suspense, useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type AnimationEvent as ReactAnimationEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import { CompactSelect } from './CompactSelect';
import './compact-select.css';
import { modalFocusableElements } from './modal-focus';
import { TIMER_USE_SCRAMBLE_COPY } from './scramble/action-copy';
import { TimerHistoryCommentEditor } from './TimerHistoryRow';
import { TimerReconstructMetrics } from './TimerReconstructMetrics';
import { useDialogMotion } from './useDialogMotion';
import { useModalBackdrop } from './useModalDismiss';

const COPY = {
  attempted: { en: 'Attempted', zh: '已尝试' },
  chooseSession: { en: 'Choose…', zh: '选择分组…' },
  close: { en: 'Close', zh: '关闭' },
  comment: { en: 'Comment', zh: '注释' },
  cross: { en: 'Cross', zh: '十字' },
  delete: { en: 'Delete', zh: '删除' },
  execution: { en: 'Execution', zh: '执行' },
  memo: { en: 'Memo', zh: '记忆' },
  memoExecution: { en: 'Memo / Execution', zh: '记忆 / 执行' },
  moveToSession: { en: 'Move to session', zh: '移到分组' },
  multiBlindResult: { en: 'Multi-Blind result', zh: '多盲成绩' },
  netScore: { en: 'Net score', zh: '净得分' },
  noPenalty: { en: 'No penalty', zh: '无罚时' },
  penalty: { en: 'Penalty', zh: '罚时' },
  penaltyHelp: {
    en: 'DNS = did not start — scored like a DNF in every average',
    zh: 'DNS = 未开始，和 DNF 一样计入平均',
  },
  rule9f12c: {
    en: 'Scored DNF by Regulation 9f12c: net score below 0, or only 1 puzzle solved.',
    zh: '按规则 9f12c 记 DNF：净得分小于 0，或只还原了 1 个魔方。',
  },
  scramble: { en: 'Scramble', zh: '打乱' },
  solved: { en: 'Solved', zh: '已还原' },
  stageSplits: { en: 'Stage splits', zh: '分阶段成绩' },
  pllChain: { en: 'PLL chain', zh: 'PLL 连拧' },
  recognized: { en: 'Recognized', zh: '已识别' },
  notVerified: { en: 'Not verified', zh: '未验证' },
  time: { en: 'Time', zh: '用时' },
  total: { en: 'Total', zh: '总计' },
  unsolved: { en: 'Unsolved', zh: '未还原' },
} as const satisfies Record<string, TimerHistoryLocalizedText>;

const STAGE_COPY: Readonly<Record<TimerSolveDetailStageId, TimerHistoryLocalizedText>> = {
  cross: COPY.cross,
  f2l: { en: 'F2L', zh: 'F2L' },
  oll: { en: 'OLL', zh: 'OLL' },
  pll: { en: 'PLL', zh: 'PLL' },
};

const FULL_DETAIL_ENTER_FALLBACK_MS = 240;
const FULL_DETAIL_EXIT_MS = 160;

function reducedMotionRequested(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface TimerSolveDetailModalProps {
  autoFocusComment?: boolean;
  /** Host-requested dismissal, used by gestures and actions outside the dialog shell. */
  closeRequested?: boolean;
  formatDate?: (timestamp: number) => string;
  /** Actions shown only in the full-detail header, after the penalty control. */
  fullHeaderActions?: ReactNode;
  index: number;
  title?: string;
  localize: (copy: TimerHistoryLocalizedText) => string;
  moveTargets?: readonly { id: string; name: string }[];
  onChangeComment?: (comment: string) => void;
  onChangePenalty?: (penalty: Penalty) => void;
  onClose: () => void;
  onDelete?: () => void;
  /** Fires after the full-detail page has painted and its entrance motion has settled. */
  onEntered?: () => void;
  onMoveToSession?: (targetSessionId: string) => void;
  /** Retry from the compact detail. The host applies the scramble and handles dismissal. */
  writeClipboardText?: (text: string) => Promise<void>;
  onUseScramble?: (scramble: string) => void;
  preview?: ReactNode;
  /** Show a bounded replay window with the shared report and no history editing controls. */
  readOnlyReport?: boolean;
  /** Host-owned reconstruction/report slot. Timer UI never imports Web code. */
  report?: ReactNode;
  solve: Solve;
}

function SplitTable({
  rows,
  total,
  totalLabel,
}: {
  rows: readonly {
    cumulativeMs: number | null;
    durationMs: number | null;
    id: string;
    label: string;
  }[];
  total: string;
  totalLabel: string;
}) {
  return (
    <div className="timer-solve-detail-split-table">
      {rows.map((row) => (
        <div className="timer-solve-detail-split-row" key={row.id}>
          <span className="timer-solve-detail-split-name">{row.label}</span>
          <span>{row.durationMs === null ? '—' : formatMs(row.durationMs)}</span>
          <span className="timer-solve-detail-split-cumulative">
            {row.cumulativeMs === null ? '—' : formatMs(row.cumulativeMs)}
          </span>
        </div>
      ))}
      <div className="timer-solve-detail-split-row timer-solve-detail-split-total">
        <span className="timer-solve-detail-split-name">{totalLabel}</span>
        <span />
        <span className="timer-solve-detail-split-cumulative">{total}</span>
      </div>
    </div>
  );
}

const LsllReview = lazy(() => import('./practice/LsllReview'));

export function TimerSolveDetailModal({
  autoFocusComment = false,
  closeRequested = false,
  formatDate = toLocalIsoDateTime,
  fullHeaderActions,
  index,
  title,
  localize,
  moveTargets = [],
  onChangeComment,
  onChangePenalty,
  onClose,
  onDelete,
  onEntered,
  onMoveToSession,
  writeClipboardText = browserClipboardTransport,
  onUseScramble,
  preview,
  readOnlyReport = false,
  report,
  solve,
}: TimerSolveDetailModalProps) {
  const full = report !== undefined;
  const lsll = solve.event === 'cfzb' && <Suspense fallback={null}>
    <LsllReview solo localize={localize} scramble={solve.scramble} ms={solve.timeMs} attempt={{ moves: solve.moves }} />
  </Suspense>;
  const replayWindow = full && readOnlyReport;
  const hasEnteredCallback = onEntered !== undefined;
  const [closing, setClosing] = useState(false);
  const [editing, setEditing] = useState(false);
  const scrambleSource = solve.scramble.trim() && !replayWindow
    ? { text: solve.scramble, localize, writeText: writeClipboardText } : null;
  const heading = title ?? <span className="timer-solve-number">#{index + 1}</span>;
  const titleId = useId();
  const closeCompletedRef = useRef(false);
  const closeStartedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const enteredRef = useRef(false);
  const entryMotionDoneRef = useRef(false);
  const entryPaintedRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const onEnteredRef = useRef(onEntered);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  onCloseRef.current = onClose;
  onEnteredRef.current = onEntered;
  const reconstructionMetrics = !full && solve.moves?.length
    ? sliceReconstruction(solve.moves, solve.timeMs, solve.bld?.memoMs)
    : null;
  const actionStates = timerSolveDetailActionStates({
    canChangePenalty: !!onChangePenalty,
    canClose: true,
    canComment: !!onChangeComment,
    canDelete: !!onDelete,
    canMove: !!onMoveToSession,
    moveTargetCount: moveTargets.length,
  });
  const action = (id: TimerSolveDetailActionId) => actionStates.find((state) => state.id === id)!;

  const finishClose = useCallback(() => {
    if (closeCompletedRef.current) return;
    closeCompletedRef.current = true;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    onCloseRef.current();
  }, []);

  const { motionRef, close: closeCompact, isClosing } = useDialogMotion(onClose, { enabled: !full });
  const requestClose = useCallback(() => {
    if (!full) {
      closeCompact();
      return;
    }
    if (closeStartedRef.current) return;
    closeStartedRef.current = true;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(
      finishClose,
      reducedMotionRequested() ? 0 : FULL_DETAIL_EXIT_MS,
    );
  }, [closeCompact, finishClose, full]);
  const backdrop = useModalBackdrop(requestClose, closing || isClosing);

  const markEnteredIfReady = useCallback(() => {
    if (enteredRef.current || closeStartedRef.current) return;
    if (!entryPaintedRef.current || !entryMotionDoneRef.current) return;
    enteredRef.current = true;
    onEnteredRef.current?.();
  }, []);

  const onOverlayAnimationEnd = useCallback((event: ReactAnimationEvent<HTMLDivElement>) => {
    if (!full || event.currentTarget !== event.target) return;
    if (closing) {
      finishClose();
      return;
    }
    entryMotionDoneRef.current = true;
    markEnteredIfReady();
  }, [closing, finishClose, full, markEnteredIfReady]);

  useEffect(() => {
    if (closeRequested) requestClose();
  }, [closeRequested, requestClose]);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    if (!full || !hasEnteredCallback) return;
    enteredRef.current = false;
    entryPaintedRef.current = false;
    entryMotionDoneRef.current = reducedMotionRequested();
    let visibleFrame = 0;
    const mountedFrame = window.requestAnimationFrame(() => {
      visibleFrame = window.requestAnimationFrame(() => {
        entryPaintedRef.current = true;
        markEnteredIfReady();
      });
    });
    const fallback = window.setTimeout(() => {
      entryMotionDoneRef.current = true;
      markEnteredIfReady();
    }, FULL_DETAIL_ENTER_FALLBACK_MS);
    return () => {
      window.cancelAnimationFrame(mountedFrame);
      if (visibleFrame) window.cancelAnimationFrame(visibleFrame);
      window.clearTimeout(fallback);
    };
  }, [full, hasEnteredCallback, markEnteredIfReady, solve.id]);

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    // Opening a report must not summon an iOS select picker or keyboard.
    (autoFocusComment ? commentRef.current : dialogRef.current)?.focus({ preventScroll: true });
    return () => {
      const previousFocus = previousFocusRef.current;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [autoFocusComment]);

  const onDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      if (!editing) {
        event.preventDefault();
        requestClose();
      }
      return;
    }
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const focusable = modalFocusableElements(dialogRef.current);
    if (focusable.length === 0) {
      event.preventDefault();
      dialogRef.current.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const currentPenalty = timerSolvePenalty(solve);
  const penalty = (
    <span className="timer-solve-detail-penalty">
      <CompactSelect<Penalty>
        ariaLabel={localize(COPY.penalty)}
        dataNoTimer
        disabled={action('solve.detail.penalty').disabled}
        items={[
          { value: 'ok', label: localize(COPY.noPenalty), ariaLabel: localize(COPY.noPenalty) },
          ...(timerEventUsesStopwatch(solve.event) ? [{ value: '+2' as const, label: '+2' }] : []),
          { value: 'DNF', label: 'DNF' },
          { value: 'DNS', label: 'DNS' },
        ]}
        label={currentPenalty === 'ok' ? '✓' : currentPenalty}
        mobileSheet
        onChange={(next) => onChangePenalty?.(next)}
        showArrow
        title={localize(COPY.penaltyHelp)}
        triggerData={{ 'data-history-action-id': 'solve.detail.penalty' }}
        value={currentPenalty}
        valueText={currentPenalty === 'ok' ? localize(COPY.noPenalty) : currentPenalty}
      />
    </span>
  );

  const stageRows = timerSolveDetailStageRows(solve);
  const bld = timerSolveDetailBldTimes(solve);
  const splitSections = (
    <>
      {solve.pllChain && (
        <section className="timer-solve-detail-section">
          <h3>{localize(COPY.pllChain)}&ensp;{localize(solve.pllChain.verified ? COPY.recognized : COPY.notVerified)}</h3>
          <SplitTable rows={solve.pllChain.order.map((id, i) => {
            const split = solve.pllChain!.splits[i];
            const previous = solve.pllChain!.splits[i - 1]?.elapsedMs ?? 0;
            return { id, label: pllCommentName(id), cumulativeMs: split?.elapsedMs ?? null,
              durationMs: split ? Math.max(0, split.elapsedMs - previous) : null };
          })} total={formatMs(solve.timeMs)} totalLabel={localize(COPY.total)} />
        </section>
      )}
      {stageRows.length > 0 && (
        <section className="timer-solve-detail-section">
          <h3>{localize(COPY.stageSplits)}</h3>
          <SplitTable
            rows={stageRows.map((row) => ({
              ...row,
              label: localize(STAGE_COPY[row.id]),
            }))}
            total={formatMs(Math.max(0, solve.timeMs))}
            totalLabel={localize(COPY.total)}
          />
        </section>
      )}
      {bld && (
        <section className="timer-solve-detail-section">
          <h3>{localize(COPY.memoExecution)}</h3>
          <div className="timer-solve-detail-split-table">
            <div className="timer-solve-detail-split-row">
              <span className="timer-solve-detail-split-name">{localize(COPY.memo)}</span>
              <span>{formatMs(bld.memoMs)}</span>
              <span className="timer-solve-detail-split-cumulative">{formatMs(bld.memoMs)}</span>
            </div>
            <div className="timer-solve-detail-split-row">
              <span className="timer-solve-detail-split-name">{localize(COPY.execution)}</span>
              <span>{formatMs(bld.executionMs)}</span>
              <span className="timer-solve-detail-split-cumulative">{formatMs(bld.totalMs)}</span>
            </div>
            <div className="timer-solve-detail-split-row timer-solve-detail-split-total">
              <span className="timer-solve-detail-split-name">{localize(COPY.total)}</span>
              <span />
              <span className="timer-solve-detail-split-cumulative">{formatMs(bld.totalMs)}</span>
            </div>
          </div>
        </section>
      )}
      {solve.mbld && (() => {
        const unsolved = solve.mbld.attempted - solve.mbld.solved;
        const points = mbldPoints(solve) ?? 0;
        return (
          <section className="timer-solve-detail-section">
            <h3>{localize(COPY.multiBlindResult)}</h3>
            <div className="timer-solve-detail-split-table">
              {([
                { id: 'solved', label: COPY.solved, value: String(solve.mbld.solved) },
                { id: 'unsolved', label: COPY.unsolved, value: String(unsolved) },
                { id: 'attempted', label: COPY.attempted, value: String(solve.mbld.attempted) },
                { id: 'score', label: COPY.netScore, value: `${solve.mbld.solved} − ${unsolved} = ${points}` },
              ] as const).map((row) => (
                <div className="timer-solve-detail-split-row" key={row.id}>
                  <span className="timer-solve-detail-split-name">{localize(row.label)}</span>
                  <span />
                  <span className="timer-solve-detail-split-cumulative">{row.value}</span>
                </div>
              ))}
              <div className="timer-solve-detail-split-row timer-solve-detail-split-total">
                <span className="timer-solve-detail-split-name">{localize(COPY.time)}</span>
                <span />
                <span className="timer-solve-detail-split-cumulative">{formatMs(currentPenalty === '+2' ? effectiveMs(solve) : solve.timeMs, 0)}</span>
              </div>
            </div>
            {isMbldDnf(solve) && <p className="timer-solve-detail-warning">{localize(COPY.rule9f12c)}</p>}
          </section>
        );
      })()}
    </>
  );

  const comment = (
    <section className="timer-solve-detail-section">
      <label className="timer-solve-detail-comment">
        <TimerHistoryCommentEditor
          ariaLabel={localize(COPY.comment)}
          disabled={action('solve.detail.comment').disabled}
          onBlurSave={(value) => onChangeComment?.(value)}
          onEditingChange={setEditing}
          placeholder={localize(COPY.comment)}
          ref={commentRef}
          value={solve.comment}
        />
      </label>
    </section>
  );

  const move = action('solve.detail.move-session').visible ? (
    <section className="timer-solve-detail-section">
      <div className="timer-solve-detail-move">
        <span>{localize(COPY.moveToSession)}</span>
        <CompactSelect<string>
          ariaLabel={localize(COPY.moveToSession)}
          dataNoTimer
          disabled={action('solve.detail.move-session').disabled}
          items={moveTargets.map((target) => ({ value: target.id, label: target.name }))}
          label={localize(COPY.chooseSession)}
          mobileSheet
          onChange={(id) => {
            if (id) onMoveToSession?.(id);
          }}
          showArrow
          triggerData={{ 'data-history-action-id': 'solve.detail.move-session' }}
        />
      </div>
    </section>
  ) : null;

  const remove = (
    <button
      className="timer-solve-detail-action timer-solve-detail-danger"
      data-history-action-id="solve.detail.delete"
      disabled={action('solve.detail.delete').disabled}
      onClick={onDelete}
      type="button"
    >{localize(COPY.delete)}</button>
  );

  const scrambleSection = scrambleSource && <section className="timer-solve-detail-section timer-scramble-copy-area">
    <div className="timer-solve-detail-header-actions">
      <span>{localize(COPY.scramble)}</span>
      {onUseScramble && (
        <button
          className="timer-solve-detail-action"
          onClick={() => onUseScramble(solve.scramble)}
          type="button"
        >{localize(TIMER_USE_SCRAMBLE_COPY)}</button>
      )}
    </div>
    <div className="timer-solve-detail-scramble">
      <ScrambleCopyButton {...scrambleSource} displayText={solve.scramble} />
    </div>
  </section>;

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      {...backdrop}
      ref={motionRef}
      className={`timer-solve-detail-overlay timer-no-selection${full ? ' timer-solve-detail-overlay--full' : ''}${replayWindow ? ' timer-solve-detail-overlay--bounded' : ''}${closing ? ' timer-solve-detail-overlay--closing' : ''}`}
      data-no-timer
      onAnimationEnd={onOverlayAnimationEnd}
    >
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className={`timer-solve-detail-modal${full ? ' timer-solve-detail-modal--full' : ''}${replayWindow ? ' timer-solve-detail-modal--bounded' : ''}`}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={onDialogKeyDown}
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        {full ? (
          <>
            <header className={`timer-solve-detail-full-head${replayWindow ? '' : ' timer-solve-detail-full-head--record'}`}>
              <div className="timer-solve-detail-inner">
                <div className="timer-solve-detail-meta">
                  <h2 id={titleId}>{heading}</h2>
                  {(!replayWindow || (Number.isFinite(solve.ts) && solve.ts > 0)) && (
                    <time dateTime={new Date(solve.ts).toISOString()}>{formatDate(solve.ts)}</time>
                  )}
                </div>
                {!replayWindow && penalty}
                {fullHeaderActions && (
                  <div className="timer-solve-detail-header-actions">{fullHeaderActions}</div>
                )}
                <button
                  aria-label={localize(COPY.close)}
                  className="timer-solve-detail-close"
                  data-history-action-id="solve.detail.close"
                  onClick={requestClose}
                  type="button"
                ><X aria-hidden="true" size={16} /></button>
              </div>
            </header>
            <div className="timer-solve-detail-full-body">
              <div className="timer-solve-detail-inner">
                {!solve.moves?.length && scrambleSection}
                <DetailScrambleSource.Provider value={scrambleSource}>{report}</DetailScrambleSource.Provider>
                {lsll}
                {splitSections}
                {!replayWindow && <>
                  {comment}
                  <div className="timer-solve-detail-manage">
                    {move}
                    {remove}
                  </div>
                </>}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="timer-solve-detail-result">
              <h2 id={titleId}>
                {heading} {formatSolveResult(solve)}
                {currentPenalty === '+2' && ' (+2)'}
              </h2>
              {penalty}
            </div>
            <time className="timer-solve-detail-section timer-solve-detail-date" dateTime={new Date(solve.ts).toISOString()}>
              {formatDate(solve.ts)}
            </time>
            {scrambleSection}
            {lsll}
            {/* Multi-blind uses several scrambles, so a single cube has no preview. */}
            {preview && solve.event !== '333mbld' && <section className="timer-solve-detail-preview">{preview}</section>}
            {reconstructionMetrics && (
              <TimerReconstructMetrics localize={localize} metrics={reconstructionMetrics} />
            )}
            {splitSections}
            {comment}
            {move}
            <div className="timer-solve-detail-actions">
              {remove}
              <button
                className="timer-solve-detail-action"
                data-history-action-id="solve.detail.close"
                onClick={requestClose}
                type="button"
              >{localize(COPY.close)}</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

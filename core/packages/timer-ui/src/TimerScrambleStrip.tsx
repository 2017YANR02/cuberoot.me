'use client';

import './scramble-hint.css';
import { ScrambleCopyButton, type ScrambleClipboard } from './ScrambleCopyButton';

import { CopySuccessIcon } from './CopySuccessIcon';
import {
  projectSmartCubeScrambleDisplay,
  type SmartCubeScrambleHint,
  type SmartCubeScrambleDisplayMove as HintMove,
  type SmartCubeScrambleDisplayState,
} from '@cuberoot/shared/smart-cube/scramble-hint';
import type { TimerPhase, TimerScrambleStatusKind } from '@cuberoot/shared/timer';
import { timerCanSwitchScramble } from '@cuberoot/shared/timer/input-contract';
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

export type TimerScrambleHint = SmartCubeScrambleHint;

export interface TimerScrambleVerificationLabels {
  copiedCorrection: string;
  /** Legacy host labels, retained for compatibility but no longer displayed. */
  correction?: string;
  correctionTitle?: string;
  mismatch?: string;
  ready?: string;
}

export interface TimerScrambleNonOptimalLabel {
  label: string;
  title: string;
}

interface TimerScrambleStatusBaseProps {
  kind: TimerScrambleStatusKind;
  message: ReactNode;
  /** Offer an explicit alternative after this empty slot has waited long enough. */
  delayedAction?: Readonly<{
    key: string;
    delayMs: number;
    label: string;
    onSelect: () => void;
  }>;
}

export type TimerScrambleStatusProps = TimerScrambleStatusBaseProps & (
  | Readonly<{ onRetry: () => void; retryLabel: string }>
  | Readonly<{ onRetry?: never; retryLabel?: never }>
);

export interface TimerScrambleStripProps {
  children?: ReactNode;
  editor?: ReactNode;
  className?: string;
  compact?: boolean;
  clipboard?: ScrambleClipboard & { phase?: TimerPhase };
  copied?: boolean;
  copiedLabel: string;
  correctionActive?: boolean;
  fallback?: ReactNode;
  fallbackKind?: 'custom' | 'empty';
  font?: 'lcd' | 'liberation' | 'mono' | 'sans';
  fontScale?: number;
  hint?: TimerScrambleHint | null;
  match?: boolean | null;
  nonOptimal?: TimerScrambleNonOptimalLabel;
  onActivate?: () => void;
  activationLabel?: string;
  /** Plain scramble presses use the surrounding timer's existing input path. */
  timingEnabled?: boolean;
  /** Installed timers can opt into mouse presses on the moves. The copy button remains independent. */
  mouseTiming?: boolean;
  scramble: string;
  status?: TimerScrambleStatusProps;
  title?: string;
  verificationLabels: TimerScrambleVerificationLabels;
}

export interface TimerScrambleHintTextProps {
  hint: TimerScrambleHint;
  tailExtra?: ReactNode;
}

function useHintMoves(hint: TimerScrambleHint | null, scramble?: string): HintMove[] {
  const committed = useRef<SmartCubeScrambleDisplayState | null>(null);
  const projection = hint?.displayMoves
    ? { hint, scramble, moves: hint.displayMoves, nextId: Math.max(0, ...hint.displayMoves.map(move => move.id + 1)) }
    : projectSmartCubeScrambleDisplay(committed.current, hint, scramble);
  useLayoutEffect(() => { committed.current = projection; });
  return projection.moves;
}

function ScrambleMove({ move, token, state }: HintMove) {
  const double = move.length === 2 && move.endsWith('2');
  const partial = double && (state === 'current' || state === 'correction')
    && (token === move[0] || token === move[0] + "'");
  const previous = useRef(state);
  const completing = useRef<'current' | 'correction' | null>(null);
  if (previous.current !== state) {
    completing.current = (previous.current === 'current' || previous.current === 'correction') && state === 'done'
      ? previous.current : null;
  }
  useLayoutEffect(() => { previous.current = state; }, [state]);
  return <span className="scramble-move" data-hint={state} data-completing={completing.current ? true : undefined}
    data-correction-completing={completing.current === 'correction' || undefined}
    data-remaining={partial ? token : undefined}>
    {double ? <>{move[0]}<span className="scramble-turn-suffix">
      <span aria-hidden={partial || undefined}>2</span>
    </span></> : move}
  </span>;
}

/**
 * The canonical move-by-move scramble text. Keeping the final move and copied
 * check in one relative wrapper means feedback never creates a new wrap point.
 */
export function TimerScrambleHintText({ hint, tailExtra }: TimerScrambleHintTextProps) {
  const moves = useHintMoves(hint);
  return <ScrambleHintMoves moves={moves} tailExtra={tailExtra} />;
}

function ScrambleHintMoves({ moves, tailExtra }: { moves: HintMove[]; tailExtra?: ReactNode }) {
  return (
    <>
      {moves.map((move, index) => {
        const isLast = index === moves.length - 1;
        const node = <ScrambleMove {...move} />;
        return (
          <Fragment key={move.id}>
            {index > 0 ? ' ' : null}
            {isLast
              ? <span className="scramble-copied-tail">{node}{tailExtra}</span>
              : node}
          </Fragment>
        );
      })}
    </>
  );
}

/**
 * Cross-platform scramble presentation. Hosts own generation, clipboard and
 * smart-cube state; this component owns the exact DOM, wrapping, font tiers,
 * move highlighting, empty slot and copy/match feedback.
 */
export function TimerScrambleStrip({
  children,
  clipboard,
  editor,
  className,
  compact = false,
  copied = false,
  copiedLabel,
  correctionActive = false,
  fallback = '—',
  fallbackKind = 'empty',
  font = 'liberation',
  fontScale = 1,
  hint,
  match = null,
  nonOptimal,
  onActivate,
  activationLabel,
  timingEnabled = true,
  mouseTiming = false,
  scramble,
  status,
  title,
  verificationLabels,
}: TimerScrambleStripProps) {
  // Keep the final completed move mounted when guidance reports a match, so
  // its feedback can finish before the timer starts or the scramble changes.
  const previousHint = useRef<{ scramble: string; hint: TimerScrambleHint } | null>(null);
  if (previousHint.current?.scramble !== scramble) previousHint.current = null;
  if (hint && !hint.complete) previousHint.current = { scramble, hint };
  else if (match !== true) previousHint.current = null;
  const previous = previousHint.current?.hint;
  const completedMoves = previous && [...previous.done, ...(previous.corrections ?? []), ...(previous.current === null ? [] : [previous.current]), ...previous.pending];
  const completedHint: TimerScrambleHint | null = match === true && completedMoves
    && (previous?.corrections?.length || completedMoves.join(' ') === scramble.trim().replace(/\s+/g, ' '))
    ? { done: completedMoves, current: null, pending: [], complete: true }
    : null;
  const liveHint = hint && !hint.complete ? hint : completedHint;
  const moves = useHintMoves(liveHint, scramble);
  // The strip owns visibility. The timer phase only locks interaction.
  const copyLayout = !!clipboard && !editor && !status && Boolean(scramble.trim());
  const copyEnabled = copyLayout && timerCanSwitchScramble(clipboard.phase ?? 'idle');
  const textClass = copyLayout ? 'scramble-text has-copy' : 'scramble-text';
  const tailAction = copyLayout
    ? <ScrambleCopyButton text={scramble} {...clipboard} disabled={!copyEnabled} />
    : copied && !correctionActive
      ? <CopySuccessIcon size={24} className="scramble-copied-check" aria-label={copiedLabel} />
      : null;
  // Preserve the user's preferred size for short scrambles; reduce long ones
  // smoothly instead of making the move list an independently scrolling view.
  const displayedScramble = liveHint
    ? moves.map(move => move.move).join(' ')
    : scramble;
  const lengthScale = Math.min(1, Math.sqrt(80 / Math.max(1, displayedScramble.length)));
  const style = {
    '--scramble-scale': fontScale,
    '--scramble-length-scale': lengthScale,
  } as CSSProperties;

  const plainContent = scramble || status || typeof fallback === 'string';
  const stripActivate = !plainContent || editor || status?.onRetry || status?.delayedAction ? undefined : onActivate;
  const activateMoves = copyLayout ? stripActivate : undefined;
  const stopTimingKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
  };
  const scrambleContent = editor ?? (scramble
    ? <>
        <span className="scramble-moves" onClick={activateMoves}>
          {liveHint
            ? <ScrambleHintMoves moves={moves} tailExtra={tailAction} />
            : <TimerScramblePlainText scramble={scramble} tailExtra={tailAction} />}
        </span>
        {nonOptimal && <span className="scramble-nonopt" data-no-timer title={nonOptimal.title}>{nonOptimal.label}</span>}
      </>
    : status
      ? <TimerScrambleStatus {...status} />
      : fallbackKind === 'empty'
        ? <span className="scramble-empty">{fallback}</span>
        : fallback);

  return (
    <div
      aria-busy={status?.kind === 'loading' ? 'true' : undefined}
      className={`scramble-strip sf-${font}${compact ? ' compact' : ''}${className ? ` ${className}` : ''}`}
      data-scramble-match={match === null ? undefined : match ? 'ok' : 'off'}
      data-interactive={stripActivate ? 'true' : undefined}
      data-no-timer={!!editor || !timingEnabled || stripActivate || status ? true : undefined}
      style={style}
      title={title}
    >
      {stripActivate && !activateMoves ? (
        <button type="button" className={textClass} aria-label={activationLabel ?? (scramble ? undefined : title)}
          onClick={stripActivate} onKeyDown={stopTimingKey} onKeyUp={stopTimingKey}>{scrambleContent}</button>
      ) : (
        <span className={textClass} data-no-mouse-timer={(copyEnabled && !mouseTiming) || undefined}
          title={copyEnabled && timingEnabled && !stripActivate ? '' : undefined}>
          {stripActivate && <button type="button" className="scramble-activate"
            aria-label={activationLabel ?? title ?? scramble} onClick={stripActivate}
            onKeyDown={stopTimingKey} onKeyUp={stopTimingKey} />}
          {scrambleContent}
        </span>
      )}

      {liveHint && correctionActive && copied && (
        <span className="scramble-verify" data-ok="true">
          {verificationLabels.copiedCorrection}
        </span>
      )}

      {children}
    </div>
  );
}

/** The single loading/error/empty surface used by Web and installed clients. */
export function TimerScrambleStatus({
  kind,
  message,
  onRetry,
  retryLabel,
  delayedAction,
}: TimerScrambleStatusProps) {
  const [elapsedKey, setElapsedKey] = useState<string | null>(null);
  const actionKey = delayedAction?.key;
  const delayMs = delayedAction?.delayMs;
  useEffect(() => {
    setElapsedKey(null);
    if (kind !== 'loading' || actionKey === undefined || delayMs === undefined) return;
    const timeout = setTimeout(() => setElapsedKey(actionKey), delayMs);
    return () => clearTimeout(timeout);
  }, [kind, actionKey, delayMs]);

  return (
    <span className={`scramble-status is-${kind}`}>
      <span
        aria-live={kind === 'error' || kind === 'unsupported' ? undefined : 'polite'}
        className="scramble-status-message"
        role={kind === 'error' || kind === 'unsupported' ? 'alert' : 'status'}
      >
        {kind === 'loading' && <span aria-hidden="true" className="scramble-status-spinner" />}
        <span>{message}</span>
      </span>
      {onRetry && retryLabel && (
        <button
          className="scramble-status-retry"
          data-no-timer
          onClick={(event) => {
            event.stopPropagation();
            onRetry();
          }}
          type="button"
        >{retryLabel}</button>
      )}
      {kind === 'loading' && delayedAction && elapsedKey === delayedAction.key && (
        <button
          className="scramble-status-retry"
          data-no-timer
          onClick={(event) => {
            event.stopPropagation();
            delayedAction.onSelect();
          }}
          type="button"
        >{delayedAction.label}</button>
      )}
    </span>
  );
}

function TimerScramblePlainText({
  scramble,
  tailExtra,
}: {
  scramble: string;
  tailExtra?: ReactNode;
}) {
  const splitAt = scramble.lastIndexOf(' ');
  // A compact Square-1 sequence is a single token. Anchor feedback at its
  // end without putting the whole sequence into a nowrap container.
  if (splitAt < 0) return <>{scramble}{tailExtra && <span className="scramble-copied-tail">{tailExtra}</span>}</>;
  const head = scramble.slice(0, splitAt + 1);
  const tail = scramble.slice(splitAt + 1);
  return <>{head}<span className="scramble-copied-tail">{tail}{tailExtra}</span></>;
}

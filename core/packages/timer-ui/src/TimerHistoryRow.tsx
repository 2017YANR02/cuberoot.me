'use client';
import './solve-number.css';

import { getUsableViewport } from './host-viewport';
import {
  TIMER_HISTORY_QUICK_ACTION_CONTRACTS,
  formatSolveResult,
  timerSolvePenalty,
  timerHistoryQuickActionStates,
  type Penalty,
  type Solve,
  type TimerHistoryQuickActionId,
  type TimerHistoryQuickActionState,
} from '@cuberoot/shared/timer';
import { Clipboard, MessageSquare, Trash2, Undo2 } from 'lucide-react';
import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { createPortal } from 'react-dom';

import {
  TIMER_OVERLAY_IDS,
  useTimerOverlayControl,
  type TimerOverlayControlProps,
  type TimerOverlayOpenReason,
} from './timer-overlay-control';
import { useHorizontalSwipe } from './useHorizontalSwipe';
import { usePopoverDismiss } from './usePopoverDismiss';

const DELETE_WIDTH = 52;
const DELETE_ACTION = TIMER_HISTORY_QUICK_ACTION_CONTRACTS.find(action => action.effect === 'delete-solve')!;
export type TimerHistoryQuickMenuVariant = 'popup' | 'sheet';
export type TimerHistorySelectionMode = 'none' | 'compare' | 'select';

export interface TimerHistoryQuickMenuLabels {
  actions: Readonly<Record<TimerHistoryQuickActionId, string>>;
  /** Optional explanatory tooltips, keyed by the same shared action IDs. */
  actionTitles?: Readonly<Partial<Record<TimerHistoryQuickActionId, string>>>;
  copyResult?: string;
  menu: string;
}

/**
 * Platform effects for the shared row menu. Missing effects are omitted rather
 * than rendered as fake controls. Web and Mobile normally provide all four.
 */
export interface TimerHistoryQuickMenuActions {
  onChangePenalty?: (solve: Solve, penalty: Penalty) => void;
  onComment?: (solve: Solve, index: number) => void;
  onCopyResult?: (solve: Solve) => void | Promise<void>;
  onCopyScramble?: (solve: Solve) => void | Promise<void>;
  onDelete?: (solve: Solve) => void;
}

export interface TimerHistoryRowQuickMenu extends TimerHistoryQuickMenuActions, TimerOverlayControlProps {
  labels: TimerHistoryQuickMenuLabels;
  variant: TimerHistoryQuickMenuVariant;
  /** Fixed native chrome below the sheet, such as Mobile's three-tab bar. */
  viewportBottomInset?: number;
}

export interface TimerHistoryRowProps {
  /** Optional full accessible timestamp appended to the row's button name. */
  accessibleTimestamp?: string;
  className?: string;
  /** Zero-based index in the canonical oldest-to-newest solve list. */
  index: number;
  onActivate: (solve: Solve, index: number) => void;
  quickMenu?: TimerHistoryRowQuickMenu;
  /** Host-owned tags/badges appended to the canonical result cell. */
  resultExtras?: ReactNode;
  selected?: boolean;
  selectionMode?: TimerHistorySelectionMode;
  solve: Solve;
  style?: CSSProperties;
  /** Host-owned rolling-stat cells rendered after the result cell. */
  trailing?: ReactNode;
}

interface QuickMenuRequest {
  x: number;
  y: number;
}

interface MenuGeometry {
  left: number;
  maxHeight: number;
  top: number;
  width: number;
}

const VIEWPORT_MARGIN = 8;
const LONG_PRESS_MS = 450;
const LONG_PRESS_SLOP_PX = 10;
const MIN_POPUP_WIDTH = 180;

function actionHasEffect(
  action: Pick<TimerHistoryQuickActionState, 'effect'>,
  actions: TimerHistoryQuickMenuActions,
): boolean {
  switch (action.effect) {
    case 'set-penalty': return !!actions.onChangePenalty;
    case 'open-solve-comment': return !!actions.onComment;
    case 'copy-scramble': return !!actions.onCopyScramble;
    case 'delete-solve': return !!actions.onDelete;
  }
}

function hasAnyQuickEffect(actions: TimerHistoryQuickMenuActions | undefined): boolean {
  return !!actions && TIMER_HISTORY_QUICK_ACTION_CONTRACTS.some(action => actionHasEffect(action, actions));
}

function menuItems(panel: HTMLElement | null): HTMLElement[] {
  if (!panel) return [];
  return Array.from(panel.querySelectorAll<HTMLElement>('[role="menuitem"]'))
    .filter(item => !item.matches(':disabled'));
}

function actionIcon(action: TimerHistoryQuickActionState): ReactNode {
  switch (action.effect) {
    case 'set-penalty':
      return action.penalty === 'ok'
        ? <Undo2 aria-hidden="true" size={14} />
        : <span className="timer-history-quick-glyph">{action.penalty}</span>;
    case 'open-solve-comment': return <MessageSquare aria-hidden="true" size={14} />;
    case 'copy-scramble': return <Clipboard aria-hidden="true" size={14} />;
    case 'delete-solve': return <Trash2 aria-hidden="true" size={14} />;
  }
}

interface TimerHistoryQuickMenuProps {
  actions: TimerHistoryQuickMenuActions;
  index: number;
  labels: TimerHistoryQuickMenuLabels;
  onClose: () => void;
  request: QuickMenuRequest;
  returnFocusRef: React.RefObject<HTMLElement | null>;
  solve: Solve;
  variant: TimerHistoryQuickMenuVariant;
  viewportBottomInset: number;
}

/** One DOM/menu implementation; CSS switches it between popup and bottom sheet. */
function TimerHistoryQuickMenu({
  actions,
  index,
  labels,
  onClose,
  request,
  returnFocusRef,
  solve,
  variant,
  viewportBottomInset,
}: TimerHistoryQuickMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState<MenuGeometry | null>(null);
  const [sheetMaxHeight, setSheetMaxHeight] = useState<number | null>(null);
  const actionStates = timerHistoryQuickActionStates({
    menuOpen: true,
    currentPenalty: timerSolvePenalty(solve),
    mbld: solve.mbld,
    event: solve.event,
    canChangePenalty: !!actions.onChangePenalty,
    canComment: !!actions.onComment,
    canDelete: !!actions.onDelete,
  }).filter(action => action.visible && actionHasEffect(action, actions));
  const groups = actionStates.reduce<TimerHistoryQuickActionState[][]>((result, action) => {
    const groupKey = action.effect === 'set-penalty'
      ? 'penalty'
      : action.danger ? 'danger' : 'content';
    const previous = result[result.length - 1];
    const previousAction = previous?.[0];
    const previousKey = previousAction
      ? (previousAction.effect === 'set-penalty'
          ? 'penalty'
          : previousAction.danger ? 'danger' : 'content')
      : null;
    if (!previous || previousKey !== groupKey) result.push([action]);
    else previous.push(action);
    return result;
  }, []);

  usePopoverDismiss(true, onClose, panelRef, returnFocusRef);

  useEffect(() => {
    const frame = requestAnimationFrame(() => menuItems(panelRef.current)[0]?.focus());
    return () => cancelAnimationFrame(frame);
  }, [request.x, request.y, solve.id, variant]);

  // A contextual menu anchored to stale coordinates is misleading after any
  // scroll/resize. Close instead of guessing a new row position.
  useEffect(() => {
    const close = () => onClose();
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    window.visualViewport?.addEventListener('resize', close);
    window.visualViewport?.addEventListener('scroll', close);
    return () => {
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
      window.visualViewport?.removeEventListener('resize', close);
      window.visualViewport?.removeEventListener('scroll', close);
    };
  }, [onClose]);

  useLayoutEffect(() => {
    const viewport = getUsableViewport(request);
    const viewportLeft = viewport?.offsetLeft ?? 0;
    const viewportTop = viewport?.offsetTop ?? 0;
    const viewportWidth = viewport?.width ?? document.documentElement.clientWidth;
    const viewportHeight = viewport?.height ?? document.documentElement.clientHeight;
    const safeLeft = viewportLeft + VIEWPORT_MARGIN;
    const safeRight = viewportLeft + viewportWidth - VIEWPORT_MARGIN;
    const safeTop = viewportTop + VIEWPORT_MARGIN;
    const safeBottom = Math.max(
      safeTop,
      viewportTop + viewportHeight - VIEWPORT_MARGIN - Math.max(0, viewportBottomInset),
    );

    if (variant === 'sheet') {
      setGeometry(null);
      setSheetMaxHeight(Math.max(0, safeBottom - safeTop));
      return;
    }

    setSheetMaxHeight(null);
    const panel = panelRef.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const safeWidth = Math.max(0, safeRight - safeLeft);
    const naturalWidth = Math.max(MIN_POPUP_WIDTH, panel.scrollWidth || rect.width);
    const width = Math.min(naturalWidth, safeWidth);
    const naturalHeight = panel.scrollHeight || rect.height;
    const maxHeight = Math.min(Math.max(0, naturalHeight), Math.max(0, safeBottom - safeTop));
    const left = Math.min(
      Math.max(request.x, safeLeft),
      Math.max(safeLeft, safeRight - width),
    );
    const top = Math.min(
      Math.max(request.y, safeTop),
      Math.max(safeTop, safeBottom - maxHeight),
    );
    setGeometry({ left, maxHeight, top, width });
  }, [request.x, request.y, variant, viewportBottomInset]);

  const restoreRowFocus = useCallback(() => {
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (!active || active === document.body || panelRef.current?.contains(active)) {
        returnFocusRef.current?.focus();
      }
    });
  }, [returnFocusRef]);

  const runAction = (action: TimerHistoryQuickActionState) => {
    // Close before invoking a host mutation: delete can synchronously unmount
    // this row, and comment can synchronously mount/focus the detail surface.
    onClose();
    switch (action.effect) {
      case 'set-penalty':
        if (action.penalty) actions.onChangePenalty?.(solve, action.penalty);
        restoreRowFocus();
        return;
      case 'open-solve-comment':
        actions.onComment?.(solve, index);
        return;
      case 'copy-scramble':
        try {
          void actions.onCopyScramble?.(solve);
        } finally {
          restoreRowFocus();
        }
        return;
      case 'delete-solve':
        // Quick delete intentionally has no confirmation step. The host owns
        // persistence/undo; this menu invokes the bound effect exactly once.
        actions.onDelete?.(solve);
        return;
      default:
        return;
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = menuItems(panelRef.current);
    if (items.length === 0) return;
    event.preventDefault();
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Home') items[0]?.focus();
    else if (event.key === 'End') items[items.length - 1]?.focus();
    else if (event.key === 'ArrowDown') items[(current + 1 + items.length) % items.length]?.focus();
    else items[(current - 1 + items.length) % items.length]?.focus();
  };

  const copyResultItem = actions.onCopyResult && labels.copyResult && (
    <button className="timer-history-quick-item" role="menuitem" type="button" onClick={() => {
      onClose();
      void actions.onCopyResult?.(solve);
      restoreRowFocus();
    }}>
      <span className="timer-history-quick-icon"><Clipboard aria-hidden="true" size={14} /></span>
      <span className="timer-history-quick-label">{labels.copyResult}</span>
    </button>
  );
  const items = groups.map((group, groupIndex) => (
    <Fragment key={group[0]!.id}>
      {groupIndex > 0 && <div className="timer-history-quick-separator" role="separator" />}
      {group.map(action => (
        <button
          aria-pressed={action.penalty === undefined ? undefined : action.active}
          className={[
            'timer-history-quick-item',
            action.active ? 'active' : '',
            action.danger ? 'danger' : '',
          ].filter(Boolean).join(' ')}
          data-history-action-id={action.id}
          disabled={action.disabled}
          key={action.id}
          onClick={() => runAction(action)}
          role="menuitem"
          title={labels.actionTitles?.[action.id]}
          type="button"
        >
          <span className="timer-history-quick-icon">{actionIcon(action)}</span>
          <span className="timer-history-quick-label">{labels.actions[action.id]}</span>
        </button>
      ))}
    </Fragment>
  ));

  if (typeof document === 'undefined') return null;
  if (variant === 'sheet') {
    return createPortal(
      <div
        className="timer-history-quick-backdrop"
        data-no-timer
        style={{ paddingBottom: `max(${Math.max(0, viewportBottomInset)}px, var(--host-safe-bottom, 0px))` }}
      >
        <div
          aria-label={labels.menu}
          className="timer-history-quick-panel timer-history-quick-sheet"
          onKeyDown={onKeyDown}
          ref={panelRef}
          role="menu"
          style={{ maxHeight: sheetMaxHeight ?? undefined }}
        >
          <div className="timer-history-quick-heading">
            <span className="timer-solve-number">#{index + 1}</span> {formatSolveResult(solve)}
          </div>
          {items}
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div
      aria-label={labels.menu}
      className="timer-history-quick-panel timer-history-quick-popup"
      data-no-timer
      onKeyDown={onKeyDown}
      ref={panelRef}
      role="menu"
      style={geometry ? {
        left: geometry.left,
        maxHeight: geometry.maxHeight,
        top: geometry.top,
        visibility: 'visible',
        width: geometry.width,
      } : undefined}
    >
      {copyResultItem}
      {items}
    </div>,
    document.body,
  );
}

/**
 * Shared, keyboard-operable solve row. Hosts inject only their tag/stat slots
 * and real data effects; result formatting and quick-action interaction stay
 * identical across Web, Android, and iOS.
 */
export function TimerHistoryRow({
  accessibleTimestamp,
  className,
  index,
  onActivate,
  quickMenu,
  resultExtras,
  selected = false,
  selectionMode = 'none',
  solve,
  style,
  trailing,
}: TimerHistoryRowProps) {
  const rowRef = useRef<HTMLButtonElement>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number; offset: number; dragging: boolean } | null>(null);
  const [reveal, setReveal] = useState(0);
  const [dragging, setDragging] = useState(false);
  const deleteOpen = !dragging && reveal === DELETE_WIDTH;
  const [menuRequest, setMenuRequest] = useState<QuickMenuRequest | null>(null);
  const [quickMenuOpen, changeQuickMenuOpen] = useTimerOverlayControl({
    id: TIMER_OVERLAY_IDS.historyQuickMenu,
    onOpenChange: quickMenu?.onOpenChange,
    open: quickMenu?.open,
  });
  const quickEnabled = selectionMode === 'none' && hasAnyQuickEffect(quickMenu);

  const canSwipe = quickEnabled && !!quickMenu?.onDelete;
  const dismissSwipe = useCallback(() => {
    touchStartRef.current = null;
    setDragging(false);
    setReveal(0);
  }, []);
  const swipeRef = useHorizontalSwipe({
    wheelOnly: true,
    threshold: DELETE_WIDTH / 2,
    accepts: () => canSwipe && !quickMenuOpen && !touchStartRef.current,
    onSwipe: direction => setReveal(direction === 'left' ? DELETE_WIDTH : 0),
  });
  useEffect(() => { dismissSwipe(); }, [canSwipe, solve.id, dismissSwipe]);
  useEffect(() => {
    if (!deleteOpen) return;
    const outside = (event: Event) => {
      if (!rowRef.current?.parentElement?.contains(event.target as Node)) dismissSwipe();
    };
    const otherRow = (event: WheelEvent) => {
      if (event.target instanceof Element && event.target.closest('.timer-history-swipe')) outside(event);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismissSwipe();
    };
    document.addEventListener('wheel', otherRow, { capture: true, passive: true });
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('scroll', dismissSwipe, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('wheel', otherRow, true);
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('scroll', dismissSwipe, true);
      document.removeEventListener('keydown', escape);
    };
  }, [deleteOpen, dismissSwipe]);

  const closeMenu = useCallback(() => {
    setMenuRequest(null);
    changeQuickMenuOpen(false, 'outside');
  }, [changeQuickMenuOpen]);
  const cancelLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => cancelLongPress, [cancelLongPress]);
  useEffect(() => {
    closeMenu();
    cancelLongPress();
  }, [cancelLongPress, closeMenu, selectionMode, solve.id]);

  const openMenu = useCallback((x: number, y: number, reason: TimerOverlayOpenReason = 'trigger') => {
    if (!quickEnabled) return;
    dismissSwipe();
    setMenuRequest({ x, y });
    changeQuickMenuOpen(true, reason);
  }, [changeQuickMenuOpen, quickEnabled, dismissSwipe]);

  useEffect(() => {
    if (quickMenuOpen) return;
    setMenuRequest(null);
    cancelLongPress();
  }, [cancelLongPress, quickMenuOpen]);

  const onTouchStart = (event: ReactTouchEvent<HTMLButtonElement>) => {
    if (!quickEnabled) return;
    const touch = event.touches[0];
    cancelLongPress();
    if (!touch || event.touches.length !== 1) return dismissSwipe();
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, offset: reveal, dragging: false };
    longPressFiredRef.current = false;
    if (deleteOpen) return;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      longPressFiredRef.current = true;
      openMenu(touch.clientX, touch.clientY);
    }, LONG_PRESS_MS);
  };

  const onTouchMove = (event: ReactTouchEvent<HTMLButtonElement>) => {
    const start = touchStartRef.current;
    const touch = event.touches[0];
    if (!start || !touch || longPressFiredRef.current) return;
    const dx = start.x - touch.clientX;
    const dy = start.y - touch.clientY;
    if (!start.dragging) {
      if (Math.hypot(dx, dy) <= LONG_PRESS_SLOP_PX) return;
      cancelLongPress();
      if (!canSwipe || Math.abs(dx) < Math.abs(dy) * 1.3 || (!start.offset && dx < 0)) {
        dismissSwipe();
        return;
      }
      start.dragging = true;
      setDragging(true);
    }
    event.stopPropagation();
    setReveal(Math.max(0, Math.min(DELETE_WIDTH, start.offset + dx)));
  };

  const onTouchEnd = (event: ReactTouchEvent<HTMLButtonElement>) => {
    cancelLongPress();
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start?.dragging) return;
    event.stopPropagation();
    const end = event.changedTouches[0];
    const offset = end ? start.offset + start.x - end.clientX : reveal;
    setDragging(false);
    setReveal(offset >= DELETE_WIDTH / 2 ? DELETE_WIDTH : 0);
    longPressFiredRef.current = true;
  };

  const activate = () => {
    if (deleteOpen) {
      longPressFiredRef.current = false;
      dismissSwipe();
      return;
    }
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    if (menuRequest) {
      closeMenu();
      return;
    }
    onActivate(solve, index);
  };

  const row = (
      <button
        data-solve-id={solve.id}
        aria-expanded={quickEnabled ? quickMenuOpen && menuRequest !== null : undefined}
        aria-haspopup={quickEnabled ? 'menu' : undefined}
        aria-pressed={selectionMode === 'none' ? undefined : selected}
        className={[
          'history-row',
          'timer-history-row',
          trailing ? 'timer-history-row--with-trailing' : '',
          selectionMode !== 'none' ? `timer-history-row--${selectionMode}` : '',
          selected ? 'is-selected' : '',
          className ?? '',
        ].filter(Boolean).join(' ')}
        onCopy={event => {
          if (!quickMenu?.onCopyResult || !window.getSelection()?.isCollapsed) return;
          event.clipboardData.setData('text/plain', formatSolveResult(solve));
          event.preventDefault();
        }}
        onClick={activate}
        onPointerDown={event => {
          if (event.pointerType === 'mouse') longPressFiredRef.current = false;
        }}
        onContextMenu={(event) => {
          if (!quickEnabled) return;
          event.preventDefault();
          event.currentTarget.focus();
          openMenu(event.clientX, event.clientY);
        }}
        onKeyDown={(event) => {
          if (quickMenu?.onCopyResult && event.key.toLowerCase() === 'c' && (event.metaKey || event.ctrlKey)
            && !event.altKey && !event.shiftKey && window.getSelection()?.isCollapsed) {
            event.preventDefault();
            void quickMenu.onCopyResult(solve);
            return;
          }
          if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
          if (!quickEnabled) return;
          event.preventDefault();
          const rect = rowRef.current?.getBoundingClientRect();
          openMenu(rect?.left ?? VIEWPORT_MARGIN, rect?.bottom ?? VIEWPORT_MARGIN, 'keyboard');
        }}
        onTouchCancel={() => { cancelLongPress(); dismissSwipe(); }}
        onTouchEnd={onTouchEnd}
        onTouchMove={onTouchMove}
        onTouchStart={onTouchStart}
        ref={rowRef}
        style={style}
        type="button"
      >
        {selectionMode !== 'none' && (
          <span aria-hidden="true" className="timer-history-selection-indicator" />
        )}
        <span aria-label={`# ${index + 1},`} className="idx timer-solve-number">{index + 1}</span>
        <span className="time">
          {formatSolveResult(solve)}
          {timerSolvePenalty(solve) === '+2' && <span className="penalty-flag">(+2)</span>}
          {solve.comment && (
            <span className="comment-flag" title={solve.comment} role="img" aria-label={solve.comment}>
              <MessageSquare aria-hidden="true" size={14} />
            </span>
          )}
          {resultExtras && <span className="sr-only">, </span>}
          {resultExtras}
        </span>
        {trailing}
        {accessibleTimestamp && <span className="sr-only">, {accessibleTimestamp}</span>}
      </button>
  );
  return (
    <>
      {canSwipe ? (
        <div className="timer-history-swipe" ref={swipeRef}>
          <div className="timer-history-swipe-track" style={{
            transform: reveal ? `translateX(-${reveal}px)` : undefined,
            transition: dragging ? 'none' : undefined,
          }}>
            {row}
            {(reveal > 0 || dragging) && <button className="timer-history-swipe-delete" type="button" disabled={!deleteOpen}
              aria-label={quickMenu.labels.actions[DELETE_ACTION.id]}
              aria-hidden={!deleteOpen} style={{ width: DELETE_WIDTH }}
              onClick={() => {
                dismissSwipe();
                quickMenu.onDelete?.(solve);
              }}>
              <Trash2 aria-hidden="true" size={20} />
            </button>}
          </div>
        </div>
      ) : row}
      {menuRequest && quickMenuOpen && quickMenu && (
        <TimerHistoryQuickMenu
          actions={quickMenu}
          index={index}
          labels={quickMenu.labels}
          onClose={closeMenu}
          request={menuRequest}
          returnFocusRef={rowRef}
          solve={solve}
          variant={quickMenu.variant}
          viewportBottomInset={quickMenu.viewportBottomInset ?? 0}
        />
      )}
    </>
  );
}

export interface TimerHistoryCommentEditorProps {
  ariaLabel: string;
  className?: string;
  disabled?: boolean;
  maxLength?: number;
  onBlurSave: (comment: string) => void;
  onEditingChange?: (editing: boolean) => void;
  placeholder?: string;
  rows?: number;
  value?: string;
}

/** Canonical detail comment editor: exact text, save once on blur, no Save button. */
export const TimerHistoryCommentEditor = forwardRef<
  HTMLTextAreaElement,
  TimerHistoryCommentEditorProps
>(function TimerHistoryCommentEditor({
  ariaLabel,
  className,
  disabled = false,
  maxLength,
  onBlurSave,
  onEditingChange,
  placeholder,
  rows = 3,
  value,
}, ref) {
  const normalizedValue = value ?? '';
  const [draft, setDraft] = useState(normalizedValue);
  const editingRef = useRef(false);
  const committedRef = useRef(normalizedValue);

  useEffect(() => {
    if (editingRef.current) return;
    setDraft(normalizedValue);
    committedRef.current = normalizedValue;
  }, [normalizedValue]);

  return (
    <textarea
      autoComplete="off"
      aria-label={ariaLabel}
      className={['timer-history-comment-textarea', className ?? ''].filter(Boolean).join(' ')}
      data-history-action-id="solve.detail.comment"
      disabled={disabled}
      maxLength={maxLength}
      onBlur={() => {
        editingRef.current = false;
        onEditingChange?.(false);
        if (draft === committedRef.current) return;
        committedRef.current = draft;
        onBlurSave(draft);
      }}
      onChange={event => setDraft(event.target.value)}
      onFocus={() => {
        editingRef.current = true;
        onEditingChange?.(true);
      }}
      placeholder={placeholder}
      ref={ref}
      rows={rows}
      value={draft}
    />
  );
});

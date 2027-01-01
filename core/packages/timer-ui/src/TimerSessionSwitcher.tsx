'use client';

import { PickerIcon } from './TimerPuzzlePicker';
import { TimerRoomDialog } from './TimerRoomDialog';
import { getUsableViewport } from './host-viewport';
import {
  TIMER_SESSION_UI_COPY,
  TIMER_SESSION_COLUMNS,
  TIMER_SESSION_ORDER,
  TIMER_SCRAMBLE_SOURCE_COPY,
  selectedTimerPracticeContent,
  timerPracticeContents,
  orderTimerSessions,
  timerEventPickerItem,
  timerEventPickerName,
  timerSessionOverview,
  type TimerDatabase,
  timerSessionClearConfirmation,
  timerSessionDeleteConfirmation,
  type EventId,
  type TimerSessionMeta,
} from '@cuberoot/shared/timer';
import { Check, ChevronDown, Eraser, Pencil, Plus, Search, Settings, Trash2 } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';

import { ClearButton } from './ClearButton';
import { useTimerConfirm } from './TimerConfirmDialog';
import { modalFocusableElements } from './modal-focus';
import { usePopoverDismiss } from './usePopoverDismiss';
import {
  TIMER_OVERLAY_IDS,
  type TimerOverlayControlProps,
  useTimerOverlayControl,
} from './timer-overlay-control';

type Awaitable<T> = T | PromiseLike<T>;

export type TimerSessionOperation = 'activate' | 'clear' | 'create' | 'delete' | 'rename';

export interface TimerSessionSwitcherHost {
  activate(sessionId: string): Awaitable<void>;
  /** Create and activate one session as a single logical host operation. */
  create(name: string, event: EventId): Awaitable<void>;
  rename(sessionId: string, name: string): Awaitable<void>;
  clear(sessionId: string): Awaitable<void>;
  delete(sessionId: string): Awaitable<void>;
}

export interface TimerSessionSwitcherLabels {
  session: string;
  sessions: string;
  manageSessions: string;
  bulkDelete: string;
  switchSession: string;
  newSession: string;
  newSessionDefault: string;
  sessionName: string;
  newSessionName: string;
  clear: string;
  confirm: string;
  confirmRename: string;
  rename: string;
  renameSession: string;
  clearSolves: string;
  clearSessionSolves: string;
  keepOneSession: string;
  deleteSession: string;
  create: string;
  createSession: string;
  operationFailed: string;
  clearConfirmation(name: string): string;
  deleteConfirmation(name: string): string;
}

export function timerSessionSwitcherLabels(
  language: 'en' | 'zh',
): TimerSessionSwitcherLabels {
  const text = (copy: { en: string; zh: string }) => copy[language];
  return {
    session: text(TIMER_SESSION_UI_COPY.session),
    sessions: text(TIMER_SESSION_UI_COPY.sessions),
    manageSessions: text(TIMER_SESSION_UI_COPY.manageSessions),
    bulkDelete: text(TIMER_SESSION_UI_COPY.bulkDelete),
    switchSession: text(TIMER_SESSION_UI_COPY.switchSession),
    newSession: text(TIMER_SESSION_UI_COPY.newSession),
    newSessionDefault: text(TIMER_SESSION_UI_COPY.newSessionDefault),
    sessionName: text(TIMER_SESSION_UI_COPY.sessionName),
    newSessionName: text(TIMER_SESSION_UI_COPY.newSessionName),
    clear: text(TIMER_SESSION_UI_COPY.clear),
    confirm: text(TIMER_SESSION_UI_COPY.confirm),
    confirmRename: text(TIMER_SESSION_UI_COPY.confirmRename),
    rename: text(TIMER_SESSION_UI_COPY.rename),
    renameSession: text(TIMER_SESSION_UI_COPY.renameSession),
    clearSolves: text(TIMER_SESSION_UI_COPY.clearSolves),
    clearSessionSolves: text(TIMER_SESSION_UI_COPY.clearSessionSolves),
    keepOneSession: text(TIMER_SESSION_UI_COPY.keepOneSession),
    deleteSession: text(TIMER_SESSION_UI_COPY.deleteSession),
    create: text(TIMER_SESSION_UI_COPY.create),
    createSession: text(TIMER_SESSION_UI_COPY.createSession),
    operationFailed: text(TIMER_SESSION_UI_COPY.operationFailed),
    clearConfirmation: (name) => text(timerSessionClearConfirmation(name)),
    deleteConfirmation: (name) => text(timerSessionDeleteConfirmation(name)),
  };
}

export interface TimerSessionSwitcherProps extends TimerOverlayControlProps {
  language?: 'en' | 'zh';
  sessionData?: TimerDatabase['dataBySession'];
  precision?: 0 | 1 | 2 | 3;
  inlineActions?: boolean;
  onSelectSolves?: () => void;
  hideActions?: boolean;
  trailing?: ReactNode;
  activeSessionId: string;
  className?: string;
  event: EventId;
  host: TimerSessionSwitcherHost;
  labels: TimerSessionSwitcherLabels;
  sessions: readonly TimerSessionMeta[];
  /** Fixed content below the popover (for example a native bottom nav). */
  viewportBottomInset?: number;
  confirm?: (message: string) => Awaitable<boolean>;
  onOperationError?: (error: unknown, operation: TimerSessionOperation) => void;
}

interface PanelGeometry {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
}

const VIEWPORT_MARGIN = 8;
const PANEL_GAP = 6;
const MIN_PANEL_HEIGHT = 96;

/**
 * Named-session control shared by Web, Android, and iOS. The host owns only
 * persistence; this component owns the exact dropdown, draft, focus, and
 * async-success interaction contract.
 */
export function TimerSessionSwitcher({
  language = 'en', sessionData, precision,
  inlineActions = false, hideActions = false, trailing, onSelectSolves,
  activeSessionId,
  className,
  confirm,
  event,
  host,
  labels,
  onOpenChange,
  onOperationError,
  sessions,
  open: controlledOpen,
  viewportBottomInset = 0,
}: TimerSessionSwitcherProps) {
  const confirmDialog = useTimerConfirm();
  const confirmAction = useCallback((message: string, confirmLabel: string) => (
    confirm ? confirm(message) : confirmDialog({ message, destructive: true, confirmLabel })
  ), [confirm, confirmDialog]);
  const [open, changeOpen] = useTimerOverlayControl({
    id: TIMER_OVERLAY_IDS.sessionSwitcher,
    onOpenChange,
    open: controlledOpen,
  });
  const [creating, setCreating] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState<TimerSessionOperation | null>(null);
  const [operationError, setOperationError] = useState(false);
  const [geometry, setGeometry] = useState<PanelGeometry | null>(null);
  const busyRef = useRef<TimerSessionOperation | null>(null);
  const [managing, setManaging] = useState(false);
  const [order, setOrder] = useState(0);
  const overview = useMemo(() => open && managing
    ? timerSessionOverview(sessions, sessionData ?? {}, event, precision)
    : null, [open, managing, sessions, sessionData, event, precision]);
  const rows = useMemo(() => overview ? orderTimerSessions(overview, order, language) : null,
    [overview, order, language]);
  const columns = TIMER_SESSION_COLUMNS;
  const pickerRef = useRef<HTMLButtonElement>(null);
  const settingsRef = useRef<HTMLButtonElement>(null);
  const triggerRef = managing ? settingsRef : pickerRef;
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const successFocusRef = useRef<string | 'active' | null>(null);
  const previousOpenRef = useRef(open);
  const popupId = useId();
  const active = sessions.find((session) => session.id === activeSessionId);

  const closeAll = useCallback((restoreFocus = false, afterSuccessfulOperation = false) => {
    if (busyRef.current && !afterSuccessfulOperation) return;
    changeOpen(false, afterSuccessfulOperation ? 'operation' : 'trigger');
    setCreating(false);
    setRenamingId(null);
    setDraft('');
    setOperationError(false);
    if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus());
  }, [changeOpen, triggerRef]);

  usePopoverDismiss(open && !managing && !busy, (reason) => {
    if (busyRef.current) return;
    setCreating(false);
    setRenamingId(null);
    setDraft('');
    setOperationError(false);
    changeOpen(false, reason);
  }, panelRef, triggerRef);

  useEffect(() => {
    const wasOpen = previousOpenRef.current;
    previousOpenRef.current = open;
    if (controlledOpen !== undefined && wasOpen && !open) {
      setCreating(false);
      setRenamingId(null);
      setDraft('');
      setOperationError(false);
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!active || active === document.body || panelRef.current?.contains(active)) {
          triggerRef.current?.focus();
        }
      });
    }
  }, [controlledOpen, open, triggerRef]);

  useLayoutEffect(() => {
    if (!open) return;
    if (busy) {
      panelRef.current?.focus();
      return;
    }
    const frame = requestAnimationFrame(() => {
      if (creating || renamingId) {
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }
      const successFocus = successFocusRef.current;
      successFocusRef.current = null;
      const target = successFocus && successFocus !== 'active'
        ? Array.from(
            panelRef.current?.querySelectorAll<HTMLButtonElement>('[data-session-id]') ?? [],
          ).find((button) => button.dataset.sessionId === successFocus)
        : panelRef.current
            ?.querySelector<HTMLButtonElement>('[data-session-active="true"]');
      target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [busy, creating, open, renamingId]);

  useLayoutEffect(() => {
    if (!open || managing) {
      setGeometry(null);
      return;
    }
    const update = () => {
      const trigger = triggerRef.current;
      const panel = panelRef.current;
      if (!trigger || !panel) return;

      const viewport = getUsableViewport(trigger.getBoundingClientRect());
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportWidth = viewport?.width ?? document.documentElement.clientWidth;
      const viewportHeight = viewport?.height ?? document.documentElement.clientHeight;
      const safeLeft = viewportLeft + VIEWPORT_MARGIN;
      const safeRight = viewportLeft + viewportWidth - VIEWPORT_MARGIN;
      const safeTop = viewportTop + VIEWPORT_MARGIN;
      const safeBottom = Math.max(
        safeTop + MIN_PANEL_HEIGHT,
        viewportTop + viewportHeight - VIEWPORT_MARGIN - Math.max(0, viewportBottomInset),
      );
      const triggerRect = trigger.getBoundingClientRect();
      const width = Math.max(0, Math.min(Math.max(triggerRect.width, inlineActions ? 180 : 0), safeRight - safeLeft));
      const left = Math.min(Math.max(triggerRect.left, safeLeft), safeRight - width);
      const belowTop = triggerRect.bottom + PANEL_GAP;
      const belowSpace = safeBottom - belowTop;
      const aboveSpace = triggerRect.top - PANEL_GAP - safeTop;
      // scrollHeight excludes borders, while the panel uses border-box sizing.
      const desiredHeight = Math.max(MIN_PANEL_HEIGHT, panel.scrollHeight + panel.offsetHeight - panel.clientHeight);
      const placeBelow = belowSpace >= Math.min(desiredHeight, MIN_PANEL_HEIGHT)
        || belowSpace >= aboveSpace;
      const maxHeight = Math.max(
        MIN_PANEL_HEIGHT,
        Math.min(desiredHeight, placeBelow ? belowSpace : aboveSpace),
      );
      const top = placeBelow
        ? Math.max(safeTop, belowTop)
        : Math.max(safeTop, triggerRect.top - PANEL_GAP - maxHeight);
      setGeometry({ left, top, width, maxHeight });
    };

    update();
    const frame = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    window.visualViewport?.addEventListener('resize', update);
    window.visualViewport?.addEventListener('scroll', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('scroll', update);
    };
  }, [creating, open, operationError, renamingId, sessions, viewportBottomInset, inlineActions, managing, triggerRef]);

  const run = useCallback(async (
    operation: TimerSessionOperation,
    action: () => Awaitable<boolean | void>,
    onSuccess?: () => void,
  ) => {
    if (busyRef.current) return;
    busyRef.current = operation;
    setBusy(operation);
    setOperationError(false);
    try {
      const completed = await action();
      if (completed === false) return;
      onSuccess?.();
    } catch (error) {
      setOperationError(true);
      onOperationError?.(error, operation);
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  }, [onOperationError]);

  const handleActivate = (sessionId: string) => {
    if (sessionId === activeSessionId) {
      closeAll(true);
      return;
    }
    void run('activate', () => host.activate(sessionId), () => closeAll(true, true));
  };

  const startCreate = () => {
    if (busyRef.current) return;
    setRenamingId(null);
    setCreating(true);
    setDraft(labels.newSessionDefault);
  };

  const commitCreate = () => {
    const name = draft.trim();
    if (!name) {
      setCreating(false);
      setDraft('');
      return;
    }
    void run('create', () => host.create(name, event), () => closeAll(true, true));
  };

  const startRename = (session: TimerSessionMeta) => {
    if (busyRef.current) return;
    setCreating(false);
    setRenamingId(session.id);
    setDraft(session.name);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const name = draft.trim();
    if (!name) {
      setRenamingId(null);
      setDraft('');
      return;
    }
    const sessionId = renamingId;
    void run('rename', () => host.rename(sessionId, name), () => {
      successFocusRef.current = sessionId;
      setRenamingId(null);
      setDraft('');
    });
  };

  const handleClear = (session: TimerSessionMeta) => {
    void run('clear', async () => {
      if (!await confirmAction(labels.clearConfirmation(session.name), labels.clear)) return false;
      await host.clear(session.id);
    });
  };

  const handleDelete = (session: TimerSessionMeta) => {
    if (sessions.length <= 1) return;
    void run('delete', async () => {
      if (!await confirmAction(labels.deleteConfirmation(session.name), labels.deleteSession)) return false;
      await host.delete(session.id);
    }, () => { successFocusRef.current = 'active'; });
  };

  const handlePanelKeyDown = (keyboardEvent: ReactKeyboardEvent<HTMLDivElement>) => {
    if (keyboardEvent.key !== 'Tab' || !panelRef.current) return;
    const focusable = modalFocusableElements(panelRef.current);
    if (focusable.length === 0) {
      keyboardEvent.preventDefault();
      panelRef.current.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (keyboardEvent.shiftKey && document.activeElement === first) {
      keyboardEvent.preventDefault();
      last.focus();
    } else if (!keyboardEvent.shiftKey && document.activeElement === last) {
      keyboardEvent.preventDefault();
      first.focus();
    }
  };

  const inputKeyDown = (kind: 'create' | 'rename') => (keyboardEvent: ReactKeyboardEvent) => {
    if (keyboardEvent.key === 'Enter') {
      keyboardEvent.preventDefault();
      if (kind === 'create') commitCreate();
      else commitRename();
    }
    // Let Escape bubble to usePopoverDismiss: Web's established behavior is to
    // close the whole dropdown, clear the draft, and restore trigger focus.
  };

  const panelStyle: CSSProperties | undefined = geometry ? {
    left: geometry.left,
    top: geometry.top,
    width: geometry.width,
    maxHeight: geometry.maxHeight,
    visibility: 'visible',
  } : undefined;

  const content = open && (
    <>
      {managing && <div className="tsession-management">
        <label className="tsession-order">
          <span aria-hidden>{TIMER_SESSION_ORDER[order][language]}</span>
          <select aria-label={columns.order[language]} value={order} disabled={busy !== null}
            onChange={e => setOrder(Number(e.target.value))}>
            {TIMER_SESSION_ORDER.map((item, index) => <option key={index} value={index}>{item[language]}</option>)}
          </select>
          <ChevronDown aria-hidden size={14} />
        </label>
      </div>}
      {managing && <div className="tsession-headings" aria-hidden>
        <span>{labels.sessionName}</span>
        <span>{columns.attempts[language]}</span>
        <span>{columns.mean[language]}</span>
        <span>{columns.total[language]}</span>
        <span>{columns.latest[language]}</span>
      </div>}
      <div className="tsession-list timer-menu-selection">
        {(rows ?? sessions).map((session, index) => {
          const stats = rows?.[index];
          const project = stats && timerEventPickerItem(stats.event);
          const profile = session.scrambleSettings;
          const content = stats?.event === '222' && profile
            ? selectedTimerPracticeContent(timerPracticeContents(stats.event), stats.event, profile.scramble222Type, null)
            : undefined;
          const isActive = session.id === activeSessionId;
          const isRenaming = renamingId === session.id;
          return (
            <div className={`tsession-item${isActive ? ' tsession-item--active' : ''}`} key={session.id}>
              {isRenaming ? (
                <div className="tsession-edit">
                  <div className="tsession-input-wrap">
                    <input
                      autoComplete="off"
                      aria-label={labels.sessionName}
                      className="tsession-input"
                      disabled={busy !== null}
                      onChange={(changeEvent) => setDraft(changeEvent.target.value)}
                      onKeyDown={inputKeyDown('rename')}
                      ref={inputRef}
                      type="text"
                      value={draft}
                    />
                    {draft && (
                      <ClearButton
                        ariaLabel={labels.clear}
                        onClick={() => setDraft('')}
                        preserveFocus
                      />
                    )}
                  </div>
                  <button
                    aria-label={labels.confirmRename}
                    className="tsession-icon-btn tsession-icon-btn--confirm"
                    disabled={busy !== null}
                    onClick={commitRename}
                    title={labels.confirm}
                    type="button"
                  ><Check aria-hidden="true" size={14} /></button>
                </div>
              ) : (
                <>
                  <button
                    aria-pressed={isActive}
                    className="tsession-name-btn"
                    data-session-active={isActive ? 'true' : undefined}
                    data-session-id={session.id}
                    disabled={busy !== null}
                    onClick={() => handleActivate(session.id)}
                    title={session.name}
                    type="button"
                  >
                    <span className="tsession-name-text">
                      {session.name}
                      {stats && <span className="tsession-event">
                        {project?.iconClass && <PickerIcon icon={project.iconClass} />}
                        <span>{timerEventPickerName(stats.event, language)}</span>
                        {content && content.id !== 'solve' && <span>{content.title[language]}</span>}
                        {profile && <span>{TIMER_SCRAMBLE_SOURCE_COPY[profile.scrambleSource][language]}</span>}
                      </span>}
                    </span>
                  </button>
                  {stats && <div className="tsession-metrics">
                    <span><small>{columns.attempts[language]}</small><span>{stats.solved}/{stats.count}</span></span>
                    <span><small>{columns.mean[language]}</small><span>{stats.mean}</span></span>
                    <span className="tsession-activity"><small>{columns.total[language]}</small><span>{stats.total}</span></span>
                    <span className="tsession-activity"><small>{columns.latest[language]}</small><span>{stats.date}</span></span>
                  </div>}
                  {(!inlineActions || managing) && <div className="tsession-actions">
                    <button
                      aria-label={`${labels.renameSession}: ${session.name}`}
                      className="tsession-icon-btn"
                      disabled={busy !== null}
                      onClick={() => startRename(session)}
                      title={labels.rename}
                      type="button"
                    ><Pencil aria-hidden="true" size={13} /></button>
                    <button
                      aria-label={`${labels.clearSessionSolves}: ${session.name}`}
                      className="tsession-icon-btn tsession-icon-btn--danger"
                      disabled={busy !== null}
                      onClick={() => handleClear(session)}
                      title={labels.clearSolves}
                      type="button"
                    ><Eraser aria-hidden="true" size={13} /></button>
                    <button
                      aria-label={`${labels.deleteSession}: ${session.name}`}
                      className="tsession-icon-btn tsession-icon-btn--danger"
                      disabled={busy !== null || sessions.length <= 1}
                      onClick={() => handleDelete(session)}
                      title={sessions.length <= 1 ? labels.keepOneSession : labels.deleteSession}
                      type="button"
                    ><Trash2 aria-hidden="true" size={13} /></button>
                  </div>}
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="tsession-footer">
        {operationError && <p className="tsession-error" role="alert">{labels.operationFailed}</p>}
        {managing && !creating && onSelectSolves && <button className="tsession-bulk" type="button"
          disabled={busy !== null} onClick={() => { closeAll(true); onSelectSolves(); }}>{labels.bulkDelete}</button>}
        {creating ? (
          <div className="tsession-edit">
            <div className="tsession-input-wrap">
              <input
                autoComplete="off"
                aria-label={labels.newSessionName}
                className="tsession-input"
                disabled={busy !== null}
                onChange={(changeEvent) => setDraft(changeEvent.target.value)}
                onKeyDown={inputKeyDown('create')}
                ref={inputRef}
                type="text"
                value={draft}
              />
              {draft && (
                <ClearButton
                  ariaLabel={labels.clear}
                  onClick={() => setDraft('')}
                  preserveFocus
                />
              )}
            </div>
            <button
              aria-label={labels.createSession}
              className="tsession-icon-btn tsession-icon-btn--confirm"
              disabled={busy !== null}
              onClick={commitCreate}
              title={labels.create}
              type="button"
            ><Check aria-hidden="true" size={14} /></button>
          </div>
        ) : (
          <button
            className={managing ? 'tsession-create' : 'tsession-add-btn'}
            disabled={busy !== null}
            onClick={startCreate}
            type="button"
          >
            <Plus aria-hidden="true" size={14} />
            <span>{labels.newSession}</span>
          </button>
        )}
      </div>
    </>
  );

  const panel = !open || typeof document === 'undefined' ? null : managing ? (
    <TimerRoomDialog title={labels.manageSessions} language={language}
      className="tsession-dialog" overlayClassName="tsession-overlay"
      canClose={() => !busyRef.current} onClose={() => closeAll(true)}>
      <div className="tsession-manager" id={popupId} ref={panelRef}
        tabIndex={-1} aria-busy={busy !== null}>
        {content}
      </div>
    </TimerRoomDialog>
  ) : createPortal((
    <div
      aria-busy={busy !== null}
      aria-label={labels.sessions}
      data-site-surface="popover"
      aria-modal="true"
      className={`tsession-panel${inlineActions ? ' tsession-panel--compact' : ''}`}
      data-no-timer
      id={popupId}
      onKeyDown={handlePanelKeyDown}
      ref={panelRef}
      role="dialog"
      style={panelStyle}
      tabIndex={-1}
    >
      {content}
    </div>
  ), document.body);

  return (
    <div className={`tsession${inlineActions ? ' tsession--toolbar' : ''}${className ? ` ${className}` : ''}`} data-no-timer>
      <button
        aria-controls={open && !managing ? popupId : undefined}
        aria-expanded={open && !managing}
        aria-haspopup="dialog"
        aria-label={`${labels.switchSession}: ${active?.name ?? labels.session}`}
        className="tsession-trigger"
        disabled={busy !== null}
        onClick={() => {
          if (open && !managing) closeAll(false);
          else { setManaging(false); changeOpen(true, 'trigger'); }
        }}
        ref={pickerRef}
        title={labels.switchSession}
        type="button"
      >
        <span className="tsession-trigger-name">{active?.name ?? labels.session}</span>
        <ChevronDown aria-hidden="true" className="tsession-trigger-caret" size={14} />
      </button>
      {inlineActions && active && <div className={`tsession-actions${hideActions ? ' is-hidden' : ''}`} inert={hideActions}>
        <button type="button" ref={settingsRef} className="tsession-icon-btn" disabled={busy !== null}
          aria-controls={open && managing ? popupId : undefined} aria-expanded={open && managing}
          aria-haspopup="dialog" aria-label={labels.manageSessions} title={labels.manageSessions}
          onClick={() => {
            if (open && managing) closeAll(false);
            else { setOrder(0); setManaging(true); changeOpen(true, 'trigger'); }
          }}><Settings size={16} aria-hidden /></button>
      </div>}
      {trailing}
      {inlineActions && !open && operationError && <p className="tsession-error" role="alert">{labels.operationFailed}</p>}
      {panel}
    </div>
  );
}

/** Compact results toolbar shared by the website and installed clients. */
export function TimerResultsSessionBar({ language, query, onQueryChange, ...props }: TimerSessionSwitcherProps & {
  language: 'en' | 'zh'; query: string; onQueryChange(query: string): void;
}) {
  const [searchOpen, setSearchOpen] = useState(Boolean(query));
  const searchInput = useRef<HTMLInputElement>(null);
  const closeSearch = useCallback(() => {
    searchInput.current?.blur();
    setSearchOpen(false);
    onQueryChange('');
  }, [onQueryChange]);
  useEffect(() => {
    if (!searchOpen) return;
    const panel = searchInput.current?.closest<HTMLElement>('.timer-workspace-panel');
    if (!panel) return;
    // A completed tap on empty space dismisses search. Keep the filter while
    // scrolling, swiping a row, opening a solve or switching to statistics.
    const onBlankClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)
        || event.target.closest('button, input, select, textarea, a, label, [role="button"], [contenteditable]')) return;
      closeSearch();
    };
    panel.addEventListener('click', onBlankClick);
    return () => panel.removeEventListener('click', onBlankClick);
  }, [searchOpen, closeSearch]);
  // Show a retained filter after returning from statistics without summoning
  // the keyboard. Only opening the empty search field needs autofocus.
  useEffect(() => { if (searchOpen && !query) searchInput.current?.focus(); }, [searchOpen, query]);
  const label = { en: 'Search solves', zh: '搜索成绩' }[language];
  return <TimerSessionSwitcher {...props} language={language} inlineActions
    labels={{ ...props.labels, newSession: { en: 'New', zh: '新建' }[language] }}
    trailing={<div className={`tsession-search${searchOpen ? ' is-open' : ''}`}>
      <div className="tsession-search-field" inert={!searchOpen}>
        <input autoComplete="off" ref={searchInput} type="search" value={query} tabIndex={searchOpen ? 0 : -1}
          onChange={event => onQueryChange(event.target.value)}
          placeholder={{ en: 'Time, scramble, comment', zh: '时间、打乱、注释' }[language]} aria-label={label} />
      </div>
      <button type="button" className="tsession-icon-btn" aria-expanded={searchOpen} aria-label={label}
        onClick={() => searchOpen ? closeSearch() : setSearchOpen(true)}>
        <Search size={16} aria-hidden="true" />
      </button>
    </div>} />;
}

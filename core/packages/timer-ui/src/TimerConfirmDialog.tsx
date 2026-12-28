'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { modalFocusableElements } from './modal-focus';
import { useTimerHaptic, type TimerHapticTrigger } from './timer-haptics';
import { useDialogMotion } from './useDialogMotion';
import { useModalBackdrop } from './useModalDismiss';
import './timer-confirm-dialog.css';

export interface TimerConfirmOptions {
  message: string;
  /** A modal <dialog> makes portals outside it inert. */
  portalTarget?: HTMLDialogElement | null;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  alertOnly?: boolean;
}

export type TimerConfirmInput = string | TimerConfirmOptions;
export type TimerConfirmFn = (input: TimerConfirmInput) => Promise<boolean>;

interface PendingConfirm {
  id: number;
  options: TimerConfirmOptions;
  resolve: (accepted: boolean) => void;
}

const DEFAULT_COPY = {
  zh: { confirm: '确认', cancel: '取消', ok: '知道了' },
  en: { confirm: 'Confirm', cancel: 'Cancel', ok: 'OK' },
} as const;

const TimerConfirmOpenContext = createContext(false);

export function useTimerConfirmOpen(): boolean {
  return useContext(TimerConfirmOpenContext);
}

const TimerConfirmContext = createContext<TimerConfirmFn | null>(null);

function normalizeConfirmInput(input: TimerConfirmInput): TimerConfirmOptions {
  return typeof input === 'string' ? { message: input } : input;
}

export interface TimerConfirmDialogProps extends TimerConfirmOptions {
  language: 'en' | 'zh';
  onResolve(accepted: boolean): void;
}

export function TimerConfirmDialog({
  language,
  message,
  portalTarget,
  title,
  confirmLabel,
  cancelLabel,
  destructive = false,
  alertOnly = false,
  onResolve,
}: TimerConfirmDialogProps) {
  const resultRef = useRef(false);
  const settledRef = useRef(false);
  const commitClose = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    onResolve(resultRef.current);
  }, [onResolve]);

  const { motionRef, close } = useDialogMotion(commitClose);
  const requestResolve = useCallback((accepted: boolean) => {
    resultRef.current = accepted;
    close();
  }, [close]);

  const backdrop = useModalBackdrop(() => requestResolve(false));
  const dialogRef = useRef<HTMLDivElement>(null);
  const safeFocusRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const messageId = useId();
  const copy = DEFAULT_COPY[language];

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (safeFocusRef.current ?? dialogRef.current)?.focus({ preventScroll: true });
    const onFocus = (event: FocusEvent) => {
      if (dialogRef.current && event.target instanceof Node && !dialogRef.current.contains(event.target)) {
        (safeFocusRef.current ?? dialogRef.current).focus({ preventScroll: true });
      }
    };
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('focusin', onFocus);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  if (typeof document === 'undefined') return null;

  const confirmText = confirmLabel ?? (alertOnly ? copy.ok : copy.confirm);
  const cancelText = cancelLabel ?? copy.cancel;

  return createPortal(
    <div ref={motionRef} className="timer-confirm-overlay" data-no-timer {...backdrop}>
      <div
        ref={dialogRef}
        className="timer-confirm-dialog"
        data-site-surface="popover"
        data-af-glass-optics="frosted"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : messageId}
        aria-describedby={title ? messageId : undefined}
        tabIndex={-1}
        onKeyUp={event => event.stopPropagation()}
        onKeyDown={event => {
          event.stopPropagation();
          if (event.key === 'Escape') {
            event.preventDefault();
            requestResolve(false);
            return;
          }
          if (event.key !== 'Tab' || !dialogRef.current) return;
          const elements = modalFocusableElements(dialogRef.current);
          const first = elements[0];
          const last = elements[elements.length - 1];
          if (!first) {
            event.preventDefault();
            dialogRef.current.focus();
          } else if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        {title && <h2 id={titleId} className="timer-confirm-title">{title}</h2>}
        <p id={messageId} className="timer-confirm-message">{message}</p>
        <div className="timer-confirm-actions">
          {alertOnly ? (
            <button
              ref={safeFocusRef}
              type="button"
              className="timer-confirm-btn timer-confirm-btn--primary"
              data-confirm-accept
              onClick={() => requestResolve(true)}
            >
              {confirmText}
            </button>
          ) : destructive ? (
            <>
              <button
                type="button"
                className="timer-confirm-btn timer-confirm-btn--danger"
                data-confirm-accept
                onClick={() => requestResolve(true)}
              >
                {confirmText}
              </button>
              <button
                ref={safeFocusRef}
                type="button"
                className="timer-confirm-btn timer-confirm-btn--primary"
                data-confirm-cancel
                onClick={() => requestResolve(false)}
              >
                {cancelText}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="timer-confirm-btn timer-confirm-btn--secondary"
                data-confirm-cancel
                onClick={() => requestResolve(false)}
              >
                {cancelText}
              </button>
              <button
                ref={safeFocusRef}
                type="button"
                className="timer-confirm-btn timer-confirm-btn--primary"
                data-confirm-accept
                onClick={() => requestResolve(true)}
              >
                {confirmText}
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    portalTarget ?? document.body,
  );
}

export function useTimerConfirmController(language: 'en' | 'zh', onHaptic?: TimerHapticTrigger) {
  const [queue, setQueue] = useState<PendingConfirm[]>([]);
  const queueRef = useRef<PendingConfirm[]>([]);
  queueRef.current = queue;
  const nextId = useRef(1);
  const hapticRef = useRef(onHaptic);
  hapticRef.current = onHaptic;

  useEffect(() => () => {
    for (const item of queueRef.current) item.resolve(false);
    queueRef.current = [];
  }, []);

  const confirm = useCallback<TimerConfirmFn>((input) => {
    const options = normalizeConfirmInput(input);
    hapticRef.current?.(options.destructive ? 'warning' : 'impact');
    return new Promise<boolean>((resolve) => {
      const entry: PendingConfirm = { id: nextId.current++, options, resolve };
      setQueue(current => [...current, entry]);
    });
  }, []);

  const active = queue[0] ?? null;

  const handleResolve = useCallback((accepted: boolean) => {
    if (accepted) hapticRef.current?.('impact');
    setQueue(current => {
      const [head, ...rest] = current;
      if (head) head.resolve(accepted);
      return rest;
    });
  }, []);

  const dismiss = useCallback(() => {
    if (queueRef.current.length === 0) return false;
    handleResolve(false);
    return true;
  }, [handleResolve]);

  const dialog = active ? (
    <TimerConfirmDialog
      key={active.id}
      language={language}
      {...active.options}
      onResolve={handleResolve}
    />
  ) : null;

  return useMemo(() => ({ confirm, dialog, dismiss, open: active !== null }), [active, confirm, dialog, dismiss]);
}

export function TimerConfirmProvider({
  language,
  onHaptic,
  children,
}: {
  language: 'en' | 'zh';
  onHaptic?: TimerHapticTrigger;
  children: ReactNode;
}) {
  const inheritedHaptic = useTimerHaptic();
  const controller = useTimerConfirmController(language, onHaptic ?? inheritedHaptic);
  return (
    <TimerConfirmContext.Provider value={controller.confirm}>
      <TimerConfirmOpenContext.Provider value={controller.open}>{children}</TimerConfirmOpenContext.Provider>
      {controller.dialog}
    </TimerConfirmContext.Provider>
  );
}

export function useTimerConfirm(): TimerConfirmFn {
  const provided = useContext(TimerConfirmContext);
  return useCallback<TimerConfirmFn>((input) => {
    if (provided) return provided(input);
    const { message, alertOnly } = normalizeConfirmInput(input);
    if (typeof window === 'undefined') return Promise.resolve(false);
    if (alertOnly) {
      if (typeof window.alert === 'function') window.alert(message);
      return Promise.resolve(true);
    }
    return Promise.resolve(typeof window.confirm === 'function' ? window.confirm(message) : false);
  }, [provided]);
}

export { TimerConfirmContext };

'use client';

import { Tooltip } from '@cuberoot/timer-ui/tooltip';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Settings } from 'lucide-react';
import SettingsDialog, { type TrainerSettingsHost } from './SettingsDialog';
import BoolToggle from './BoolToggle';
import { usePopoverPosition } from '@cuberoot/timer-ui/popover-position';
import { usePopoverDismiss } from '@cuberoot/timer-ui/popover-dismiss';
import { tr, useLang } from './messages';
import { TimerSettingsHeaderActions, type TimerLayoutAction } from '../TimerSettingsHeaderActions';
import { practiceStorage, persistItem } from './services';
import { useTrainingHost } from './PracticeHost';
import './training-settings.css';

const STORAGE_KEY = 'training-auto-advance';
const AUTO_ADVANCE_DELAY_MS = 900;
let current: boolean | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    current = null;
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getSnapshot(): boolean {
  if (current === null) {
    try {
      current = practiceStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      current = false;
    }
  }
  return current;
}

export function useTrainingAutoAdvance() {
  const enabled = useSyncExternalStore(subscribe, getSnapshot, () => false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);
  const setEnabled = useCallback((next: boolean) => {
    cancel();
    current = next;
    persistItem(STORAGE_KEY, next ? '1' : '0');
    for (const listener of listeners) listener();
  }, [cancel]);
  const schedule = useCallback((advance: () => void) => {
    cancel();
    if (!enabled) return;
    timerRef.current = setTimeout(advance, AUTO_ADVANCE_DELAY_MS);
  }, [cancel, enabled]);
  useEffect(() => cancel, [cancel]);
  return useMemo(() => ({ enabled, setEnabled, schedule, cancel }), [cancel, enabled, schedule, setEnabled]);
}


export function SettingsPopover({
  label,
  className,
  triggerClassName,
  triggerRef: externalTriggerRef,
  panelClassName,
  align,
  triggerPrefix,
  triggerSuffix,
  headerAction,
  layoutAction,
  iconSize = 18,
  open: controlledOpen,
  onOpenChange,
  ignoreTimer = false,
  hosted = false,
  modal = false,
  dialogHost,
  pinTop = false,
  children,
}: {
  label: string;
  className?: string;
  triggerClassName?: string;
  triggerRef?: RefObject<HTMLButtonElement | null>;
  panelClassName?: string;
  align?: 'start' | 'end';
  triggerPrefix?: ReactNode;
  triggerSuffix?: ReactNode;
  headerAction?: ReactNode;
  layoutAction?: TimerLayoutAction;
  iconSize?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  ignoreTimer?: boolean;
  /** Explicit opt-in: specialized trainers keep their own settings placement. */
  hosted?: boolean;
  modal?: boolean;
  dialogHost?: TrainerSettingsHost | null;
  pinTop?: boolean;
  children?: ReactNode;
}) {
  const language = useLang();
  const trainingHost = useTrainingHost();
  const settingsHost = hosted ? trainingHost : null;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = useCallback((next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }, [controlledOpen, onOpenChange]);
  const rootRef = useRef<HTMLDivElement>(null);
  const internalTriggerRef = useRef<HTMLButtonElement>(null);
  const triggerRef = externalTriggerRef ?? internalTriggerRef;
  const panelRef = useRef<HTMLDivElement>(null);
  const panelStyle = usePopoverPosition({ open: open && !modal, panelRef, triggerRef, align, contentKey: label });
  usePopoverDismiss(open && !modal, () => setOpen(false), rootRef, triggerRef);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const hasHeader = !!layoutAction || !!headerAction;
  useLayoutEffect(() => {
    // A set change removes the focused control while the outer dialog stays open.
    const dialog = dialogHost?.body?.closest<HTMLElement>('[role="dialog"]');
    if (open && dialog && !dialog.contains(dialog.ownerDocument.activeElement)) {
      dialog.focus({ preventScroll: true });
    }
  }, [open, dialogHost?.body]);
  const headerActions = (dismiss: () => void) => (
    <TimerSettingsHeaderActions language={language} layoutAction={layoutAction} close={dismiss} closeImmediately={close}>
      {headerAction}
    </TimerSettingsHeaderActions>
  );

  const popover = (
    <div
      ref={rootRef}
      className={`settings-popover${className ? ` ${className}` : ''}`}
      data-no-timer={ignoreTimer || undefined}
    >
      {!settingsHost && triggerPrefix}
      <Tooltip content={label} disabled={open}>{tip => <button {...tip}
        ref={triggerRef}
        type="button"
        className={`settings-popover-trigger touch-target${triggerClassName ? ` ${triggerClassName}` : ''}`}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Settings size={iconSize} aria-hidden="true" />
      </button>}</Tooltip>
      {!settingsHost && triggerSuffix}
      {modal && open && (dialogHost ? <>
        {dialogHost.actions && createPortal(headerActions(dialogHost.dismiss), dialogHost.actions)}
        {dialogHost.body && createPortal(children, dialogHost.body)}
      </> : <SettingsDialog label={label} panelClassName={panelClassName} onClose={close}
        heading={hasHeader} pinTop={pinTop}
        renderCloseButton={hasHeader ? headerActions : undefined}>
        {children}
      </SettingsDialog>)}
      {open && !modal && (
        // Nested fixed menus portal into this unfiltered dialog boundary, so
        // outside dismissal and viewport coordinates both remain correct.
        <div role="dialog" aria-label={label} ref={panelRef} popover="manual"
          className="settings-popover-layer" style={panelStyle}>
          <div
            className={`settings-popover-panel${panelClassName ? ` ${panelClassName}` : ''}`}
            data-site-surface="popover"
            data-af-glass-optics="frosted"
          >
            {children}
          </div>
        </div>
      )}
    </div>
  );

  if (!settingsHost) return popover;
  const context = (triggerPrefix || triggerSuffix) && <div className="settings-popover-context" data-no-timer={ignoreTimer || undefined}>
    {triggerPrefix}
    {triggerSuffix}
  </div>;
  return <>
    {settingsHost.contextPortal ? createPortal(context, settingsHost.contextPortal) : context}
    {settingsHost.settingsPortal ? createPortal(popover, settingsHost.settingsPortal) : null}
  </>;
}

export default function TrainingSettings({ value, onChange, className, children }: {
  value: boolean;
  onChange: (next: boolean) => void;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <SettingsPopover label={tr({ zh: '训练设置', en: 'Training settings' })} className={className}>
      <BoolToggle
        value={value}
        onChange={onChange}
        label={tr({ zh: '答对后自动进入下一题', en: 'Auto-next after a correct answer' })}
      />
      {children}
    </SettingsPopover>
  );
}

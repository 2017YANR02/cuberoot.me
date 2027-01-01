'use client';

import { createContext, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { ClearButton } from './ClearButton';
import OverlayScrollbar from '../OverlayScrollbar';
import { Spinner } from '../Spinner';
import { useDialogMotion, useModalDismiss } from './useModalDismiss';
import { tr } from './messages';
import './training-settings.css';

// The session is keyed by its set, but the settings dialog owns the whole edit.
// Keep focus, scroll locking and the pinned top edge outside the keyed subtree.
export interface TrainerSettingsHost {
  open: boolean;
  setOpen(open: boolean): void;
  dismiss(): void;
  actions: HTMLDivElement | null;
  body: HTMLDivElement | null;
}
export const TrainerSettingsContext = createContext<TrainerSettingsHost | null>(null);

export function TrainerSettingsScope({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const dialog = useRef<{ close(): void }>(null);
  const host = useMemo(() => ({
    open, setOpen, actions, body, dismiss: () => dialog.current?.close(),
  }), [open, actions, body]);
  const close = useCallback(() => setOpen(false), []);
  return <TrainerSettingsContext.Provider value={host}>
    {children}
    {open && <SettingsDialog ref={dialog} label={tr({ zh: '训练设置', en: 'Trainer settings' })}
      heading pinTop={!!body} panelClassName="trainer-opts-panel" onClose={close}
      renderCloseButton={dismiss => <>
        <div className="trainer-settings-slot" ref={setActions} />
        <ClearButton variant="standalone" ariaLabel={tr({ zh: '关闭', en: 'Close' })} onClick={dismiss} />
      </>}>
      <div className="trainer-settings-slot" ref={setBody} />
      <Spinner className="trainer-settings-loading" size={26} label={tr({ zh: '加载中', en: 'Loading' })} />
    </SettingsDialog>}
  </TrainerSettingsContext.Provider>;
}

export default function SettingsDialog({ ref, label, heading = false, pinTop = false, panelClassName, glassOptics, surface = 'popover', drawer = false, mobileSheet = false, curtain = false, dismissDisabled = false, renderCloseButton, motionDuration, portalContainer, backdropStyle, onBeforeClose, onCloseStart, onClose: onClosed, children }: {
  ref?: Ref<{ close: () => void }>;
  label: string;
  heading?: ReactNode;
  pinTop?: boolean;
  panelClassName?: string;
  glassOptics?: 'frosted';
  surface?: 'popover' | 'dialog' | 'solid';
  drawer?: boolean;
  mobileSheet?: boolean;
  curtain?: boolean;
  dismissDisabled?: boolean;
  renderCloseButton?: (close: () => void, closing: boolean) => ReactNode;
  motionDuration?: number;
  portalContainer?: HTMLElement | null;
  backdropStyle?: CSSProperties;
  onBeforeClose?: () => boolean;
  onCloseStart?: () => void;
  onClose: () => void;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const { motionRef, close, isClosing } = useDialogMotion(onClosed, { drawer, sheet: mobileSheet, curtain, duration: motionDuration, onCloseStart });
  // Ask before starting the exit motion so a declined dismissal remains interactive.
  const guardedClose = useCallback(() => {
    if (!isClosing && onBeforeClose?.()) close();
  }, [close, isClosing, onBeforeClose]);
  const onClose = onBeforeClose ? guardedClose : close;
  useImperativeHandle(ref, () => ({ close: onClose }), [onClose]);
  const owner = portalContainer?.ownerDocument ?? document;
  const backdropProps = useModalDismiss(onClose, dismissDisabled, owner);
  const dialogRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!pinTop || !dialog) return;
    // Measure before the opening transform. Keep the initial top edge when rows change.
    dialog.style.setProperty('--dialog-initial-height', dialog.offsetHeight + 'px');
    // A docked keyboard can both shorten and pan the visible viewport. Keep
    // the pinned header reachable and scroll only the panel for lower fields.
    const viewport = dialog.ownerDocument.defaultView?.visualViewport;
    const fitViewport = () => {
      if (!viewport || viewport.scale !== 1) {
        dialog.style.removeProperty('--dialog-visible-top');
        dialog.style.removeProperty('--dialog-visible-height');
        return;
      }
      dialog.style.setProperty('--dialog-visible-top', Math.max(0, viewport.offsetTop) + 'px');
      dialog.style.setProperty('--dialog-visible-height', viewport.height + 'px');
      const panel = panelRef.current;
      const field = dialog.ownerDocument.activeElement;
      if (!panel || !field?.matches('input, textarea') || !panel.contains(field)) return;
      const bounds = panel.getBoundingClientRect();
      const rect = field.getBoundingClientRect();
      if (rect.bottom > bounds.bottom) panel.scrollTop += rect.bottom - bounds.bottom;
      else if (rect.top < bounds.top) panel.scrollTop -= bounds.top - rect.top;
    };
    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    viewport?.addEventListener('scroll', fitViewport);
    return () => {
      viewport?.removeEventListener('resize', fitViewport);
      viewport?.removeEventListener('scroll', fitViewport);
      dialog.style.removeProperty('--dialog-visible-top');
      dialog.style.removeProperty('--dialog-visible-height');
      dialog.style.removeProperty('--dialog-initial-height');
    };
  }, [pinTop]);
  useEffect(() => {
    const previousFocus = owner.activeElement;
    const Element = owner.defaultView?.HTMLElement ?? HTMLElement;
    dialogRef.current?.focus();
    return () => {
      if (previousFocus instanceof Element && previousFocus.isConnected) previousFocus.focus();
    };
  }, [owner]);
  return createPortal(
    <div ref={motionRef} className={`settings-dialog-backdrop${mobileSheet ? ' settings-dialog-backdrop-sheet' : ''}`} style={backdropStyle} {...backdropProps} data-no-timer>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}
        className="settings-dialog" data-pin-top={pinTop || undefined} onKeyDown={event => {
          if (event.key !== 'Tab') return;
          const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]')]
            .filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length > 0);
          const first = controls[0];
          const last = controls.at(-1);
          if (event.shiftKey && (owner.activeElement === first || owner.activeElement === event.currentTarget)) {
            event.preventDefault(); last?.focus();
          } else if (!event.shiftKey && owner.activeElement === last) {
            event.preventDefault(); first?.focus();
          }
        }}>
        <div ref={panelRef} className={`settings-popover-panel settings-dialog-panel overlay-scroll-target${panelClassName ? ` ${panelClassName}` : ''}`} data-site-surface={surface} data-af-glass-optics={surface === 'solid' ? undefined : glassOptics ?? 'frosted'}>
          {heading ? <header className="settings-dialog-heading">{heading === true ? <h2>{label}</h2> : heading}
            {renderCloseButton ? renderCloseButton(onClose, isClosing) : <ClearButton variant="standalone" ariaLabel={tr({ zh: '关闭', en: 'Close' })} disabled={dismissDisabled} onClick={onClose} />}
          </header> : <ClearButton variant="standalone" className="settings-dialog-close" ariaLabel={tr({ zh: '关闭', en: 'Close' })} disabled={dismissDisabled} onClick={onClose} />}
          {typeof children === 'function' ? children(onClose) : children}
        </div>
        <OverlayScrollbar targetRef={panelRef} />
      </div>
    </div>, portalContainer ?? document.body,
  );
}

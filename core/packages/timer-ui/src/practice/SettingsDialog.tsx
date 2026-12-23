'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { ClearButton } from './ClearButton';
import OverlayScrollbar from '../OverlayScrollbar';
import { useDialogMotion, useModalDismiss } from './useModalDismiss';
import { tr } from './messages';
import './training-settings.css';

export default function SettingsDialog({ ref, label, heading = false, panelClassName, glassOptics, surface = 'popover', drawer = false, mobileSheet = false, curtain = false, dismissDisabled = false, renderCloseButton, motionDuration, portalContainer, backdropStyle, onBeforeClose, onCloseStart, onClose: onClosed, children }: {
  ref?: Ref<{ close: () => void }>;
  label: string;
  heading?: ReactNode;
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
        className="settings-dialog" onKeyDown={event => {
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

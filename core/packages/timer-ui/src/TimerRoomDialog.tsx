import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { modalFocusableElements } from './modal-focus';
import { useDialogMotion } from './useDialogMotion';
import { useModalBackdrop } from './useModalDismiss';
import './timer-room.css';

export interface TimerRoomDialogProps {
  title: string;
  headerTitle?: ReactNode;
  className?: string;
  glassOptics?: 'frosted';
  surface?: 'panel' | 'solid';
  overlayClassName?: string;
  headerControls?: ReactNode;
  hideHeader?: boolean;
  /** Open above native popover menus that launched this dialog. */
  topLayer?: boolean;
  language: 'en' | 'zh';
  canClose?(): boolean;
  onClose(): void;
  children: ReactNode;
}

// Chrome 103-113 WebViews lack the Popover API; fall back to a plain fixed overlay there.
function popoverSupported() {
  return typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';
}
function supportsPopover(el: HTMLElement) {
  return typeof el.showPopover === 'function';
}

export function TimerRoomDialog({ title, headerTitle, className, glassOptics, surface = 'panel', overlayClassName, headerControls, hideHeader = false, topLayer = false, language, canClose, onClose: onClosed, children }: TimerRoomDialogProps) {
  const { motionRef, close: animateClose } = useDialogMotion(onClosed);
  const onClose = () => { if (canClose?.() !== false) animateClose(); };
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const backdrop = useModalBackdrop(() => closeRef.current());
  const titleId = useId();
  useEffect(() => {
    const overlay = motionRef.current;
    if (!topLayer || !overlay || !supportsPopover(overlay)) return;
    overlay.showPopover();
    return () => {
      try { if (typeof overlay.hidePopover === 'function' && overlay.matches(':popover-open')) overlay.hidePopover(); } catch { /* popover already closed */ }
    };
  }, [topLayer, motionRef]);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusFirst = () => (ref.current && (modalFocusableElements(ref.current)[0] ?? ref.current).focus());
    const onFocus = (event: FocusEvent) => {
      // A host can open a reconstruction dialog above a history dialog.
      if (event.target instanceof Element && event.target.closest('[aria-modal="true"]') && event.target.closest('[aria-modal="true"]') !== ref.current) return;
      if (ref.current && event.target instanceof Node && !ref.current.contains(event.target)) focusFirst();
    };
    focusFirst();
    document.addEventListener('focusin', onFocus);
    return () => {
      document.removeEventListener('focusin', onFocus);
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  if (typeof document === 'undefined') return null;
  const close = { en: 'Close', zh: '关闭' }[language];
  return createPortal(<div ref={motionRef} popover={topLayer && popoverSupported() ? 'manual' : undefined} className={['timer-room-overlay timer-no-selection', overlayClassName].filter(Boolean).join(' ')} data-no-timer {...backdrop}>
    <div className={`timer-room-dialog${className ? ` ${className}` : ''}`} data-site-surface={surface} data-af-glass-optics={surface === 'solid' ? undefined : glassOptics ?? 'frosted'} role="dialog" aria-modal="true"
      aria-labelledby={headerTitle == null ? titleId : undefined} aria-label={headerTitle == null ? undefined : title}
      ref={ref} tabIndex={-1} onKeyUp={(event) => event.stopPropagation()} onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
        if (event.key !== 'Tab' || !ref.current) return;
        const elements = modalFocusableElements(ref.current);
        const first = elements[0]; const last = elements[elements.length - 1];
        if (!first) { event.preventDefault(); ref.current.focus(); }
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}>
      <header className="timer-room-dialog-head" hidden={hideHeader} style={hideHeader ? { display: 'none' } : undefined}>
        {headerTitle ?? <h2 id={titleId}>{title}</h2>}
        {headerControls}
        <button type="button" hidden={hideHeader} aria-label={close} onClick={onClose}><X size={18} /></button>
      </header>
      {children}
    </div>
  </div>, document.body);
}

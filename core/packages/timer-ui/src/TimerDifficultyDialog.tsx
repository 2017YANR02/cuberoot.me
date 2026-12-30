import { TimerMenuSurface } from './TimerMenuSurface';
import { getUsableViewport } from './host-viewport';
import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from '@app-foundation/ui-controls/glisse';
import { usePopoverDismiss } from './usePopoverDismiss';
import { modalFocusableElements } from './modal-focus';
import './timer-difficulty-dialog.css';

interface DialogProps {
  anchorRef: RefObject<HTMLButtonElement | null>;
  language: 'en' | 'zh';
  onClose(): void;
  children: ReactNode;
}

export function difficultyActions(language: DialogProps['language'], disabled = false, canApply = true) {
  return [
    { id: 'clear' as const, label: { en: 'Any difficulty', zh: '不限难度' }[language], disabled, primary: false },
    { id: 'apply' as const, label: { en: 'Apply', zh: '应用' }[language], disabled: disabled || !canApply, primary: true },
  ];
}

export function DifficultyFooter({ actions, select }: {
  actions: ReturnType<typeof difficultyActions>;
  select(id: 'clear' | 'apply'): void;
}) {
  return <footer className="timer-difficulty-actions">{actions.map(action => action.primary
    ? <Button key={action.id} variant="filled" size="lg" tint="var(--accent)" data-primary
        disabled={action.disabled} onClick={() => select(action.id)}>{action.label}</Button>
    : <button key={action.id} type="button" disabled={action.disabled}
        onClick={() => select(action.id)}>{action.label}</button>
  )}</footer>;
}

export function DifficultyClose({ label, onClose }: { label: string; onClose(): void }) {
  return <div className="timer-room-dialog-head timer-difficulty-close">
    <button type="button" aria-label={label} onClick={onClose}><X size={16} aria-hidden="true" /></button>
  </div>;
}

export const difficultyCloseLabel = { en: 'Close', zh: '关闭' };

/** Public dialog shell for callers supplying their own content. */
export function TimerDifficultyDialog({ disabled, canApply, onApply, onClear, children, ...props }: DialogProps & {
  disabled?: boolean; canApply?: boolean; onApply(): void; onClear(): void;
}) {
  return <DifficultySurface {...props}>
    <DifficultyClose label={difficultyCloseLabel[props.language]} onClose={props.onClose} />
    {children}
    <DifficultyFooter actions={difficultyActions(props.language, disabled, canApply)}
      select={id => id === 'apply' ? onApply() : onClear()} />
  </DifficultySurface>;
}

export function DifficultySurface({ anchorRef, language, onClose, children }: DialogProps) {
  return <TimerToolbarDialog className="timer-difficulty-dialog" anchorRef={anchorRef} onClose={onClose} title={{ en: 'Difficulty', zh: '难度' }[language]}>
    {children}
  </TimerToolbarDialog>;
}

export function TimerToolbarDialog({ anchorRef, title, className = '', placement = 'auto', onClose, children }:
  Omit<DialogProps, 'language'> & { title: string; className?: string; placement?: 'auto' | 'above' }) {
  const panelRef = useRef<HTMLDivElement>(null);
  usePopoverDismiss(true, onClose, panelRef, anchorRef);
  useLayoutEffect(() => {
    const position = () => {
      const panel = panelRef.current;
      const anchor = anchorRef.current;
      if (!panel || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const viewport = getUsableViewport(rect);
      // A footer picker must scroll above its trigger, leaving the tab bar accessible.
      const bottom = Math.min(viewport.offsetTop + viewport.height - 8, placement === 'above' ? rect.top - 6 : Infinity);
      panel.style.maxWidth = `${Math.max(0, viewport.width - 16)}px`;
      panel.style.maxHeight = `${Math.max(0, bottom - viewport.offsetTop - 8)}px`;
      const width = panel.offsetWidth;
      const viewportWidth = viewport.offsetLeft + viewport.width;
      panel.style.left = `${Math.max(viewport.offsetLeft + 8, Math.min(rect.left + (rect.width - width) / 2, viewportWidth - width - 8))}px`;
      const above = rect.top - panel.offsetHeight - 6;
      const limit = bottom - panel.offsetHeight;
      const top = rect.bottom + 6 > limit && above >= viewport.offsetTop + 8
        ? above : Math.max(viewport.offsetTop + 8, Math.min(rect.bottom + 6, limit));
      panel.style.top = `${top}px`;
      panel.style.visibility = 'visible';
    };
    position();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(position);
    if (panelRef.current) observer?.observe(panelRef.current);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => { observer?.disconnect(); window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true); };
  }, [anchorRef, placement]);
  useEffect(() => {
    const panel = panelRef.current;
    if (panel) (modalFocusableElements(panel)[0] ?? panel).focus();
    return () => {
      if (panel?.contains(document.activeElement)) anchorRef.current?.focus();
    };
  }, [anchorRef]);
  return createPortal(<TimerMenuSurface anchorRef={anchorRef} ref={panelRef} role="dialog" aria-label={title} tabIndex={-1}
    className={`timer-room-dialog timer-anchored-dialog ${className}`} data-site-surface="popover" data-no-timer
    onKeyUp={event => event.stopPropagation()} onKeyDown={event => {
      event.stopPropagation();
      if (event.key === 'Escape') { onClose(); anchorRef.current?.focus(); }
    }}>
    {children}
  </TimerMenuSurface>, document.body);
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import {
  canRequestPageFullscreen,
  fullscreenElement,
  observeFullscreen,
  togglePageFullscreen,
} from '../../../packages/client/lib/page-fullscreen.ts';
import { tr } from './local.ts';

function officeIsFull() {
  return fullscreenElement() === document.documentElement;
}

// Keep fullscreen on the page while a meeting changes into a discussion.
export function useOfficeFullscreen(enabled = true) {
  const active = useSyncExternalStore(observeFullscreen, officeIsFull) && enabled;
  const trigger = useRef<HTMLButtonElement>(null);
  const focus = useRef<HTMLElement | null>(null);
  const [error, setError] = useState('');
  const label = active ? tr({ zh: '退出全屏', en: 'Exit fullscreen' }) : tr({ zh: '全屏', en: 'Fullscreen' });
  const Icon = active ? Minimize : Maximize;

  const toggle = useCallback(() => {
    setError('');
    focus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    void togglePageFullscreen(document.documentElement, setError);
  }, []);

  const exit = useCallback(() => {
    if (officeIsFull()) toggle();
  }, [toggle]);

  useLayoutEffect(() => {
    const button = trigger.current;
    const dialog = button?.closest('dialog');
    if (!active || !button || !dialog?.open) return;
    // WebKit can stack the newly fullscreen page above an already open modal.
    // Raise the same dialog only when obscured, without remounting its form.
    if (dialog.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2))) return;
    dialog.close();
    dialog.showModal();
    const target = focus.current && dialog.contains(focus.current) ? focus.current : button;
    target.focus({ preventScroll: true });
  }, [active]);

  useEffect(() => {
    if (!active) return;
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
      if (!trigger.current?.closest('dialog') && document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (!e.repeat) exit();
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [active, exit]);

  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(''), 4000);
    return () => window.clearTimeout(timer);
  }, [error]);

  const button = enabled && canRequestPageFullscreen(document.documentElement) && (
    <>
      <button
        ref={trigger}
        type="button"
        className="round office-fullscreen touch-target"
        title={active ? label + ' (Esc)' : label}
        aria-label={label}
        aria-keyshortcuts={active ? 'Escape' : undefined}
        onClick={toggle}
      >
        <Icon size={18} />
        <span>{label}</span>
      </button>
      {error && (
        <span role="alert" className="fullscreen-error">
          {error}
        </span>
      )}
    </>
  );
  return { active, button, exit };
}

export function Fullscreen() {
  return useOfficeFullscreen().button;
}

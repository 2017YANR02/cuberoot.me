import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { useTimerHaptic } from './timer-haptics';
import './scramble-222-config.css';
import './touch-target.css';

export interface TimerPillToggleProps {
  ariaLabel: string;
  disabled?: boolean;
  onChange: (value: boolean) => void;
  value: boolean;
}

/** Pointer/touch/keyboard switch shared by every Web and native timer host. */
export function TimerPillToggle({
  ariaLabel,
  disabled = false,
  onChange,
  value,
}: TimerPillToggleProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const haptic = useTimerHaptic();
  const drag = useRef<{ moved: boolean; startX: number } | null>(null);
  const emitChange = (next: boolean) => {
    haptic('selection');
    onChange(next);
  };
  // WKWebView exposes the system switch on supported iOS versions.
  if (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-ios-controls')
    && 'switch' in HTMLInputElement.prototype) {
    return <input type="checkbox" {...{ switch: '' }} role="switch" aria-label={ariaLabel}
      checked={value} disabled={disabled} onChange={event => emitChange(event.currentTarget.checked)} />;
  }
  const valueFromX = (clientX: number): boolean => {
    const element = ref.current;
    if (!element) return value;
    const bounds = element.getBoundingClientRect();
    return clientX - bounds.left > bounds.width / 2;
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    drag.current = { moved: false, startX: event.clientX };
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* unsupported WebView */ }
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const state = drag.current;
    if (!state) return;
    if (!state.moved && Math.abs(event.clientX - state.startX) > 3) state.moved = true;
    if (!state.moved) return;
    const next = valueFromX(event.clientX);
    if (next !== value) emitChange(next);
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const state = drag.current;
    drag.current = null;
    try { event.currentTarget.releasePointerCapture(event.pointerId); } catch { /* unsupported WebView */ }
    if (state && !state.moved) emitChange(!value);
  };
  const onPointerCancel = (event: ReactPointerEvent<HTMLButtonElement>) => {
    drag.current = null;
    try { event.currentTarget.releasePointerCapture(event.pointerId); } catch { /* unsupported WebView */ }
  };

  return (
    <button
      aria-checked={value}
      aria-label={ariaLabel}
      className={`timer-222-mode-toggle timer-222-mode-toggle--switch touch-target${value ? ' is-on' : ''}`}
      disabled={disabled}
      onClick={(event) => {
        if (event.detail === 0) emitChange(!value);
      }}
      onPointerCancel={onPointerCancel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      ref={ref}
      role="switch"
      type="button"
    >
      <span aria-hidden="true" className="timer-222-mode-toggle-dot" />
    </button>
  );
}

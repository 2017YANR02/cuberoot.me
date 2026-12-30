'use client';

import { useCallback, useLayoutEffect, useRef } from 'react';
import { isPlainPixelWheel } from '@cuberoot/puzzle-render-core/engine/viewControls';

type Direction = 'left' | 'right';
interface SwipeOptions {
  onSwipe: (direction: Direction) => void;
  accepts?: (target: Element) => boolean;
  threshold?: number;
  /** Rich touch gestures (row reveal, calendar drag, 3D) keep their own touch handlers. */
  wheelOnly?: boolean;
  maxTouchMs?: number;
}

function available(root: HTMLElement, target: EventTarget | null, options: SwipeOptions) {
  if (!(target instanceof Element) || window.getSelection()?.isCollapsed === false
    || target.closest('input,textarea,select,[contenteditable],[role="slider"],[role="separator"],[role="menu"],canvas,video,twisty-player,[data-no-swipe]')
    || options.accepts?.(target) === false) return false;
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return false;
    if (el === root) break;
  }
  return true;
}

// One action per scroll sequence, including its momentum and any keyed DOM replacement.
function wheelSequence() {
  let last = -Infinity;
  let dx = 0;
  let dy = 0;
  let state: 'pending' | 'ignored' | 'horizontal' | 'done' = 'pending';
  return (root: HTMLElement, event: WheelEvent, options: SwipeOptions) => {
    // Some devices announce the start or end of a sequence with a zero delta.
    if (!event.deltaX && !event.deltaY) return;
    const now = performance.now();
    if (now - last > 180) { state = 'pending'; dx = dy = 0; }
    last = now;
    // Horizontal pixel deltas can report the same legacy 120 ticks as a mouse wheel.
    if (event.defaultPrevented || !isPlainPixelWheel(event)) {
      state = 'ignored';
      return;
    }
    if (state === 'ignored') return;
    dx -= event.deltaX;
    dy += event.deltaY;
    // A tiny horizontal lead must not swallow a subsequent vertical scroll.
    if (Math.abs(dx) < Math.abs(dy) * 1.5) {
      state = 'ignored';
      return;
    }
    if (state === 'pending' && (!event.cancelable || !available(root, event.target, options))) {
      state = 'ignored';
      return;
    }
    if (state === 'pending') state = 'horizontal';
    if (event.cancelable) event.preventDefault();
    if (state === 'done' || Math.abs(dx) < (options.threshold ?? 48)) return;
    state = 'done';
    options.onSwipe(dx < 0 ? 'left' : 'right');
  };
}

export function bindHorizontalWheel(root: HTMLElement, options: () => SwipeOptions, handle = wheelSequence()) {
  const wheel = (event: WheelEvent) => handle(root, event, options());
  root.addEventListener('wheel', wheel, { passive: false });
  return () => root.removeEventListener('wheel', wheel);
}

/** Bind only to the region that owns the gesture. Screen width selects layout, never input. */
export function useHorizontalSwipe(options: SwipeOptions) {
  const current = useRef(options);
  useLayoutEffect(() => { current.current = options; });
  const sequence = useRef<ReturnType<typeof wheelSequence> | null>(null);
  const wheelOnly = !!options.wheelOnly;
  return useCallback((root: HTMLElement | null) => {
    if (!root) return;
    const handle = sequence.current ??= wheelSequence();
    const detach = bindHorizontalWheel(root, () => current.current, handle);
    if (wheelOnly) return detach;

    let start: { x: number; y: number; id: number; time: number } | null = null;
    const reset = () => { start = null; };
    const begin = (event: TouchEvent) => {
      reset();
      if (event.touches.length !== 1 || event.defaultPrevented || !available(root, event.target, current.current)) return;
      const point = event.touches[0];
      // Keep the browser's screen-edge back gesture available.
      if (point.clientX <= 20 && window.top === window) return;
      start = { x: point.clientX, y: point.clientY, id: point.identifier, time: event.timeStamp };
    };
    const move = (event: TouchEvent) => {
      if (!start || event.defaultPrevented || event.touches.length !== 1) return reset();
      const dx = Math.abs(event.touches[0].clientX - start.x);
      const dy = Math.abs(event.touches[0].clientY - start.y);
      if (Math.max(dx, dy) < 10) return;
      if (dx < dy * 1.5 || !event.cancelable || window.getSelection()?.isCollapsed === false) return reset();
      event.preventDefault();
    };
    const end = (event: TouchEvent) => {
      const origin = start;
      reset();
      const point = event.changedTouches[0];
      if (!origin || !point || event.touches.length || point.identifier !== origin.id || event.defaultPrevented
        || event.timeStamp - origin.time > (current.current.maxTouchMs ?? Infinity)
        || window.getSelection()?.isCollapsed === false) return;
      const dx = point.clientX - origin.x;
      if (Math.abs(dx) < Math.max(current.current.threshold ?? 48, Math.abs(point.clientY - origin.y) * 1.5)) return;
      if (event.cancelable) event.preventDefault();
      current.current.onSwipe(dx < 0 ? 'left' : 'right');
    };
    root.addEventListener('touchstart', begin, { passive: true });
    root.addEventListener('touchmove', move, { passive: false });
    root.addEventListener('touchend', end, { passive: false });
    root.addEventListener('touchcancel', reset);
    return () => {
      detach();
      root.removeEventListener('touchstart', begin);
      root.removeEventListener('touchmove', move);
      root.removeEventListener('touchend', end);
      root.removeEventListener('touchcancel', reset);
    };
  }, [wheelOnly]);
}

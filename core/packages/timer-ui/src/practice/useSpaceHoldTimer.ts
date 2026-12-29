// Ported from packages/client-vite/src/hooks/useSpaceHoldTimer.ts
'use client';

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { shouldIgnoreTimerTarget } from '@cuberoot/timer-ui';

const NOT_RUNNING = 0;
const AWAITING_READY = 1;
const READY = 2;
const RUNNING = 3;
const STOPPING = 4;

export function hasSystemModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}

export interface SpaceHoldTimerOptions {
  /** External stores can advance before a rapid keyup gets the next render. */
  state: number | (() => number);
  delayMs: number;
  enabled?: boolean;
  getTimerReady: (delayMs: number) => void;
  startTimer: () => void;
  stopTimer: () => void;
  setNotRunning: () => void;
  onOtherKeyDown?: (e: KeyboardEvent) => void;
}

export interface SpaceHoldTimerHandlers {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchCancel: () => void;
  onTouchEnd: (e: React.TouchEvent) => void;
}

export function useSpaceHoldTimer(opts: SpaceHoldTimerOptions): SpaceHoldTimerHandlers {
  const {
    state: source, delayMs, enabled = true,
    getTimerReady, startTimer, stopTimer, setNotRunning,
    onOtherKeyDown,
  } = opts;

  const readState = useCallback(() => typeof source === 'function' ? source() : source, [source]);

  // Only cancel presses owned by this hook. A connected device or the stage
  // gesture wheel may drive the same timer state independently.
  const pressed = useRef<'keyboard' | 'touch' | null>(null);
  const cancel = useCallback(() => {
    if (!pressed.current) return;
    pressed.current = null;
    const state = readState();
    if (state !== RUNNING && state !== NOT_RUNNING) setNotRunning();
  }, [readState, setNotRunning]);

  useLayoutEffect(() => {
    if (!enabled) cancel();
  }, [enabled, cancel]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!enabled || hasSystemModifier(e) || shouldIgnoreTimerTarget(e.target)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.repeat) return;
      const state = readState();
      if (state !== NOT_RUNNING && state !== RUNNING) return;
      pressed.current = 'keyboard';
      if (state === NOT_RUNNING) {
        getTimerReady(delayMs);
      } else if (state === RUNNING) {
        stopTimer();
      }
      return;
    }
    onOtherKeyDown?.(e);
  }, [enabled, readState, delayMs, getTimerReady, stopTimer, onOtherKeyDown]);

  const release = useCallback((target: EventTarget | null) => {
    pressed.current = null;
    if (!enabled) return;
    const state = readState();
    if (state === READY && !shouldIgnoreTimerTarget(target)) startTimer();
    else if (state === READY || state === AWAITING_READY || state === STOPPING) setNotRunning();
  }, [enabled, readState, startTimer, setNotRunning]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.code !== 'Space' || pressed.current !== 'keyboard') return;
    // Space may have been held before the user pressed a modifier.
    if (hasSystemModifier(e)) return cancel();
    e.preventDefault();
    release(e.target);
  }, [cancel, release]);

  useEffect(() => {
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('blur', cancel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [cancel, handleKeyDown, handleKeyUp]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (!enabled || shouldIgnoreTimerTarget(e.target)) return;
    const state = readState();
    if (state !== NOT_RUNNING && state !== RUNNING) return;
    pressed.current = 'touch';
    if (state === RUNNING) {
      stopTimer();
    } else if (state === NOT_RUNNING) {
      getTimerReady(delayMs);
    }
  }, [enabled, readState, delayMs, getTimerReady, stopTimer]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (pressed.current === 'touch') release(e.target);
  }, [release]);

  const onTouchCancel = useCallback(() => {
    if (pressed.current === 'touch') cancel();
  }, [cancel]);

  return { onTouchStart, onTouchEnd, onTouchCancel };
}

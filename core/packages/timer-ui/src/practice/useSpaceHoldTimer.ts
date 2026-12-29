// Ported from packages/client-vite/src/hooks/useSpaceHoldTimer.ts
'use client';

import { useCallback, useEffect, useRef } from 'react';
import { shouldIgnoreTimerTarget } from '@cuberoot/timer-ui';

const NOT_RUNNING = 0;
const AWAITING_READY = 1;
const READY = 2;
const RUNNING = 3;
const STOPPING = 4;

export interface SpaceHoldTimerOptions {
  state: number;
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
    state, delayMs, enabled = true,
    getTimerReady, startTimer, stopTimer, setNotRunning,
    onOtherKeyDown,
  } = opts;

  // Only cancel presses owned by this hook. A connected device or the stage
  // gesture wheel may drive the same timer state independently.
  const pressed = useRef<'keyboard' | 'touch' | null>(null);
  const cancel = useCallback(() => {
    if (!pressed.current) return;
    pressed.current = null;
    if (enabled && state !== RUNNING) setNotRunning();
  }, [enabled, state, setNotRunning]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!enabled || shouldIgnoreTimerTarget(e.target)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.repeat) return;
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
  }, [enabled, state, delayMs, getTimerReady, stopTimer, onOtherKeyDown]);

  const release = useCallback((target: EventTarget | null) => {
    pressed.current = null;
    if (!enabled) return;
    if (state === READY && !shouldIgnoreTimerTarget(target)) startTimer();
    else if (state === READY || state === AWAITING_READY || state === STOPPING) setNotRunning();
  }, [enabled, state, startTimer, setNotRunning]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.code !== 'Space' || pressed.current !== 'keyboard') return;
    e.preventDefault();
    release(e.target);
  }, [release]);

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
    if (state !== NOT_RUNNING && state !== RUNNING) return;
    pressed.current = 'touch';
    if (state === RUNNING) {
      stopTimer();
    } else if (state === NOT_RUNNING) {
      getTimerReady(delayMs);
    }
  }, [enabled, state, delayMs, getTimerReady, stopTimer]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (pressed.current === 'touch') release(e.target);
  }, [release]);

  const onTouchCancel = useCallback(() => {
    if (pressed.current === 'touch') cancel();
  }, [cancel]);

  return { onTouchStart, onTouchEnd, onTouchCancel };
}

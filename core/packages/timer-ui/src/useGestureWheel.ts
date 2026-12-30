'use client';

/**
 * Press-and-drag radial input shared by Web and native-app timer surfaces.
 *
 * A plain press keeps the host's normal hold-to-time path. Only a motion that
 * passes the canonical shared pointer profile cancels that arm and becomes an
 * eight-direction gesture. Platform hosts retain target classification and
 * action effects; this hook owns the DOM pointer lifecycle only.
 */

import {
  timerRadialGestureDirection,
  timerRadialGestureStarts,
  timerRadialPointerProfile,
  type TimerKeyboardTargetContext,
  type TimerRadialPointerProfile,
} from '@cuberoot/shared/timer';
import { useEffect, useRef, type RefObject } from 'react';
import type { GestureWheelHandle } from './GestureWheel';

/** Shared timing-surface child guard used by Web, Android and trainer hosts. */
export function shouldIgnoreTimerTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest(
    'button, a, input, textarea, select, [contenteditable="true"], [data-no-timer]',
  ) !== null;
}

/** DOM adapter for the runtime-neutral keyboard decision table. */
export function timerKeyboardTargetContext(
  target: EventTarget | null,
): TimerKeyboardTargetContext {
  const element = typeof HTMLElement !== 'undefined' && target instanceof HTMLElement
    ? target
    : null;
  const tagName = element?.tagName ?? '';
  return {
    textEntry: tagName === 'INPUT'
      || tagName === 'TEXTAREA'
      || element?.isContentEditable === true,
    select: tagName === 'SELECT',
    noTimerRegion: element?.closest('button, a, [data-no-timer]') !== null,
  };
}

export interface UseGestureWheelOptions {
  surfaceRef: RefObject<HTMLElement | null>;
  /** Re-attach trigger for conditionally mounted timing surfaces. */
  active?: boolean;
  /** In manual mode the stage keeps the entry focused and has no press actions. */
  manualInput?: boolean;
  canGesture: () => boolean;
  enabledFor: () => boolean[];
  fireAction: (direction: number) => void;
  /** Cancel a planted press without treating pointer cancellation as release. */
  onPressCancel: () => void;
  onPressDown: () => void;
  onPressUp: () => void;
  onArmCancel: () => void;
  /** Optional stationary hold action; consumes release without starting timing. */
  onLongPress?: (target: EventTarget | null) => void;
  /** Reserve these targets for tap/hold instead of radial swipe actions. */
  preferLongPress?: (target: EventTarget | null) => boolean;
  /** Restrict long presses to preferLongPress targets, leaving the rest free for timing. */
  longPressOnlyOnPreferred?: boolean;
  /** Skip presses originating from interactive or otherwise exempt children. */
  ignoreTarget?: (target: EventTarget | null) => boolean;
}

export function useGestureWheel(options: UseGestureWheelOptions): {
  wheelRef: RefObject<GestureWheelHandle | null>;
} {
  const wheelRef = useRef<GestureWheelHandle | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const { surfaceRef, active = true } = options;

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface || !active) return;

    let pressActive = false;
    let gestureStart: { x: number; y: number } | null = null;
    let gestureStarted = false;
    let gestureHit = -1;
    let gestureEnabled: boolean[] = [];
    let pointerProfile: TimerRadialPointerProfile = timerRadialPointerProfile('mouse');
    let downTime = 0;
    let activePointerId: number | null = null;
    let consumeClick = false;
    let holdOnly = false;
    let finishLongPress: (() => void) | undefined;
    let longPressTimer: ReturnType<typeof setTimeout> | undefined;
    const clearLongPress = () => { clearTimeout(longPressTimer); longPressTimer = undefined; finishLongPress = undefined; };

    // A stop press can restore interactive chrome before a WebView sends its
    // compatibility click. preventDefault on pointerdown alone does not cancel
    // click; consume it in capture before a restored link/button can act.
    const resetClick = () => { consumeClick = false; };
    const handleClick = (event: MouseEvent) => {
      if (!consumeClick || event.detail === 0) return;
      consumeClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    };

    const releasePointerCapture = (pointerId: number) => {
      try {
        if (surface.hasPointerCapture(pointerId)) surface.releasePointerCapture(pointerId);
      } catch { /* unsupported WebView or capture already lost */ }
    };

    const cancelActivePointer = () => {
      clearLongPress();
      consumeClick = false;
      const pointerId = activePointerId;
      activePointerId = null;
      if (gestureStart) wheelRef.current?.hide();
      gestureStart = null;
      gestureStarted = false;
      gestureHit = -1;
      gestureEnabled = [];
      if (pointerId !== null) releasePointerCapture(pointerId);
      if (!pressActive) return;
      pressActive = false;
      optionsRef.current.onPressCancel();
    };

    const handlePointerDown = (event: PointerEvent) => {
      const current = optionsRef.current;
      if (current.manualInput) {
        if (event.target instanceof Element && !event.target.closest(
          'button, a, input, textarea, select, [contenteditable="true"], [tabindex], [role="button"]',
        )) event.preventDefault();
        return;
      }
      if (current.ignoreTarget?.(event.target)) return;
      if (event.pointerType === 'mouse') {
        if (event.button !== 0) return;
        // Capturing the mouse here would cancel hover over the moves and arm
        // the timer on release. Touch presses still follow the user's setting.
        if (event.target instanceof Element && event.target.closest('[data-no-mouse-timer]')) return;
      }
      if (activePointerId !== null) return;
      event.preventDefault();
      consumeClick = true;
      activePointerId = event.pointerId;
      try { surface.setPointerCapture(event.pointerId); } catch { /* unsupported WebView */ }
      pressActive = true;
      gestureStarted = false;
      gestureHit = -1;
      pointerProfile = timerRadialPointerProfile(event.pointerType);
      downTime = event.timeStamp;
      // Digits and the scramble share the same timing-only press lifecycle,
      // including drift. Extra actions remain on the surrounding canvas.
      const onTimingText = event.target instanceof Element
        && event.target.closest('.timer-display, .scramble-strip') !== null;
      const actionsAllowed = current.canGesture();
      holdOnly = !!current.onLongPress && actionsAllowed && !!current.preferLongPress?.(event.target);
      const canGesture = !onTimingText && actionsAllowed && !holdOnly;
      gestureStart = canGesture || holdOnly ? { x: event.clientX, y: event.clientY } : null;
      if (canGesture) {
        gestureEnabled = current.enabledFor();
        wheelRef.current?.show(event.clientX, event.clientY, gestureEnabled);
      } else {
        gestureEnabled = [];
      }
      current.onPressDown();
      if ((holdOnly || (canGesture && !current.longPressOnlyOnPreferred)) && current.onLongPress) {
        finishLongPress = () => {
          clearLongPress();
          pressActive = false;
          gestureStart = null;
          wheelRef.current?.hide();
          optionsRef.current.onArmCancel();
          optionsRef.current.onLongPress?.(event.target);
        };
        longPressTimer = setTimeout(finishLongPress, 550);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      if (!gestureStart) return;
      const dx = event.clientX - gestureStart.x;
      const dy = event.clientY - gestureStart.y;
      const distance = Math.hypot(dx, dy);
      if (distance > (holdOnly ? pointerProfile.tapSlopPx : 8) && finishLongPress) {
        clearLongPress();
        // A cancelled hold must never fall back to tap-to-advance on release.
        pressActive = false;
        optionsRef.current.onArmCancel();
      }
      if (holdOnly) return;
      if (!gestureStarted) {
        const isGesture = timerRadialGestureStarts(
          distance,
          event.timeStamp - downTime,
          pointerProfile,
        );
        if (!isGesture) return;
        clearLongPress();
        gestureStarted = true;
        if (pressActive) optionsRef.current.onArmCancel();
        pressActive = false;
      }
      const hit = timerRadialGestureDirection(dx, dy, pointerProfile.deadZonePx);
      gestureHit = hit;
      wheelRef.current?.update(
        hit,
        Math.min(1, distance / pointerProfile.deadZonePx),
      );
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      // A busy main thread can deliver pointerup before the hold timeout.
      if (event.timeStamp - downTime >= 550) finishLongPress?.();
      clearLongPress();
      activePointerId = null;
      releasePointerCapture(event.pointerId);
      const start = gestureStart;
      gestureStart = null;
      if (start) wheelRef.current?.hide();
      if (start && gestureStarted) {
        const hit = gestureHit;
        gestureStarted = false;
        gestureHit = -1;
        if (hit >= 0 && gestureEnabled[hit]) optionsRef.current.fireAction(hit);
        gestureEnabled = [];
        return;
      }
      if (!pressActive) return;
      event.preventDefault();
      pressActive = false;
      optionsRef.current.onPressUp();
    };

    const handlePointerCancel = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      cancelActivePointer();
    };

    const handleLostPointerCapture = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      cancelActivePointer();
    };

    document.addEventListener('pointerdown', resetClick, true);
    document.addEventListener('click', handleClick, true);
    surface.addEventListener('pointerdown', handlePointerDown, { passive: false });
    surface.addEventListener('pointermove', handlePointerMove, { passive: false });
    surface.addEventListener('pointerup', handlePointerUp, { passive: false });
    surface.addEventListener('pointercancel', handlePointerCancel, { passive: false });
    surface.addEventListener('lostpointercapture', handleLostPointerCapture);
    window.addEventListener('blur', cancelActivePointer);
    return () => {
      cancelActivePointer();
      document.removeEventListener('pointerdown', resetClick, true);
      document.removeEventListener('click', handleClick, true);
      surface.removeEventListener('pointerdown', handlePointerDown);
      surface.removeEventListener('pointermove', handlePointerMove);
      surface.removeEventListener('pointerup', handlePointerUp);
      surface.removeEventListener('pointercancel', handlePointerCancel);
      surface.removeEventListener('lostpointercapture', handleLostPointerCapture);
      window.removeEventListener('blur', cancelActivePointer);
    };
  }, [surfaceRef, active]);

  return { wheelRef };
}

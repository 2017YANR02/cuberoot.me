'use client';

import { useEffect, useRef, useState, type RefObject, type TouchEvent } from 'react';
import { useTimerHaptic } from './timer-haptics';

const DEFAULT_SHEET_MEDIA = '(max-width: 640px)';

export function useIsMobileSheet(mediaQuery = DEFAULT_SHEET_MEDIA): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const list = window.matchMedia(mediaQuery);
    const sync = () => setMatches(list.matches);
    sync();
    list.addEventListener?.('change', sync);
    return () => list.removeEventListener?.('change', sync);
  }, [mediaQuery]);
  return matches;
}

export interface BottomSheetDragOptions {
  sheetRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  disabled?: boolean;
  mediaQuery?: string;
}

/**
 * Swipe-down dismissal for mobile bottom sheets.
 * Only animates `translate` (never opacity/filter on glass surfaces) and lets
 * scrollable content scroll naturally whenever `scrollTop > 0`.
 */
export function useBottomSheetDrag({
  sheetRef,
  onClose,
  disabled = false,
  mediaQuery = DEFAULT_SHEET_MEDIA,
}: BottomSheetDragOptions) {
  const haptic = useTimerHaptic();
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    startAt: number;
    fromHandle: boolean;
    dragging: boolean;
    lastDy: number;
  } | null>(null);

  const resetSheet = (sheet: HTMLElement | null, animate: boolean) => {
    if (!sheet) return;
    const reduced = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && !reduced) {
      sheet.style.transition = 'translate 220ms cubic-bezier(.2,.8,.2,1)';
      sheet.style.translate = '0 0';
      window.setTimeout(() => {
        if (sheet.style.translate === '0 0') {
          sheet.style.removeProperty('translate');
          sheet.style.removeProperty('transition');
        }
      }, 240);
    } else {
      sheet.style.removeProperty('translate');
      sheet.style.removeProperty('transition');
    }
  };

  return {
    onTouchStart(event: TouchEvent<HTMLElement>) {
      if (disabled || event.touches.length !== 1) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function' || !window.matchMedia(mediaQuery).matches) {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      const fromHandle = Boolean(target?.closest('[data-sheet-handle]'));
      const sheet = sheetRef.current;
      if (!sheet) return;
      if (!fromHandle && sheet.scrollTop > 2) return;
      const touch = event.touches[0];
      gestureRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startAt: Date.now(),
        fromHandle,
        dragging: fromHandle,
        lastDy: 0,
      };
    },
    onTouchMove(event: TouchEvent<HTMLElement>) {
      const gesture = gestureRef.current;
      const sheet = sheetRef.current;
      if (!gesture || !sheet || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const dx = touch.clientX - gesture.startX;
      const dy = touch.clientY - gesture.startY;
      if (!gesture.dragging) {
        if (dy < 8) {
          if (dy < -8 || Math.abs(dx) > 12) gestureRef.current = null;
          return;
        }
        if (sheet.scrollTop > 2 || dy <= Math.abs(dx) * 1.15) {
          gestureRef.current = null;
          return;
        }
        gesture.dragging = true;
      }
      if (dy <= 0) {
        gesture.lastDy = 0;
        sheet.style.translate = '0 0';
        return;
      }
      gesture.lastDy = dy;
      sheet.style.transition = 'none';
      sheet.style.translate = `0 ${Math.round(dy)}px`;
    },
    onTouchEnd() {
      const gesture = gestureRef.current;
      gestureRef.current = null;
      const sheet = sheetRef.current;
      if (!gesture || !gesture.dragging) return;
      const elapsed = Math.max(1, Date.now() - gesture.startAt);
      const velocity = gesture.lastDy / elapsed;
      if (gesture.lastDy > 84 || (gesture.lastDy > 32 && velocity > 0.5)) {
        haptic?.('selection');
        sheet?.style.removeProperty('transition');
        onClose();
        return;
      }
      resetSheet(sheet, true);
    },
    onTouchCancel() {
      gestureRef.current = null;
      resetSheet(sheetRef.current, true);
    },
  };
}

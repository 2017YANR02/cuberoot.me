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

function hasScrolledInnerContainer(target: Element | null, boundary: HTMLElement): boolean {
  let node = target;
  while (node && node !== boundary) {
    if (node instanceof HTMLElement && node.scrollTop > 2 && node.scrollHeight > node.clientHeight + 2) {
      const overflowY = getComputedStyle(node).overflowY;
      if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') return true;
    }
    node = node.parentElement;
  }
  return false;
}

function parseRgbaColor(raw: string): [number, number, number, number] | null {
  const match = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i.exec(raw.trim());
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] === undefined ? 1 : Number(match[4]);
  if (![r, g, b, a].every(Number.isFinite)) return null;
  return [r, g, b, a];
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
    samples: Array<{ dy: number; at: number }>;
    backdrop: HTMLElement | null;
    backdropColor: [number, number, number, number] | null;
    initialInlineBackdropBg: string;
    scrimModified: boolean;
  } | null>(null);

  const restoreBackdrop = (backdrop: HTMLElement | null, initialInlineBg: string) => {
    if (!backdrop) return;
    if (initialInlineBg) backdrop.style.backgroundColor = initialInlineBg;
    else backdrop.style.removeProperty('background-color');
  };

  const resetSheet = (
    sheet: HTMLElement | null,
    backdrop: HTMLElement | null,
    initialInlineBg: string,
    scrimModified: boolean,
    animate: boolean,
  ) => {
    if (!sheet) return;
    const reduced = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && !reduced) {
      sheet.style.transition = 'translate 220ms cubic-bezier(.2,.8,.2,1)';
      sheet.style.translate = '0 0';
      if (backdrop && scrimModified) {
        backdrop.style.transition = 'background-color 220ms cubic-bezier(.2,.8,.2,1)';
        restoreBackdrop(backdrop, initialInlineBg);
      }
      window.setTimeout(() => {
        if (sheet.style.translate === '0 0') {
          sheet.style.removeProperty('translate');
          sheet.style.removeProperty('transition');
        }
        if (scrimModified) backdrop?.style.removeProperty('transition');
      }, 240);
    } else {
      sheet.style.removeProperty('translate');
      sheet.style.removeProperty('transition');
      if (scrimModified) {
        restoreBackdrop(backdrop, initialInlineBg);
        backdrop?.style.removeProperty('transition');
      }
    }
  };

  return {
    onTouchStart(event: TouchEvent<HTMLElement>) {
      gestureRef.current = null;
      if (disabled || event.touches.length !== 1) return;
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function' || !window.matchMedia(mediaQuery).matches) {
        return;
      }
      const target = event.target instanceof Element ? event.target : null;
      const fromHandle = Boolean(target?.closest('[data-sheet-handle]'));
      const sheet = sheetRef.current;
      if (!sheet) return;
      if (!fromHandle && (sheet.scrollTop > 2 || hasScrolledInnerContainer(target, sheet))) return;
      const touch = event.touches[0];
      const now = Date.now();
      const backdrop = sheet.parentElement instanceof HTMLElement ? sheet.parentElement : null;
      const backdropColor = backdrop ? parseRgbaColor(getComputedStyle(backdrop).backgroundColor) : null;
      gestureRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startAt: now,
        fromHandle,
        dragging: fromHandle,
        lastDy: 0,
        samples: [{ dy: 0, at: now }],
        backdrop,
        backdropColor,
        initialInlineBackdropBg: backdrop?.style.backgroundColor ?? '',
        scrimModified: false,
      };
    },
    onTouchMove(event: TouchEvent<HTMLElement>) {
      const gesture = gestureRef.current;
      const sheet = sheetRef.current;
      if (!gesture || !sheet || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const dx = touch.clientX - gesture.startX;
      const dy = touch.clientY - gesture.startY;
      const target = event.target instanceof Element ? event.target : null;
      if (!gesture.dragging) {
        if (dy < 8) {
          if (dy < -8 || Math.abs(dx) > 12) gestureRef.current = null;
          return;
        }
        if (sheet.scrollTop > 2 || hasScrolledInnerContainer(target, sheet) || dy <= Math.abs(dx) * 1.15) {
          gestureRef.current = null;
          return;
        }
        gesture.dragging = true;
      }
      const now = Date.now();
      gesture.samples.push({ dy, at: now });
      while (gesture.samples.length > 2 && now - gesture.samples[0].at > 100) {
        gesture.samples.shift();
      }
      if (dy <= 0) {
        gesture.lastDy = 0;
        const rubber = -Math.round(Math.min(18, Math.pow(-dy, 0.65)));
        sheet.style.transition = 'none';
        sheet.style.translate = rubber ? `0 ${rubber}px` : '0 0';
        if (gesture.scrimModified) {
          restoreBackdrop(gesture.backdrop, gesture.initialInlineBackdropBg);
          gesture.scrimModified = false;
        }
        return;
      }
      gesture.lastDy = dy;
      sheet.style.transition = 'none';
      sheet.style.translate = `0 ${Math.round(dy)}px`;
      if (gesture.backdrop && gesture.backdropColor && gesture.backdropColor[3] > 0) {
        const height = sheet.offsetHeight || sheet.getBoundingClientRect().height || 400;
        const progress = Math.min(1, Math.max(0, dy / Math.max(160, height)));
        const [r, g, b, baseAlpha] = gesture.backdropColor;
        const nextAlpha = +(baseAlpha * (1 - progress * 0.72)).toFixed(3);
        gesture.scrimModified = true;
        gesture.backdrop.style.transition = 'none';
        gesture.backdrop.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${nextAlpha})`;
      }
    },
    onTouchEnd() {
      const gesture = gestureRef.current;
      gestureRef.current = null;
      const sheet = sheetRef.current;
      if (!gesture || !gesture.dragging) return;
      const first = gesture.samples[0];
      const last = gesture.samples[gesture.samples.length - 1];
      const recentElapsed = last && first ? Math.max(1, last.at - first.at) : Math.max(1, Date.now() - gesture.startAt);
      const recentDelta = last && first ? last.dy - first.dy : gesture.lastDy;
      const recentVelocity = recentDelta / recentElapsed;
      const totalVelocity = gesture.lastDy / Math.max(1, Date.now() - gesture.startAt);
      const velocity = Math.max(recentVelocity, totalVelocity);
      if (gesture.lastDy > 84 || (gesture.lastDy > 32 && velocity > 0.45)) {
        haptic?.('selection');
        sheet?.style.removeProperty('transition');
        gesture.backdrop?.style.removeProperty('transition');
        onClose();
        return;
      }
      resetSheet(sheet, gesture.backdrop, gesture.initialInlineBackdropBg, gesture.scrimModified, true);
    },
    onTouchCancel() {
      const gesture = gestureRef.current;
      gestureRef.current = null;
      resetSheet(
        sheetRef.current,
        gesture?.backdrop ?? null,
        gesture?.initialInlineBackdropBg ?? '',
        gesture?.scrimModified ?? false,
        true,
      );
    },
  };
}

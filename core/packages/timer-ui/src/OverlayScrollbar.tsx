'use client';

import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import './overlay-scrollbar.css';

const DEFAULT_IDLE_DELAY = 700;
const MIN_THUMB_HEIGHT = 32;
const TARGET_CLASS = 'overlay-scroll-target';

// WebViews can draw a system indicator outside the CSS scrollbar layer.
// Keep this in sync with overlay-scrollbar.css and the site viewport styles.
const overlayQuery = '(pointer: fine) and (not (forced-colors: active))';

function subscribeToOverlayMode(onChange: () => void) {
  const media = window.matchMedia?.(overlayQuery);
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}

export function useOverlayScrollbarEnabled() {
  return useSyncExternalStore(
    subscribeToOverlayMode,
    () => window.matchMedia?.(overlayQuery).matches ?? false,
    () => false,
  );
}

export interface OverlayScrollbarProps {
  /** Scroll container to track. Rendered as a sibling so direct-child layout rules stay intact. */
  targetRef: RefObject<HTMLElement | null>;
  /** Milliseconds to keep the indicator visible after scrolling stops. */
  idleDelay?: number;
  className?: string;
}

function clampRadius(raw: string): number {
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return 6;
  return Math.max(6, Math.min(24, parsed * 0.65));
}

/**
 * Apple-style transient vertical scroll indicator.
 * Keeps native wheel, trackpad, touch and keyboard scrolling while hiding the
 * space-reserving native track; only floats a slim pill while actively scrolling.
 */
export default function OverlayScrollbar(props: OverlayScrollbarProps) {
  return useOverlayScrollbarEnabled() ? <FloatingScrollbar {...props} /> : null;
}

function FloatingScrollbar({
  targetRef,
  idleDelay = DEFAULT_IDLE_DELAY,
  className,
}: OverlayScrollbarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = targetRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!target || !track || !thumb) return;

    const addedClass = !target.classList.contains(TARGET_CLASS);
    if (addedClass) target.classList.add(TARGET_CLASS);

    let hideTimer: number | undefined;
    let visible = false;
    let dragging = false;
    let dragPointerId = -1;
    let dragStartY = 0;
    let dragStartScrollTop = 0;
    let dragMaxScroll = 0;
    let dragMaxThumbY = 0;

    let lastTrackTop = '';
    let lastTrackRight = '';
    let lastTrackHeight = '';
    let lastThumbHeight = '';
    let lastThumbTransform = '';

    const setVisible = (next: boolean) => {
      if (visible === next) return;
      visible = next;
      if (next) track.setAttribute('data-visible', 'true');
      else track.removeAttribute('data-visible');
    };

    const clearHideTimer = () => {
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
        hideTimer = undefined;
      }
    };

    const scheduleHide = () => {
      clearHideTimer();
      if (dragging) return;
      hideTimer = window.setTimeout(() => {
        hideTimer = undefined;
        setVisible(false);
      }, idleDelay);
    };

    const measure = () => {
      const scrollHeight = target.scrollHeight;
      const clientHeight = target.clientHeight;
      const maxScroll = scrollHeight - clientHeight;
      if (maxScroll <= 1) {
        clearHideTimer();
        setVisible(false);
        return null;
      }

      const cs = window.getComputedStyle(target);
      const borderTop = Number.parseFloat(cs.borderTopWidth) || 0;
      const borderRight = Number.parseFloat(cs.borderRightWidth) || 0;
      const borderBottom = Number.parseFloat(cs.borderBottomWidth) || 0;
      const insetTop = clampRadius(cs.borderTopRightRadius);
      const insetBottom = clampRadius(cs.borderBottomRightRadius);

      const host = track.offsetParent;
      let topPx: number;
      let rightPx: number;
      let heightPx: number;
      if (host instanceof HTMLElement && target.offsetParent === host) {
        topPx = target.offsetTop + borderTop + insetTop;
        rightPx = Math.max(0, host.clientWidth - (target.offsetLeft + target.offsetWidth - borderRight));
        heightPx = Math.max(0, target.offsetHeight - borderTop - borderBottom - insetTop - insetBottom);
      } else {
        const hostRect = host instanceof HTMLElement ? host.getBoundingClientRect() : null;
        const targetRect = target.getBoundingClientRect();
        topPx = (hostRect ? targetRect.top - hostRect.top : targetRect.top) + borderTop + insetTop;
        rightPx = hostRect ? Math.max(0, hostRect.right - targetRect.right + borderRight) : borderRight;
        heightPx = Math.max(0, targetRect.height - borderTop - borderBottom - insetTop - insetBottom);
      }

      if (heightPx <= 0) {
        setVisible(false);
        return null;
      }

      const thumbHeight = Math.min(heightPx, Math.max(MIN_THUMB_HEIGHT, (clientHeight / scrollHeight) * heightPx));
      const maxThumbY = Math.max(0, heightPx - thumbHeight);
      const ratio = Math.max(0, Math.min(1, target.scrollTop / maxScroll));
      const thumbY = ratio * maxThumbY;

      const trackTop = `${topPx}px`;
      const trackRight = `${rightPx}px`;
      const trackHeight = `${heightPx}px`;
      const nextThumbHeight = `${thumbHeight}px`;
      const nextThumbTransform = `translate3d(0, ${thumbY}px, 0)`;

      if (trackTop !== lastTrackTop) { lastTrackTop = trackTop; track.style.top = trackTop; }
      if (trackRight !== lastTrackRight) { lastTrackRight = trackRight; track.style.right = trackRight; }
      if (trackHeight !== lastTrackHeight) { lastTrackHeight = trackHeight; track.style.height = trackHeight; }
      if (nextThumbHeight !== lastThumbHeight) { lastThumbHeight = nextThumbHeight; thumb.style.height = nextThumbHeight; }
      if (nextThumbTransform !== lastThumbTransform) { lastThumbTransform = nextThumbTransform; thumb.style.transform = nextThumbTransform; }

      return { maxScroll, maxThumbY };
    };

    const onScroll = () => {
      if (!measure()) return;
      setVisible(true);
      scheduleHide();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !visible) return;
      const metrics = measure();
      if (!metrics || metrics.maxThumbY <= 0) return;
      event.preventDefault();
      event.stopPropagation();
      dragging = true;
      dragPointerId = event.pointerId;
      dragStartY = event.clientY;
      dragStartScrollTop = target.scrollTop;
      dragMaxScroll = metrics.maxScroll;
      dragMaxThumbY = metrics.maxThumbY;
      clearHideTimer();
      track.setAttribute('data-dragging', 'true');
      thumb.setPointerCapture(event.pointerId);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== dragPointerId) return;
      const deltaY = event.clientY - dragStartY;
      const nextTop = dragStartScrollTop + (deltaY / dragMaxThumbY) * dragMaxScroll;
      target.scrollTop = Math.max(0, Math.min(dragMaxScroll, nextTop));
    };

    const finishDrag = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== dragPointerId) return;
      dragging = false;
      dragPointerId = -1;
      track.removeAttribute('data-dragging');
      if (thumb.hasPointerCapture(event.pointerId)) thumb.releasePointerCapture(event.pointerId);
      scheduleHide();
    };

    const onResize = () => {
      if (visible) measure();
      else if (target.scrollHeight <= target.clientHeight + 1) setVisible(false);
    };

    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(target);

    target.addEventListener('scroll', onScroll, { passive: true });
    thumb.addEventListener('pointerdown', onPointerDown);
    thumb.addEventListener('pointermove', onPointerMove);
    thumb.addEventListener('pointerup', finishDrag);
    thumb.addEventListener('pointercancel', finishDrag);
    thumb.addEventListener('lostpointercapture', finishDrag);

    return () => {
      clearHideTimer();
      resizeObserver?.disconnect();
      target.removeEventListener('scroll', onScroll);
      thumb.removeEventListener('pointerdown', onPointerDown);
      thumb.removeEventListener('pointermove', onPointerMove);
      thumb.removeEventListener('pointerup', finishDrag);
      thumb.removeEventListener('pointercancel', finishDrag);
      thumb.removeEventListener('lostpointercapture', finishDrag);
      track.removeAttribute('data-visible');
      track.removeAttribute('data-dragging');
      if (addedClass) target.classList.remove(TARGET_CLASS);
    };
  }, [targetRef, idleDelay]);

  return (
    <div
      ref={trackRef}
      className={`overlay-scrollbar${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      <div ref={thumbRef} className="overlay-scrollbar-thumb" />
    </div>
  );
}

'use client';

import { useEffect, useRef } from 'react';
import { useOverlayScrollbarEnabled } from '@cuberoot/timer-ui/overlay-scrollbar';

const activeAttribute = 'data-site-scroll-active';
const elementIdleDelay = 450;
const viewportIdleDelay = 700;
const minThumbHeight = 32;
const trackInset = 8;

export default function SiteScrollbars() {
  return useOverlayScrollbarEnabled() ? <FloatingSiteScrollbars /> : null;
}

function FloatingSiteScrollbars() {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timers = new Map<Element, number>();
    const onScroll = (event: Event) => {
      const target = event.target === document ? document.scrollingElement : event.target;
      if (!(target instanceof Element) || target === document.documentElement) return;

      const previous = timers.get(target);
      if (previous === undefined) target.setAttribute(activeAttribute, '');
      else window.clearTimeout(previous);

      timers.set(target, window.setTimeout(() => {
        target.removeAttribute(activeAttribute);
        timers.delete(target);
      }, elementIdleDelay));
    };

    // Capture element scrolls; viewport scrolling uses the floating indicator below.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', onScroll, true);
      for (const [target, timer] of timers) {
        window.clearTimeout(timer);
        target.removeAttribute(activeAttribute);
      }
    };
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;

    let hideTimer: number | undefined;
    let visible = false;
    let dragging = false;
    let dragPointerId = -1;
    let dragStartY = 0;
    let dragStartScrollY = 0;
    let dragMaxScroll = 0;
    let dragMaxThumbY = 0;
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
      }, viewportIdleDelay);
    };

    const measure = () => {
      const scroller = document.scrollingElement;
      if (!scroller) return null;
      const clientHeight = window.innerHeight;
      const scrollHeight = scroller.scrollHeight;
      const maxScroll = scrollHeight - clientHeight;
      if (maxScroll <= 1) {
        clearHideTimer();
        setVisible(false);
        return null;
      }
      const trackHeight = Math.max(0, clientHeight - trackInset * 2);
      const thumbHeight = Math.min(trackHeight, Math.max(minThumbHeight, (clientHeight / scrollHeight) * trackHeight));
      const maxThumbY = Math.max(0, trackHeight - thumbHeight);
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      const thumbY = ratio * maxThumbY;

      const nextHeight = `${thumbHeight}px`;
      const nextTransform = `translate3d(0, ${thumbY}px, 0)`;
      if (nextHeight !== lastThumbHeight) { lastThumbHeight = nextHeight; thumb.style.height = nextHeight; }
      if (nextTransform !== lastThumbTransform) { lastThumbTransform = nextTransform; thumb.style.transform = nextTransform; }
      return { maxScroll, maxThumbY };
    };

    const onViewportScroll = () => {
      if (!measure()) return;
      setVisible(true);
      scheduleHide();
    };

    const onResize = () => {
      if (visible) measure();
      else {
        const scroller = document.scrollingElement;
        if (!scroller || scroller.scrollHeight <= window.innerHeight + 1) setVisible(false);
      }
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
      dragStartScrollY = window.scrollY;
      dragMaxScroll = metrics.maxScroll;
      dragMaxThumbY = metrics.maxThumbY;
      clearHideTimer();
      track.setAttribute('data-dragging', 'true');
      thumb.setPointerCapture(event.pointerId);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== dragPointerId) return;
      const deltaY = event.clientY - dragStartY;
      const nextY = dragStartScrollY + (deltaY / dragMaxThumbY) * dragMaxScroll;
      window.scrollTo({ top: Math.max(0, Math.min(dragMaxScroll, nextY)), behavior: 'instant' });
    };

    const finishDrag = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== dragPointerId) return;
      dragging = false;
      dragPointerId = -1;
      track.removeAttribute('data-dragging');
      if (thumb.hasPointerCapture(event.pointerId)) thumb.releasePointerCapture(event.pointerId);
      scheduleHide();
    };

    window.addEventListener('scroll', onViewportScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    thumb.addEventListener('pointerdown', onPointerDown);
    thumb.addEventListener('pointermove', onPointerMove);
    thumb.addEventListener('pointerup', finishDrag);
    thumb.addEventListener('pointercancel', finishDrag);
    thumb.addEventListener('lostpointercapture', finishDrag);

    return () => {
      clearHideTimer();
      window.removeEventListener('scroll', onViewportScroll);
      window.removeEventListener('resize', onResize);
      thumb.removeEventListener('pointerdown', onPointerDown);
      thumb.removeEventListener('pointermove', onPointerMove);
      thumb.removeEventListener('pointerup', finishDrag);
      thumb.removeEventListener('pointercancel', finishDrag);
      thumb.removeEventListener('lostpointercapture', finishDrag);
      track.removeAttribute('data-visible');
      track.removeAttribute('data-dragging');
    };
  }, []);

  return (
    <div ref={trackRef} className="overlay-scrollbar overlay-scrollbar--viewport" aria-hidden="true">
      <div ref={thumbRef} className="overlay-scrollbar-thumb" />
    </div>
  );
}

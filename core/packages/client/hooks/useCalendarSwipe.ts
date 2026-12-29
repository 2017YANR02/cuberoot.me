'use client';

import { useCallback, useEffect, useRef, type RefObject, type MouseEvent as ReactMouseEvent } from 'react';
import { bindHorizontalWheel } from '@cuberoot/timer-ui/horizontal-swipe';
import { trackpadPinchFactor } from '@/lib/cube-trackpad';

type TrackpadPinch = (factor: number, event: MouseEvent) => boolean;
type SafariPinchEvent = MouseEvent & { scale: number };

/** 时间网格和月历共用手势；保留旧页直到新页提交，两个画面同时移动。 */
export function useCalendarSwipe(container: RefObject<HTMLElement | null>, previous: () => void, next: () => void, pinch?: TrackpadPinch) {
  const navigation = useRef({ previous, next, pinch });
  const ignoreTapUntil = useRef(0);
  const cancelRef = useRef<() => void>(() => {});
  const readyRef = useRef<() => void>(() => {});
  const dragTransition = useRef<(direction: number) => void>(() => {});
  const onPageReady = useCallback(() => readyRef.current(), []);
  const trackpadZoomEnabled = pinch !== undefined;
  useEffect(() => { navigation.current = { previous, next, pinch }; }, [previous, next, pinch]);

  useEffect(() => {
    const root = container.current;
    if (!root) return;
    let gesture: { id: number; x: number; y: number; at: number; horizontal: boolean } | null = null;
    let offset = 0;
    let animations: Animation[] = [];
    let backdrop: HTMLElement | null = null;
    let outgoing: HTMLElement | null = null;
    let frame = 0;
    let settling = false;
    let disposed = false;
    let safariScale: number | null = null;
    const content = () => root.querySelector<HTMLElement>('.cal-swipe-content:not([data-swipe-snapshot])');
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 只复制已画好的 DOM，不挂载第二个 FullCalendar 或加载第二份事件。
    // cloneNode 不保留滚动位置；同步 scroller，避免旧画面闪回午夜。
    const snapshot = (element: HTMLElement, layer: 'backdrop' | 'outgoing' | 'incoming') => {
      const copy = element.cloneNode(true) as HTMLElement;
      // A drag preview belongs to the destination only. A copied mirror must
      // also stay out of FullCalendar's document-wide live-mirror lookup.
      const landing = copy.querySelector('.fc-event-mirror');
      if (layer === 'incoming' && landing) {
        copy.querySelectorAll('.fc-event-dragging:not(.fc-event-mirror)').forEach(node => node.remove());
        copy.querySelectorAll('.fc-event-mirror').forEach(node => node.classList.remove('fc-event-mirror'));
      } else if (layer !== 'incoming') {
        copy.querySelectorAll('.fc-event-dragging, .fc-event-mirror').forEach(node => node.remove());
      }
      copy.dataset.swipeSnapshot = layer;
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      copy.removeAttribute('id');
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      Object.assign(copy.style, {
        position: 'absolute', left: `${element.offsetLeft}px`, top: `${element.offsetTop}px`,
        width: `${element.offsetWidth}px`, height: `${element.offsetHeight}px`,
        margin: '0', transform: '', opacity: '1', pointerEvents: 'none',
        zIndex: layer === 'backdrop' ? '1' : '2',
      });
      root.append(copy);
      const scrollers = copy.querySelectorAll<HTMLElement>('.fc-scroller');
      element.querySelectorAll<HTMLElement>('.fc-scroller').forEach((source, index) => {
        scrollers[index].scrollTop = source.scrollTop;
        scrollers[index].scrollLeft = source.scrollLeft;
      });
      return copy;
    };
    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      readyRef.current = () => {};
      animations.forEach(animation => animation.cancel());
      animations = [];
      const element = content();
      if (element) { element.style.transform = ''; element.style.opacity = ''; }
      backdrop?.remove();
      outgoing?.remove();
      backdrop = outgoing = null;
      root.classList.remove('cal-swipe-active');
      offset = 0;
      settling = false;
      ignoreTapUntil.current = performance.now() + 120;
    };
    const animate = (element: HTMLElement, from: number, to: number, duration: number) => {
      const animation = element.animate([
        { transform: `translate3d(${from}px,0,0)` }, { transform: `translate3d(${to}px,0,0)` },
      ], { duration, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      animations.push(animation);
      return animation;
    };
    // Animate visual copies so FullCalendar can hit-test the live grid even
    // when the pointer is released halfway through the slide.
    dragTransition.current = direction => {
      reset();
      const element = content();
      if (!element || reduced()) return;
      const width = element.offsetWidth;
      root.classList.add('cal-swipe-active');
      outgoing = snapshot(element, 'outgoing');
      outgoing.style.zIndex = '4';
      settling = true;
      readyRef.current = () => {
        readyRef.current = () => {};
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (!outgoing) return;
          backdrop = snapshot(element, 'incoming');
          backdrop.style.zIndex = '4';
          const oldPage = animate(outgoing, 0, -direction * width, 320);
          const newPage = animate(backdrop, direction * width, 0, 320);
          oldPage.startTime = newPage.startTime = document.timeline.currentTime;
          void newPage.finished.then(reset, () => {});
        });
      };
    };
    const cancel = () => {
      gesture = null;
      if (settling) return;
      if (!offset) { reset(); return; }
      cancelAnimationFrame(frame);
      frame = 0;
      settling = true;
      const element = content();
      if (!element || reduced()) { reset(); return; }
      void animate(element, offset, 0, 140).finished.then(() => { if (!disposed) reset(); }, () => {});
    };
    cancelRef.current = cancel;
    const ignore = 'input, textarea, select, button:not([data-calendar-day]), [contenteditable], .fc-popover, .fc-event-resizer, .cal-mobile-months';
    const detachWheel = bindHorizontalWheel(root, () => ({
      threshold: 60,
      accepts: target => !gesture && !settling && safariScale === null && !target.closest(ignore),
      onSwipe: direction => {
        if (direction === 'left') navigation.current.next();
        else navigation.current.previous();
      },
    }));
    const start = (event: TouchEvent) => {
      if (settling) return;
      gesture = null;
      if (event.touches.length !== 1) return;
      if ((event.target as Element).closest(ignore)) return;
      const touch = event.touches[0];
      gesture = { id: touch.identifier, x: touch.clientX, y: touch.clientY, at: performance.now(), horizontal: false };
    };
    const move = (event: TouchEvent) => {
      if (!gesture) return;
      if (event.touches.length !== 1 || (!gesture.horizontal && performance.now() - gesture.at >= 500)) { cancel(); return; }
      const touch = event.touches[0];
      const dx = touch.clientX - gesture.x;
      const dy = Math.abs(touch.clientY - gesture.y);
      if (!gesture.horizontal) {
        if (Math.max(Math.abs(dx), dy) < 10) return;
        if (Math.abs(dx) < dy * 1.5) { cancel(); return; }
        gesture.horizontal = true;
        const element = content();
        if (element && !reduced()) {
          backdrop = snapshot(element, 'backdrop');
          root.classList.add('cal-swipe-active');
        }
      }
      if (!event.cancelable) { cancel(); return; }
      event.preventDefault();
      ignoreTapUntil.current = performance.now() + 700;
      offset = Math.max(-root.clientWidth, Math.min(root.clientWidth, dx));
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        const element = content();
        if (element && !reduced()) element.style.transform = `translate3d(${offset}px,0,0)`;
      });
    };
    const end = (event: TouchEvent) => {
      const swipe = gesture;
      if (!swipe?.horizontal) { gesture = null; return; }
      const touch = Array.from(event.changedTouches).find(item => item.identifier === swipe.id);
      if (!touch || event.touches.length) { cancel(); return; }
      const dx = touch.clientX - swipe.x;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(touch.clientY - swipe.y) * 1.5) { cancel(); return; }
      gesture = null;
      settling = true;
      cancelAnimationFrame(frame);
      frame = 0;
      ignoreTapUntil.current = Infinity;
      const direction = dx < 0 ? -1 : 1;
      const element = content();
      const motion = !!element && !reduced();
      if (motion) {
        const width = element.offsetWidth;
        outgoing = snapshot(element, 'outgoing');
        outgoing.style.transform = `translate3d(${offset}px,0,0)`;
        element.style.opacity = '0';
        element.style.transform = `translate3d(${-direction * width + offset}px,0,0)`;
        // 调用方在新日期 DOM 提交后通知；等待期间旧画面仍完全覆盖视口。
        readyRef.current = () => {
          readyRef.current = () => {};
          frame = requestAnimationFrame(() => {
            frame = 0;
            const incoming = content();
            if (!incoming || !outgoing || disposed) { reset(); return; }
            incoming.style.opacity = '1';
            const duration = Math.max(120, 220 * (1 - Math.abs(offset) / width));
            const oldAnimation = animate(outgoing, offset, direction * width, duration);
            const newAnimation = animate(incoming, -direction * width + offset, 0, duration);
            const startTime = document.timeline.currentTime;
            oldAnimation.startTime = startTime;
            newAnimation.startTime = startTime;
            void newAnimation.finished.then(() => { if (!disposed) reset(); }, () => {});
          });
        };
      }
      // 等原 touch 收尾，避免 FullCalendar 将松手当作新建/拖动。
      queueMicrotask(() => {
        if (disposed) return;
        try {
          if (direction < 0) navigation.current.next();
          else navigation.current.previous();
          if (!motion) reset();
        } catch (error) { reset(); throw error; }
      });
    };
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey || !event.cancelable || event.defaultPrevented || event.buttons || event.altKey || event.metaKey || event.shiftKey || gesture || settling) return;
      if (event.target instanceof Element && event.target.closest('.fc-popover, input, textarea, select, [contenteditable]')) return;
      const factor = trackpadPinchFactor(event);
      if (factor !== null && (safariScale !== null || navigation.current.pinch?.(factor, event))) event.preventDefault();
    };
    const safariStart = (event: Event) => {
      if (gesture || settling || !event.cancelable || !matchMedia('(any-hover: hover)').matches) return;
      if (navigation.current.pinch?.(1, event as SafariPinchEvent)) {
        safariScale = 1;
        event.preventDefault();
      }
    };
    const safariChange = (event: Event) => {
      if (safariScale === null) return;
      const pinchEvent = event as SafariPinchEvent;
      if (event.cancelable) event.preventDefault();
      if (!Number.isFinite(pinchEvent.scale) || pinchEvent.scale <= 0) return;
      navigation.current.pinch?.(pinchEvent.scale / safariScale, pinchEvent);
      safariScale = pinchEvent.scale;
    };
    const safariEnd = () => { safariScale = null; };
    root.addEventListener('touchstart', start, { capture: true, passive: true });
    root.addEventListener('touchmove', move, { capture: true, passive: false });
    root.addEventListener('touchend', end, { capture: true });
    root.addEventListener('touchcancel', cancel, { capture: true });
    if (trackpadZoomEnabled) {
      root.addEventListener('wheel', wheel, { passive: false });
      root.addEventListener('gesturestart', safariStart, { passive: false });
      root.addEventListener('gesturechange', safariChange, { passive: false });
      root.addEventListener('gestureend', safariEnd);
    }
    return () => {
      disposed = true;
      detachWheel();
      dragTransition.current = () => {};
      root.removeEventListener('touchstart', start, true);
      root.removeEventListener('touchmove', move, true);
      root.removeEventListener('touchend', end, true);
      root.removeEventListener('touchcancel', cancel, true);
      if (trackpadZoomEnabled) {
        root.removeEventListener('wheel', wheel);
        root.removeEventListener('gesturestart', safariStart);
        root.removeEventListener('gesturechange', safariChange);
        root.removeEventListener('gestureend', safariEnd);
      }
      reset();
      cancelRef.current = () => {};
    };
  }, [container, trackpadZoomEnabled]);

  return {
    ignoreTapUntil,
    onPageReady,
    beginDragTransition: (direction: number) => dragTransition.current(direction),
    cancelSwipe: () => cancelRef.current(),
    onClickCapture: (event: ReactMouseEvent) => {
      if (event.detail !== 0 && performance.now() < ignoreTapUntil.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };
}

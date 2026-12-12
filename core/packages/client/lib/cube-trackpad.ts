export { isTrackpadSwipe } from '@cuberoot/puzzle-render-core/engine/viewControls';

/** Desktop browsers deliver trackpad pinch as a Ctrl+wheel event. Chromium
 * uses 100 pixels per unit of logarithmic scale. A zero delta can begin a pinch. */
export function trackpadPinchFactor(event: WheelEvent): number | null {
  if (!event.ctrlKey || event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || !Number.isFinite(event.deltaY)) return null;
  return Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) / 100);
}

/** Route a trackpad gesture to its target once, including on browsers that emit both event types. */
export function bindTrackpadZoom(
  handle: HTMLElement,
  onPinch: (factor: number, point: { clientX?: number; clientY?: number }) => void,
  onScroll: (event: WheelEvent) => void,
  accepts?: (event: Event) => boolean,
) {
  let gestureScale: number | null = null;
  function consumeZoom(event: Event) {
    event.preventDefault();
    event.stopPropagation();
  }
  function onWheel(event: WheelEvent) {
    if (event.defaultPrevented || accepts?.(event) === false) return;
    const factor = trackpadPinchFactor(event);
    // WebKit can also send scroll deltas during a native pinch. Neither orbit
    // nor a second zoom should leak through while gesturechange owns it.
    if (gestureScale !== null || factor !== null) {
      consumeZoom(event);
      if (gestureScale === null && factor !== null && factor !== 1) onPinch(factor, event);
      return;
    }
    onScroll(event);
  }
  function startGesture(event: Event) {
    if (event.defaultPrevented || accepts?.(event) === false) return;
    consumeZoom(event);
    gestureScale = 1;
  }
  function changeGesture(event: Event) {
    if (gestureScale === null) return;
    consumeZoom(event);
    const gesture = event as Event & { scale: number; clientX?: number; clientY?: number };
    const { scale } = gesture;
    if (!Number.isFinite(scale) || scale <= 0 || scale === gestureScale) return;
    onPinch(scale / gestureScale, gesture);
    gestureScale = scale;
  }
  function endGesture(event: Event) {
    if (gestureScale === null) return;
    consumeZoom(event);
    gestureScale = null;
  }
  handle.addEventListener('wheel', onWheel, { passive: false });
  handle.addEventListener('gesturestart', startGesture, { passive: false });
  handle.addEventListener('gesturechange', changeGesture, { passive: false });
  handle.addEventListener('gestureend', endGesture, { passive: false });
  return () => {
    handle.removeEventListener('wheel', onWheel);
    handle.removeEventListener('gesturestart', startGesture);
    handle.removeEventListener('gesturechange', changeGesture);
    handle.removeEventListener('gestureend', endGesture);
  };
}

/** Normalize mouse notches and high-resolution wheels into reciprocal zoom
 * steps. One large event should not throw the puzzle out of the frame. */
export function wheelZoomFactor(event: WheelEvent): number {
  const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 120 : 1);
  return Number.isFinite(pixels) ? Math.exp(-Math.max(-120, Math.min(120, pixels)) / 1000) : 1;
}

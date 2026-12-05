import { readEntryNavigationBack } from './entry-navigation';

/** Safari sometimes delivers the entire edge drag to the document. Handle only
 * a cancellable horizontal drag on a page with a recorded in-tab entry. */
export function installEdgeBackGesture(): () => void {
  if (window.top !== window || !window.matchMedia?.('(pointer: coarse)').matches
    || !window.CSS?.supports?.('-webkit-touch-callout', 'none')) return () => {};

  let start: { x: number; y: number; furthestX: number; href: string } | null = null;
  let claimed = false;
  function reset() {
    start = null;
    claimed = false;
  }
  function move(event: TouchEvent) {
    if (!start) return;
    const touch = event.touches[0];
    if (event.touches.length !== 1 || !touch || event.defaultPrevented || !event.cancelable) return reset();
    start.furthestX = Math.max(start.furthestX, touch.clientX);
    const dx = touch.clientX - start.x;
    const dy = Math.abs(touch.clientY - start.y);
    if (!claimed && Math.max(Math.abs(dx), dy) < 8) return;
    if (!claimed && dx <= dy * 1.5) return reset();
    event.preventDefault();
    claimed = event.defaultPrevented;
  }
  function begin(event: TouchEvent) {
    reset();
    const touch = event.touches[0];
    if (!touch || touch.clientX > 20 || event.touches.length !== 1 || event.defaultPrevented
      || !readEntryNavigationBack() || !(event.target instanceof Element)) return;
    if (event.target.closest('input, textarea, select, video, canvas, [contenteditable="true"], [role="slider"], [role="dialog"], dialog')
      || document.querySelector('dialog[open], [aria-modal="true"]:not([aria-hidden="true"])')) return;
    for (let el: Element | null = event.target; el && el !== document.body; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (style.touchAction === 'none'
        || (el.scrollWidth > el.clientWidth + 1 && /^(auto|scroll)$/.test(style.overflowX))) return;
    }
    start = { x: touch.clientX, y: touch.clientY, furthestX: touch.clientX, href: location.href };
  }
  function end(event: TouchEvent) {
    const touch = event.changedTouches[0];
    const back = start && claimed && touch && event.touches.length === 0 && !event.defaultPrevented
      && start.furthestX - touch.clientX <= 24
      && location.href === start.href && touch.clientX - start.x >= Math.min(96, innerWidth * 0.25)
      && touch.clientX - start.x > Math.abs(touch.clientY - start.y) * 1.5;
    reset();
    if (back) window.history.back();
  }
  document.addEventListener('touchstart', begin, { passive: true });
  // WebKit decides whether scrolling can be cancelled before touchstart.
  document.addEventListener('touchmove', move, { passive: false });
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', reset);
  window.addEventListener('pagehide', reset);
  return () => {
    reset();
    document.removeEventListener('touchstart', begin);
    document.removeEventListener('touchmove', move);
    document.removeEventListener('touchend', end);
    document.removeEventListener('touchcancel', reset);
    window.removeEventListener('pagehide', reset);
  };
}

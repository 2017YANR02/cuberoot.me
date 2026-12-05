// FullCalendar keeps tracking a touch on its original target even after a
// range change detaches that event card. Follow the same target for cleanup.
export function watchWeekDrag(grid: HTMLElement, card: HTMLElement, start: MouseEvent, turn: (direction: number) => void) {
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  const touch = 'touches' in start ? (start as unknown as TouchEvent).touches[0] : undefined;
  const startX = touch?.clientX ?? start.clientX;
  const cardBounds = card.getBoundingClientRect();
  // Measure the date columns, excluding the time axis on the left.
  const firstDay = grid.querySelector('.fc-timegrid-col[data-date]');
  const lastDay = grid.querySelector('.fc-timegrid-col[data-date]:last-child');
  const bounds = grid.getBoundingClientRect();
  const left = Math.max(0, bounds.left, firstDay?.getBoundingClientRect().left ?? bounds.left);
  const right = Math.min(window.innerWidth, bounds.right, lastDay?.getBoundingClientRect().right ?? bounds.right);
  let direction = 0;
  let repeating = false;
  let timer = 0;

  function move(x: number, y: number) {
    const dx = x - startX;
    const cardLeft = cardBounds.left + dx;
    const cardRight = cardBounds.right + dx;
    let next = 0;
    if (y >= bounds.top && y <= bounds.bottom) {
      if (dx < -8 && cardLeft <= left + 16) next = -1;
      else if (dx > 8 && cardRight >= right - 16) next = 1;
    }
    if (next !== direction) {
      window.clearTimeout(timer);
      direction = next;
      repeating = false;
      if (next) timer = window.setTimeout(flip, 300);
    }
    if (!repeating && ((next < 0 && cardLeft <= left) || (next > 0 && cardRight >= right))) flip();
  }

  function flip() {
    if (!direction || controller.signal.aborted) return;
    window.clearTimeout(timer);
    repeating = true;
    turn(direction);
    if (!controller.signal.aborted) timer = window.setTimeout(flip, 800);
  }

  const stop = () => {
    window.clearTimeout(timer);
    controller.abort();
  };
  if ('touches' in start && start.target) {
    const target = start.target;
    target.addEventListener('touchmove', (event) => {
      const { touches } = event as TouchEvent;
      if (touches.length === 1) move(touches[0].clientX, touches[0].clientY);
      else stop();
    }, options);
    target.addEventListener('touchend', stop, options);
    target.addEventListener('touchcancel', stop, options);
  } else {
    document.addEventListener('mousemove', event => move(event.clientX, event.clientY), options);
    document.addEventListener('mouseup', stop, options);
  }
  window.addEventListener('blur', stop, options);
  return stop;
}

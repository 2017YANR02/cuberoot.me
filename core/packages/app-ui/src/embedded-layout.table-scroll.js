// Runs in the site and in installed WebViews, including older site builds.
// The DOM marker is shared across WebKit's isolated script worlds.
(() => {
  if (typeof document === 'undefined' || typeof TouchEvent === 'undefined') return;
  function install() {
    const root = document.documentElement;
    if (root.hasAttribute('data-table-axis-lock')) return;
    root.setAttribute('data-table-axis-lock', '');

    let drag;
    let momentum;
    const stop = () => {
      drag?.host.removeEventListener('touchmove', move, true);
      drag = undefined;
      if (momentum) cancelAnimationFrame(momentum);
      momentum = undefined;
    };

    function start(event) {
      stop();
      if (event.touches.length !== 1) return;
      const target = event.target;
      if (!target.closest || target.closest('input,textarea,select,[contenteditable],canvas,[role="slider"]')) return;
      const host = target.closest('.sticky-scroll, .sticky-scroll-mobile, .wp-table-scroll, .wse-table-wrapper, .wca-stats-table-wrapper, [data-table-scroll]');
      if (!host || host.scrollWidth <= host.clientWidth || !/auto|scroll/.test(getComputedStyle(host).overflowX)) return;
      const { clientX, clientY } = event.touches[0];
      drag = { host, x: clientX, y: clientY, left: host.scrollLeft,
        horizontal: false, lastX: clientX, time: event.timeStamp, velocity: 0 };
      // Only the table under this finger needs a cancellable listener.
      host.addEventListener('touchmove', move, { capture: true, passive: false });
    }

    function move(event) {
      if (!drag || event.touches.length !== 1 || event.defaultPrevented) return stop();
      const { clientX, clientY } = event.touches[0];
      const dx = clientX - drag.x;
      if (!drag.horizontal) {
        const dy = Math.abs(clientY - drag.y);
        if (Math.max(Math.abs(dx), dy) < 10) return;
        // Prefer native page scrolling when the initial direction is ambiguous.
        if (Math.abs(dx) < dy * 1.5) return stop();
        drag.horizontal = true;
      }
      if (event.cancelable) event.preventDefault();
      const elapsed = event.timeStamp - drag.time;
      if (elapsed > 0) drag.velocity = (drag.lastX - clientX) / elapsed;
      drag.lastX = clientX;
      drag.time = event.timeStamp;
      drag.host.scrollLeft = drag.left - dx;
    }

    function end(event) {
      if (!drag) return;
      const { host, velocity, horizontal, time } = drag;
      stop();
      if (!horizontal || event.timeStamp - time > 80 || Math.abs(velocity) < 0.15
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      // A short glide for horizontal flicks only. Any new press stops it.
      const start = performance.now();
      const left = host.scrollLeft;
      const distance = Math.max(-3, Math.min(3, velocity)) * 120;
      const glide = now => {
        if (!host.isConnected) return;
        const progress = Math.min(1, Math.max(0, now - start) / 360);
        host.scrollLeft = left + distance * (1 - (1 - progress) ** 3);
        if (progress < 1) momentum = requestAnimationFrame(glide);
      };
      momentum = requestAnimationFrame(glide);
    }

    const capture = { passive: true, capture: true };
    document.addEventListener('touchstart', start, capture);
    document.addEventListener('touchend', end, capture);
    document.addEventListener('touchcancel', stop, capture);
    window.addEventListener('pagehide', stop);
    window.addEventListener('blur', stop);
  }
  if (document.documentElement) install();
  else document.addEventListener('DOMContentLoaded', install, { once: true });
})();

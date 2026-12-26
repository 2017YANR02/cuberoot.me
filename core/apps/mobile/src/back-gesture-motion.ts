import './back-gesture-motion.css';

/** The native recognizer owns navigation. Scrub only the visible content so the
 * installed navigation bar and the page underneath a dialog stay in place. */
export function installBackGestureMotion(getSurface: () => HTMLElement | null) {
  let surface: HTMLElement | null = null;
  let drag: Animation | undefined;
  let direction = 1;
  let transition: ViewTransition | undefined;
  let legacyExit: Animation | undefined;
  const duration = 220;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function reset() {
    drag?.cancel();
    drag = undefined;
    surface = null;
  }

  function cancel() {
    if (!drag || reduced.matches) return reset();
    const returning = drag;
    returning.reverse();
    void returning.finished.then(() => {
      if (drag === returning) reset();
    }, () => {});
  }

  function motion(event: Event) {
    const { phase, progress } = event as Event & { phase: string; progress: number };
    if (phase === 'start') {
      reset();
      direction = 1;
      if (!transition && !legacyExit && !reduced.matches) surface = getSurface();
    } else if (phase === 'cancel') {
      cancel();
    } else if (phase === 'move' && surface?.isConnected && Number.isFinite(progress)) {
      if (!drag && progress !== 0) {
        direction = Math.sign(progress);
        drag = surface.animate([
          { transform: 'translateX(0)' },
          { transform: 'translateX(' + direction * 70 + '%)' },
        ], { duration, fill: 'both', composite: 'add' });
        drag.pause();
      }
      if (drag) drag.currentTime = duration * Math.min(1, Math.max(0, direction * progress));
    }
  }

  let pendingLegacyBack: (() => void) | undefined;

  function flushLegacyBack() {
    const run = pendingLegacyBack;
    pendingLegacyBack = undefined;
    legacyExit = undefined;
    reset();
    run?.();
  }

  function commit(back: () => void) {
    if (legacyExit) {
      // A second Back during the short exit is a real second request. Flush the first
      // callback synchronously in order before invoking the second.
      const running = legacyExit;
      flushLegacyBack();
      running.finish();
      back();
      return;
    }
    const outgoing = surface ?? getSurface();
    if (!outgoing?.isConnected || transition || reduced.matches) {
      reset();
      back();
      return;
    }
    if (!document.startViewTransition) {
      // Older WebViews have no snapshot transition. Finish the gesture on the
      // live surface while it is still mounted, then hand off to navigation.
      pendingLegacyBack = back;
      legacyExit = outgoing.animate([
        { transform: 'translateX(0)' },
        { transform: 'translateX(' + direction * 12 + '%)' },
      ], { duration: 120, easing: 'ease-out', composite: 'add' });
      const finish = () => {
        if (pendingLegacyBack !== back) return;
        flushLegacyBack();
      };
      void legacyExit.finished.then(finish, finish);
      return;
    }
    // Capture the outgoing pixels before dispatching Back. This also works for
    // cross-origin tool frames without copying their DOM or reloading the page.
    const name = direction < 0 ? 'back-slide-left' : 'back-slide-right';
    const previousName = outgoing.style.viewTransitionName;
    outgoing.style.viewTransitionName = name;
    const root = document.documentElement;
    root.dataset.backTransition = '';
    transition = document.startViewTransition(() => {
      outgoing.style.viewTransitionName = previousName;
      reset();
      back();
    });
    void transition.ready.catch(() => {});
    const clear = () => {
      delete root.dataset.backTransition;
      transition = undefined;
      direction = 1;
    };
    void transition.finished.then(clear, clear);
  }

  window.addEventListener('cuberoot:back-motion', motion);
  window.addEventListener('pagehide', reset);
  return { commit, remove() {
    window.removeEventListener('cuberoot:back-motion', motion);
    window.removeEventListener('pagehide', reset);
    pendingLegacyBack = undefined;
    legacyExit?.cancel();
    legacyExit = undefined;
    transition?.skipTransition();
    reset();
  } };
}

import { fetchInstalledCommunityAvailability, INSTALLED_COMMUNITY_POLICY_PATH } from '@cuberoot/shared/installed-content';

/**
 * A WebView can accept a ticket, lose its cookie and request a fresh ticket
 * with a new ID immediately. Allow one recovery per frame and account within
 * the acknowledgement window. A deliberate new visit starts fresh.
 */
export function createWebSessionGuard(windowMs: number) {
  let last: { frame: Window; uid: number; started: number; retried: boolean; acknowledged: boolean } | undefined;
  return {
    reset() { last = undefined; },
    request(frame: Window, uid: number) {
      const now = performance.now();
      if (last?.frame !== frame || last.uid !== uid || now - last.started >= windowMs) {
        last = { frame, uid, started: now, retried: false, acknowledged: false };
        return 'accept';
      }
      if (last.retried) return 'deny';
      last.retried = true;
      return last.acknowledged ? 'recover' : 'accept';
    },
    acknowledge(frame: Window, uid: number) {
      if (last?.frame === frame && last.uid === uid) last.acknowledged = true;
    },
  };
}

/** Yield to the local timer, including when a solve begins during idle scheduling. */
export function scheduleWebPreload(delayMs: number, canLoad: () => boolean, load: () => void) {
  let timer: number | undefined;
  let idle: number | undefined;
  let frame: number | undefined;
  const run = () => {
    if (canLoad()) load();
    else timer = window.setTimeout(schedule, delayMs || 650);
  };
  const schedule = () => {
    if (typeof window.requestIdleCallback === 'function') {
      idle = window.requestIdleCallback(run, { timeout: 600 });
    } else {
      run();
    }
  };
  if (delayMs > 0) timer = window.setTimeout(schedule, delayMs);
  else frame = requestAnimationFrame(() => { frame = requestAnimationFrame(run); });
  return () => {
    window.clearTimeout(timer);
    if (frame !== undefined) cancelAnimationFrame(frame);
    if (idle !== undefined) window.cancelIdleCallback?.(idle);
  };
}

export function startWebSurfaceHandshake(
  postInit: () => void,
  retryMs: number,
  maxAttempts: number,
  onExhausted?: () => void,
  unconfirmedEntry?: { origin: string; onUnavailable: () => void },
): () => void {
  let attempts = 0;
  let probe: AbortController | undefined;
  let timer: ReturnType<typeof globalThis.setInterval> | null = null;
  let deadline: ReturnType<typeof globalThis.setTimeout> | undefined;
  const stop = () => {
    probe?.abort();
    if (timer !== null) globalThis.clearInterval(timer);
    timer = null;
    globalThis.clearTimeout(deadline);
  };
  const send = () => {
    attempts += 1;
    postInit();
    // Browsers dispatch iframe load even for a 503. Only check the credential-free
    // endpoint if a loaded entry still hasn't responded after two messages.
    if (unconfirmedEntry && attempts === 3) {
      probe = new AbortController();
      const { signal } = probe;
      void fetchInstalledCommunityAvailability(unconfirmedEntry.origin + INSTALLED_COMMUNITY_POLICY_PATH, signal)
        .then(result => {
          // Both true and false are valid replies. This is never a permission check.
          if (!signal.aborted && result === null) unconfirmedEntry.onUnavailable();
        });
    }
    if (attempts >= maxAttempts) {
      stop();
      // Give the final message the same response window as earlier attempts.
      if (onExhausted) deadline = globalThis.setTimeout(onExhausted, retryMs);
    }
  };
  send();
  if (attempts < maxAttempts) timer = globalThis.setInterval(send, retryMs);
  return stop;
}

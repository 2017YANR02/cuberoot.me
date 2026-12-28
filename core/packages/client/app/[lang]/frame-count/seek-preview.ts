// The video has already been positioned at the requested frame. Only cover it
// while paused, and never wait indefinitely for an optional WebCodecs bitmap.
export function requestPausedPreview(
  video: Pick<HTMLVideoElement, 'paused'>,
  current: () => boolean,
  draw: () => boolean,
  fallback: () => void,
) {
  let raf = 0;
  let remaining = 120;
  const attempt = () => {
    if (!current()) return;
    if (!video.paused) return fallback();
    if (draw()) return;
    if (--remaining === 0) return fallback();
    raf = requestAnimationFrame(attempt);
  };
  attempt();
  return () => cancelAnimationFrame(raf);
}

// A no-op seek (notably rewinding to frame zero) may never dispatch seeked.
// Stop waiting on a missing event and let subsequent previews cancel this one.
export function finishFrameHold(
  video: Pick<HTMLVideoElement, 'currentTime' | 'seeking' | 'addEventListener' | 'removeEventListener'>,
  seconds: number,
  reveal: () => void,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(timer);
    video.removeEventListener('seeked', finish);
  };
  function finish() {
    cancel();
    reveal();
  }
  if (video.currentTime !== seconds) video.currentTime = seconds;
  if (!video.seeking) reveal();
  else {
    video.addEventListener('seeked', finish);
    timer = setTimeout(finish, 500);
  }
  return cancel;
}

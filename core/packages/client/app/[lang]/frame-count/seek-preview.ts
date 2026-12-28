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

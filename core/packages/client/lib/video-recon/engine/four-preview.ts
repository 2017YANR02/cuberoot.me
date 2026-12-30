import { createLiveFourFocus } from '../multi/four-focus';

/** Paint a separate viewfinder layer. It must never become a recording
 * source: the second pass still needs the unmodified, wider field of view. */
export function startFourPreview(video: HTMLVideoElement, overlay: HTMLCanvasElement) {
  const buffer = document.createElement('canvas');
  const small = buffer.getContext('2d', {willReadFrequently: true});
  const ctx = overlay.getContext('2d');
  if (!small || !ctx) return;
  const track = createLiveFourFocus();
  const useFrames = typeof video.requestVideoFrameCallback === 'function';
  const color = getComputedStyle(overlay).color;
  let handle = 0, last = -Infinity, closed = false;
  let enlarge = false, onLeft = true;
  const clear = () => ctx.clearRect(0, 0, overlay.width, overlay.height);
  const stop = () => {
    closed = true;
    if (useFrames) video.cancelVideoFrameCallback(handle);
    else cancelAnimationFrame(handle);
    clear();
    buffer.width = buffer.height = 0;
  };
  function paint(time: number) {
    if (!small || !ctx) return;
    const w = video.videoWidth, h = video.videoHeight;
    if (!w || !h || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    // Do not try to consume a high-speed stream at capture frequency.
    if (time >= last && time - last < 1 / 30 - .001) return;
    last = time;
    const scale = Math.min(1, 384 / Math.max(w, h));
    const width = Math.max(1, Math.round(w * scale)), height = Math.max(1, Math.round(h * scale));
    if (buffer.width !== width || buffer.height !== height) {
      buffer.width = width;
      buffer.height = height;
      small.imageSmoothingQuality = 'medium';
      overlay.width = width * 3;
      overlay.height = height * 3;
    }
    small.drawImage(video, 0, 0, width, height);
    const data = small.getImageData(0, 0, width, height).data;
    const result = track({width, height, data, time});
    clear();
    if (!result) { enlarge = false; return; }
    const {crop, held} = result;
    const W = overlay.width, H = overlay.height;
    const x = W * crop.x, y = H * crop.y, side = W * crop.width, high = H * crop.height;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    if (held) ctx.setLineDash([9, 6]);
    ctx.strokeRect(x, y, side, high);
    // Only add an enlargement when the subject is small. Place it on the
    // opposite side of the image and never cover the tracked region.
    const size = .42 * Math.min(W, H), margin = .035 * Math.min(W, H);
    // Hysteresis avoids flickering or switching sides on every small motion.
    enlarge = side < size * (enlarge ? .98 : .84);
    if (x < size + 2 * margin) onLeft = false;
    else if (x + side > W - size - 2 * margin) onLeft = true;
    const left = onLeft ? margin : W - margin - size;
    if (enlarge && (left + size < x || left > x + side || y > size + margin)) {
      ctx.drawImage(video, w * crop.x, h * crop.y, w * crop.width, h * crop.height,
        left, margin, size, size);
      ctx.strokeRect(left, margin, size, size);
    }
    ctx.restore();
  }
  function schedule() {
    if (closed) return;
    const update = (time: number) => {
      if (closed) return;
      // A transient read failure must not interrupt camera capture.
      try { paint(time); } catch { clear(); }
      schedule();
    };
    handle = useFrames
      ? video.requestVideoFrameCallback((_, metadata) => update(metadata.mediaTime))
      : requestAnimationFrame(() => update(video.currentTime));
  }
  schedule();
  return stop;
}

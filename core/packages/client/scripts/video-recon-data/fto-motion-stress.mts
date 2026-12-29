import type { PixelFrame } from '../../lib/video-recon/multi/types';

/** Development-only shake applied after video decode. The hand and its
 * occlusions are still the originals. A level adds up to 5.5% of the
 * shorter dimension per axis, 4 degrees of roll and 3% zoom variation.
 * No temporal interpolation, extra motion blur, or new reference video. */
export function shakeFtoFrame(frame: PixelFrame, level: number): PixelFrame {
  if (!level) return frame;
  const { width: w, height: h, time, data: src } = frame;
  const data = new Uint8ClampedArray(src.length);
  const t = time * Math.PI * 2, span = .055 * level * Math.min(w, h);
  const tx = span * (.66 * Math.sin(1.69*t) + .34 * Math.sin(4.63*t));
  const ty = span * (.65 * Math.sin(2.03*t + .51) + .35 * Math.sin(5.11*t));
  const roll = level * Math.PI / 45 * (.71 * Math.sin(1.21*t) + .29 * Math.cos(3.31*t));
  const zoom = 1 + level * .03 * Math.sin(1.43*t);
  const c = Math.cos(roll) / zoom, s = Math.sin(roll) / zoom;
  const cx = (w-1)/2, cy = (h-1)/2;
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - cx - tx, dy = y - cy - ty;
    const a = Math.max(0, Math.min(w - 1.001, cx + c*dx - s*dy));
    const b = Math.max(0, Math.min(h - 1.001, cy + s*dx + c*dy));
    const u = a|0, v = b|0, fx = a-u, fy = b-v;
    const i = (v*w + u)*4, j = i + w*4;
    for (let k = 0; k < 3; k++) {
      const top = (1-fx) * src[i+k] + fx * src[i+k+4];
      const bottom = (1-fx) * src[j+k] + fx * src[j+k+4];
      data[o++] = (1-fy) * top + fy * bottom;
    }
    data[o++] = 255;
  }
  return { ...frame, data };
}

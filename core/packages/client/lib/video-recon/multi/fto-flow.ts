import type { FtoFrame } from './fto-observation';

const still = { x: 0, y: 0, ratio: 1 };

/** Register a patch around the octahedron by coarse then fine block
 * matching. Clip large residuals from moving fingers and turning caps. */
function translation(a: FtoFrame, b: FtoFrame, x: number, y: number, scale: number) {
  const { width: w, height: h, data: src } = a, dst = b.data;
  const pitch = Math.max(2, Math.round(.3 * scale));
  const limit = Math.min(Math.round(.95 * scale), Math.floor(.19 * Math.min(w, h)));
  const pixels: number[] = [];
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
    const u = Math.round(x + i*pitch), v = Math.round(y + j*pitch);
    if (u >= limit && v >= limit && u < w-limit && v < h-limit) pixels.push(4 * (u + v*w));
  }
  if (pixels.length < 30) return still;
  function cost(dx: number, dy: number, step = 1) {
    const offset = 4 * (dy*w + dx);
    let total = 0;
    for (let i = 0; i < pixels.length; i += step) {
      const u = pixels[i], v = u + offset;
      total += Math.min(160, Math.abs(src[u] - dst[v]) +
        Math.abs(src[u+1] - dst[v+1]) + Math.abs(src[u+2] - dst[v+2]));
    }
    return total * step / pixels.length;
  }
  const initial = cost(0, 0);
  if (initial < 23) return still;
  const coarse = Math.max(2, Math.round(limit / 6));
  let cx = 0, cy = 0, best = cost(0, 0, 2);
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
    const dx = i*coarse, dy = j*coarse;
    if (Math.abs(dx) > limit || Math.abs(dy) > limit) continue;
    const value = cost(dx, dy, 2);
    if (value < best) { cx = dx; cy = dy; best = value; }
  }
  if (best > initial * .94) return still;
  let tx = 0, ty = 0;
  best = initial;
  for (let j = cy-coarse; j <= cy+coarse; j++) for (let i = cx-coarse; i <= cx+coarse; i++) {
    if (Math.abs(i) > limit || Math.abs(j) > limit) continue;
    const value = cost(i, j);
    if (value < best) { tx = i; ty = j; best = value; }
  }
  if (best > initial * .79 || Math.hypot(tx, ty) < scale * .05) return still;
  return { x: tx, y: ty, ratio: best / initial };
}

/** Individual face turns also shift colours. Require sizeable coherent
 * motion across the clip before compensating the camera trajectory. */
export function cameraShifts(frames: FtoFrame[], scale: number) {
  const offsets = [still];
  let anchor = frames.find(f => f.seed)?.seed;
  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i-1];
    anchor = prev.seed ?? anchor;
    offsets.push(translation(prev, frames[i], anchor?.x ?? prev.width/2, anchor?.y ?? prev.height/2, scale));
  }
  const heavy = offsets.filter(p => Math.hypot(p.x, p.y) > scale * .32).length;
  const residual = offsets.reduce((sum, p) => sum + p.ratio, 0);
  if (heavy > .18 * frames.length && residual < .73 * frames.length) return offsets;
}

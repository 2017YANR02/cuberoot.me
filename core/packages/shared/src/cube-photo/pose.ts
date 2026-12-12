/** Fit unordered sticker detections to a pinhole projection of three
 * adjoining 3×3 grids. Shared between the browser and the offline benchmark. */
import type { CubeCorners, Point } from './geometry';
import { COLOR_ORDER, recoverLastLayer, sampleLastLayer, type CubeColor } from './recognize';
import type { PhotoPixels } from './detect';

interface Detection {
  box: [number, number, number, number] | null;
  stickers: { x: number; y: number; color: string; score: number }[];
}
export interface PhotoPose {
  corners: CubeCorners;
  visible: (CubeColor | undefined)[];
  front?: CubeColor;
  right?: CubeColor;
}
type Vec = [number, number, number];
const vertices: Vec[] = [[-1,1,1], [-1,-1,1], [1,-1,1], [1,1,1], [-1,-1,-1], [1,-1,-1], [1,1,-1]];
const centers: Vec[] = Array.from({ length: 27 }, (_, i) => {
  const u = ((i % 3) - 1) * 2 / 3, v = (1 - Math.floor((i % 9) / 3)) * 2 / 3;
  return i < 9 ? [u,v,1] : i < 18 ? [u,-1,v] : [1,u,v];
});

function camera([azimuth, elevation, roll, distance, dx, dy, sx, sy]: number[]) {
  const [a, e, r] = [azimuth, elevation, roll].map(angle => angle * Math.PI / 180);
  const ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
  const cr = Math.cos(r), sr = Math.sin(r);
  const project = ([x,y,z]: Vec): Point => {
    const along = sa*x - ca*y, u = ca*x + sa*y, v = se*along - ce*z;
    const depth = 1 - (ce*along + se*z) / distance;
    return { x: (cr*u - sr*v) / depth, y: (sr*u + cr*v) / depth };
  };
  const hull = vertices.map(project);
  // Include the occluded corner when computing the bounding rectangle.
  hull.push(project([-1,1,-1]));
  const xs = hull.map(p => p.x), ys = hull.map(p => p.y), left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  return (v: Vec) => {
    const p = project(v);
    return { x: .5 + dx + sx*((p.x - left)/width - .5), y: .5 + dy + sy*((p.y - top)/height - .5) };
  };
}

export function fitPose(detection: Detection, image: Pick<PhotoPixels, 'width' | 'height'>): PhotoPose | undefined {
  if (!detection.box || detection.stickers.length < 21) return;
  const [x, y, right, bottom] = detection.box;
  const w = right - x, h = bottom - y;
  if (!detection.box.every(Number.isFinite) || w < 48 || h < 48 || w / h > 1.6 || h / w > 1.6) return;
  const points = detection.stickers.filter(s => Number.isFinite(s.x) && Number.isFinite(s.y)).map(s => ({ ...s, x: (s.x - x) / w, y: (s.y - y) / h }));
  if (points.length < 21) return;
  // Minimize a truncated nearest-point loss, so duplicates or a missed
  // sticker cannot drag the whole pose onto a neighbouring cell.
  let best = Infinity, params: number[] = [];
  function consider(p: number[]) {
    const view = camera(p);
    let loss = 0;
    for (const c of centers) {
      const q = view(c);
      let min = .075 ** 2;
      for (const point of points) {
        const dx = point.x - q.x, dy = point.y - q.y;
        min = Math.min(min, dx*dx + dy*dy);
      }
      loss += min;
      if (loss >= best) return;
    }
    best = loss;
    params = p;
  }
  for (let a = 20; a <= 70; a += 5) for (let e = 15; e <= 50; e += 5) {
    for (let r = -20; r <= 20; r += 5) consider([a, e, r, 10, 0, 0, 1, 1]);
  }
  for (const scale of [1, .5, .25, .125]) {
    for (const [j, step] of [3, 3, 3, 4, .025, .025, .04, .04].entries()) {
      const start = params[j];
      for (const dir of [-1, 1]) {
        const next = params.slice();
        next[j] = start + dir * step * scale;
        if (next[3] >= 5) consider(next);
      }
    }
  }
  // Disjoint disks, each within 36% of local sticker spacing.
  const view = camera(params), projected = centers.map(view);
  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const labels = projected.map((p, i) => {
    const gap = Math.min(...projected.map((q,j) => i === j ? Infinity : dist(p,q)));
    const near = points.filter(q => dist(p,q) < .36 * gap).sort((a,b) => b.score - a.score);
    const label = COLOR_ORDER.find(c => c === near[0]?.color);
    return near.every(t => t.color === label) ? label : undefined;
  });
  const visible = [...labels.slice(0, 12), ...labels.slice(18, 21)];
  if (labels.filter(Boolean).length < 21 || visible.filter(Boolean).length < 12
    || labels.slice(0, 9).filter(Boolean).length < 6) return;
  const corners = vertices.map(v => {
    const p = view(v);
    return { x: x + w*p.x, y: y + h*p.y };
  }) as CubeCorners;
  if (!corners.every(p => p.x >= 0 && p.x <= image.width && p.y >= 0 && p.y <= image.height)) return;
  // Require agreement with at least three other stickers in the lower rows.
  function side(start: number) {
    const center = labels[start + 1];
    return center && labels.slice(start, start + 6).filter(c => c === center).length >= 4 ? center : undefined;
  }
  return { corners, visible, front: side(12), right: side(21) };
}

export function recognizePose(pixels: PhotoPixels, fit: PhotoPose,
  corrections: Record<number, CubeColor> = {}, front?: CubeColor) {
  const { samples, centers } = sampleLastLayer(pixels, fit.corners, corrections);
  const fused = samples.map((s, i) => {
    if (corrections[i]) return { ...s, color: corrections[i], reliable: true, corrected: true };
    const color = fit.visible[i];
    // A highlight may have almost no pigment left. If the detector also
    // abstained, do not let this patch certify a white sticker.
    const clipped = s.color === 'white' && Math.max(...s.rgb) >= 230 && Math.min(...s.rgb) >= 180;
    if (!color) return clipped ? { ...s, reliable: false } : s;
    // Respect independently corroborated warm whites. Otherwise trust the
    // high-confidence model point as a measurement, never as a manual edit.
    if (s.color === 'white' && s.reliable && s.calibrated && !clipped) return s;
    return { ...s, color, reliable: true };
  });
  return recoverLastLayer(fused, centers, front, fit);
}

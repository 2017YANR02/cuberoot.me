/** Fit unordered sticker detections to a pinhole projection of three
 * adjoining faces. Shared between the browser and the offline benchmark. */
import type { CubeCorners, Point } from './geometry';
import { COLOR_ORDER, recognizeFour, recognizePhoto, type CubeColor, type StickerEvidence } from './recognize';
import { recognizePocket } from './pocket';
import type { PhotoPixels } from './detect';

interface Detection {
  box: [number, number, number, number] | null;
  stickers: { x: number; y: number; color: string; score: number }[];
}
type Size = 2 | 3 | 4;
export interface PhotoPose extends StickerEvidence {
  puzzleSize: Size;
  corners: CubeCorners;
}
type Vec = [number, number, number];
const vertices: Vec[] = [[-1,1,1], [-1,-1,1], [1,-1,1], [1,1,1], [-1,-1,-1], [1,-1,-1], [1,1,-1]];
function cellCenters(size: Size): Vec[] {
  const area = size * size;
  return Array.from({ length: 3 * area }, (_, i) => {
    const u = (2 * (i % size) + 1 - size) / size;
    const v = (size - 1 - 2 * Math.floor(i % area / size)) / size;
    return i < area ? [u,v,1] : i < 2 * area ? [u,-1,v] : [1,u,v];
  });
}

// Gate by support on each actual grid, not just the number of detections.
// Missing and duplicated stickers are common near specular reflections.
const grids = {
  2: { cells: cellCenters(2), total: 9, top: 3, target: 9, radius: .10 },
  3: { cells: cellCenters(3), total: 21, top: 6, target: 12, radius: .075 },
  4: { cells: cellCenters(4), total: 32, top: 10, target: 17, radius: .06 },
};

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

export function fitPose(detection: Detection, image: Pick<PhotoPixels, 'width' | 'height'>, lockedSize?: Size): PhotoPose | undefined {
  if (!detection.box || detection.stickers.length < grids[2].total) return;
  const [x, y, right, bottom] = detection.box;
  const w = right - x, h = bottom - y;
  if (!detection.box.every(Number.isFinite) || w < 48 || h < 48 || w / h > 1.6 || h / w > 1.6) return;
  const points = detection.stickers.filter(s => Number.isFinite(s.x) && Number.isFinite(s.y)).map(s => ({ ...s, x: (s.x - x) / w, y: (s.y - y) / h }));
  const candidates = [];
  for (const size of [2, 3, 4] as const) {
    if (lockedSize && size !== lockedSize) continue;
    const grid = grids[size];
    // Reject a small accidental sub-grid of a larger puzzle.
    if (points.length < grid.total || points.length > grid.cells.length * 1.5) continue;
    const fit = fitGrid(points, size);
    if (!fit) continue;
    const { view, support, visible, front, right } = fit;
    const corners = vertices.map(v => {
      const p = view(v);
      return { x: x + w*p.x, y: y + h*p.y };
    }) as CubeCorners;
    if (corners.every(p => p.x >= 0 && p.x <= image.width && p.y >= 0 && p.y <= image.height)) {
      candidates.push({ pose: { puzzleSize: size, corners, visible, front, right }, support });
    }
  }
  candidates.sort((a, b) => b.support - a.support);
  if (candidates.length > 1 && candidates[0].support - candidates[1].support < .08) return;
  return candidates[0]?.pose;
}

function fitGrid(points: Detection['stickers'], size: Size) {
  const grid = grids[size], centers = grid.cells;
  // Minimize a truncated nearest-point loss, so duplicates or a missed
  // sticker cannot drag the whole pose onto a neighbouring cell.
  let best = Infinity, params: number[] = [];
  function consider(p: number[]) {
    const view = camera(p);
    let loss = 0;
    for (const c of centers) {
      const q = view(c);
      let min = grid.radius ** 2;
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
  const area = size * size, sideCount = size === 2 ? area : size;
  const top = labels.slice(0, area);
  const left = labels.slice(area, area + sideCount), right = labels.slice(2 * area, 2 * area + sideCount);
  const visible = [...top, ...left, ...right];
  const matched = labels.filter(Boolean).length;
  if (matched < grid.total || visible.filter(Boolean).length < grid.target || top.filter(Boolean).length < grid.top) return;
  if (size === 2 && (left.filter(Boolean).length < 2 || right.filter(Boolean).length < 2)) return;

  // A pocket cube has no centers. A 4×4 has four per face; require multiple
  // center observations and agreement from the solved lower rows.
  function side(start: number) {
    if (size === 2) return;
    const face = labels.slice(start, start + area);
    const centers = size === 3 ? [face[4]] : [face[5], face[6], face[9], face[10]];
    const color = centers.find(Boolean);
    if (!color || centers.some(c => c && c !== color) || (size === 4 && centers.filter(Boolean).length < 2)) return;
    const lower = face.slice(size);
    return lower.filter(c => c === color).length >= Math.ceil(lower.length * 2 / 3) ? color : undefined;
  }
  // Penalize both unmatched grid cells and unexplained detections.
  return { view, visible, front: side(area), right: side(2 * area), support: matched / Math.max(points.length, centers.length) };
}

export function recognizePose(pixels: PhotoPixels, fit: PhotoPose, options: {
  corrections?: Record<number, CubeColor>;
  pocketStage?: 'eg' | 'last-slot';
  front?: CubeColor;
  up?: CubeColor;
} = {}) {
  const { corrections = {}, pocketStage, front, up } = options;
  if (fit.puzzleSize === 2) return recognizePocket(pixels, fit.corners, corrections, up, pocketStage === 'last-slot' ? 3 : 4, fit);
  if (fit.puzzleSize === 4) return recognizeFour(pixels, fit.corners, corrections, front, fit);
  return recognizePhoto(pixels, fit.corners, corrections, front, fit);
}

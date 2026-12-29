import { isIdentityVideoTransform, transformVideoPoint, type VideoImageTransform } from './VideoImageTools';

export function strokeWireframe(ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  polygons: [number, number][][], sx: number, sy: number, width: number) {
  ctx.save();
  ctx.beginPath();
  ctx.lineJoin = "round";
  for (const polygon of polygons) {
    if (!polygon.length) continue;
    ctx.moveTo(polygon[0][0] * sx, polygon[0][1] * sy);
    for (const point of polygon.slice(1)) ctx.lineTo(point[0] * sx, point[1] * sy);
    ctx.closePath();
  }
  // Camera pixels vary independently of the page theme, also on an offscreen
  // export canvas. Outline the whole mesh so edges survive both snow and shadow.
  const line = Math.max(1.5, width / 650);
  ctx.strokeStyle = 'black';
  ctx.lineWidth = line * 2;
  ctx.stroke();
  ctx.strokeStyle = 'white';
  ctx.lineWidth = line;
  ctx.stroke();
  ctx.restore();
}

type Outline = import('@cuberoot/shared/timer/video-share').SharedWireframe;
export function packWireframe(row: Outline, width: number, height: number,
  crop = { x: 0, y: 0, width: 1, height: 1 }): Outline {
  return { timestamp: row.timestamp, polygons: row.polygons.map(face => face.map(([x, y]) => [
    Math.round(10000 * (crop.x + crop.width * x / width)), Math.round(10000 * (crop.y + crop.height * y / height)),
  ])) };
}

export function drawSharedWireframe(ctx: CanvasRenderingContext2D, rows: Outline[], time: number, transform?: VideoImageTransform) {
  let lo = 0, hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (rows[mid].timestamp < time) lo = mid + 1; else hi = mid;
  }
  const before = rows[Math.max(0, lo - 1)], after = rows[Math.min(rows.length - 1, lo)];
  if (!before || !after) return;
  const row = Math.abs(before.timestamp - time) <= Math.abs(after.timestamp - time) ? before : after;
  if (Math.abs(row.timestamp - time) > 1 / 30 + .001) return;
  const polygons = isIdentityVideoTransform(transform) ? row.polygons : row.polygons.map(face => face.map(([x, y]) => {
    const [u, v] = transformVideoPoint(x / 10000, y / 10000, transform);
    return [u * 10000, v * 10000] as [number, number];
  }));
  strokeWireframe(ctx, polygons, ctx.canvas.width / 10000, ctx.canvas.height / 10000, ctx.canvas.width);
}

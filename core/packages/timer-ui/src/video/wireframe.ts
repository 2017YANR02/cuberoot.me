export function strokeWireframe(ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  polygons: [number, number][][], sx: number, sy: number, width: number) {
  ctx.strokeStyle = "#64f6dd";
  ctx.lineWidth = Math.max(1.5, width / 650);
  ctx.lineJoin = "round";
  for (const polygon of polygons) {
    if (!polygon.length) continue;
    ctx.beginPath();
    ctx.moveTo(polygon[0][0] * sx, polygon[0][1] * sy);
    for (const point of polygon.slice(1)) ctx.lineTo(point[0] * sx, point[1] * sy);
    ctx.closePath();
    ctx.stroke();
  }
}

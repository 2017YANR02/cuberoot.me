import { formatTimer } from '../video-recon/engine/cube-timer';

export type MovieLabel = { x: number; y: number; size: number; text: string; moved?: boolean };
export interface MovieLabels {
  startMs: number;
  elapsedMs: number;
  result?: MovieLabel;
  timer?: MovieLabel;
  title: MovieLabel;
  watermark: boolean;
  watermarkPosition?: { x: number; y: number };
  logo?: HTMLImageElement | null;
}

export function labelBounds(ctx: CanvasRenderingContext2D, item: MovieLabel, title: boolean, elapsedMs: number, width: number, height: number) {
  const size = Math.min(width, height) * item.size / 100;
  ctx.font = '700 ' + size + 'px ' + (title ? 'system-ui, sans-serif' : 'ui-monospace, Menlo, Consolas, monospace');
  // Reserve the longest clock reading even before crossing 10 seconds or a minute.
  const fullWidth = ctx.measureText(title ? item.text.trim() : formatTimer(elapsedMs)).width;
  return { size, w: Math.min(width * .94, fullWidth), h: size * 1.25, fullWidth };
}

export function watermarkBounds(width: number, height: number) {
  const unit = Math.min(width, height);
  const h = unit * .038;
  const logoWidth = h * (686.93 / 392.99);
  return { h, logoWidth, w: logoWidth + h * 5.6, pad: unit * .025 };
}

export function paintMovieLabels(ctx: CanvasRenderingContext2D, labels: MovieLabels, seconds: number, width: number, height: number) {
  const elapsed = Math.max(0, Math.min(labels.elapsedMs, Math.round(seconds * 1000) - labels.startMs));
  const boxes = [];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'black';
  ctx.fillStyle = 'white';
  for (const key of ['title', 'result', 'timer'] as const) {
    const item = labels[key];
    if (!item) continue;
    const text = key === 'title' ? item.text.trim() : formatTimer(key === 'timer' ? elapsed : labels.elapsedMs);
    if (!text) continue;
    const { size, w, h, fullWidth } = labelBounds(ctx, item, key === 'title', labels.elapsedMs, width, height);
    ctx.lineWidth = size * .105;
    const x = Math.max(w / 2 + size * .1, Math.min(width - w / 2 - size * .1, item.x * width));
    const y = Math.max(h / 2, Math.min(height - h / 2, item.y * height));
    ctx.textAlign = key === 'title' ? 'center' : 'right';
    const anchor = key === 'title' ? x : x + w / 2;
    const maxWidth = key === 'title' ? w : ctx.measureText(text).width * w / fullWidth;
    ctx.strokeText(text, anchor, y, maxWidth);
    ctx.fillText(text, anchor, y, maxWidth);
    boxes.push({ key, x: x / width, y: y / height, width: w / width, height: h / height });
  }
  if (labels.watermark && labels.logo) {
    const { h, logoWidth: w, pad } = watermarkBounds(width, height);
    const { x, y } = labels.watermarkPosition ?? { x: pad, y: height - pad - h };
    ctx.globalAlpha = .86;
    ctx.shadowColor = 'rgba(0,0,0,.85)';
    ctx.shadowBlur = h * .14;
    ctx.shadowOffsetY = h * .04;
    ctx.drawImage(labels.logo, x, y, w, h);
    ctx.font = '600 ' + h * .78 + 'px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('cuberoot.me', x + w + h * .28, y + h * .5);
  }
  ctx.restore();
  return boxes;
}

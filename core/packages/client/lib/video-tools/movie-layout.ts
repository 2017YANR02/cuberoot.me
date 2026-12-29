import { mapSourceCropToTransformed, type VideoImageTransform } from '@cuberoot/timer-ui/video/image-tools';
import type { SharedWireframe } from '@cuberoot/shared/timer/video-share';
import type { PixelCrop } from '../video-recon/engine/source-crop';
import { labelBounds, watermarkBounds, type MovieLabels } from './movie-labels';
import { captionCubeRect, paintCaption, type CaptionStyle, type PreparedCaptions } from './recon-captions';

interface Box { left: number; top: number; right: number; bottom: number }
export type MovieTrack = (Box & { timestamp: number })[];

// packWireframe maps the analysis crop back to ten-thousandths of the original frame.
export function movieTrack(rows: SharedWireframe[] = []): MovieTrack {
  const track: MovieTrack = [];
  for (const { timestamp, polygons } of rows) {
    let left = 1, top = 1, right = 0, bottom = 0;
    for (const face of polygons) for (const [x, y] of face) {
      left = Math.min(left, x / 10000);
      right = Math.max(right, x / 10000);
      top = Math.min(top, y / 10000);
      bottom = Math.max(bottom, y / 10000);
    }
    if (right > left && bottom > top) track.push({ timestamp, left, top, right, bottom });
  }
  return track;
}

function overlap(a: Box, b: Box, gap: number) {
  return Math.max(0, Math.min(a.right, b.right + gap) - Math.max(a.left, b.left - gap))
    * Math.max(0, Math.min(a.bottom, b.bottom + gap) - Math.max(a.top, b.top - gap));
}

// Plan once for the selected interval. Playback never changes the placement.
export function movieLayout(track: MovieTrack, source: { width: number; height: number }, crop: PixelCrop | undefined,
  start: number, end: number, style: CaptionStyle, labels: MovieLabels, cues: PreparedCaptions,
  showCube: boolean, captionMoved: boolean, transform?: VideoImageTransform) {
  const { width, height, x, y } = crop ?? { ...source, x: 0, y: 0 };
  const frames: Box[] = [];
  for (const row of track) {
    if (row.timestamp < start || row.timestamp > end) continue;
    // Track coordinates are in the uncropped original. The editor crops in display pixels.
    const box = mapSourceCropToTransformed({
      x: row.left, y: row.top, width: row.right - row.left, height: row.bottom - row.top,
    }, transform);
    const left = Math.max(0, box.x * source.width - x), right = Math.min(width, (box.x + box.width) * source.width - x);
    const top = Math.max(0, box.y * source.height - y), bottom = Math.min(height, (box.y + box.height) * source.height - y);
    if (right > left && bottom > top) frames.push({ left, right, top, bottom });
  }
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx || !width || !height) return { style, labels };
  const placed: Box[] = [];
  const gap = Math.min(width, height) * .018;
  function place(w: number, h: number, px: number, py: number, fixed = false) {
    let best = Infinity, chosen: Box | undefined;
    function consider(cx: number, cy: number) {
      const left = Math.max(gap, Math.min(width - gap - w, cx * width - w / 2));
      const top = Math.max(gap, Math.min(height - gap - h, cy * height - h / 2));
      const box = { left, top, right: left + w, bottom: top + h };
      let total = 0, peak = 0;
      for (const frame of frames) {
        const area = overlap(box, frame, gap);
        total += area;
        peak = Math.max(peak, area);
      }
      const collision = placed.reduce((sum, other) => sum + overlap(box, other, gap), 0);
      const distance = Math.hypot((left + w / 2) / width - px, (top + h / 2) / height - py);
      const score = (peak + 3 * total / Math.max(1, frames.length) + 5 * collision) / (w * h) + distance * .005;
      if (score < best) { best = score; chosen = box; }
    }
    consider(px, py);
    if (!fixed && best > 0) {
      for (const u of [px, 0, .125, .25, .375, .5, .625, .75, .875, 1]) {
        for (const v of [py, 0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1]) consider(u, v);
      }
    }
    const box = chosen!;
    placed.push(box);
    return { x: (box.left + w / 2) / width, y: (box.top + h / 2) / height };
  }

  const layout = { ...style }, items = { ...labels };
  let cw = 0, ch = 0;
  for (const cue of cues) {
    if (cue.start > end || cue.end < start) continue;
    const rect = paintCaption(ctx, [cue], cue.start, width, height, style);
    if (rect) { cw = Math.max(cw, rect.width); ch = Math.max(ch, rect.height); }
  }
  // Reserve user placements first, then fit the largest automatic elements.
  for (const fixed of [true, false]) {
    if (cw && ch && fixed === captionMoved) {
      const center = place(cw, ch, style.x, style.y, fixed);
      if (!fixed) Object.assign(layout, center);
    }
    if (showCube && fixed === !!style.cubePosition) {
      const { left, top, edge } = captionCubeRect(width, height, style.cubePosition, style.cubeScale);
      const center = place(edge, edge, (left + edge / 2) / width, (top + edge / 2) / height, fixed);
      if (!fixed) layout.cubePosition = { x: center.x - edge / (2 * width), y: center.y - edge / (2 * height) };
    }
    for (const key of ['timer', 'result', 'title'] as const) {
      const item = labels[key];
      if (!item || fixed !== !!item.moved || (key === 'title' && !item.text.trim())) continue;
      const { w, h } = labelBounds(ctx, item, key === 'title', labels.elapsedMs, width, height);
      const center = place(w, h, item.x, item.y, fixed);
      if (!fixed) items[key] = { ...item, ...center };
    }
  }
  if (labels.watermark) {
    const { pad, w, h } = watermarkBounds(width, height);
    const center = place(w, h, (pad + w / 2) / width, 1 - (pad + h / 2) / height);
    items.watermarkPosition = { x: center.x * width - w / 2, y: center.y * height - h / 2 };
  }
  return { style: layout, labels: items };
}

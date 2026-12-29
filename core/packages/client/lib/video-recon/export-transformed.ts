import { centeredFrameDestination } from '../video-tools/orientation';
import {
  mapTransformedCropToSource,
  transformVideoDimensions,
  type VideoImageTransform,
} from '@cuberoot/timer-ui/video/image-tools';
import type { CaptionCube } from '@/lib/video-tools/caption-cube';
import { renderCuts } from '@/lib/video-tools/export-cuts';
import { paintMovieLabels, type MovieLabels } from '@/lib/video-tools/movie-labels';
import { paintCaption, type CaptionStyle, type PreparedCaptions } from '@/lib/video-tools/recon-captions';
import type { SolveRange } from './engine/solve-range';
import type { PixelCrop } from './engine/source-crop';

// Scale the exact selected pixels into an AVC-compatible target. Rounding the
// source rectangle instead would add a border or remove part of the selection.
export function reconOutputSize(width: number, height: number, transform: VideoImageTransform, crop?: PixelCrop) {
  const area = crop ?? transformVideoDimensions(width, height, transform);
  const even = (value: number) => Math.max(2, 2 * Math.floor(value / 2));
  return { width: even(area.width), height: even(area.height) };
}

/**
 * Render an MP4 with pixel-level rotation/flip applied before overlays.
 * Crop coordinates are in the transformed full-video pixel space.
 */
export async function renderTransformedReconVideo(
  file: File,
  transform: VideoImageTransform,
  cues: PreparedCaptions,
  style: CaptionStyle,
  onProgress: (percent: number) => void,
  signal: AbortSignal,
  cube?: CaptionCube,
  crop?: PixelCrop,
  range?: SolveRange,
  paintWireframe?: (ctx: CanvasRenderingContext2D, seconds: number, crop?: PixelCrop) => void,
  labels?: MovieLabels,
) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  return renderCuts(file, range ? [range] : undefined,
    fraction => onProgress(Math.round(fraction * 100)), signal, (sample, sourceTime) => {
      const rawW = sample.displayWidth;
      const rawH = sample.displayHeight;
      const full = transformVideoDimensions(rawW, rawH, transform);
      const { width: targetW, height: targetH } = reconOutputSize(rawW, rawH, transform, crop);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      let sx = 0, sy = 0, sw = rawW, sh = rawH;
      if (crop) {
        const mapped = mapTransformedCropToSource({
          left: crop.x / full.width,
          top: crop.y / full.height,
          right: (crop.x + crop.width) / full.width,
          bottom: (crop.y + crop.height) / full.height,
        }, transform);
        sx = Math.max(0, Math.min(rawW - 1, Math.round(mapped.x * rawW)));
        sy = Math.max(0, Math.min(rawH - 1, Math.round(mapped.y * rawH)));
        sw = Math.max(1, Math.min(rawW - sx, Math.round(mapped.width * rawW)));
        sh = Math.max(1, Math.min(rawH - sy, Math.round(mapped.height * rawH)));
      }
      const quarter = transform.rotation % 180 !== 0;
      const drawW = quarter ? targetH : targetW;
      const drawH = quarter ? targetW : targetH;
      ctx.save();
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.translate(targetW / 2, targetH / 2);
      if (transform.rotation) ctx.rotate(transform.rotation * Math.PI / 180);
      if (transform.flipH || transform.flipV) ctx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);
      sample.draw(ctx, ...centeredFrameDestination(rawW, rawH, { x: sx, y: sy, width: sw, height: sh }, drawW, drawH));
      ctx.restore();
      paintWireframe?.(ctx, sourceTime, crop);
      cube?.draw(ctx, sourceTime, canvas.width, canvas.height, style.cubePosition, style.cubeScale);
      paintCaption(ctx, cues, sourceTime, canvas.width, canvas.height, style);
      if (labels) paintMovieLabels(ctx, labels, sourceTime, canvas.width, canvas.height);
      return canvas;
    });
}

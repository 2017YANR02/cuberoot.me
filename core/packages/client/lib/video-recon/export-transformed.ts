import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output } from 'mediabunny';
import {
  mapTransformedCropToSource,
  transformVideoDimensions,
  type VideoImageTransform,
} from '@cuberoot/timer-ui/video/image-tools';
import type { CaptionCube } from '@/lib/video-tools/caption-cube';
import { planVideoExport, verifyVideoExport } from '@/lib/video-tools/export-timing';
import { paintMovieLabels, type MovieLabels } from '@/lib/video-tools/movie-labels';
import { paintCaption, type CaptionStyle, type PreparedCaptions } from '@/lib/video-tools/recon-captions';
import { readVideoTimeline } from '@/lib/video-tools/video-timeline';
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
  const timeline = await readVideoTimeline(file);
  const plan = timeline && planVideoExport(timeline, range);
  const trim = plan ? { start: plan.start, end: plan.end } : range;
  const origin = trim?.start ?? 0;
  signal.throwIfAborted();
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const [track] = await input.getVideoTracks();
    if (!track) throw new Error('Empty video');
    const { width: targetW, height: targetH } = reconOutputSize(
      await track.getDisplayWidth(), await track.getDisplayHeight(), transform, crop);
    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat(), target });
    const conversion = await Conversion.init({
      input,
      output,
      trim,
      audio: origin > 0 ? { forceTranscode: true } : undefined,
      video: {
        codec: 'avc',
        processedWidth: targetW,
        processedHeight: targetH,
        forceTranscode: true,
        allowTransformationMetadata: false,
        process(sample) {
          const rawW = sample.displayWidth;
          const rawH = sample.displayHeight;
          const full = transformVideoDimensions(rawW, rawH, transform);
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
          sample.draw(ctx, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();
          const sourceTime = sample.timestamp + origin;
          paintWireframe?.(ctx, sourceTime, crop);
          cube?.draw(ctx, sourceTime, canvas.width, canvas.height, style.cubePosition, style.cubeScale);
          paintCaption(ctx, cues, sourceTime, canvas.width, canvas.height, style);
          if (labels) paintMovieLabels(ctx, labels, sourceTime, canvas.width, canvas.height);
          return canvas;
        },
      },
    });
    if (conversion.discardedTracks.some(item => item.track.type === 'audio')
      || !conversion.isValid
      || !conversion.utilizedTracks.some(track => track.type === 'video')) {
      throw new Error('The browser cannot export this source as MP4.');
    }
    conversion.onProgress = progress => onProgress(Math.round(progress * 100));
    signal.throwIfAborted();
    const cancel = () => { void conversion.cancel().catch(() => {}); };
    signal.addEventListener('abort', cancel, { once: true });
    try { await conversion.execute(); } finally { signal.removeEventListener('abort', cancel); }
    signal.throwIfAborted();
    if (!target.buffer) throw new Error('No video was exported.');
    const name = file.name.replace(/\.[^.]+$/, '') + '-sub.mp4';
    const result = new File([target.buffer], name, { type: 'video/mp4' });
    await verifyVideoExport(result, plan, origin);
    signal.throwIfAborted();
    return result;
  } finally {
    input.dispose();
  }
}

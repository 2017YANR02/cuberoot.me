import { centeredFrameDestination } from './orientation';
import type { VideoSample } from 'mediabunny';
import type { MovieLabels } from './movie-labels';
import type { PreparedCaptions, CaptionStyle } from './recon-captions';
import type { SolveRange } from '../video-recon/engine/solve-range';
import type { VideoImageTransform } from '@/components/VideoImageTools';
import { cropPixels, type SourceCrop, type PixelCrop } from '../video-recon/engine/source-crop';
import type { CaptionCube } from './caption-cube';
import { readVideoTimeline } from './video-timeline';
import { planVideoExport, verifyVideoExport } from './export-timing';
import { downloadBlob } from '@/lib/scramble-dist/download';

function pngFrame(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

// Encode the decoded pixels only. Never use a DOM screenshot as a fallback.
export function encodeVideoFrame(source: HTMLCanvasElement | HTMLVideoElement, crop?: SourceCrop,
  transform?: VideoImageTransform, encode = pngFrame): Promise<Blob | null> {
  const width = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const height = source instanceof HTMLVideoElement ? source.videoHeight : source.height;
  if (!width || !height) return Promise.resolve(null);
  const { rotation = 0, flipH = false, flipV = false } = transform ?? {};
  const area = cropPixels(crop, width, height);
  if (source instanceof HTMLCanvasElement && !area && !rotation && !flipH && !flipV) {
    return encode(source);
  }
  const capture = document.createElement('canvas');
  const ctx = capture.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  drawExportFrame(ctx, source, width, height, area, transform);
  return encode(capture);
}

// Both the preview canvas and VideoSample.draw expose display coordinates
// (including track rotation). Crop there before applying the user's CSS transform.
export function drawExportFrame(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement | HTMLVideoElement | VideoSample,
  width: number, height: number, area?: PixelCrop, transform?: VideoImageTransform, avc = false) {
  const { rotation = 0, flipH = false, flipV = false } = transform ?? {};
  const rect = area ?? { x: 0, y: 0, width, height };
  const size = (n: number) => avc ? Math.max(2, n - n % 2) : n;
  const w = size(rect.width), h = size(rect.height);
  const outputWidth = rotation % 180 ? h : w;
  const outputHeight = rotation % 180 ? w : h;
  if (ctx.canvas.width !== outputWidth) ctx.canvas.width = outputWidth;
  if (ctx.canvas.height !== outputHeight) ctx.canvas.height = outputHeight;
  ctx.save();
  try {
    ctx.translate(outputWidth / 2, outputHeight / 2);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    const args = centeredFrameDestination(width, height, rect, w, h);
    if ('draw' in source) source.draw(ctx, ...args);
    else ctx.drawImage(source, ...args);
  } finally {
    ctx.restore();
  }
}

export async function exportVideoFrame(fileName: string, frame: number, canvas?: HTMLCanvasElement | null,
  video?: HTMLVideoElement, crop?: SourceCrop, transform?: VideoImageTransform) {
  let png = canvas?.width ? await encodeVideoFrame(canvas, crop, transform) : null;
  if (!png && video) png = await encodeVideoFrame(video, crop, transform);
  if (!png) return false;
  downloadBlob(`${fileName.replace(/\.[^.]+$/, '')}.frame_${frame}.png`, png);
  return true;
}

async function convertVideoClip(
  file: File,
  range: { start: number; end: number } | undefined,
  onProgress: (percent: number) => void,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output } = await import('mediabunny');
  signal.throwIfAborted();
  const timeline = await readVideoTimeline(file);
  signal.throwIfAborted();
  if (timeline && !timeline.canCopy) {
    const { renderCuts } = await import('./export-cuts');
    const result = await renderCuts(file, range ? [range] : undefined,
      fraction => onProgress(Math.round(fraction * 100)), signal);
    return new File([result], file.name.replace(/\.[^.]+$/, '') + '_export.mp4', { type: result.type });
  }
  const plan = timeline && planVideoExport(timeline, range);
  const trim = plan && range ? { start: plan.start, end: plan.end } : range;
  const origin = trim?.start ?? 0;
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat(), target });
    const conversion = await Conversion.init({ input, output, trim });
    if (signal.aborted) {
      await conversion.cancel();
      signal.throwIfAborted();
    }
    if (!conversion.isValid || !conversion.utilizedTracks.some(track => track.type === 'video')) {
      throw new Error('The browser cannot export this source as MP4.');
    }
    conversion.onProgress = progress => onProgress(Math.round(progress * 100));
    const abort = () => { void conversion.cancel().catch(() => {}); };
    signal.addEventListener('abort', abort, { once: true });
    try {
      await conversion.execute();
    } finally {
      signal.removeEventListener('abort', abort);
    }
    signal.throwIfAborted();
    if (!target.buffer) throw new Error('No video was exported.');
    const name = file.name.replace(/\.[^.]+$/, '') + '_export.mp4';
    const result = new File([target.buffer], name, { type: 'video/mp4' });
    await verifyVideoExport(result, plan, origin);
    return result;
  } finally {
    input.dispose();
  }
}

export async function exportVideoClip(file: File, range: { start: number; end: number } | undefined, onProgress: (percent: number) => void,
  signal: AbortSignal) {
  const result = await convertVideoClip(file, range, percent => {
    if (!signal.aborted) onProgress(percent);
  }, signal);
  signal.throwIfAborted();
  downloadBlob(result.name, result);
}

export async function renderReconVideo(file: File, cues: PreparedCaptions, style: CaptionStyle, onProgress: (n: number) => void, signal: AbortSignal, cube?: CaptionCube, crop?: PixelCrop, range?: SolveRange,
  paintWireframe?: (ctx: CanvasRenderingContext2D, seconds: number, crop?: PixelCrop) => void, labels?: MovieLabels) {
  const { renderTransformedReconVideo } = await import('../video-recon/export-transformed');
  return renderTransformedReconVideo(file, { rotation: 0, flipH: false, flipV: false },
    cues, style, onProgress, signal, cube, crop, range, paintWireframe, labels);
}

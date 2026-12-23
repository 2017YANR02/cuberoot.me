import { paintMovieLabels, type MovieLabels } from './movie-labels';
import { paintCaption, type PreparedCaptions, type CaptionStyle } from './recon-captions';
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
  const rect = area ?? { x: 0, y: 0, width, height };
  const capture = document.createElement('canvas');
  capture.width = rotation % 180 ? rect.height : rect.width;
  capture.height = rotation % 180 ? rect.width : rect.height;
  const ctx = capture.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.translate(capture.width / 2, capture.height / 2);
  ctx.rotate(rotation * Math.PI / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(source, rect.x, rect.y, rect.width, rect.height, -rect.width / 2, -rect.height / 2, rect.width, rect.height);
  return encode(capture);
}

export async function exportVideoFrame(fileName: string, frame: number, canvas?: HTMLCanvasElement | null, video?: HTMLVideoElement) {
  let png = canvas?.width ? await encodeVideoFrame(canvas) : null;
  if (!png && video) png = await encodeVideoFrame(video);
  if (!png) return false;
  downloadBlob(`${fileName.replace(/\.[^.]+$/, '')}.frame_${frame}.png`, png);
  return true;
}

async function convertVideoClip(
  file: File,
  range: { start: number; end: number } | undefined,
  onProgress: (percent: number) => void,
  render?: (origin: number) => import('mediabunny').ConversionVideoOptions,
  signal?: AbortSignal,
) {
  const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output } = await import('mediabunny');
  const timeline = await readVideoTimeline(file);
  const plan = timeline && planVideoExport(timeline, range);
  // Leave an untrimmed stream copy intact. For rendering, even a full-length
  // selection must start on the first visible frame, which may be after zero.
  const trim = plan && (range || render) ? { start: plan.start, end: plan.end } : range;
  const origin = trim?.start ?? 0;
  const video = render?.(origin);
  signal?.throwIfAborted();
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat(), target });
    const conversion = await Conversion.init({ input, output, trim, video,
      audio: video && origin > 0 ? { forceTranscode: true } : undefined });
    if ((video && conversion.discardedTracks.some(item => item.track.type === 'audio')) || !conversion.isValid || !conversion.utilizedTracks.some(track => track.type === 'video')) {
      throw new Error('The browser cannot export this source as MP4.');
    }
    conversion.onProgress = progress => onProgress(Math.round(progress * 100));
    signal?.throwIfAborted();
    const cancel = () => { void conversion.cancel().catch(() => {}); };
    signal?.addEventListener('abort', cancel, { once: true });
    try { await conversion.execute(); } finally { signal?.removeEventListener('abort', cancel); }
    signal?.throwIfAborted();
    if (!target.buffer) throw new Error('No video was exported.');
    const name = file.name.replace(/\.[^.]+$/, '') + (render ? '-sub.mp4' : '_export.mp4');
    const result = new File([target.buffer], name, { type: 'video/mp4' });
    await verifyVideoExport(result, plan, origin);
    signal?.throwIfAborted();
    return result;
  } finally {
    input.dispose();
  }
}

export async function exportVideoClip(file: File, range: { start: number; end: number } | undefined, onProgress: (percent: number) => void) {
  const result = await convertVideoClip(file, range, onProgress);
  downloadBlob(result.name, result);
}

export async function renderReconVideo(file: File, cues: PreparedCaptions, style: CaptionStyle, onProgress: (n: number) => void, signal: AbortSignal, cube?: CaptionCube, crop?: PixelCrop, range?: SolveRange,
  paintWireframe?: (ctx: CanvasRenderingContext2D, seconds: number, crop?: PixelCrop) => void, labels?: MovieLabels) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  return convertVideoClip(file, range, onProgress, origin => ({
    codec: 'avc', forceTranscode: true, allowTransformationMetadata: false,
    crop: crop && { left: crop.x, top: crop.y, width: crop.width, height: crop.height },
    process(sample) {
      if (canvas.width !== sample.displayWidth || canvas.height !== sample.displayHeight) {
        canvas.width = sample.displayWidth;
        canvas.height = sample.displayHeight;
      }
      sample.draw(ctx, 0, 0);
      // Conversion rebases trimmed samples to the start of the exported clip.
      const sourceTime = sample.timestamp + origin;
      paintWireframe?.(ctx, sourceTime, crop);
      cube?.draw(ctx, sourceTime, canvas.width, canvas.height, style.cubePosition, style.cubeScale);
      paintCaption(ctx, cues, sourceTime, canvas.width, canvas.height, style);
      if (labels) paintMovieLabels(ctx, labels, sourceTime, canvas.width, canvas.height);
      return canvas;
    },
  }), signal);
}

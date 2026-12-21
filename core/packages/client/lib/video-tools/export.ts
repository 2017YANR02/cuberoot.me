import { paintMovieLabels, type MovieLabels } from './movie-labels';
import { paintCaption, type PreparedCaptions, type CaptionStyle } from './recon-captions';
import type { SolveRange } from '../video-recon/engine/solve-range';
import type { PixelCrop } from '../video-recon/engine/source-crop';
import type { CaptionCube } from './caption-cube';
import { readVideoTimeline } from './video-timeline';
import { planVideoExport, verifyVideoExport } from './export-timing';
import { downloadBlob } from '@/lib/scramble-dist/download';

export async function exportVideoFrame(fileName: string, frame: number, canvas?: HTMLCanvasElement | null, video?: HTMLVideoElement) {
  let png = canvas?.width ? await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png')) : null;
  if (!png && video?.videoWidth && video.videoHeight) {
    const capture = document.createElement('canvas');
    capture.width = video.videoWidth;
    capture.height = video.videoHeight;
    capture.getContext('2d')?.drawImage(video, 0, 0);
    png = await new Promise<Blob | null>(resolve => capture.toBlob(resolve, 'image/png'));
  }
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

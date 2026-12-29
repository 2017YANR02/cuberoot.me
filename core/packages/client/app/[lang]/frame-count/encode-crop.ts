import type { VideoImageTransform } from '@/components/VideoImageTools';
import { cropPixels, type SourceCrop } from '@/lib/video-recon/engine/source-crop';
import { drawExportFrame } from '@/lib/video-tools/export';

// Delegate decoding, audio edits, backpressure and timing checks to the same
// pipeline as subtitle export. A preview cache may be incomplete or unavailable.
export async function encodeCrop(file: File, range: { start: number; end: number } | undefined,
  crop: SourceCrop | undefined, transform: VideoImageTransform, onProgress: (percent: number) => void, signal: AbortSignal) {
  const { renderCuts } = await import('@/lib/video-tools/export-cuts');
  signal.throwIfAborted();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  signal.addEventListener('abort', abort, { once: true });
  let deadline: ReturnType<typeof setTimeout>;
  const progress = (fraction: number) => {
    if (controller.signal.aborted) return;
    clearTimeout(deadline);
    deadline = setTimeout(() => controller.abort(new Error('Video export stalled')), 30_000);
    onProgress(Math.round(fraction * 100));
  };
  try {
    progress(0);
    const stopped = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true });
    });
    const output = renderCuts(file, range ? [range] : undefined, progress, controller.signal, sample => {
      const { displayWidth: width, displayHeight: height } = sample;
      drawExportFrame(ctx, sample, width, height, cropPixels(crop, width, height), transform, true);
      return canvas;
    });
    return await Promise.race([output, stopped]);
  } finally {
    clearTimeout(deadline!);
    signal.removeEventListener('abort', abort);
  }
}

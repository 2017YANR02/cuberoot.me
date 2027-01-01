import { ALL_FORMATS, BlobSource, Input, VideoSampleSink, type VideoSample } from 'mediabunny';
import { decodeWindows, readVideoTimeline } from '../../video-tools/video-timeline';
import { fileDecoderOptions } from '../engine/frame-stream';
import { cropPixels, exclusionPixels, fillExclusions } from '../engine/source-crop';
import { createReviewSampler, type ReviewSampling } from './review-sampling';
import type { MultiReviewRequest, PixelFrame } from './types';

const MAX_EDGE = 384;
export type ReviewFrame = PixelFrame & { extra?: true };

/** VideoSample.draw applies the movie's own rotation and flip. The preview's
 * crop is in that display space, before the user's flips and quarter turns. */
function rasterizer({ crop, transform, exclusions }: MultiReviewRequest) {
  let context: OffscreenCanvasRenderingContext2D | undefined;
  const { rotation = 0, flipH, flipV } = transform ?? {};
  return (sample: VideoSample, time: number): PixelFrame => {
    const area = cropPixels(crop, sample.displayWidth, sample.displayHeight);
    const sw = area?.width ?? sample.displayWidth;
    const sh = area?.height ?? sample.displayHeight;
    const scale = Math.min(1, MAX_EDGE / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * scale));
    const h = Math.max(1, Math.round(sh * scale));
    const [width, height] = rotation % 180 ? [h, w] : [w, h];
    if (!context || context.canvas.width !== width || context.canvas.height !== height) {
      const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('No video drawing context');
      ctx.globalCompositeOperation = 'copy';
      ctx.imageSmoothingQuality = 'medium';
      ctx.translate(width / 2, height / 2);
      if (rotation) ctx.rotate(rotation * Math.PI / 180);
      if (flipH || flipV) ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      context = ctx;
    }
    // WebKit can ignore the source rectangle of a decoded VideoFrame. Use
    // the small canvas as the clip and position the full frame behind it.
    const dx = -w / 2 - (area?.x ?? 0) * w / sw;
    const dy = -h / 2 - (area?.y ?? 0) * h / sh;
    sample.draw(context, dx, dy, sample.displayWidth * w / sw, sample.displayHeight * h / sh);
    if (exclusions?.length) {
      // Retain the same crop, flips and quarter turns used by sample.draw.
      context.save();
      context.translate(dx, dy);
      context.scale(w / sw, h / sh);
      fillExclusions(context, exclusionPixels(exclusions, sample.displayWidth, sample.displayHeight));
      context.restore();
    }
    return { time, width, height, data: context.getImageData(0, 0, width, height).data };
  };
}

/** The producer only advances when inference has consumed the previous frame.
 * Discard unsampled frames before drawing, particularly for high-rate 4K files. */
export async function* reviewFrames(request: MultiReviewRequest, options?: ReviewSampling): AsyncGenerator<ReviewFrame> {
  const { file, start, end } = request;
  if (!(start >= 0 && end > start && Number.isFinite(end))) throw new RangeError('Invalid video interval');
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !await track.canDecode()) throw new Error('Unsupported video');
    const timeline = await readVideoTimeline(file, track.number);
    const sink = new VideoSampleSink(track, await fileDecoderOptions(track));
    const tick = timeline?.tick ?? 1 / await track.getTimeResolution();
    const sampleKind = createReviewSampler(start, tick, options);
    const rasterize = rasterizer(request);
    for (const window of decodeWindows(timeline?.videoWindows, start, end)) {
      // As in the video editor, allow for decoder microsecond rounding, then
      // compare the original PTS against the exact half-open interval.
      for await (const sample of sink.samples(window.start - .000002, window.end + .000002)) {
        let frame: ReviewFrame;
        try {
          const time = timeline ? timeline.movieTime(sample.timestamp) : sample.timestamp;
          if (time === null || time < window.start - window.shift - 1e-9 ||
              time >= window.end - window.shift - 1e-9) continue;
          const kind = sampleKind(time);
          if (!kind) continue;
          frame = rasterize(sample, time);
          if (kind === 'extra') frame.extra = true;
        } finally {
          sample.close();
        }
        yield frame;
      }
    }
  } finally {
    input.dispose();
  }
}

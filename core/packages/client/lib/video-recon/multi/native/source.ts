import { fourPixels } from './sparse-pixels';
import { sparseRate } from './reader-order.mjs';
import { createScaler } from './scale';
import { ALL_FORMATS, BlobSource, EncodedPacketSink, Input, VideoSampleSink } from 'mediabunny';
import { decodeWindows, readVideoTimeline } from '../../../video-tools/video-timeline';
import { fileDecoderOptions } from '../../engine/frame-stream';
import { coveredPixels, cropPixels, EXCLUSION_GRAY, exclusionPixels, fillExclusions, type PixelCrop } from '../../engine/source-crop';
import type { MultiReviewRequest, PixelFrame } from '../types';

type Rect = PixelCrop | ((index: number) => PixelCrop);
type Size = number | [number, number];

const gray = new Uint32Array(Uint8Array.of(EXCLUSION_GRAY, EXCLUSION_GRAY, EXCLUSION_GRAY, 255).buffer)[0];

/** The two fast decoders return unrotated RGBA without touching the canvas.
 * Project each fixed exclusion into this frame's moving, possibly resized view. */
function maskPixels(data: Uint8ClampedArray, masks: PixelCrop[], crop: PixelCrop, view: PixelCrop, w: number, h: number) {
  const rgba = new Uint32Array(data.buffer, data.byteOffset, w * h);
  for (const rect of masks) {
    const x = rect.x - crop.x - view.x, y = rect.y - crop.y - view.y;
    const box = coveredPixels(x * w / view.width, y * h / view.height,
      (x + rect.width) * w / view.width, (y + rect.height) * h / view.height, { width: w, height: h });
    if (!box) continue;
    for (let row = box.y; row < box.y + box.height; row++) {
      const start = row * w + box.x;
      rgba.fill(gray, start, start + box.width);
    }
  }
}

/** Re-open the original track for each pass. Keep every presented timestamp,
 * including the user's last selected frame. No 30 Hz analysis sampler here. */
export async function openRecording(request: MultiReviewRequest) {
  const { file, start, end, transform } = request;
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !await track.canDecode()) throw new Error('Unsupported video');
    const codec = await track.getCodec();
    const timeline = await readVideoTimeline(file, track.number);
    const sourceWidth = await track.getDisplayWidth(), sourceHeight = await track.getDisplayHeight();
    const crop = cropPixels(request.crop, sourceWidth, sourceHeight)
      ?? { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
    const masks = exclusionPixels(request.exclusions, sourceWidth, sourceHeight);
    const { rotation = 0, flipH, flipV } = transform ?? {};
    const [width, height] = rotation % 180 ? [crop.height, crop.width] : [crop.width, crop.height];
    // ffprobe drops decoder-only packets and the native tracker takes its
    // first presented picture as t=0. MOV edit lists may begin between frames.
    // Seek on the media clock, select and report on the same clock as the CLI.
    const origin = timeline?.pts[0] ?? 0;
    const clipTime = (t: number) => Math.round((t - origin) * 1e6) / 1e6;
    const stop = end + .0000005;
    const times: number[] = [];
    let fps = timeline?.fps, first = 0;
    if (timeline) {
      for (const pts of timeline.pts) {
        const time = clipTime(pts);
        if (time < start - .0000005) { first++; continue; }
        if (time >= stop) break;
        times.push(time);
      }
    } else {
      const packets = new EncodedPacketSink(track);
      for await (const packet of packets.packets(undefined, undefined, { metadataOnly: true })) {
        const time = clipTime(packet.timestamp);
        if (time < start - .0000005) first++;
        else if (time < stop) times.push(time);
      }
      times.sort((a, b) => a - b);
      fps = (times.length - 1) / (times.at(-1)! - times[0]);
    }
    if (!fps || times.length < 60 || times.length > 24000 ||
        times.some((t, i) => i && t <= times[i - 1])) throw Object.assign(Error('Invalid interval'), { issue: 'insufficient' });
    const sink = new VideoSampleSink(track, await fileDecoderOptions(track));
    async function* decode(times: number[], stop: number, rect?: Rect, size?: Size, stride: number | ((i: number) => boolean) = 1,
      quality: ImageSmoothingQuality = 'low',
      sampling: 'auto' | 'canvas' | 'opencv' = 'auto'): AsyncGenerator<PixelFrame> {
      let index = 0;
      const ctx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
      if (!ctx) throw Error('Video drawing unavailable');
      const camera = sampling === 'opencv' && !rotation && !flipH && !flipV ? fourPixels() : undefined;
      const scaler = createScaler(crop, codec === 'avc' || codec === 'hevc');
      try {
        for (const window of decodeWindows(timeline?.videoWindows, times[0] + origin, stop + origin)) {
          for await (const sample of sink.samples(window.start - .000002, window.end + .000002)) {
            let frame: PixelFrame;
            try {
              const movie = timeline ? timeline.movieTime(sample.timestamp) : sample.timestamp;
              const time = movie == null ? null : timeline ? clipTime(movie) : movie;
              if (time === null || index === times.length || time < times[index] - .0000011) continue;
              if (Math.abs(time - times[index]) > .0000011) throw Error('Missing presented frame ' + index);
              const i = index++;
              // Check every PTS above, but draw only requested observations.
              if (typeof stride === 'function' ? !stride(i) : i % stride !== 0) continue;
              const view = (typeof rect === 'function' ? rect(i) : rect) ?? { x: 0, y: 0, width, height };
              const scale = typeof size === 'number' ? Math.min(size === 256 ? Infinity : 1, size / Math.max(view.width, view.height)) : 1;
              const [w,h] = Array.isArray(size) ? size : [Math.round(view.width * scale), Math.round(view.height * scale)];
              let data = sampling === 'auto' && !rotation && !flipH && !flipV && (Array.isArray(size) || !size)
                ? await scaler.scale(sample, view, w, h, Array.isArray(size)) : undefined;
              // The tracker works inside the selection. Align chroma only after
              // mapping its view back to the original decoder coordinates.
              if (camera) data = await camera(sample, {
                ...view, x: crop.x + view.x, y: crop.y + view.y,
              }, w, h, size === 256);
              if (!data) {
                if (ctx.canvas.width !== w || ctx.canvas.height !== h) {
                  ctx.canvas.width = w;
                  ctx.canvas.height = h;
                }
                ctx.globalCompositeOperation = 'copy';
                ctx.imageSmoothingEnabled = scale !== 1 || Array.isArray(size);
                ctx.imageSmoothingQuality = quality;
                ctx.setTransform(w / view.width, 0, 0, h / view.height, 0, 0);
                ctx.translate(width / 2 - view.x, height / 2 - view.y);
                if (rotation) ctx.rotate(rotation * Math.PI / 180);
                if (flipH || flipV) ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
                // Clip in display space after YUV conversion. Odd offsets must not shift UV pairs.
                const dx = -crop.x - crop.width / 2, dy = -crop.y - crop.height / 2;
                sample.draw(ctx, dx, dy, sourceWidth, sourceHeight);
                if (masks.length) fillExclusions(ctx, masks, dx, dy);
                data = ctx.getImageData(0, 0, w, h).data;
              } else if (masks.length) {
                maskPixels(data, masks, crop, view, w, h);
              }
              frame = { time: times[i], width: w, height: h, data };
            } finally { sample.close(); }
            yield frame;
          }
        }
      } finally { scaler.close(); }
      if (index !== times.length) throw Error('Truncated video');
    }
    const sensor = !rotation && !flipH && !flipV && (crop.width !== sourceWidth || crop.height !== sourceHeight)
      ? { x: crop.x, y: crop.y, width: sourceWidth, height: sourceHeight } : undefined;
    // The low-rate 4x4 locator calibrates its detector from the extent of the
    // trajectory. Keep the pickup and release context of a short single even
    // when auto-trim removes a few frames. Never cross a manual trim.
    let tracking;
    if (request.autoTrimmed && request.event === '444' && sparseRate(fps) && timeline &&
        timeline.count > times.length && timeline.count <= 2400 &&
        start <= .5 && timeline.lastEnd - origin - end <= .5) {
      const cameraTimes = Array.from(timeline.pts, clipTime);
      tracking = { times: cameraTimes, first: 0,
        frames: decode.bind(null, cameraTimes, cameraTimes.at(-1)! + .0000005) };
    }
    return { order: Number(request.event[0]), first, times, fps, width, height,
      frames: decode.bind(null, times, stop), tracking, sensor, close: () => input.dispose() };
  } catch (error) {
    input.dispose();
    throw error;
  }
}
export type Recording = Awaited<ReturnType<typeof openRecording>>;

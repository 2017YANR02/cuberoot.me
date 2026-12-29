import { readVideoTimeline } from '../../video-tools/video-timeline';
import { MEDIA_CLOCK_HZ } from '../pose-fitter/runtime/reconstruction-policy.mjs';
import type {CameraCaptureMetrics} from './camera-metrics';
import type {InputVideoTrack, VideoSinkDecoderOptions} from 'mediabunny';
/** Source-time sampling is independent of inference speed. */
export class FrameSelector {
  private origin: number | undefined;
  private lastBucket = -1;
  private lastTick = -Infinity;
  constructor(
    readonly sourceFps: number,
    readonly targetFps = 30,
    readonly minimumTimestamp = -Infinity,
    /** Coarser containers such as WebM can round either side of a frame boundary. */
    readonly clockTolerance = 0,
    /** A failed high-rate opening may be sampled once more at a later phase. */
    readonly phaseSeconds = 0,
  ) {}

  accept(timestamp: number): boolean {
    if (!Number.isFinite(timestamp) || timestamp < this.minimumTimestamp - 0.0000001) return false;
    const tick = Math.round(timestamp * MEDIA_CLOCK_HZ);
    if (tick <= this.lastTick) return false;
    if (this.sourceFps > 0 && this.sourceFps <= this.targetFps + 0.001) {
      this.lastTick = tick;
      return true;
    }
    this.origin ??= timestamp;
    // Tolerance covers timestamp quantization, e.g. WebCodecs' integer microseconds.
    // Retain the original first observation at every phase.
    const bucket = Math.max(0, Math.floor(
      (timestamp - this.origin + this.clockTolerance - this.phaseSeconds) * this.targetFps + 0.0001,
    ));
    if (bucket <= this.lastBucket) return false;
    this.lastBucket = bucket;
    this.lastTick = tick;
    return true;
  }
}

export interface SourceFrame {
  bitmap: ImageBitmap;
  timestamp: number;
  captureMetrics?:CameraCaptureMetrics;
}

/** One-frame lookahead overlaps decoding with inference without evicting frames. */
export class FramePrefetcher<T extends { close(): void }> {
  private pending:
    | {
        discarded: boolean;
        value?: T | null;
        promise: Promise<{ value: T | null; error?: unknown }>;
      }
    | undefined;
  private closed = false;
  constructor(private readonly read: () => Promise<T | null>) {}
  private start() {
    const entry = {
      discarded: false,
      value: undefined as T | null | undefined,
      promise: undefined as unknown as Promise<{
        value: T | null;
        error?: unknown;
      }>,
    };
    // Convert failures into values until next() consumes them, avoiding an
    // unhandled rejection if decoding fails while inference is still running.
    entry.promise = this.read().then(
      (value) => {
        if (entry.discarded) value?.close();
        else entry.value = value;
        return { value };
      },
      (error) => ({ value: null, error }),
    );
    this.pending = entry;
    return entry;
  }
  async next(): Promise<T | null> {
    if (this.closed) return null;
    const entry = this.pending ?? this.start();
    const outcome = await entry.promise;
    if (entry.discarded || this.closed || entry !== this.pending) return null;
    this.pending = undefined;
    entry.value = undefined;
    if ("error" in outcome) throw outcome.error;
    if (outcome.value) this.start();
    return outcome.value;
  }
  reset() {
    if (this.pending) {
      this.pending.discarded = true;
      this.pending.value?.close();
      this.pending.value = undefined;
      this.pending = undefined;
    }
  }
  close() {
    this.closed = true;
    this.reset();
  }
}

// The Android SDK virtual AVC decoder can return green or transparent frames
// without reporting a decoding error. Prefer software only on that virtual device.
export async function fileDecoderOptions(track: InputVideoTrack): Promise<VideoSinkDecoderOptions | undefined> {
  if (!/Android/i.test(navigator.userAgent) || typeof VideoDecoder === 'undefined' || await track.getCodec() !== 'avc') return;
  const virtualDevice = /sdk_gphone|Android SDK built for/i;
  try {
    if (!virtualDevice.test(navigator.userAgent)) {
      const { userAgentData } = navigator as Navigator & {
        userAgentData?: { getHighEntropyValues(hints: string[]): Promise<{ model?: string }> };
      };
      const hints = await userAgentData?.getHighEntropyValues(['model']);
      if (!virtualDevice.test(hints?.model ?? '')) return;
    }
    const config = await track.getDecoderConfig();
    if (config && (await VideoDecoder.isConfigSupported({ ...config, hardwareAcceleration: 'prefer-software' })).supported) {
      return { hardwareAcceleration: 'prefer-software' };
    }
  } catch { /* The platform default remains available if hints or software decoding are unavailable. */ }
}

/** Read the same encoded samples that the recorder saves, on the movie's own
 * presentation clock. Pulling one bitmap at a time leaves backpressure on
 * compressed media while the detector or the ordered fitter is occupied. */
export function openRecordingFrames(chunks: ReadableStream<Blob>, fps: number) {
  let closeInput: (() => void) | undefined;
  let closed = false;
  let end = 0;
  const controller = new AbortController();
  async function* decode() {
    const { Input, ReadableStreamSource, ALL_FORMATS, CanvasSink } = await import('mediabunny');
    if (closed) return;
    const bytes = chunks.pipeThrough(new TransformStream<Blob, Uint8Array>({
      async transform(blob, output) { output.enqueue(new Uint8Array(await blob.arrayBuffer())); },
    }), { signal: controller.signal });
    const input = new Input({ source: new ReadableStreamSource(bytes), formats: ALL_FORMATS });
    closeInput = () => input.dispose();
    try {
      const track = await input.getPrimaryVideoTrack();
      if (!track || !await track.canDecode()) throw new Error('Cannot decode the recording while it is being written.');
      const sink = new CanvasSink(track, { poolSize: 2, decoderOptions: await fileDecoderOptions(track) });
      const selector = new FrameSelector(fps);
      for await (const sample of sink.canvases()) {
        if (closed) return;
        end = Math.max(end, sample.timestamp + (sample.duration || 1 / (fps || 30)));
        if (sample.timestamp >= 0 && selector.accept(sample.timestamp))
          yield { timestamp: sample.timestamp, bitmap: await createImageBitmap(sample.canvas) };
      }
    } finally {
      closeInput = undefined;
      input.dispose();
    }
  }
  const iterator = decode();
  return {
    async next() { return (await iterator.next()).value; },
    get end() { return end; },
    close() {
      closed = true;
      controller.abort();
      closeInput?.();
      void iterator.return(undefined).catch(() => {});
    },
  };
}

/** Sequential decoding with one selected frame prepared ahead of inference. */
export async function openVideoFile(file: File) {
  // Keep demux/decoder code out of the camera/image startup bundle.
  const { Input, BlobSource, ALL_FORMATS, CanvasSink } =
    await import("mediabunny");
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode()))
      throw new Error(
        "This browser cannot decode this video. Try an H.264 MP4.",
      );
    const [timeline, width, height] = await Promise.all([readVideoTimeline(file, track.number), track.getDisplayWidth(), track.getDisplayHeight()]);
    const duration = timeline?.duration ?? await track.computeDuration();
    const firstTimestamp = timeline?.pts[0] ?? Math.max(0, await track.getFirstTimestamp());
    const decoderTime = (t: number) => timeline?.decoderTime(t) ?? Math.max(firstTimestamp, t);
    const movieTime = (t: number) => timeline ? timeline.movieTime(t) : t;
    let sourceFps: number, samplingFps: number;
    if (timeline) {
      sourceFps = timeline.fps;
      samplingFps = sourceFps <= 30.001 ? sourceFps : 0;
    } else {
      const metrics = await track.computeFrameRateMetrics();
      sourceFps = metrics.averageFrameRate;
      samplingFps = metrics.maxFrameRate <= 30.001
        ? metrics.maxFrameRate : metrics.frameRateIsConstant ? sourceFps : 0;
    }
    const decoderOptions = await fileDecoderOptions(track);
    const sink = new CanvasSink(track, { poolSize: 2, decoderOptions });
    const previewSink = new CanvasSink(track, { poolSize: 1, decoderOptions });
    const thumbnailSink = new CanvasSink(track, { width: 144, height: 80, fit: "cover", poolSize: 1, decoderOptions });
    let iterator = sink.canvases();
    let selector: FrameSelector | undefined = new FrameSelector(samplingFps);
    let minimumTimestamp = 0;
    let closed = false;
    const prefetch = new FramePrefetcher(async () => {
      const activeIterator = iterator;
      const activeSelector = selector;
      const start = minimumTimestamp;
      while (!closed) {
        const { value, done } = await activeIterator.next();
        if (done || closed) return null;
        const timestamp = movieTime(value.timestamp);
        if (timestamp === null || timestamp < start - 0.0000001 || timestamp < 0 ||
          (activeSelector && !activeSelector.accept(timestamp)))
          continue;
        const bitmap = await createImageBitmap(value.canvas);
        return {
          bitmap,
          timestamp,
          close: () => bitmap.close(),
        };
      }
      return null;
    });
    async function preview(timestamp: number) {
      const value = await previewSink.getCanvas(decoderTime(timestamp));
      if (!value || closed) return null;
      const time = movieTime(value.timestamp);
      if (time === null || time < 0) return null;
      return { bitmap: await createImageBitmap(value.canvas), timestamp: time };
    }
    return {
      duration,
      videoSize: { width, height },
      sourceFps,
      next: () => prefetch.next(),
      preview,
      // Magic Stew's trim preview batches ordered timestamps so the decoder
      // can reuse packets. Keep our strip's midpoint samples and full-size seeks.
      async *thumbnails(count: number) {
        const times = Array.from({ length: count }, (_, i) =>
          decoderTime(duration * (i + 0.5) / count));
        let index = 0;
        try {
          for await (const frame of thumbnailSink.canvasesAtTimestamps(times)) {
            if (closed) return;
            // The sink reuses this canvas on the next iteration.
            const timestamp = frame && movieTime(frame.timestamp);
            if (frame && timestamp != null && timestamp >= 0) yield { index, ...frame, timestamp };
            index++;
          }
        } catch {
          // A bad packet can stop the iterator. Try the remaining slots independently.
          for (; index < times.length && !closed; index++) {
            try {
              const frame = await thumbnailSink.getCanvas(times[index]);
              const timestamp = frame && movieTime(frame.timestamp);
              if (frame && !closed && timestamp != null && timestamp >= 0) yield { index, ...frame, timestamp };
            } catch { /* Keep the other slots usable. */ }
          }
        }
      },
      async previewAdjacent(timestamp: number, direction: -1 | 1) {
        if (timeline) {
          const index = timeline.frameAt(timestamp);
          const next = direction < 0 && timestamp > timeline.pts[index] + 1e-6 ? index : index + direction;
          return next < 0 || next >= timeline.count ? null : preview(timeline.pts[next]);
        }
        const boundary = timestamp + direction / 1_000_000;
        if (direction < 0) {
          const value = await previewSink.getCanvas(boundary);
          if (!value || closed || value.timestamp < 0) return null;
          return { bitmap: await createImageBitmap(value.canvas), timestamp: value.timestamp };
        }
        for await (const value of previewSink.canvases(boundary)) {
          if (closed) return null;
          // A range iterator can yield the frame already covering the starting time.
          if (value.timestamp <= timestamp) continue;
          return { bitmap: await createImageBitmap(value.canvas), timestamp: value.timestamp };
        }
        return null;
      },
      seek(timestamp: number, { fullRate = false, phaseSeconds = 0 } = {}) {
        prefetch.reset();
        void iterator.return().catch(() => {});
        iterator = sink.canvases(decoderTime(timestamp));
        minimumTimestamp = timestamp;
        selector = fullRate ? undefined : new FrameSelector(samplingFps, 30, timestamp, 0, phaseSeconds);
      },
      close() {
        closed = true;
        prefetch.close();
        void iterator.return().catch(() => {});
        input.dispose();
      },
    };
  } catch (error) {
    input.dispose();
    throw error;
  }
}
export type VideoFileSource = Awaited<ReturnType<typeof openVideoFile>>;

/** FIFO never replaces an older admitted frame with a newer one. */
export class FrameQueue<T extends { close(): void }> {
  private frames: T[] = [];
  get length() {
    return this.frames.length;
  }
  push(frame: T) {
    this.frames.push(frame);
  }
  shift() {
    return this.frames.shift();
  }
  clear() {
    for (const frame of this.frames) frame.close();
    this.frames = [];
  }
}

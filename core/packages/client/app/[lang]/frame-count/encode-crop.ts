import { drawOrientedFrame, orientedDimensions, type VideoRotation } from '@/lib/video-tools/orientation';
import type { SampleInfo } from './useFrameBuffer';

interface CropExport {
  samples: SampleInfo[];
  keyIdx: number;
  lastDecode: number;
  tsMap: Map<number, number>;
  config: VideoDecoderConfig;
  displayWidth: number;
  displayHeight: number;
  rotation: VideoRotation;
  width: number;
  height: number;
  left: number;
  top: number;
  fps: number;
  outputTime: (index: number) => number;
  onProgress: (count: number) => void;
  signal: AbortSignal;
}

export async function encodeCrop(options: CropExport) {
  const { width, height, rotation, outputTime, signal } = options;
  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer');
  signal.throwIfAborted();
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target, video: { codec: 'avc', width, height },
    fastStart: 'in-memory', firstTimestampBehavior: 'offset',
  });

  // HTMLVideoElement exposes display dimensions. WebCodecs supplies raw pixels.
  // Swap the axes back before drawing straight into the smaller crop canvas.
  const raw = orientedDimensions(options.displayWidth, options.displayHeight, rotation);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');

  let count = 0;
  let decoder: VideoDecoder | undefined;
  let encoder: VideoEncoder | undefined;
  let fail!: (error: unknown) => void;
  const failure = new Promise<never>((_, reject) => { fail = reject; });
  const abort = () => fail(signal.reason);
  signal.addEventListener('abort', abort, { once: true });

  // A codec can stop delivering frames without firing its error callback.
  // Limit inactivity, not total export time.
  let deadline: ReturnType<typeof setTimeout> | undefined;
  function progress() {
    clearTimeout(deadline);
    deadline = setTimeout(() => fail(new Error('Video export stalled')), 30_000);
  }
  try {
    progress();
    const writer = encoder = new VideoEncoder({
      error: fail,
      output(chunk, metadata) {
        try {
          muxer.addVideoChunk(chunk, metadata ?? undefined);
          progress();
        } catch (error) { fail(error); }
      },
    });
    writer.configure({
      codec: 'avc1.640033', width, height, bitrate: 16_000_000, framerate: options.fps,
    });
    const reader = decoder = new VideoDecoder({
      error: fail,
      output(frame) {
        try {
          progress();
          const index = options.tsMap.get(frame.timestamp);
          if (index === undefined) return; // pre-roll
          drawOrientedFrame(context, frame, raw.width, raw.height, rotation, options.left, options.top);
          const timestamp = outputTime(index);
          const cropped = new VideoFrame(canvas, { timestamp, duration: outputTime(index + 1) - timestamp });
          try {
            writer.encode(cropped, { keyFrame: count % 60 === 0 });
          } finally {
            cropped.close();
          }
          options.onProgress(++count);
        } catch (error) { fail(error); }
        finally { frame.close(); }
      },
    });
    reader.configure(options.config);

    // Limit both queues. Stop feeding on failure even if a pending flush
    // never settles, and let finally release the two hardware codecs.
    let stopped = false;
    async function feed() {
      for (let i = options.keyIdx; i <= options.lastDecode; i++) {
        while (!stopped && (reader.decodeQueueSize >= 6 || writer.encodeQueueSize >= 4)) {
          await new Promise(resolve => setTimeout(resolve, 4));
        }
        if (stopped) return;
        const sample = options.samples[i];
        reader.decode(new EncodedVideoChunk({
          type: sample.isSync ? 'key' : 'delta',
          timestamp: sample.timestamp, duration: sample.duration, data: sample.data,
        }));
      }
      await reader.flush();
      if (!stopped) await writer.flush();
    }
    try {
      await Promise.race([failure, feed()]);
    } finally {
      stopped = true;
    }
    muxer.finalize();
    return target.buffer;
  } finally {
    clearTimeout(deadline);
    signal.removeEventListener('abort', abort);
    if (decoder && decoder.state !== 'closed') decoder.close();
    if (encoder && encoder.state !== 'closed') encoder.close();
  }
}

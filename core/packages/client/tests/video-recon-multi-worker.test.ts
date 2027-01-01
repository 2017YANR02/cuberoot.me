import { afterEach, expect, it, vi } from 'vitest';
import { reviewMultiVideo, type MultiPacket } from '@/lib/video-recon/multi/client';
import { reviewFrames } from '@/lib/video-recon/multi/decode';
import { createReviewSampler, type ReviewSampling } from '@/lib/video-recon/multi/review-sampling';
import type { MultiReviewRequest } from '@/lib/video-recon/multi/types';

const { close, dispose, draw } = vi.hoisted(() => ({ close: vi.fn(), dispose: vi.fn(), draw: vi.fn() }));
vi.mock('mediabunny', () => ({
  ALL_FORMATS: [], BlobSource: class {},
  Input: class {
    getPrimaryVideoTrack() { return { number: 1, canDecode: () => true, getTimeResolution: () => 1000 }; }
    dispose = dispose;
  },
  VideoSampleSink: class {
    *samples() {
      for (const timestamp of [.98, 1, 1.016, 1.033, 1.067, 1.1]) {
        yield { displayWidth: 1536, displayHeight: 384, timestamp, draw, close };
      }
    }
  },
}));

const request: MultiReviewRequest = {
  event: '444bf', file: new File([], 'take.webm', { type: 'video/webm' }), start: 1, end: 1.1, scramble: '',
};
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

function stubCanvas() {
  vi.stubGlobal('OffscreenCanvas', class {
    constructor(readonly width: number, readonly height: number) {}
    getContext() {
      return { canvas: this, translate() {}, rotate() {}, scale() {},
        getImageData: () => ({ data: new Uint8ClampedArray(this.width * this.height * 4) }) };
    }
  });
}

it('keeps millisecond WebM timestamps and closes skipped samples before the next video', async () => {
  stubCanvas();
  const times: number[] = [];
  for await (const frame of reviewFrames({
    ...request, crop: { x: .5, y: 0, width: .5, height: 1 }, transform: { rotation: 90, flipH: true, flipV: false },
  })) {
    times.push(frame.time);
    expect([frame.width, frame.height]).toEqual([192, 384]);
  }
  expect(times).toEqual([1, 1.033, 1.067]);
  // On WebKit a cropped VideoFrame can draw the entire image. Clip the
  // destination to the right half while leaving the source rectangle intact.
  expect(draw).toHaveBeenCalledWith(expect.anything(), -576, -96, 768, 192);
  expect(draw).toHaveBeenCalledTimes(3);
  expect(close).toHaveBeenCalledTimes(6);
  expect(dispose).toHaveBeenCalledTimes(1);
});

it('only draws in-range auxiliary samples when requested, at the original scale and movie time', async () => {
  stubCanvas();
  const times: [number, true | undefined][] = [];
  for await (const frame of reviewFrames({ ...request, event: '222' }, { denseFps: 60 })) {
    times.push([frame.time, frame.extra]);
    expect([frame.width, frame.height]).toEqual([384, 96]);
  }
  expect(times).toEqual([[1, undefined], [1.016, true], [1.033, undefined], [1.067, undefined]]);
  expect(draw).toHaveBeenCalledTimes(4);
  expect(close).toHaveBeenCalledTimes(6);
  expect(dispose).toHaveBeenCalledTimes(1);
});

it('keeps the primary clock independent of dense bursts, duplicate PTS and slow intervals', () => {
  const burst = [0, .008, .017, .025, .033, .042, .05, .058, .067, .075, .083, .092, .1];
  const slow = Array.from({ length: 44 }, (_, i) => 1 + Math.round(i * 1000 / 44) / 1000);
  function select(options?: ReviewSampling) {
    const sample = createReviewSampler(0, .001, options);
    const main: number[] = [], extra: number[] = [];
    for (const time of [...burst, .1, ...slow]) {
      const kind = sample(time);
      if (kind) (kind === 'main' ? main : extra).push(time);
    }
    return { main, extra };
  }
  const { main, extra } = select();
  expect(extra).toEqual([]);
  expect(main.slice(0, 4)).toEqual([0, .033, .067, .1]);
  expect(select({ denseFps: 60 })).toEqual({ main, extra: [.017, .05, .083] });
  expect(select({ denseFps: 120 })).toEqual({ main, extra: burst.filter(t => !main.includes(t)) });
});

it('discards already queued progress and stops the worker when a take is cancelled', async () => {
  const progress = vi.fn(), terminate = vi.fn(), controller = new AbortController();
  let queued!: (packet: { data: MultiPacket }) => void;
  vi.stubGlobal('Worker', class {
    onmessage!: typeof queued;
    postMessage() { queued = this.onmessage; }
    terminate = terminate;
  });
  const pending = reviewMultiVideo(request, progress, controller.signal);
  controller.abort();
  queued({ data: { type: 'progress', progress: { phase: 'tracking', fraction: .7, frames: 16 } } });
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  expect(progress).not.toHaveBeenCalled();
  expect(terminate).toHaveBeenCalledTimes(1);
});

it.each([
  ['444', 120_000], ['555', 240_000], ['666', 360_000], ['777', 480_000],
] as const)('stops %s on the original deadline even after progress', async (event, limit) => {
  vi.useFakeTimers();
  try {
    const terminate = vi.fn();
    let send!: (packet: { data: MultiPacket }) => void;
    vi.stubGlobal('Worker', class {
      onmessage!: typeof send;
      postMessage() { send = this.onmessage; }
      terminate = terminate;
    });
    const pending = reviewMultiVideo({ ...request, event, scramble: 'R U' }, vi.fn(), new AbortController().signal);
    vi.advanceTimersByTime(limit - 1);
    expect(terminate).not.toHaveBeenCalled();
    send({ data: { type: 'progress', progress: { phase: 'tracking', fraction: .4, frames: 16 } } });
    vi.advanceTimersByTime(1);
    await expect(pending).resolves.toMatchObject({
      status: 'failed', issue: 'timeout', failure: { stage: 'tracking' }, frames: 16,
    });
    expect(terminate).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});

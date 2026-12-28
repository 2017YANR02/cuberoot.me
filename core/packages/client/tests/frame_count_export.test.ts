import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeCrop } from '@/app/[lang]/frame-count/encode-crop';

vi.mock('mp4-muxer', () => ({
  Muxer: class { finalize() {} },
  ArrayBufferTarget: class { buffer = new ArrayBuffer(1); },
}));

function exportWithCodecs(rotation: 90 | 270, fail?: 'encoder' | 'decoder' | 'stalled') {
  const transform = vi.fn();
  const closed = vi.fn();
  const released = vi.fn();
  const progress = vi.fn();
  vi.stubGlobal('OffscreenCanvas', class {
    getContext() { return { setTransform: transform, clearRect() {}, drawImage() {} }; }
  });
  vi.stubGlobal('VideoFrame', class { close = released; });
  vi.stubGlobal('EncodedVideoChunk', class {});
  vi.stubGlobal('VideoEncoder', class {
    constructor(private init: VideoEncoderInit) {}
    encodeQueueSize = fail === 'stalled' ? 4 : 0;
    configure() {}
    encode() {
      if (fail === 'encoder') this.init.error(new DOMException('encoder'));
    }
    async flush() {}
    close = closed;
  });
  vi.stubGlobal('VideoDecoder', class {
    constructor(private init: VideoDecoderInit) {}
    configure() {}
    decode() {
      if (fail === 'decoder') this.init.error(new DOMException('decoder'));
      else this.init.output({ timestamp: 0, close: released } as unknown as VideoFrame);
    }
    flush() { return fail ? new Promise<void>(() => {}) : Promise.resolve(); }
    close = closed;
  });
  const result = encodeCrop({
    samples: [{ index: 0, timestamp: 0, duration: 40_000, data: new Uint8Array(1), isSync: true }],
    keyIdx: 0, lastDecode: 0, tsMap: new Map([[0, 0]]), config: { codec: 'avc1.640033' },
    displayWidth: 180, displayHeight: 320, rotation, width: 100, height: 200, left: 14, top: 72,
    fps: 25, outputTime: i => i * 40_000, onProgress: progress, signal: new AbortController().signal,
  });
  return { result, transform, closed, released, progress };
}

describe('frame count crop export', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it.each([
    [90, [0, 1, -1, 0, 166, -72]],
    [270, [0, -1, 1, 0, -14, 248]],
  ] as const)('applies the crop origin after %i degree rotation', async (rotation, expected) => {
    const { result, transform, closed, released, progress } = exportWithCodecs(rotation);
    await result;
    expect(transform).toHaveBeenCalledWith(...expected);
    expect(progress).toHaveBeenCalledWith(1);
    expect(closed).toHaveBeenCalledTimes(2);
    expect(released).toHaveBeenCalledTimes(2);
  });
  it('stops feeding the decoder while the encoder queue is full and times out a stall', async () => {
    vi.useFakeTimers();
    const { result, progress, closed } = exportWithCodecs(90, 'stalled');
    const rejection = expect(result).rejects.toThrow('Video export stalled');
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(30_004);
    await rejection;
    expect(progress).not.toHaveBeenCalled();
    expect(closed).toHaveBeenCalledTimes(2);
  });
  it.each(['decoder', 'encoder'] as const)('releases codecs on %s error even with a stuck flush', async fail => {
    const { result, closed, released } = exportWithCodecs(90, fail);
    await expect(result).rejects.toThrow(fail);
    expect(closed).toHaveBeenCalledTimes(2);
    expect(released).toHaveBeenCalledTimes(fail === 'encoder' ? 2 : 0);
  });
});

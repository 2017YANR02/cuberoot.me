// @vitest-environment jsdom
import { File as NodeFile } from 'node:buffer';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';

const sample = (offset: number, size: number, cts: number) => ({
  offset, size, cts, duration: 1, timescale: 30, is_sync: cts === 0,
});
const recording = () => new NodeFile([new Uint8Array([0, 1, 2, 0, 3, 4])], 'clip.mov') as unknown as File;
const table = () => [sample(1, 2, 0), sample(4, 2, 1)];
vi.mock('mp4box', () => ({
  createFile: () => ({
    onReady: (_info: unknown) => {},
    appendBuffer() {
      this.onReady({ videoTracks: [{ id: 1, codec: 'avc1', video: { width: 200, height: 90 } }] });
      return 6;
    },
    getTrackById() {},
    getTrackSamplesInfo: table,
    flush() {},
    stop() {},
  }),
}));
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

it('reads adjacent samples as views of one range, skipping interleaved audio and stopping on cancellation', async () => {
  const { readFrameSamples } = await import('@/app/[lang]/frame-count/useFrameBuffer');
  const file = recording();
  const read = vi.spyOn(file, 'slice');
  const samples = await readFrameSamples(file, table(), () => false, vi.fn());
  expect(read).toHaveBeenCalledExactlyOnceWith(1, 6);
  expect(samples?.map(s => [...s.data])).toEqual([[1, 2], [3, 4]]);
  expect(samples![0].data.buffer).toBe(samples![1].data.buffer);
  expect(await readFrameSamples(file, table(), () => true, vi.fn())).toBeNull();
});

it('keeps dark-centred frames and releases samples, surfaces and decode caches when leaving the editor', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const pixels = new Uint8ClampedArray(8 * 8 * 4);
  pixels[0] = 240;
  const getImageData = vi.fn(() => ({ data: pixels }));
  const surfaces: { close: ReturnType<typeof vi.fn> }[] = [];
  const bitmap = () => {
    const surface = { close: vi.fn() };
    surfaces.push(surface);
    return surface;
  };
  vi.stubGlobal('OffscreenCanvas', class {
    getContext() { return { getImageData, drawImage() {}, clearRect() {}, setTransform() {}, fillRect() {} }; }
    transferToImageBitmap() { return bitmap(); }
  });
  vi.stubGlobal('createImageBitmap', async () => bitmap());
  vi.stubGlobal('EncodedVideoChunk', class {
    timestamp: number;
    constructor(chunk: EncodedVideoChunkInit) { this.timestamp = chunk.timestamp; }
  });
  vi.stubGlobal('VideoDecoder', class {
    state = 'configured';
    constructor(private options: VideoDecoderInit) {}
    configure() {}
    decode(chunk: EncodedVideoChunk) {
      this.options.output({ timestamp: chunk.timestamp, close() {} } as VideoFrame);
    }
    async flush() {}
    close() { this.state = 'closed'; }
  });
  const { useFrameBuffer } = await import('@/app/[lang]/frame-count/useFrameBuffer');
  const file = recording();
  let buffer!: ReturnType<typeof useFrameBuffer>;
  function Editor({ active }: { active: boolean }) {
    buffer = useFrameBuffer(active ? file : null, 30, null);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  try {
    await act(async () => root.render(createElement(Editor, { active: true })));
    expect(buffer.sampleCount).toBe(2);
    expect(buffer.getKeyFrameThumb(0)).toBeTruthy();
    expect(getImageData).toHaveBeenCalledExactlyOnceWith(0, 0, 8, 8);
    await act(async () => buffer.prefetch(0, 2));
    expect(buffer.getFrame(0)).toBeTruthy();
    await act(async () => root.render(createElement(Editor, { active: false })));
    expect(buffer.sampleCount).toBe(0);
    expect(buffer.decoderConfig).toBeNull();
    expect(buffer.keyFrameThumbs).toHaveLength(0);
    expect(buffer.getKeyFrameThumb(0)).toBeNull();
    for (const surface of surfaces) expect(surface.close).toHaveBeenCalledOnce();
    await act(async () => root.render(createElement(Editor, { active: true })));
    expect(buffer.sampleCount).toBe(2);
  } finally {
    await act(async () => root.unmount());
  }
});

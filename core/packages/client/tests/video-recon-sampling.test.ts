// @vitest-environment jsdom
import { File as NodeFile } from 'node:buffer';
import { act, createElement, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { ReviewDetails } from '@/app/[lang]/video-recon/ReviewDetails';
import { detectCaptionCrop } from '@/lib/video-tools/caption-crop';

// The two visible seconds come from [0, 1) and [4, 5) of a five-second track.
const clip = () => new NodeFile(['mp4'], 'cut.mp4') as unknown as File;
vi.mock('mp4box', () => ({
  Log: { error: vi.fn() },
  createFile: () => ({
    buildTrakSampleLists() {},
    onReady: (_info: unknown) => {},
    appendBuffer() {
      const edits = [0, 40].map(media_time => ({
        media_time, segment_duration: 10, media_rate_integer: 1, media_rate_fraction: 0,
      }));
      this.onReady({ timescale: 10, videoTracks: [{ id: 1, timescale: 10, edits }] });
      return 3;
    },
    getTrackSamplesInfo: () => Array.from({ length: 50 }, (_, cts) => ({ cts, duration: 1 })),
  }),
}));

const seeks: number[] = [];
const sinkOptions = vi.fn();
vi.mock('mediabunny', () => ({
  ALL_FORMATS: [], BlobSource: class {},
  Input: class {
    getPrimaryVideoTrack() { return { number: 1, canDecode: () => true }; }
    dispose() {}
  },
  CanvasSink: class {
    constructor(_track: unknown, options: unknown) { sinkOptions(options); }
    getCanvas(time: number) { seeks.push(time); return { canvas: {} }; }
    *canvasesAtTimestamps(times: number[]) { for (const time of times) yield this.getCanvas(time); }
  },
}));
vi.mock('@/components/SettingsDialog', () => ({
  default: ({ children }: { children: (close: () => void) => unknown }) => children(() => {}),
}));

afterEach(() => { seeks.length = 0; vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('decodes issue thumbnails after the edit but seeks the player in visible time', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const ctx = { translate: vi.fn(), rotate: vi.fn(), scale: vi.fn(), drawImage: vi.fn(), save() {}, restore() {} };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(vi.fn().mockReturnValue(ctx));
  const host = document.createElement('div'), root = createRoot(host);
  const onSeek = vi.fn();
  const view = { sourceFile: clip(), cubeSolved: true,
    sourceTransform: { rotation: 90, flipH: true, flipV: false },
    frameIssues: [.3, 1.5].map((timestamp, index) => ({ timestamp, index, reason: 'missing' })),
  } as ComponentProps<typeof ReviewDetails>['view'];
  try {
    await act(async () => root.render(createElement(ReviewDetails, { view, onSeek })));
    await act(async () => host.querySelector('button')!.click());
    await vi.waitFor(() => expect(seeks).toEqual([expect.closeTo(.3), expect.closeTo(4.5)]));
    expect(sinkOptions).toHaveBeenCalledWith(expect.objectContaining({ width: 135, height: 240, fit: 'contain' }));
    expect(ctx.translate).toHaveBeenCalledWith(120, 67.5);
    expect(ctx.rotate).toHaveBeenCalledWith(Math.PI / 2);
    expect(ctx.scale).toHaveBeenCalledWith(-1, 1);
    expect(ctx.drawImage).toHaveBeenCalledWith(expect.anything(), -67.5, -120);
    host.querySelectorAll<HTMLButtonElement>('.review-issue-frames button')[1].click();
    expect(onSeek).toHaveBeenCalledWith(1.5);
  } finally { await act(async () => root.unmount()); }
});

it('samples only visible frames for black-bar detection, including the exact cut', async () => {
  vi.stubGlobal('createImageBitmap', () => ({ width: 320, height: 180, close() {} }));
  const data = new Uint8ClampedArray(320 * 180 * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  data.fill(255, 320 * 20 * 4, 320 * 160 * 4);
  vi.stubGlobal('OffscreenCanvas', class {
    getContext() { return { drawImage() {}, getImageData: () => ({ data }) }; }
  });
  expect(await detectCaptionCrop(clip(), 320, 180, 2, new AbortController().signal))
    .toEqual({ x: 0, y: 20, width: 320, height: 140 });
  expect(seeks).toEqual([expect.closeTo(.3), expect.closeTo(4), expect.closeTo(4.7)]);
});

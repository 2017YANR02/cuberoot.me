// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { encodeCrop } from '@/app/[lang]/frame-count/encode-crop';
import { exportVideoFrame } from '@/lib/video-tools/export';
import { renderTransformedReconVideo } from '@/lib/video-recon/export-transformed';
import { initialCaptionStyle, prepareCaptions } from '@/lib/video-tools/recon-captions';
import { renderCuts } from '@/lib/video-tools/export-cuts';

vi.mock('@/lib/video-tools/export-cuts', () => ({ renderCuts: vi.fn() }));
vi.mock('@/lib/scramble-dist/download', () => ({ downloadBlob: vi.fn() }));

const crop = { x: 0.1, y: 0.25, width: 0.5, height: 0.5 };
const file = new File([], 'test.mp4');
const transform = { rotation: 90 as const, flipH: true, flipV: false };
function surface() {
  const canvas = document.createElement('canvas');
  const ctx = { canvas, clearRect() {}, save() {}, restore() {}, translate: vi.fn(), scale: vi.fn(), rotate: vi.fn(), drawImage: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype as { getContext(type: '2d'): CanvasRenderingContext2D | null }, 'getContext')
    .mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  return ctx;
}

describe('frame count export', () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.resetAllMocks(); });

  it.each([90, 270] as const)('crops the same displayed region for PNG and MP4 before %i degree rotation', async rotation => {
    const ctx = surface();
    const edits = { rotation, flipH: rotation === 90, flipV: rotation === 270 };
    const video = document.createElement('video');
    Object.defineProperties(video, { videoWidth: { value: 180 }, videoHeight: { value: 320 } });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(cb => cb(new Blob()));
    expect(await exportVideoFrame(file.name, 0, null, video, crop, edits)).toBe(true);
    expect(ctx.drawImage).toHaveBeenCalledWith(video, -63, -160, 180, 320);
    const draw = vi.fn();
    vi.mocked(renderCuts).mockImplementation(async (_, ranges, progress, _signal, paint) => {
      expect(ranges).toEqual([{ start: 1, end: 2 }]);
      paint!({ displayWidth: 180, displayHeight: 320, draw } as never, 1);
      progress(1);
      return file;
    });
    await encodeCrop(file, { start: 1, end: 2 }, crop, edits, vi.fn(), new AbortController().signal);
    expect(draw).toHaveBeenCalledWith(ctx, -63, -160, 180, 320);
    expect(ctx.canvas).toMatchObject({ width: 160, height: 90 });
    expect(ctx.rotate.mock.calls).toEqual([[rotation * Math.PI / 180], [rotation * Math.PI / 180]]);
    const scale = [edits.flipH ? -1 : 1, edits.flipV ? -1 : 1];
    expect(ctx.scale.mock.calls).toEqual([scale, scale]);
  });

  it('keeps a one-pixel selection in bounds and scales into an even AVC canvas', async () => {
    const ctx = surface();
    const draw = vi.fn();
    vi.mocked(renderCuts).mockImplementation(async (_, _ranges, _progress, _signal, paint) => {
      paint!({ displayWidth: 100, displayHeight: 100, draw } as never, 0);
      return file;
    });
    await encodeCrop(file, undefined, { x: .99, y: .95, width: .01, height: .05 }, transform, vi.fn(), new AbortController().signal);
    expect(draw).toHaveBeenCalledWith(ctx, -199, -78, 200, 80);
    expect(ctx.canvas).toMatchObject({ width: 4, height: 2 });
  });

  it('positions the full decoded frame beneath a cropped and rotated recon overlay', async () => {
    const ctx = surface();
    const draw = vi.fn();
    vi.mocked(renderCuts).mockImplementation(async (_, _ranges, _progress, _signal, paint) => {
      paint!({ displayWidth: 180, displayHeight: 320, draw } as never, 0);
      return file;
    });
    const area = { x: 80, y: 72, width: 160, height: 90 };
    const overlay = vi.fn();
    await renderTransformedReconVideo(file, transform, prepareCaptions([]), initialCaptionStyle,
      vi.fn(), new AbortController().signal, undefined, area, undefined, overlay);
    expect(draw).toHaveBeenCalledWith(ctx, -63, -160, 180, 320);
    expect(overlay).toHaveBeenCalledWith(ctx, 0, area);
  });

  it('cancels a stalled renderer', async () => {
    vi.useFakeTimers();
    surface();
    vi.mocked(renderCuts).mockImplementation(() => new Promise(() => {}));
    const result = encodeCrop(file, undefined, undefined, transform, vi.fn(), new AbortController().signal);
    const rejection = expect(result).rejects.toThrow('Video export stalled');
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(30_004);
    await rejection;
    expect(vi.mocked(renderCuts).mock.calls[0][3].aborted).toBe(true);
  });

  it.each(['encoder', 'decoder'])('propagates %s failures without waiting for a timeout', async error => {
    vi.useFakeTimers();
    surface();
    vi.mocked(renderCuts).mockRejectedValue(new Error(error));
    await expect(encodeCrop(file, undefined, crop, transform, vi.fn(), new AbortController().signal)).rejects.toThrow(error);
    expect(vi.getTimerCount()).toBe(0);
  });
});

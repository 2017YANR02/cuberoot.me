// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { exportVideoClip } from '@/lib/video-tools/export';
import { renderCuts } from '@/lib/video-tools/export-cuts';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { readVideoTimeline } from '@/lib/video-tools/video-timeline';

const conversion = vi.hoisted(() => ({
  isValid: true, utilizedTracks: [{ type: 'video' }],
  execute: vi.fn(), cancel: vi.fn(), dispose: vi.fn(),
}));
vi.mock('mediabunny', () => ({
  ALL_FORMATS: [], Input: class { dispose = conversion.dispose; }, BlobSource: class {}, BufferTarget: class {},
  Mp4OutputFormat: class {}, Output: class {}, Conversion: { init: async () => conversion },
}));
vi.mock('@/lib/video-tools/export-cuts', () => ({ renderCuts: vi.fn() }));
vi.mock('@/lib/video-tools/video-timeline', () => ({ readVideoTimeline: vi.fn() }));
vi.mock('@/lib/scramble-dist/download', () => ({ downloadBlob: vi.fn() }));

afterEach(() => vi.resetAllMocks());
const file = new File([], 'old.mp4');

it('cancels an in-flight uncropped conversion and releases its input on source change', async () => {
  const controller = new AbortController();
  conversion.execute.mockImplementation(() => new Promise<void>((_, reject) => {
    conversion.cancel.mockImplementation(async () => reject(new Error('conversion stopped')));
    controller.abort();
  }));
  await expect(exportVideoClip(file, undefined, vi.fn(), controller.signal)).rejects.toThrow('conversion stopped');
  expect(conversion.cancel).toHaveBeenCalledOnce();
  expect(conversion.dispose).toHaveBeenCalledOnce();
  expect(downloadBlob).not.toHaveBeenCalled();
});

it('propagates cancellation to edit-list re-encoding and discards a late result', async () => {
  const controller = new AbortController();
  const progress = vi.fn();
  vi.mocked(readVideoTimeline).mockResolvedValue({ canCopy: false } as NonNullable<Awaited<ReturnType<typeof readVideoTimeline>>>);
  vi.mocked(renderCuts).mockImplementation(async (_, _ranges, update, signal) => {
    expect(signal).toBe(controller.signal);
    controller.abort();
    update(1);
    return file;
  });
  await expect(exportVideoClip(file, undefined, progress, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  expect(progress).not.toHaveBeenCalled();
  expect(downloadBlob).not.toHaveBeenCalled();
});

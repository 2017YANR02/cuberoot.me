import { expect, test, vi } from 'vitest';
import { RoiTracker, type FrameResult, type Settings } from '@/lib/video-recon/engine/detector';
import { RecordedFrameObservations } from '@/lib/video-recon/engine/recorded-frame-observations';

test('file reuse requires the same detector input and restores the output tracker', async () => {
  let byte = 12;
  const fingerprint = vi.fn(async () => Uint8Array.of(byte));
  const cache = new RecordedFrameObservations(fingerprint);
  const bitmap = { width: 1920, height: 1080 } as ImageBitmap;
  const settings: Settings = { thresholds: [.4], presenceThreshold: .05, bboxThreshold: .25, roiPadding: .4 };
  const tracker = new RoiTracker();
  const record = { mode: 'capture' as const, takeId: 'a', timestamp: .04 };
  const read = { ...record, mode: 'review' as const };
  const captured = await cache.probe(record, bitmap, tracker, settings);
  const detection = {} as FrameResult;
  tracker.initialize({ box: [400, 500, 500, 600], score: .9 }, 1920, 1080, .4);
  const output = tracker.state;
  captured?.save?.(detection);

  expect(await cache.probe(read, bitmap, tracker, settings)).toBeUndefined();
  tracker.reset();
  expect(await cache.probe({ ...read, timestamp: .041 }, bitmap, tracker, settings)).toBeUndefined();
  expect(await cache.probe({ ...read, takeId: 'b' }, bitmap, tracker, settings)).toBeUndefined();
  expect(await cache.probe(read, bitmap, tracker, { ...settings, bboxThreshold: .2 })).toBeUndefined();
  expect(fingerprint).toHaveBeenCalledTimes(1);

  byte++;
  expect(await cache.probe(read, bitmap, tracker, settings)).toBeUndefined();
  expect(tracker.roi).toBeNull();
  byte--;
  expect((await cache.probe(read, bitmap, tracker, settings))?.result).toBe(detection);
  expect(tracker.state).toEqual(output);

  const next = await cache.probe({ ...record, timestamp: .08 }, bitmap, tracker, settings);
  tracker.reset();
  next?.save?.(detection);
  tracker.restore({ ...output, baseSide: output.baseSide + 1 });
  expect(await cache.probe({ ...read, timestamp: .08 }, bitmap, tracker, settings)).toBeUndefined();
  tracker.restore(output);
  expect((await cache.probe({ ...read, timestamp: .08 }, bitmap, tracker, settings))?.result).toBe(detection);
  expect(tracker.state).toEqual(new RoiTracker().state);
});

test('an exposure on the movie clock survives encoding and interleaved missing frames', async () => {
  const fingerprint = vi.fn(async () => Uint8Array.of(0));
  const cache = new RecordedFrameObservations(fingerprint);
  const bitmap = { width: 1920, height: 1080 } as ImageBitmap;
  const settings: Settings = { thresholds: [.4], presenceThreshold: .05, bboxThreshold: .25, roiPadding: .4 };
  const tracker = new RoiTracker();
  const capture = { mode: 'capture' as const, movieClock: true, takeId: 'take', timestamp: .100001 };
  const saved = await cache.probe(capture, bitmap, tracker, settings);
  const cube = { box: [400, 500, 500, 600] as [number, number, number, number], score: .9 };
  tracker.initialize(cube, 1920, 1080, .4);
  const result = { cube, detections: [{}] } as FrameResult;
  saved?.save?.(result);
  const review = { ...capture, mode: 'review' as const, timestamp: .1 };
  expect((await cache.probe(review, bitmap, tracker, settings))?.result).toBe(result);
  expect(await cache.probe({ ...review, timestamp: .12 }, bitmap, tracker, settings)).toBeUndefined();
  expect(await cache.probe({ ...review, takeId: 'different' }, bitmap, tracker, settings)).toBeUndefined();
  expect(await cache.probe(review, { width: 1080, height: 1920 } as ImageBitmap, tracker, settings)).toBeUndefined();
  tracker.initialize({ ...cube, box: [50, 40, 100, 95] }, 1920, 1080, .4);
  expect(await cache.probe(review, bitmap, tracker, settings)).toBeUndefined();
  expect(fingerprint).not.toHaveBeenCalled();
});

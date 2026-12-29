import 'fake-indexeddb/auto';
import { expect, it, vi } from 'vitest';
import { LocalReplayStorage } from '@/lib/video-recon/engine/timer-replay-cache';
import { reviewFileDigest } from '@/lib/video-recon/engine/timer-file-review-cache';

const clip = (id: string, length = 1) => ({
  id, start: 0, end: 1, clockFps: 30, missingImages: 0, complete: true,
  frames: Array(length).fill({timestamp: 0, result: {}, image: new Blob(['frame'])}),
});

it('evicts in save order including replacements and caps geometry for long solves', async () => {
  const cache = new LocalReplayStorage();
  await Promise.all(Array.from({length: 50}, (_, i) => cache.save(clip(String(50 - i)))));
  await cache.save(clip('50'));
  await cache.save(clip('51'));
  expect(await cache.load('49')).toBeUndefined();
  expect((await cache.load('50'))?.frames[0]).not.toHaveProperty('image');
  await cache.save(clip('long', 18_000));
  expect(await cache.load('51')).toBeUndefined();
  expect((await cache.load('long'))?.frames).toHaveLength(18_000);
  await cache.remove('long');
  expect(await cache.load('long')).toBeUndefined();
});

it('matches the entire recording without a whole movie allocation', async () => {
  const data = new Uint8Array(3 * 1024 * 1024);
  const movie = new File([data], 'a.mp4');
  const read = vi.spyOn(movie, 'arrayBuffer');
  const key = await reviewFileDigest(movie);
  expect(key).toBeTruthy();
  expect(read).not.toHaveBeenCalled();
  data[1024 * 1024 + 1] = 1;
  expect(await reviewFileDigest(new File([data], 'a.mp4'))).not.toEqual(key);
});

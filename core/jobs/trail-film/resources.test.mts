import test from 'node:test';
import assert from 'node:assert/strict';
import { guard, type Load } from './resources.mts';
import { mediaFits } from './mini-media.mts';
import { queue } from './queue.mts';

const normal: Load = {
  boot: 1, swap: 17, pressure: 1, availableGiB: 32, diskGiB: 30, otherCpu: 12, gpu: 12, jobMiB: 640, jobCpu: 65,
};

test('busy machines do not claim jobs, sustained contention hands a lease back', () => {
  for (const load of [{ otherCpu: 80 }, { gpu: 85 }, { diskGiB: 14 }, { availableGiB: 14 }]) {
    assert.equal(guard({ ...normal, ...load }, normal, false, 0).action, 'yield');
  }
  for (const load of [{ otherCpu: 75 }, { gpu: 85 }, { jobCpu: 260 }]) {
    const busy = { ...normal, ...load };
    let d = guard(busy, normal, true, 0);
    assert.equal(d.action, 'continue');
    d = guard(busy, normal, true, d.busyCount);
    assert.equal(d.action, 'continue');
    assert.equal(guard(normal, normal, true, d.busyCount).busyCount, 0);
    assert.equal(guard(busy, normal, true, d.busyCount).action, 'yield');
  }
});

test('memory and swap guards trip on the first sample, even after a restart', () => {
  for (const load of [{ boot: 2 }, { swap: 18 }, { pressure: 2 }, { jobMiB: 3072 }, { availableGiB: 7 }]) {
    for (const running of [true, false]) assert.equal(guard({ ...normal, ...load }, normal, running, 0).action, 'stop');
  }
});

test('storage reserves the maximum movie and leaves the Mini a 16 GiB disk floor', () => {
  const gib = 1024 ** 3;
  const last = 6 * gib - 320 * 1024 ** 2;
  assert.equal(mediaFits(last, 16 * gib), true);
  assert.equal(mediaFits(last + 1, 20 * gib), false);
  assert.equal(mediaFits(0, 16 * gib - 1), false);
});

test('fixtures are isolated from production and queue requests require a separate key', () => {
  const key = 'x'.repeat(40);
  assert.throws(() => queue('https://api.cuberoot.me', key, true));
  assert.throws(() => queue('http://127.0.0.1:8010', key, false));
  assert.throws(() => queue('http://127.0.0.1:8010', '', true));
  assert.throws(() => queue('http://127.0.0.1:8010@example.org', key, true));
});

import { expect, it } from 'vitest';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { followLift, movingForeground } from '@/lib/video-recon/multi/grid-open-lift';
import { HIDDEN } from '@/lib/video-recon/multi/pixels';

it('tracks a lifted face past a stationary coloured distractor without mutating sticker evidence', () => {
  const puzzle = cubeGeometry(4);
  const state = playTurns(puzzle, puzzle.parse("Rw U2 Fw' R2 Uw B'"));
  const width = 96, height = 72, x = 24, y = 48, size = 24;
  const banner = 75 + width * 18;
  const frames = [0, 4, 8, 12].map((lift, index) => {
    const ink = new Uint8Array(width * height).fill(HIDDEN);
    ink[banner] = 0xf3;
    for (let j = 0; j < size; ++j) for (let i = 0; i < size; ++i) {
      const sticker = Math.floor(j / 6) * 4 + Math.floor(i / 6);
      ink[x - size / 2 + i + width * (y - size / 2 + j - lift)] = 0xf0 | state[sticker];
    }
    return { width, height, ink, light: new Uint8Array(ink.length), time: index / 30, candidates: [] };
  });
  const pose = camera({ x, y, scale: size / 3, yaw: 0, pitch: 0, roll: 0, perspective: 0 });
  // Simulate the detector jumping to a distant banner as the cube is picked up.
  const regions = frames.map((_, i) => ({ x: i ? 75 : x, y: i ? 18 : y, size, confidence: 1 }));
  const anchor = { index: 0, pose, regions, typical: size, weight: 1, agreement: 1, state };
  const foreground = movingForeground(frames, anchor);
  expect(foreground.frames[1].ink[banner]).toBe(HIDDEN);
  expect(foreground.frames[1].ink[x + y * width]).toBe(frames[1].ink[x + y * width]);
  expect(frames[1].ink[banner]).toBe(0xf3);
  const tracked = followLift(foreground.frames, anchor);
  expect(Math.abs(tracked.regions[3].y - (y - 12))).toBeLessThan(2);
  expect(Math.abs(tracked.regions[3].x - x)).toBeLessThan(2);
  expect(regions[3].x).toBe(75);
});

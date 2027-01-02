import { expect, it } from 'vitest';
import { measureFrame, observationEdge, PIXEL_BUDGET } from '@/lib/video-recon/multi/pixels';
import { testKernel } from './video-recon-kernel';
import { createAnalyzer } from '@/lib/video-recon/multi/analysis';
import { camera, viewpoint } from '@/lib/video-recon/multi/camera-fit';
import { cubeGeometry, rigidOrientations } from '@/lib/video-recon/multi/cube-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { reorientTurns } from '@/lib/video-recon/multi/grid-grip';
import { dot, rotate } from '@/lib/video-recon/multi/projection';
import { puzzleGeometry } from '@/lib/video-recon/multi/puzzles';
import { sq1Geometry } from '@/lib/video-recon/multi/sq1-geometry';
import { normalizeSq1Setup } from '@/lib/video-recon/multi/sq1-grip';
import { VIDEO_EVENTS, videoPuzzle, type VideoEvent } from '@/lib/video-recon/multi/types';
import { mixedOpening } from '@/lib/video-recon/multi/verification';

it('retains roll through front, back and both pole-on grips', () => {
  const prior = { x: 70, y: 55, scale: 17, perspective: .03, yaw: 3.25, pitch: 0, roll: -1.47 };
  for (const yaw of [0, -2.74, 1.24, 3.17]) for (const pitch of [-Math.PI / 2, 0, .58, Math.PI / 2]) {
    const pose = camera({ ...prior, yaw, pitch });
    for (const start of [undefined, prior]) {
      const restored = camera(viewpoint(pose, start));
      for (const axis of ['up', 'right', 'toward'] as const) {
        expect(dot(pose[axis], restored[axis])).toBeCloseTo(1, 12);
      }
    }
  }
});

it('rejects malformed clips and invalid setups before accumulating evidence', () => {
  expect(VIDEO_EVENTS).not.toContain('clock');
  expect(videoPuzzle('444bf')).toBe('444');
  expect(videoPuzzle('555bf')).toBe('555');
  expect(() => createAnalyzer('clock' as VideoEvent, '', () => {}, 4, testKernel)).toThrow('engine');
  expect(() => createAnalyzer('444bf', 'Q2', () => {}, 4, testKernel)).toThrow('invalid-scramble');
  expect(() => createAnalyzer('fto', '', () => {}, 361, testKernel)).toThrow('limit');
  const clip = createAnalyzer('555bf', '', () => {}, 3, testKernel);
  const frame = { data: new Uint8ClampedArray(32 * 32 * 4), width: 32, height: 32, time: 10 };
  clip.add(frame);
  expect(() => clip.add(frame)).toThrow('decode');
  expect(() => clip.add({ ...frame, time: 11, height: 70 })).toThrow('decode');
  expect(clip.finish().status).toBe('failed');
  expect(() => clip.add({ ...frame, time: 12 })).toThrow('engine');
});

it('cannot turn a known scramble into moves without video evidence', () => {
  const data = new Uint8ClampedArray(96 * 96 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const x = i / 4 % 96;
    data.set(x < 48 ? [246, 30, 21, 255] : [255, 240, 9, 255], i);
  }
  for (const setup of ['', "R U F2 L'"]) {
    const clip = createAnalyzer('444', setup, () => {}, 1, testKernel);
    for (let i = 0; i < 10; i++) clip.add({ width: 96, height: 96, time: 10 + i / 10, data });
    const result = clip.finish();
    expect(result.status).toBe('failed');
    expect(result.moves).toHaveLength(0);
  }
});

it('keeps the same signed sweep and sticker identities in all 24 cube orientations', () => {
  const puzzle = cubeGeometry(7);
  const tokens = puzzle.parse("D L2' Fw' 3Rw2 2-3Lw 5Bw 3F' x y2");
  for (const grip of rigidOrientations(puzzle)) {
    const rewrite = reorientTurns(puzzle, grip);
    for (const token of tokens) {
      const source = puzzle.turns.find(t => t.token === token)!;
      const target = rewrite(token)!;
      expect(target, token + ' after ' + grip.token).toBeDefined();
      expect(source.to.every((to, i) => target.to[grip.to[i]] === grip.to[to])).toBe(true);
      const [a] = source.spins, [b] = target.spins;
      const v = grip.spins.length ? rotate(a.axis, grip.spins[0].axis, grip.spins[0].radians) : a.axis;
      expect(dot(v, b.axis) * b.radians).toBeCloseTo(a.radians, 8);
    }
  }
});

it('recognizes cancelled and rotated solved setups before certifying camera shake as turns', () => {
  for (const id of new Set(VIDEO_EVENTS.map(videoPuzzle))) {
    const puzzle = puzzleGeometry(id);
    const layer = puzzle.turns.find(turn => !turn.rotation)!;
    const undone = playTurns(puzzle, [layer.token, layer.inverse]);
    expect(mixedOpening(puzzle, undone)).toBe(false);
    expect(mixedOpening(puzzle, playTurns(puzzle, [layer.token]))).toBe(true);
    for (const rotation of puzzle.turns.filter(t => t.rotation)) {
      expect(mixedOpening(puzzle, playTurns(puzzle, [rotation.token]))).toBe(false);
    }
  }
});

it('normalizes inverted Square-1 setups without losing the middle slabs or changing the layer amounts', () => {
  const puzzle = sq1Geometry();
  for (const grip of ['', 'x2', 'y2', 'z2']) for (const algorithm of ['/', '/ /', '/ (0,-1)', '/ (4,-3) z2', '/ y2 / (6,6)']) {
    const input = puzzle.parse(algorithm + ' ' + grip);
    const compact = puzzle.parse(normalizeSq1Setup(input));
    expect(playTurns(puzzle, compact)).toEqual(playTurns(puzzle, input));
  }
  const input = puzzle.parse('y2 / (2,-3) z2');
  expect(normalizeSq1Setup(input)).toBe('/ (-3,2)');
  expect(playTurns(puzzle, puzzle.parse(normalizeSq1Setup(input)))).toEqual(playTurns(puzzle, input));
});

it('preserves more detail in long portrait and widescreen clips within the same pixel budget', () => {
  for (const [width, height] of [[320, 180], [180, 320], [320, 320]]) {
    const duration = 300;
    const edge = observationEdge(width, height, duration);
    const observation = measureFrame({ time: 0, data: new Uint8ClampedArray(width * height * 4), width, height }, edge, () => 0);
    expect(observation.ink.length * (duration * 30 + 3)).toBeLessThanOrEqual(PIXEL_BUDGET);
    expect(Math.max(observation.width, observation.height)).toBeGreaterThanOrEqual(width === height ? 80 : 106);
  }
});

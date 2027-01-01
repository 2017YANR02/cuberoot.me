import { expect, test } from 'vitest';
import { hz, locate, locateReview } from '../lib/video-tools/round/locate';
import { bounds, newClip, playbackRange, reuseClip, scoreboard, type Project } from '../lib/video-tools/round/project';

function round(scores: string[]): Project {
  return { format: 'Ao5', competition: '', event: '333', person: '', iso2: '', round: '', rank: '2', note: '', mute: false,
    clips: scores.map(score => ({ ...newClip({ file: new File([], 'a.mp4'), duration: 8, timeline: null }), score, stop: 7.95 })) };
}

test('only reveal attempts at their stops, then promote the average after the last single', () => {
  const p = round(['4.11', '3.61', '4.55', '4.63', '4.00']);
  expect(scoreboard(p, 3, 7.94).prediction).toBeNull();
  const before = scoreboard(p, 4, 7);
  expect(before.prediction).toEqual(['4.09', '4.43']);
  expect(before.cells[4]).toBe('—');
  expect(before.complete).toBe(false);
  expect(scoreboard(p, 4, 7.95).value).toBe('4.00');
  const after = scoreboard(p, 4, 9);
  expect(after.cells).toEqual(['4.11', '(3.61)', '4.55', '(4.63)', '4.00']);
  expect(after.value).toBe('4.22');
  expect(bounds(p.clips[4], true).length).toBeCloseTo(7.05);
});

test('penalties do not move the start, failures and ties keep their attempt indices', () => {
  const p = round(['4.11+2', '6.11', '6.11', '6.11', 'DNF']);
  expect(bounds(p.clips[0], false).start).toBeCloseTo(3.84);
  expect(scoreboard(p, 0, 7.95).value).toBe('6.11');
  expect(scoreboard(p, 4, 9).value).toBe('6.11');
  p.clips[0].score = 'DNS';
  expect(scoreboard(p, 4, 9).value).toBe('DNF');
  p.clips[0].score = '9.11';
  expect(bounds(p.clips[0], false).ready).toBe(false);
});

test('shared recording uses ordered non-overlapping stops and respects cuts and hand marks', () => {
  const motion = Array(180).fill(0);
  for (const i of [5, 88]) {
    motion.fill(4, i + 1, i + 6);
    motion.fill(6, i + 47, i + 51);
  }
  const pair = [{ duration: 2 }, { duration: 2 }];
  expect(locate(motion, [], pair)).toEqual([55 / hz, 138 / hz]);
  expect(locate(motion, [1], pair)).toBeUndefined();
  expect(locate(motion, [], [{ duration: 2, stop: 2.24 }, pair[1]])).toEqual([2.24, 138 / hz]);
  expect(locate(motion.fill(0), [], pair)).toBeUndefined();
});

test('review keeps 0.3 seconds before the start and stops at the timer, with or without a score', () => {
  const motion = Array(6 * hz).fill(0);
  motion.fill(4, hz + 1, hz + 6);
  motion.fill(6, 5 * hz - 3, 5 * hz + 1);
  const turns = Array(motion.length).fill(0);
  turns.fill(1, hz + 1, 5 * hz + 1);
  turns.fill(0, 2 * hz, 3 * hz); // a pause in the middle
  const scan = { motion, turns, cuts: [] };
  expect(locateReview(scan, 6, 4)).toEqual({ start: .7, end: 5 });
  expect(locateReview(scan, 6)).toEqual({ start: .7, end: 5 });
  expect(locateReview({ motion: motion.slice(20), turns: turns.slice(20), cuts: [] }, 5.2, 4))
    .toEqual({ start: 0, end: 4.2 });
  expect(locateReview({ ...scan, cuts: [2.5] }, 6, 4)).toBeUndefined();
  expect(locateReview(scan, 6, 5.8)).toBeUndefined();
  expect(locateReview({ ...scan, turns: turns.fill(0) }, 6, 4)).toBeUndefined();
});

test('highlights keep the fastest published result in full without retiming the source', () => {
  const p = round(['3.00+2', '3.61', 'DNF', '4.63', '4.00']);
  p.highlights = true;
  expect(playbackRange(p, 0).length).toBeCloseTo(2.2);
  expect(playbackRange(p, 1).from).toBeCloseTo(7.95 - 3.61 - .35);
  expect(playbackRange(p, 4).length).toBeCloseTo(3.35);
  expect(playbackRange(p, 4).start).toBeCloseTo(3.95);
  expect(p.clips[4].from).toBeUndefined();
});

test('reusing a recording keeps both mirrors and framing but starts a fresh attempt', () => {
  const source = round(['3.11']).clips[0].source;
  const framing = { rotation: 90 as const, flipH: true, flipV: true, zoom: 1.25, x: .3, y: .7 };
  const reused = reuseClip({ source, score: '3.11', ...framing, from: 1, to: 6, stop: 5,
    replay: { scramble: 'U', solution: "U'" }, captions: [] });
  expect(reused).toStrictEqual({ source, score: '', ...framing });
});

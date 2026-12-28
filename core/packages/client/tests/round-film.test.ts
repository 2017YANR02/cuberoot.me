import { expect, test } from 'vitest';
import { bounds, newClip, scoreboard, type Project } from '../lib/video-tools/round/project';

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

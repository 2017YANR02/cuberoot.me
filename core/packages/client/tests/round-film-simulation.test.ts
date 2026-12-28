import { expect, test } from 'vitest';
import { bounds, reviewedClip, withScore } from '@/lib/video-tools/round/project';
import { performanceTrack, simulated } from '@/lib/video-tools/round/simulation';

function review(name: string) {
  return reviewedClip({ file: new File([], name), duration: 8, timeline: null },
    [{ start: 1, end: 4.5, text: "R'", marks: [{ start: 4.42, end: 4.48 }] }],
    { scramble: 'R', solution: "R'", simulation: true, captured: { moves: [['R']], views: {},
      rows: [{ frame: 1000, pose: { axis: 0, state: 0, rotation: [0, 0, 0, 1], angles: [0, 0, 0] }, phases: [] }] } });
}

test('a measured review has no official time until supplied, and corrections retain the source clock', () => {
  const draft = review('recording.mp4');
  expect(bounds(draft, true).ready).toBe(false);
  const entered = withScore(draft, '4.114+2');
  expect(simulated(entered)).toBe(true);
  expect(bounds(entered, true)).toMatchObject({ ready: true, score: { cs: 611 } });
  const track = performanceTrack(entered);
  expect(track.reading(track.stop)).toBe('4.114');
  expect(track.impact).toBeGreaterThanOrEqual(4.48);
  expect(track.impact).toBeLessThan(track.stop);
  expect(track.turns[0].end).toBe(4.48);
});

test('a published time never fabricates a device millisecond or an unmeasured pose', () => {
  const clip = review('1 4.11.mp4');
  const track = performanceTrack(clip);
  expect(track.reading(track.stop)).toBe('4.11');
  expect(simulated({ ...clip, replay: { ...clip.replay!, captured: undefined } })).toBe(false);
  expect(simulated({ ...clip, captions: undefined })).toBe(false);
});

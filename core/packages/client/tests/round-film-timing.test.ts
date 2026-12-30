import { expect, test } from 'vitest';
import { audioBlockWindows, frameSampleTime, sceneCutTime, scheduleRoomAudio } from '../lib/video-tools/round/timing';
import { buildVideoTimeline } from '../lib/video-tools/video-timeline';

const edit = (media_time: number, segment_duration: number) => ({
  media_time, segment_duration, media_rate_integer: 1, media_rate_fraction: 0,
});
const timeline = buildVideoTimeline(
  Array.from({ length: 16 }, (_, cts) => ({ cts: cts * 1000, duration: 1000 })), 1000, 1000,
  [edit(-1, 500), edit(0, 8000), edit(11000, 2000)],
  [{ timescale: 48000 }, { timescale: 48000, edits: [
    edit(-1, 500), edit(48000, 8000), edit(-1, 250), edit(480000, 1750),
  ] }],
)!;

test('round audio seeks by the selected track and preserves silent gaps inside later blocks', () => {
  expect(audioBlockWindows(timeline, 2, 0, 8)).toEqual([{ start: .5, end: 8, blockOffset: .5 }]);
  expect(audioBlockWindows(timeline, 2, 8, 10)).toEqual([
    { start: 8, end: 8.5, blockOffset: 0 },
    { start: 9.5, end: 10.75, blockOffset: .75 },
  ]);
  expect(audioBlockWindows(timeline, 2, 8.5, 8.75)).toEqual([]);
  expect(audioBlockWindows(timeline, 2, 9, 10)).toEqual([{ start: 9.75, end: 10.75, blockOffset: 0 }]);
  expect(audioBlockWindows(timeline, 1, 8, 10)).toEqual([{ start: 8, end: 10, blockOffset: 0 }]);
});

test('scene detection compares a skipped video segment with stop marks on the movie clock', () => {
  expect(sceneCutTime(timeline, 11.5, 8.52)).toBe(8.5);
  expect(sceneCutTime(timeline, 11.4999, 8.52)).toBe(8.52);
  expect(sceneCutTime(null, 8.5, 8.52)).toBe(8.5);
});

test('a late first picture fills only the leading gap in containers without timeline metadata', () => {
  expect([0, 1 / 30, 2 / 30].map(t => frameSampleTime(null, t, .04))).toEqual([.04, .04, 2 / 30]);
  expect(frameSampleTime(null, 0, -.1)).toBe(0);
  expect(frameSampleTime(timeline, 8.52, 0)).toBeCloseTo(11.5, 5);
});

test('simulated film starts every audio block at room level and fades only over the final 95ms', () => {
  const actions: [string, number, number][] = [];
  const gain = {
    setValueAtTime(value: number, time: number) { actions.push(['set', value, time]); },
    linearRampToValueAtTime(value: number, time: number) { actions.push(['ramp', value, time]); },
  } as unknown as AudioParam;
  scheduleRoomAudio(gain, 8.0475);
  expect(actions).toEqual([['set', .42, 0], ['set', .42, expect.closeTo(7.9525, 6)], ['ramp', 0, 8.0475]]);
  actions.length = 0;
  scheduleRoomAudio(gain, .0475);
  expect(actions).toEqual([['set', .21, 0], ['ramp', 0, .0475]]);
  actions.length = 0;
  scheduleRoomAudio(gain, -1);
  expect(actions).toEqual([['set', 0, 0]]);
});

import { expect, it } from 'vitest';
import { buildVideoTimeline, decodeWindows } from '@/lib/video-tools/video-timeline';
import { checkExportTiming, planVideoExport, VideoTimingError } from '@/lib/video-tools/export-timing';
import { parseSplits, serializeSplits } from '@/app/[lang]/frame-count/splits-file';

const edit = (media_time: number, segment_duration: number) =>
  ({ media_time, segment_duration, media_rate_integer: 1, media_rate_fraction: 0 });
const sample = (cts: number) => ({ cts, duration: 10 });

it('keeps a pre-roll reference decodable while excluding both ends and indexing by CTS', () => {
  const t = buildVideoTimeline([0, 30, 10, 20, 40].map(sample), 100, 1000, [edit(10, 300)])!;
  expect([...t.frameToDecode]).toEqual([2, 3, 1]);
  expect([...t.decodeToFrame]).toEqual([-1, 2, 0, 1, -1]);
  expect(t.hiddenRanges).toEqual([
    { first: 0, last: 0, firstMs: 0, lastMs: 0 },
    { first: 4, last: 4, firstMs: 400, lastMs: 400 },
  ]);
  expect(t.movieTime(-0.1)).toBeNull();
  expect(t.movieTime(0.3)).toBeNull();
  expect(t.frameAt(0.199)).toBe(1);
  expect(t.frameAt(0.2)).toBe(2);
  expect(t.fps).toBeCloseTo(10);
});

it('skips internal cuts, respects leading empty edits and round-trips decoder time', () => {
  const t = buildVideoTimeline([0, 10, 20, 30, 40, 50].map(sample), 100, 1000,
    [edit(-1, 300), edit(0, 200), edit(40, 200)])!;
  expect([...t.frameToDecode]).toEqual([0, 1, 4, 5]);
  expect(t.hiddenRanges).toEqual([{ first: 2, last: 3, firstMs: 200, lastMs: 300 }]);
  expect(t.timeAt(0)).toBe(0.3);
  expect(t.timeAt(2)).toBe(0.5);
  expect(t.decoderTime(0.5)).toBeCloseTo(0.7);
  expect(t.movieTime(0.7)).toBe(0.5);
  expect(t.movieTime(0.6)).toBeNull();
  expect(t.duration).toBe(0.7);
  expect(t.fps).toBeCloseTo(10);
});

it('preserves the sub-frame offset and migrates old marks exactly once', () => {
  const samples = Array.from({length: 334}, (_, i) => sample(i < 8 ? i * 20 : 150 + (i - 8) * 10));
  const t = buildVideoTimeline(samples, 600, 600, [edit(147, 3263)])!;
  expect(t.count).toBe(326);
  expect(t.sampleCount).toBe(334);
  expect(t.hiddenRanges).toEqual([{ first: 0, last: 7, firstMs: 0, lastMs: 140000 / 600 }]);
  expect(t.pts[0]).toBe(0.005);
  expect(t.legacyFrame(7, 58.77)).toBeNull();
  expect(t.legacyFrame(245, 58.77)).toBe(237);
  expect(t.frameAt(t.pts[237] - 3.239)).toBe(42);
  const saves = [{ name: 'Solve 1', time: '3.23', marks: [{frame: 237}] }];
  expect(parseSplits(serializeSplits(saves, t.fps, 'timestamp', true))).toMatchObject({visibleFrames: true, solves: saves});
});

it('does not discard frames just because a video is VFR, and declines unsupported edit rates', () => {
  const frames = [0, 12, 35, 92].map(sample);
  expect(buildVideoTimeline(frames, 100, 100)).toMatchObject({ count: 4, sampleCount: 4, hiddenRanges: [] });
  expect(buildVideoTimeline(frames, 100, 100, [{...edit(0, 50), media_rate_integer: 2}])).toBeNull();
});

it('starts a full render on the first visible image even when a hidden frame overlaps zero', () => {
  const source = buildVideoTimeline([140, 150, 160, 170].map(sample), 600, 600, [edit(147, 32)])!;
  const plan = planVideoExport(source, { start: 0, end: source.duration });
  expect(plan).toMatchObject({ first: 0, count: 3, start: 0.005, end: 32 / 600 });
  const rendered = buildVideoTimeline([0, 10, 20].map(sample), 600, 600, [edit(0, 29)])!;
  checkExportTiming(plan, rendered);
  // A remux may keep pre-roll and the original 5 ms offset.
  checkExportTiming(plan, source, 0);
  expect(() => checkExportTiming(plan, buildVideoTimeline([0, 3, 13, 23].map(sample), 600, 600)))
    .toThrow(VideoTimingError);
});

it('uses visible VFR timestamps for both edges and verifies the exported sequence', () => {
  const source = buildVideoTimeline([0, 16, 33, 50, 66, 83].map(sample), 1000, 1000)!;
  const plan = planVideoExport(source, { start: 0.015, end: 0.066 });
  expect(plan).toMatchObject({ first: 1, count: 3, start: 0.016, end: 0.066 });
  const result = (pts: number[]) => buildVideoTimeline(pts.map(cts => ({ cts, duration: 16 })), 1000, 1000);
  checkExportTiming(plan, result([0, 17, 34]));
  for (const output of [null, result([0, 34]), result([0, 0, 34]), result([0, 21, 34])]) {
    expect(() => checkExportTiming(plan, output)).toThrow(VideoTimingError);
  }
  expect(() => planVideoExport(source, { start: 0.051, end: 0.066 })).toThrow(VideoTimingError);
});

it('maps cut ranges into independent audio and video decoder windows, keeping captions on the movie clock', () => {
  const frames = Array.from({ length: 96 }, (_, i) => ({ cts: 1024 + i * 512, duration: 512 }));
  // B-frame lead-in, half a second of empty movie time and a one-second jump.
  const videoEdits = [edit(-1, 500), edit(1024 + 6144, 1000), edit(1024 + 30720, 1000)];
  const audioEdits = [edit(-1, 500), edit(1024 + 24000, 1000), edit(1024 + 96000, 1000)];
  const timeline = buildVideoTimeline(frames, 12288, 1000, videoEdits, [
    { timescale: 48000, edits: audioEdits },
    { timescale: 48000 },
  ])!;
  const plan = planVideoExport(timeline, { start: .75, end: 2.25 });
  expect(plan.count).toBe(36);
  expect(timeline.canCopy).toBe(false);
  const video = decodeWindows(timeline.videoWindows, plan.start, plan.end);
  expect(video).toEqual([{ start: .75, end: 1.5, shift: 0 }, { start: 2.5, end: 3.25, shift: 1 }]);
  expect(decodeWindows(timeline.audioWindows[0], plan.start, plan.end)).toEqual([
    { start: .75, end: 1.5, shift: 0 }, { start: 2, end: 2.75, shift: .5 },
  ]);
  expect(decodeWindows(timeline.audioWindows[1], plan.start, plan.end)).toEqual([{ start: .75, end: 2.25, shift: 0 }]);
  const overlays = video.flatMap(({ start, end }) =>
    Array.from({ length: Math.round((end - start) * 24) }, (_, i) => timeline.movieTime(start + i / 24)));
  expect(overlays).toEqual([...timeline.pts.slice(plan.first, plan.first + plan.count)]);
  expect(timeline.movieTime(2)).toBeNull();
  expect(decodeWindows(timeline.videoWindows, 1.75, 2.25)).toEqual([{ start: 2.75, end: 3.25, shift: 1 }]);
});

it('does not copy a full set of frames when an empty edit shifts the movie clock', () => {
  const frames = [0, 10, 20, 30].map(sample);
  expect(buildVideoTimeline(frames, 100, 1000, [edit(-1, 500), edit(0, 400)])?.canCopy).toBe(false);
  expect(buildVideoTimeline(frames, 100, 1000, [edit(0, 400)])?.canCopy).toBe(true);
});

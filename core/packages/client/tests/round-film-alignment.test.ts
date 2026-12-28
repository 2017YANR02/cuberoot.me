import { scanFilm } from '@/lib/video-tools/round/scan-film';
import { expect, test, vi } from 'vitest';
import { framingKey, scanView } from '@/lib/video-tools/round/framing';
import { alignTurns } from '@/lib/video-tools/round/turn-alignment';
import { manualCues, type ManualPlan } from '@/lib/video-tools/round/manual-timing';
import { turnAudio, turnMotion } from '@/lib/video-tools/round/turn-signals';
import { filmCues, performanceTrack } from '@/lib/video-tools/round/simulation';
import { newClip } from '@/lib/video-tools/round/project';

const plan: ManualPlan = { puzzle: '555', setup: [], stages: [
  { moves: ['3Rw', 'U', '2R', 'F'], comment: ' // Centers' },
] };

function recording() {
  const values = new Array(100).fill(0);
  const audio = turnAudio(200);
  const samples = new Float32Array(48000 * 2);
  // A half-second pause with a loud unrelated click in the middle.
  for (const t of [.46, .66, 1.40, 1.72]) {
    values.fill(1, Math.round(t * 50) - 4, Math.round(t * 50) + 1);
    samples[Math.round(t * 48000)] = .2;
  }
  samples[48000] = .9;
  audio.add(samples, 48000, 0);
  return { video: { values, fps: 50 }, audio: audio.levels() };
}

test('matching preserves a pause and shares the fitted movie times with captions, motion and sound', () => {
  const alignment = alignTurns(plan, 9, 11, recording())!;
  expect(alignment.method).toBe('both');
  for (const [i, end] of alignment.ends.entries()) {
    expect(Math.abs(end - [9.46, 9.66, 10.4, 10.72][i])).toBeLessThan(.065);
  }
  const manual = { ...plan, sync: { start: 9, stop: 11, alignment } };
  const clip = { ...newClip({ file: new File([], 'solve.mp4'), timeline: null, duration: 15 }), stop: 11, score: '2.00',
    replay: { manual, scramble: '', solution: '', simulation: true } };
  Object.assign(manual.sync, { view: framingKey(clip) });
  const turns = performanceTrack(clip).turns;
  expect(turns.map(t => t.end)).toEqual(filmCues(clip)[0].marks!.map(m => m!.end));
  expect(turns[2].start - turns[1].end).toBeGreaterThan(.5);
  expect(filmCues({ ...clip, zoom: 2 })).toEqual(manualCues(plan, 9, 11));
  expect(filmCues({ ...clip, stop: 12 })).toEqual(manualCues(plan, 10, 12));
  expect(filmCues({ ...clip, score: '3' })).toEqual(manualCues(plan, 8, 11));
});

test('line breaks without stage times leave fitted turns unchanged and retain separate captions', () => {
  const split = { ...plan, stages: [{ moves: ['3Rw'], comment: ' // A' }, { moves: ['U', '2R', 'F'], comment: ' // B' }] };
  const signals = recording();
  const alignment = alignTurns(split, 0, 2, signals)!;
  expect(alignment.ends).toEqual(alignTurns(plan, 0, 2, signals)?.ends);
  const cues = manualCues({ ...split, sync: { start: 0, stop: 2, alignment } }, 0, 2);
  expect(cues.map(c => c.marks?.length)).toEqual([1, 3]);
});

test('silent and covered recordings can use one stream, flat or missing evidence keeps the stage estimate', () => {
  const { video, audio } = recording();
  expect(alignTurns(plan, 0, 2, { video, audio: undefined })?.method).toBe('video');
  expect(alignTurns(plan, 0, 2, { video: undefined, audio })?.method).toBe('audio');
  expect(alignTurns(plan, 0, 2, { video: { ...video, values: video.values.fill(0) }, audio: audio.fill(-120) })).toBeUndefined();
});

test.each([
  { puzzle: '222', onset: .10, spacing: .09, turns: 7 },
  { puzzle: '777', onset: .68, spacing: .23, turns: 14 },
  { puzzle: '333', onset: .15, spacing: .08, turns: 24 },
] as const)('$puzzle aligns first and subsequent detents at $spacing seconds per turn', ({ puzzle, onset, spacing, turns }) => {
  const ends = Array.from({ length: turns }, (_, i) => onset + (i + 1) * spacing);
  const stop = ends.at(-1)! + .12;
  const values = new Array(Math.ceil(stop * 60)).fill(0);
  const audio = turnAudio(Math.ceil(stop * 100));
  const samples = new Float32Array(Math.ceil(stop * 48000));
  for (const end of ends) {
    values.fill(1, Math.round((end - .05) * 60), Math.round(end * 60));
    samples[Math.round(end * 48000)] = .4;
  }
  audio.add(samples, 48000, 0);
  const result = alignTurns({ puzzle, setup: [], stages: [{ comment: '', moves: ends.map(() => 'U') }] },
    0, stop, { video: { values, fps: 60 }, audio: audio.levels() });
  expect(result?.method).toBe('both');
  const errors = result!.ends.map((end, i) => Math.round(Math.abs(end - ends[i]) * 1000));
  expect(Math.max(...errors)).toBeLessThanOrEqual(30);
});

test('motion sampling preserves visible portrait footage and moves with crop, rotation and flips', () => {
  const view = { rotation: 0 as const, zoom: 1, x: .5, y: .5, table: false };
  const portrait = scanView(view, 1080, 1920, 90);
  expect(portrait.rotation).toBe(90);
  expect(portrait.crop).toEqual({ left: 0, top: 368, width: 1080, height: 1185 });
  expect(Math.abs(portrait.width / portrait.height - portrait.crop.width / portrait.crop.height)).toBeLessThan(.01);
  const rotated = { ...view, zoom: 2, x: 1, y: 0, rotation: 90 as const };
  const sample = scanView(rotated, 1920, 1080, 270);
  expect(sample.rotation).toBe(0);
  expect(sample.crop).toEqual({ left: 389, top: 0, width: 691, height: 593 });
  expect(scanView({ ...rotated, flipV: true }, 1920, 1080, 270).crop.left).toBe(0);
  expect(scanView({ ...rotated, table: true }, 1920, 1080, 270).crop.width).toBeGreaterThan(sample.crop.width);
});

test('cancelling a film scan while the decoder is waiting releases the worker', async () => {
  const terminate = vi.fn();
  const postMessage = vi.fn();
  vi.stubGlobal('Worker', class {
    terminate = terminate;
    postMessage = postMessage;
  });
  try {
    const abort = new AbortController();
    const job = { kind: 'turns' as const, file: new File([], 'test.mp4'), duration: 3, plan,
      view: { rotation: 0 as const, x: .5, y: .5, zoom: 1, table: false }, start: 0, stop: 2 };
    const pending = scanFilm(job, abort.signal);
    expect(postMessage).toHaveBeenCalledWith(job);
    abort.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(terminate).toHaveBeenCalledOnce();
  } finally { vi.unstubAllGlobals(); }
});

test('motion at the edge of the selected crop counts as much as center motion', () => {
  function measure(x: number) {
    const rgba = new Uint8ClampedArray(72 * 128 * 4);
    const motion = turnMotion(72, 128);
    motion(rgba);
    rgba[(64 * 72 + x) * 4] = 255;
    return motion(rgba);
  }
  expect(measure(0)).toBeGreaterThan(0);
  expect(measure(0)).toBe(measure(36));
});

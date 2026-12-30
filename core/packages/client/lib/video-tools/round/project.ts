import type { CapturedCubeReplay } from '@cuberoot/shared/timer/video-share';
import { timedAverageBreakdown } from '@cuberoot/shared/timer/stats';
import { formatWcaResult } from '../../wca-format-result';
import { parseTimeInput } from '../../recon-utils';
import type { ManualPlan } from './manual-timing';
import type { CaptionCue } from '../recon-captions';
import type { VideoTimeline } from '../video-timeline';
import type { VideoRotation } from '../orientation';

export const formats = { Single: 1, Bo2: 2, Bo3: 3, Mo3: 3, Ao5: 5 } as const;
export type Format = keyof typeof formats;
export type Source = { file: File; duration: number; timeline: VideoTimeline | null };
export interface Clip {
  source: Source;
  score: string;
  stop?: number;
  estimated?: boolean;
  from?: number;
  to?: number;
  zoom: number;
  x: number;
  y: number;
  rotation: VideoRotation;
  flipH?: boolean;
  flipV?: boolean;
  captions?: CaptionCue[];
  replay?: { solution: string; scramble: string; captured?: CapturedCubeReplay; manual?: ManualPlan; simulation?: boolean; hands?: boolean };
}
export interface Project {
  solver?: import('@cuberoot/shared/wca-person').WcaPersonLite;
  result?: { competition: string; round: string; attempts: number[]; attempt?: number };
  competition: string;
  person: string;
  iso2: string;
  event: string;
  round: string;
  rank: string;
  note: string;
  signature?: string;
  logo?: string;
  format: Format;
  clips: Clip[];
  mute: boolean;
  highlights?: boolean;
  landscape?: boolean;
  // Shared by all simulated attempts, in landscape output pixels.
  inset?: { x: number; y: number };
}

export function filmTableKey(project: Project) {
  return project.competition.trim() || project.clips[0]?.source.file.name || '';
}

export const originalFraming = { zoom: 1, x: .5, y: .5, rotation: 0, flipH: false, flipV: false } as const;

// Keep the source framing, never the previous attempt's score, timing or replay.
export function reuseClip({ source, zoom, x, y, rotation, flipH, flipV }: Clip): Clip {
  return { source, score: '', zoom, x, y, rotation, flipH, flipV };
}

export function newClip(source: Source): Clip {
  // Only infer explicit numbered times. A date, a camera sequence or a lone
  // decimal in a name isn't evidence of a competition result.
  const hint = source.file.name.match(/^\d+[ _-]+(\d+(?:\.\d{2,3}))\.[^.]+$/);
  return { source, score: hint?.[1] ?? '', ...originalFraming };
}

// A review interval measures turns, not a competition time. Keep the result
// empty unless supplied by the filename, and ask the user to verify the stop.
export function reviewedClip(source: Source, captions: NonNullable<Clip['captions']>, replay: NonNullable<Clip['replay']>): Clip {
  const clip = newClip(source);
  const last = captions.at(-1)!.end;
  const stop = Math.min(source.duration, Math.max(parseScore(clip.score)?.raw ?? 0, last + .14));
  return { ...clip, captions, replay, stop, estimated: true };
}

export function fromCs(cs: number, event: string) {
  return formatWcaResult(cs, event, 'single');
}

// Keep the timer reading independent from the published centiseconds. Input
// "4.11+2" means a timer reading of 4.11 and a result of 6.11.
export function parseScore(input: string) {
  const text = input.trim().toUpperCase();
  if (text === 'DNF' || text === 'DNS') return { raw: 0, cs: text === 'DNF' ? -1 : -2, plus: false };
  const m = text.match(/^((?:\d+:[0-5]\d|\d+)(?:\.\d{1,3})?)\s*(\+2)?$/);
  if (!m) return;
  const raw = parseTimeInput(m[1]);
  if (!Number.isFinite(raw) || raw < .01) return;
  const plus = !!m[2];
  const cs = Math.floor(raw * 100 + 1e-6) + (plus ? 200 : 0);
  return { raw, plus, cs };
}

// An estimated interval depends on the entered time. A manual stop is a
// physical frame and stays valid when the published result is corrected.
export function withScore(clip: Clip, score: string): Clip {
  const reset = clip.estimated && !clip.replay?.captured && parseScore(clip.score)?.raw !== parseScore(score)?.raw;
  // Detector anchors are absolute source times. Correcting the result does
  // not invalidate those, unlike a manually distributed subtitle track.
  return { ...clip, score, ...(clip.captions && !clip.replay?.captured && !clip.replay?.manual && { captions: undefined, replay: undefined }),
    ...(reset ? { estimated: false, stop: undefined, from: undefined, to: undefined } : {}) };
}

export function bounds(clip: Clip, last: boolean) {
  const { duration } = clip.source;
  const score = parseScore(clip.score);
  const stop = clip.stop ?? duration;
  const start = score?.raw ? stop - score.raw : (clip.from ?? 0);
  const from = clip.from ?? Math.max(0, start - 1.2);
  const to = clip.to ?? Math.min(duration, stop + (last ? 1.9 : .8));
  // Even a phone recording cut immediately after the stop must show the result.
  const length = Math.max(to, stop + (last ? 1.85 : .7)) - from;
  const ready = !!score && clip.stop != null && from >= 0 && from <= start + .001
    && stop > from && stop <= to && to <= duration && start >= -.001;
  return { start, stop, score, from, to, length, ready };
}

export function bestAttempt(clips: Clip[]) {
  const scores = clips.map(c => parseScore(c.score)?.cs ?? 0).map(cs => cs > 0 ? cs : Infinity);
  return scores.indexOf(Math.min(...scores));
}

// Shorten only the playback window. Scoreboard time, reconstruction cues and
// user edits all stay on the original source clock, including in the preview.
export function playbackRange(project: Project, index: number) {
  const { clips } = project;
  const last = index === clips.length - 1;
  const range = bounds(clips[index], last);
  if (!project.highlights || clips.length === 1 || !range.ready) return range;
  const best = bestAttempt(clips) === index;
  const from = Math.max(range.from, best ? range.start - .35 : range.stop - 1.5);
  const to = Math.min(range.to, range.stop + (last ? 1.85 : .7));
  return { ...range, from, to, length: range.stop + (last ? 1.85 : .7) - from };
}

export function roundFrames(project: Project, fps: number) {
  const { clips } = project;
  let cursor = 0;
  return clips.map((clip, i) => {
    const range = playbackRange(project, i);
    const count = Math.ceil(range.length * fps - 1e-6);
    const first = cursor;
    cursor += count;
    return { clip, ...range, count, first };
  });
}

export function scoreboard(project: Project, index: number, time: number) {
  const { clips, format, event } = project;
  const { start, stop, score } = bounds(clips[index], index === clips.length - 1);
  const done = !!score && clips[index].stop != null && time >= stop - 1e-6;
  const revealed = index + Number(done);
  const results = clips.slice(0, revealed).map(c => parseScore(c.score)?.cs ?? 0);
  const valid = results.every(Boolean);
  const complete = valid && revealed === formats[format] && clips.length === revealed;
  const times = results.map(v => v > 0 ? v * 10 : Infinity);
  const show = (ms: number) => formatWcaResult(Number.isFinite(ms) ? Math.round(ms / 10) : -1, event, 'average');
  const best = valid && revealed ? show(Math.min(...times)) : '—';
  const average = complete && (format === 'Ao5' || format === 'Mo3')
    ? timedAverageBreakdown(times, format === 'Ao5') : null;
  const prediction = format === 'Ao5' && revealed === 4 && valid
    ? [0, Infinity].map(t => show(timedAverageBreakdown([...times, t], true).averageMs)) : null;
  const summary = complete && format !== 'Single' && time >= stop + .55;
  const running = time >= start && !!score?.raw && !done;
  const clock = running ? Math.max(0, Math.floor((time - start) * 100 + 1e-6)) : 0;
  const value = summary ? (average ? show(average.averageMs) : best)
    : done ? fromCs(score.cs, event) : clock ? fromCs(clock, event) : '0.00';
  return { value, summary, running, done, complete, best, prediction,
    plus: done && !summary && score.plus,
    average: average ? show(average.averageMs) : null,
    cells: Array.from({ length: formats[format] }, (_, i) => {
      const text = fromCs(results[i] || 0, event);
      return average?.dropped.has(i) ? '(' + text + ')' : text;
    }) };
}

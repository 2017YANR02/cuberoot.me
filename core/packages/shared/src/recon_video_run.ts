import { checkReconCompletion, getReconScramble } from './recon_completion';
import type { ReconSolve } from './types';

export type VideoRunSource = Pick<ReconSolve, 'id' | 'event' | 'wcaScramble' | 'optimalScramble' | 'scramble' |
  'videoUrl' | 'value' | 'solveNum' | 'recordType' | 'personId'>;

export type RunStage = 'input' | 'decoding' | 'tracking' | 'searching' | 'verifying' | 'comparison';
/** Post-run comparison of unsuccessful tracks. Frame indices are relative
 * to the clip. Times are absolute. These observations never earn steps. */
export interface VideoRunGap {
  step: number;
  total: number;
  expected: string;
  frame: number;
  lastFrame: number;
  time: number;
  endTime: number;
  suffixStates: number;
  alternatives: { frame: number; token: string }[];
}
export interface VideoRunIssue {
  stage: RunStage;
  code: string;
  step?: number;
  through?: number;
  frame?: number;
  lastFrame?: number;
  clipFrame?: true;
  forward?: string;
  reverse?: string;
  candidates?: number;
  paths?: number;
  time?: number;
  endTime?: number;
  gap?: VideoRunGap;
  actual?: string;
  expected?: string;
  stickerErrors?: number;
}

/** A compact, allowlisted receipt. No raw frames, arbitrary paths, or untrusted log text. */
export interface VideoRunDraft {
  version: 1;
  id: string;
  reconId: number;
  event: string;
  mode: 'given';
  source: 'pixels';
  scramble: string;
  outcome: 'matched' | 'partial' | 'failed';
  algorithm: string;
  engine: string;
  elapsedMs: number;
  frames: number;
  start: number;
  end: number;
  issue?: VideoRunIssue;
  comparison?: { hits: number; expected: number };
}
export interface VideoRun extends VideoRunDraft {
  recordedAt: string;
  sourceKey: string;
  steps: number;
  solved: boolean;
  /** Local development archives only. Never accepted from HTTP requests. */
  preview?: { bundle: string; attempt: number; inferred?: VideoRunIssue[] };
}
export type VideoRunSummary = Pick<VideoRun, 'reconId' | 'sourceKey' | 'solved' | 'outcome' | 'steps' |
  'recordedAt' | 'comparison'> & { previouslySolved: boolean; inferred?: true };
export type VideoRunState = 'solved' | 'failed' | 'partial' | 'pending' | 'missing' | 'stale';

const normalize = (s?: string) => (s || '').trim().replace(/\s+/g, ' ');
export const videoScramble = (s: VideoRunSource) => normalize(s.wcaScramble) || normalize(s.scramble) || normalize(s.optimalScramble);

// The list projects the displayed scramble into optimalScramble. Always bind to
// that projection in the index. The detail check also compares the official one.
export function videoSourceKey(s: VideoRunSource) {
  return JSON.stringify([s.id, s.event, s.value || '', s.solveNum ?? null, s.personId || '',
    normalize(getReconScramble(s)), normalize(s.videoUrl).split(' ').sort()]);
}
export function videoRunState(solve: VideoRunSource, row?: VideoRunSummary): VideoRunState {
  if (!row) return solve.videoUrl?.trim() ? 'pending' : 'missing';
  if (row.reconId !== solve.id || videoSourceKey(solve) !== row.sourceKey) return 'stale';
  return row.solved ? 'solved' : row.outcome === 'partial' ? 'partial' : 'failed';
}
export function hasVideoDifference(row: Pick<VideoRunSummary, 'steps' | 'comparison'>) {
  const c = row.comparison;
  return !!c && (c.hits !== c.expected || c.expected !== row.steps);
}
export function summarizeVideoRun(row: VideoRun, previouslySolved: boolean): VideoRunSummary {
  const { reconId, sourceKey, solved, outcome, steps, recordedAt, comparison } = row;
  return { reconId, sourceKey, solved, outcome, steps, recordedAt, comparison, previouslySolved,
    ...(row.preview?.inferred?.length && { inferred: true as const }) };
}

const integer = (n: number, min = 0, max = 1e8) => Number.isSafeInteger(n) && n >= min && n <= max;
const text = (s: string, max: number) => typeof s === 'string' && s.length <= max;
const tag = (s: string) => text(s, 100) && /^[a-zA-Z0-9_.-]+$/.test(s);
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);
function move(token: string, order: number) {
  // A contiguous layer block is one physical move. Check the bounds even in
  // unsuccessful runs and diagnostics, which are never sent to the solver.
  const block = /^([1-7])-([1-7])[URFDLB]w2?'?$/.exec(token);
  if (block) return +block[1] < +block[2] && +block[2] <= order && !(+block[1] === 1 && +block[2] === order);
  const single = /^(?:([1-7])?(?:[URFDLB]w?|[urfdl])|[MESmesxyz])2?'?$/.exec(token);
  return !!single && (!single[1] || +single[1] <= order);
}
const moves = (s: string, order: number) => words(s).every(w => move(w, order));
const stages = ['input', 'decoding', 'tracking', 'searching', 'verifying', 'comparison'];
function cleanIssue(x: VideoRunIssue, start: number, end: number, order: number): VideoRunIssue | undefined {
  if (!x || !stages.includes(x.stage) || !tag(x.code) ||
    (x.step !== undefined && !integer(x.step, 1)) ||
    (x.through !== undefined && (!x.step || !integer(x.through, x.step))) ||
    (x.frame !== undefined && !integer(x.frame)) ||
    (x.lastFrame !== undefined && (x.frame === undefined || !integer(x.lastFrame, x.frame))) ||
    (x.time !== undefined && (!Number.isFinite(x.time) || x.time < start || x.time > end)) ||
    (x.endTime !== undefined && (x.time === undefined || !Number.isFinite(x.endTime) || x.endTime < x.time || x.endTime > end)) ||
    (x.stickerErrors !== undefined && !integer(x.stickerErrors, 0, 294)) ||
    (x.clipFrame !== undefined && (x.clipFrame !== true || x.frame === undefined)) ||
    [x.candidates, x.paths].some(n => n !== undefined && !integer(n)) ||
    [x.actual, x.expected, x.forward, x.reverse].some(m => m !== undefined && (!text(m, 120) || !moves(m, order)))) return;
  const { stage, code, step, through, frame, lastFrame, time, actual, expected, stickerErrors } = x;
  const { clipFrame, forward, reverse, candidates, paths } = x;
  let gap: VideoRunGap | undefined;
  if (x.gap !== undefined) {
    const g = x.gap;
    if (!g || stage !== 'searching' || !integer(g.total, 1, 16000) || !integer(g.step, 1, g.total) ||
      !integer(g.suffixStates, 0, g.total - g.step) || !text(g.expected, 8) || !move(g.expected, order) ||
      !integer(g.frame) || !integer(g.lastFrame, g.frame + 1) ||
      !Number.isFinite(g.time) || !Number.isFinite(g.endTime) || g.time < start || g.endTime <= g.time || g.endTime > end ||
      !Array.isArray(g.alternatives) || g.alternatives.length > 32 || g.alternatives.some(a =>
        !a || !integer(a.frame, g.frame + 1, g.lastFrame) || !text(a.token, 8) || !move(a.token, order))) return;
    gap = {
      step: g.step, total: g.total, expected: g.expected, suffixStates: g.suffixStates,
      frame: g.frame, lastFrame: g.lastFrame, time: g.time, endTime: g.endTime,
      alternatives: g.alternatives.map(({ frame, token }) => ({ frame, token })),
    };
  }
  return { stage, code, step, through, frame, lastFrame, time, endTime: x.endTime, actual, expected, stickerErrors,
    clipFrame, forward, reverse, candidates, paths, gap };
}

/** Only a complete machine read, bound to this scramble and replayed by the
 * server, can produce a green check. A human reconstruction is never an input. */
export async function verifyVideoRun(input: unknown, solve: VideoRunSource): Promise<VideoRun | undefined> {
  const r = input as VideoRunDraft;
  if (!r || r.version !== 1 || r.mode !== 'given' || r.source !== 'pixels' ||
    !text(r.id, 36) || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(r.id) ||
    !integer(r.reconId, 1) || r.reconId !== solve.id || solve.recordType === 'timing' ||
    r.event !== solve.event || !/^([2-7])x\1$/.test(r.event) ||
    !text(r.scramble, 4096) || !r.scramble.trim() || normalize(r.scramble) !== videoScramble(solve) ||
    !text(r.algorithm, 16000) || !moves(r.algorithm, Number(r.event[0])) || !tag(r.engine) ||
    !['matched', 'failed', 'partial'].includes(r.outcome) || !integer(r.frames) ||
    !Number.isFinite(r.elapsedMs) || r.elapsedMs < 0 || r.elapsedMs > 86400000 ||
    !Number.isFinite(r.start) || !Number.isFinite(r.end) || r.start < 0 || r.end <= r.start || r.end > 86400 ||
    ['segment','referenceOnly','referenceSource','reference','savedReview','uncertain'].some(k => k in r)) return;
  const steps = words(r.algorithm).filter(w => !/^[xyz]/.test(w)).length;
  const comparison = r.comparison && { hits: r.comparison.hits, expected: r.comparison.expected };
  if (r.comparison !== undefined && (!comparison || !integer(comparison.expected, 1) ||
    !integer(comparison.hits, 0, Math.min(steps, comparison.expected)))) return;
  const issue = r.issue && cleanIssue(r.issue, r.start, r.end, Number(r.event[0]));
  if ((r.issue !== undefined && !issue) || (r.outcome !== 'matched' && !issue)) return;
  if (issue?.clipFrame && (issue.lastFrame ?? issue.frame!) >= r.frames) return;
  if (issue?.gap && (r.event !== '4x4' || r.outcome !== 'failed' || issue.gap.lastFrame >= r.frames)) return;
  const solved = r.outcome === 'matched';
  const scramble = videoScramble(solve);
  if (solved && (!steps || !r.frames || (issue && issue.stage !== 'comparison') ||
    (await checkReconCompletion({ event: r.event, scramble, solution: r.algorithm })).status !== 'solved')) return;
  const { id, reconId, event, outcome, engine, elapsedMs, frames, start, end } = r;
  return {
    version: 1, source: 'pixels', mode: 'given', id, reconId, event, outcome, engine, elapsedMs, frames, start, end,
    algorithm: normalize(r.algorithm), scramble, issue, comparison, steps, solved,
    sourceKey: videoSourceKey(solve), recordedAt: new Date().toISOString(),
  };
}


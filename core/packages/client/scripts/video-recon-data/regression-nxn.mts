/**
 * Offline only. Keep the list of previous successes separate from the batch
 * being evaluated. A fast check is advisory. Only a complete batch may pass.
 *   node --import tsx scripts/video-recon-data/regression-nxn.mts plan baseline.json --selection=review.json
 *   node --import tsx scripts/video-recon-data/regression-nxn.mts plan baseline.json --selection=review.json --orders=4,5 --include=case1 --risks=colour
 *   node --import tsx scripts/video-recon-data/regression-nxn.mts check baseline.json batch.json --selection=review.json
 * Both commands write JSON to stdout. File paths in batch.json are relative to it.
 */
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { canRecognize } from './selection.mjs';
import { cubeGeometry, rigidOrientations } from '../../lib/video-recon/multi/cube-geometry.ts';
import { applyTurn, playTurns } from '../../lib/video-recon/multi/geometry.ts';
import { orientFourReplay } from '../../lib/video-recon/multi/four-grip.ts';
import { isReplayRotation, referenceSource, type MultiResult } from '../../lib/video-recon/multi/types.ts';

interface Baseline {
  id: string; order: number; title: string; mode: 'given'; scramble: string; start: number; end: number;
  file: string; media: { size: number; mtimeNs: string }; fps: number; priorMs: number | null;
  /** Labels of previous failure modes, for prioritising fast checks only. */
  risks?: string[];
}
interface Receipt {
  id: string; build: string; input: string; mode: 'full' | 'cached' | 'camera';
  elapsed: number; peakMiB: number; replay?: string; failure?: string;
}
interface Batch { build: string; baseline: string; runs: Receipt[] }
const [command, manifest, ...options] = process.argv.slice(2);
const reviews = options.filter(s => s.startsWith('--selection='));
assert(reviews.length === 1, 'Supply --selection=review.json with confirmed recordings');
const args = options.filter(s => s !== reviews[0]);
const [batchPath] = args;
const read = <T,>(p: string): T => JSON.parse(readFileSync(p, 'utf8'));
const hash = (data: unknown) => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const history = read<Baseline[]>(manifest);
assert(history.length && new Set(history.map(c => c.id)).size === history.length, 'Empty or duplicated baseline');
const review = read(reviews[0].slice('--selection='.length));
const prior = history.filter(c => canRecognize(review, c));
const cases = prior.map(c => {
  assert(c.id && c.mode === 'given' && c.scramble.trim() && Number.isInteger(c.order) && c.order >= 4 && c.order <= 7);
  assert(c.start >= 0 && c.end > c.start && c.fps > 0 && c.media?.size && c.media.mtimeNs);
  const input = hash([c.file, c.media.size, c.media.mtimeNs, c.order, c.scramble, c.start, c.end]);
  return { id: c.id, title: c.title, input };
});
assert.equal(new Set(cases.map(c => c.input)).size, cases.length, 'Duplicated input');
const baseline = hash(cases.map(c => [c.id, c.input]).sort(([a], [b]) => a.localeCompare(b)));

function quickPlan() {
  const orders = new Set<number>();
  const include = new Set<string>();
  const risks = new Set<string>();
  for (const arg of args) {
    if (/^--orders=[4-7](,[4-7])*$/.test(arg)) {
      for (const n of arg.slice('--orders='.length).split(',')) orders.add(Number(n));
    } else if (/^--risks=[^,]+(,[^,]+)*$/.test(arg)) {
      for (const tag of arg.slice('--risks='.length).split(',')) risks.add(tag);
    } else if (/^--include=[^,]+(,[^,]+)*$/.test(arg)) {
      for (const id of arg.slice('--include='.length).split(',')) {
        assert(prior.some(c => c.id === id), 'Unknown baseline id: ' + id);
        include.add(id);
      }
    } else throw new Error('Unknown plan option: ' + arg);
  }
  // Cover each supported size, frame rate band and known failure mode once.
  // These selectors never narrow the mandatory acceptance list.
  const pending = prior.filter(c => !orders.size || orders.has(c.order) || include.has(c.id)).map(c => ({
    id: c.id, ms: c.priorMs || Infinity, required: include.has(c.id),
    tags: new Set([`${c.order}x${c.order}`, c.fps >= 90 ? 'high-fps' : c.fps >= 45 ? '50-60fps' : 'low-fps',
      ...c.risks ?? []].filter(tag => !risks.size || risks.has(tag))),
  }));
  if (!prior.length) return { baseline, quick: [], full: [], withheld: history.length };
  assert(pending.length, 'No representative for requested orders');
  for (const order of orders) assert(prior.some(c => c.order === order), 'No representative for order: ' + order);
  for (const risk of risks) assert(pending.some(c => c.tags.has(risk)), 'No representative for risk: ' + risk);
  const quick = [];
  while (pending.length) {
    pending.sort((a, b) => Number(b.required) - Number(a.required) || b.tags.size - a.tags.size ||
      a.ms - b.ms || a.id.localeCompare(b.id));
    const best = pending.shift()!;
    if (!best.required && !best.tags.size) break;
    quick.push({ id: best.id, covers: best.required ? ['selected', ...best.tags] : [...best.tags] });
    for (const other of pending) for (const tag of best.tags) other.tags.delete(tag);
  }
  return { baseline, quick, full: cases, withheld: history.length - prior.length };
}

function verify(c: Baseline, result: MultiResult) {
  assert.equal(result.event, String(c.order).repeat(3));
  assert.equal(result.puzzle, result.event);
  assert.equal(result.status, 'matched');
  assert.equal(result.scramble, c.scramble);
  assert(!result.savedReview && !result.segment && !result.additionalSegments?.length && !referenceSource(result));
  const time = result.frameTimes;
  assert(time && time.length > 1 && time.length === result.frames);
  const tolerance = 1.5 / c.fps;
  assert(Math.abs(time[0] - c.start) <= tolerance && Math.abs(time.at(-1)! - c.end) <= tolerance, 'Truncated recording');
  assert(time.every((t, i) => Number.isFinite(t) && (!i || t > time[i - 1])));
  const puzzle = cubeGeometry(c.order);
  const orientations = rigidOrientations(puzzle);
  function replay(r: MultiResult, presented: boolean) {
    const tokens = r.moves.map((move, i) => {
      assert(move.start >= time![0] - 1e-5 && move.start <= move.end && move.end <= time!.at(-1)! + 1e-5);
      assert(!i || move.start >= r.moves[i - 1].start, 'Out-of-order moves');
      assert(move.token && !/\s/.test(move.token), 'Expected one token per move');
      if (presented) assert(!/^(?:\d+-)?\d*(?:b|Bw)/.test(move.token), 'Unnormalised wide back turn');
      return move.token;
    });
    const steps = tokens.filter(t => !isReplayRotation(t)).length;
    assert(steps > 0 && (!('steps' in r) || steps === r.steps), 'Incorrect step count');
    const body = [r.initialGrip, ...tokens].filter(Boolean).join(' ');
    const final = playTurns(puzzle, puzzle.parse(c.scramble + ' ' + body));
    assert(orientations.some(t => applyTurn(puzzle.solved, t).every((v, i) => v === final[i])), 'Not solved');
    return steps;
  }
  // Use the same grip conversion as the local review client. Check both
  // sequences and report the step count that the user actually sees.
  const shown = c.order === 4 && !result.localNxN ? orientFourReplay(result) : result;
  if (shown !== result) replay(result, false);
  return replay(shown, true);
}

function check(batch: Batch) {
  assert(cases.length, 'No confirmed recordings to evaluate');
  assert.equal(batch.baseline, baseline, 'Baseline changed');
  assert(/^[0-9a-f]{64}$/.test(batch.build), 'Missing build identity');
  const runs = new Map(batch.runs.map(r => [r.id, r]));
  assert.equal(runs.size, batch.runs.length, 'Duplicate receipts');
  assert(batch.runs.every(r => cases.some(c => c.id === r.id)), 'Receipt outside the frozen list');
  const outcomes = cases.map(({ id, input }, i) => {
    const c = prior[i], r = runs.get(id);
    const pending = (reason: string) => ({ id, state: 'pending', reason });
    if (!r) return pending('missing');
    if (r.build !== batch.build || r.mode !== 'full' || r.input !== input) return pending('other build, mode or input');
    if (!(r.elapsed > 0 && r.peakMiB > 0)) return pending('missing measurements');
    try {
      const stat = statSync(c.file, { bigint: true });
      if (stat.size !== BigInt(c.media.size) || stat.mtimeNs !== BigInt(c.media.mtimeNs)) return pending('source changed');
    } catch { return pending('source unavailable'); }
    if (r.failure) return { id, state: 'failed', reason: r.failure };
    if (!r.replay) return pending('no replay');
    try {
      const steps = verify(c, read<MultiResult>(resolve(dirname(batchPath), r.replay)));
      return { id, state: 'passed', steps, elapsed: r.elapsed, peakMiB: r.peakMiB };
    } catch (err) {
      return { id, state: 'invalid', reason: String(err).slice(0, 200) };
    }
  });
  const passed = outcomes.filter(o => o.state === 'passed').length;
  const ok = passed === cases.length;
  if (!ok) process.exitCode = 1;
  return { ok, baseline, build: batch.build, total: cases.length, passed, outcomes };
}
assert(command === 'plan' || command === 'check', 'Expected plan or check');
if (command === 'check') assert(args.length === 1, 'check requires one batch and does not accept filters');
console.log(JSON.stringify(command === 'plan' ? quickPlan() : check(read<Batch>(batchPath)), null, 2));


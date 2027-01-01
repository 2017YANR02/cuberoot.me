/** Optional after-run comparison. Not imported by any recognizer.
 * node --import tsx review-gap.mts RUN WORK/primary PUBLIC_SOLVE.json
 * Refuse running jobs, partial replays, or a reference from another solve. */
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Alg } from 'cubing/alg';
import { checkReconCompletion, cleanReconCubeStateMoves } from '@cuberoot/shared/recon-completion';
import { lastCubeCheckpoint } from '../../../lib/video-recon/compare-four-failure.ts';
import { cubeGeometry } from '../../../lib/video-recon/multi/cube-geometry.ts';
import type { CubePreview, FourFailureTrack } from '../../../lib/video-recon/multi/types.ts';
import { publishLocalDifference } from '../local-review-progress.mjs';
import { readPreviewCrop } from './live.mjs';

const [run, work, reference] = process.argv.slice(2);
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const task = read(join(run, 'steps.json'));
const selection = read(join(run, '../selection.json'));
const input = read(join(run, '../request.json'));
const report = read(join(run, 'primary/recognition.json'));
assert(task.state === 'failed' && report.status === 'failed' && selection.mode === 'given');
const { order, scramble } = input;
assert(selection.scramble === scramble && task.order === order);
const { first, time } = read(join(work, 'boxes.json'));
assert.deepEqual(read(join(run, 'primary/boxes.json')).time, time);
assert.deepEqual(read(join(work, 'input.json')), { order, scramble });
const ref = read(reference);
assert(ref.wcaScramble === scramble && ref.event === selection.event &&
  ref.solveNum === selection.attempt && ref.rawTime === input.seconds);
assert.equal((await checkReconCompletion({ event: ref.event, scramble, solution: ref.solution })).status, 'solved');
const words = new Alg(cleanReconCubeStateMoves(ref.solution)).expand().toString().trim().split(/\s+/)
  .map(word => word.replace(/^([2-6]?[RLUDFBrludfb]w?|[xyz])3('?)$/, (_, stem, prime) => stem + (prime ? '' : "'")));
const compare = lastCubeCheckpoint(order, scramble, words.join(' '));
assert(compare);
const lines = (file: string) => readFileSync(file, 'utf8').trim().split('\n').map(row => row.split(/\s+/));
function compareTrial(method: string) {
  assert(/^[a-z-]+$/.test(method));
  const rows = lines(join(work, method, 'forward.path'));
  const frame = Number(rows[0][0]);
  const track: FourFailureTrack = { initial: rows[0][20], frame, moves: [], reverse: false };
  for (const [i, row] of rows.entries()) {
    assert(row.length === 21 && Number(row[0]) === i + frame);
    if (row[1] !== '-') track.moves.push([i + frame, row[1]]);
  }
  const gap = compare!(track);
  if (gap) return { method, rows, frame, gap };
}
const trials: { method: string; join?: unknown }[] = report.trials;
const winner = trials.filter(row => row.join).map(row => compareTrial(row.method))
  .filter(row => !!row).sort((a, b) => b.gap.step - a.gap.step)[0];
assert(winner, 'No verified checkpoint');
const { method, rows, frame, gap } = winner;
const pitch = Number(lines(join(work, method, 'forward.anchors')).find(row => Number(row[0]) === frame)![4]);
const cuts = new Map<string, string>();
for (const t of cubeGeometry(order).turns) {
  if (t.rotation || t.setupOnly) continue;
  const { axis, mask, quarters } = t.cube!;
  const key = axis + '/' + mask;
  if (!cuts.has(key) || quarters === 1) cuts.set(key, t.token);
}
const frames = [gap.frame, Math.round((gap.frame + gap.nextFrame) / 2), gap.nextFrame];
const preview = [...new Set(frames)].map(index => {
  const row = rows[index - frame];
  const [x, y, scale, perspective, a, b, c, d, e, f, g, h, i] = row.slice(7, 20).map(Number);
  const rgb = readPreviewCrop(work, index);
  assert(rgb && time[index] !== undefined && Number.isFinite(pitch));
  return {
    frame: first + index, time: time[index], state: row[20], pitch, rgb, reverse: false,
    token: [...cuts.values()][Number(row[5])], angle: Number(row[6]),
    pose: { x: x / 320, y: y / 320, scale: scale / 320, perspective,
      right: [a,b,c], up: [d,e,f], toward: [g,h,i] },
  } satisfies CubePreview;
});
const { expected, candidate, step, referenceState } = gap;
assert.equal(preview.at(-1)!.state, gap.detectedState);
publishLocalDifference(run, { expected, candidate, step, preview, referenceState });
console.log({ method, expected, candidate, step, frames: preview.map(row => row.frame) });


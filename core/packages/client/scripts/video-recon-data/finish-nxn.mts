/**
 * Normalize a verified, complete local camera read, preserving its raw log.
 * Run from packages/client with node --import tsx scripts/video-recon-data/finish-nxn.mts RUN
 * where RUN contains replay.json and cadence.json from the same full read.
 * No reference sequence, target move count or competition result is used.
 */
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {checkReconCompletion} from '@cuberoot/shared/recon-completion';
import {computeStm} from '../../lib/recon-stats.ts';
import {cubeGeometry, rigidOrientations} from '../../lib/video-recon/multi/cube-geometry.ts';
import {applyTurn, playTurns} from '../../lib/video-recon/multi/geometry.ts';
import {isReplayRotation, referenceSource, type MultiResult, type VideoTurn} from '../../lib/video-recon/multi/types.ts';
import {fourWideToken} from '../../lib/video-recon/score-four-replay.ts';
import {segmentSolve} from './nxn/segments.mts';

const root = process.argv[2];
assert(root && process.argv.length === 3, 'Expected one complete run directory');
const read = (name: string) => JSON.parse(readFileSync(join(root, name + '.json'), 'utf8'));
const input: MultiResult & {steps: number} = read('replay');
const {frameTimes, diagnostics, scramble, initialGrip, moves, frames} = input;
assert(input.event === '444' && input.puzzle === input.event && input.status === 'matched');
assert(!input.savedReview && !referenceSource(input) && !input.segment && !input.additionalSegments?.length);
assert(frameTimes?.length === frames && frames > 1 && moves.length && scramble?.trim());
assert(diagnostics?.version === 'nxn-local-v1' && diagnostics.intervals.length === input.steps);
const {kept, change, sourceFrames} = read('cadence') as {
  kept: number[]; change: number[]; sourceFrames: number;
};
assert(frames === sourceFrames && change.length === frames - 1);
assert(kept.every((f,i) => Number.isInteger(f) && f >= 0 && f < frames && (!i || f > kept[i-1])));
const cube = cubeGeometry(4);
const turns = new Map(cube.turns.map(t => [t.token,t]));
const goals = new Set(rigidOrientations(cube).map(r => applyTurn(cube.solved, r).join('')));
let state = playTurns(cube, cube.parse([scramble, initialGrip].filter(Boolean).join(' ')));
assert(!goals.has(state.join('')));
let firstSolve = -1;
for (const [i, move] of moves.entries()) {
  const [token, extra] = cube.parse(move.token);
  assert(token && !extra && turns.has(token));
  state = applyTurn(state, turns.get(token)!);
  if (firstSolve < 0 && goals.has(state.join(''))) firstSolve = i;
}
// A failed read never becomes a pass by trimming it. The solve must be
// independently complete before any presentation change is considered.
assert(firstSolve >= 0 && goals.has(state.join('')), 'Raw replay did not solve the scramble');
const finish = moves[firstSolve].end;
const begin = moves[0].start, last = moves.at(-1)!.end;
// Limit cropping to the tail. Keep the frame clock, track and entire movie.
const stop = finish - begin >= .8 * (last - begin) && moves.slice(firstSolve+1).every(m => m.inferredTiming)
  ? firstSolve + 1 : moves.length;
const result: VideoTurn[] = [];
const changes: {first: number; second: number; token: string; start: number; end: number}[] = [];
const intervals: typeof diagnostics.intervals = [];
let step = 0;
for (const move of moves.slice(0,stop)) {
  if (isReplayRotation(move.token)) { result.push(move); continue; }
  const interval = diagnostics.intervals[step++];
  const prev = result.at(-1);
  const q = turns.get(move.token);
  if (prev && q?.cube && Math.abs(q.cube.quarters) === 1 && prev.token === move.token &&
      prev.inferredTiming && move.inferredTiming && !prev.uncertain && !move.uncertain &&
      Math.abs(move.start - prev.end) < 1e-6 && move.end - prev.start <= .2) {
    // On a repeated-frame stream, check *distinct* exposures for a pause.
    const samples = kept.filter(i => frameTimes[i] >= prev.start && frameTimes[i] <= move.end);
    const half = turns.get(move.token.replace(/('?)$/, '2$1'));
    if (samples.length >= 2 && samples.some(i => frameTimes[i] < move.start) &&
        samples.some(i => frameTimes[i] >= move.start) &&
        samples.every((f,i) => f > 0 && change[f-1] > 9 && (!i || frameTimes[f]-frameTimes[samples[i-1]] <= .08)) &&
        half && q.to.every((v,i) => q.to[v] === half.to[i])) {
      changes.push({first: step-1, second: step, token: half.token, start: prev.start, end: move.end});
      result[result.length-1] = {...prev, end: move.end, token: half.token};
      const a = intervals.at(-1)!;
      intervals[intervals.length-1] = {...a, to: move.end, peak: (a.from + move.end)/2, token: half.token,
        fit: Math.min(a.fit ?? 0, interval.fit ?? 0)};
      continue;
    }
  }
  result.push(move);
  intervals.push(interval);
}
const tokens = [...(initialGrip ?? '').split(/\s+/), ...result.map(m => m.token)].filter(Boolean);
const lines = await segmentSolve(4, scramble, tokens);
const solution = lines.split('\n').map(line => {
  const [alg, ...comments] = line.split('//');
  return [alg.replace(/(^|\s)(\d*)([URFDL])w(?=2?'?(?:$|\s))/g,
      (_s,a,b,c) => a+b+c.toLowerCase()), ...comments].join('//');
}).join('\n');
const body = tokens.join(' ');
assert(!/(?:^|\s)\d*(?:b|Bw)(?=$|[\s2'])/.test(body));
assert.deepEqual(cube.parse(solution.replace(/\/\/.*/g,'').trim().split(/\s+/).map(fourWideToken).join(' ')), cube.parse(body));
assert(goals.has(playTurns(cube,cube.parse(scramble + ' ' + body)).join('')));
assert.equal((await checkReconCompletion({event:'4x4',scramble,solution})).status, 'solved');
const steps = computeStm(solution, '4x4');
assert.equal(steps, intervals.length);
const normalized = {...input, solution, moves: result, steps, rotations: result.length-steps,
  diagnostics:{...diagnostics, intervals}};
const audit = {original:input.steps, finish, dropped: input.steps-step, changes, steps, solved:true};
writeFileSync(join(root,'normalized.json'), JSON.stringify(normalized), {flag:'wx'});
writeFileSync(join(root,'normalization.json'), JSON.stringify(audit,null,2), {flag:'wx'});
console.log(audit);

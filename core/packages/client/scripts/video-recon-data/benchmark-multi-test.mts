import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { Kernel } from '../../lib/video-recon/multi/native/kernel';
import { EMPTY } from '../../lib/video-recon/multi/geometry';
import type { MultiResult, VideoTurn } from '../../lib/video-recon/multi/types';
import { supportsExtraFrames } from '../../lib/video-recon/multi/review-sampling';
import { digest, loadClips, root } from './benchmark-multi-cases.mts';
import { decodeClip, probeClip } from './benchmark-multi-pixels.mts';
import { alignTurns, referenceTurns, scoreResult } from './benchmark-multi-score.mts';
import { markdown, summarize, type Attempt } from './benchmark-multi-report.mts';

const turn = (token: string, start = 0, end = 1): VideoTurn => ({ token, start, end, uncertain: false });
const prediction = (scramble: string, ...tokens: string[]): MultiResult => ({
  event: '222', puzzle: '222', status: 'inferred', frames: 3, elapsedMs: 0, coverage: 1,
  scramble, moves: tokens.map(token => turn(token)),
});

test('align in order, maximize hits on ties, only time correctly paired turns', () => {
  const truth = [{ token: 'R', startSeconds: 1, endSeconds: 2 }, { token: 'U' }, { token: 'F' }];
  const a = alignTurns('222', truth, [turn('R', .97, 2.05), turn('L'), turn('F')]);
  assert.deepEqual(a.differences.map(d => d.kind), ['exact', 'substitution', 'exact']);
  assert.equal(a.distance, 1);
  assert.equal(a.timedBoundaries, 2);
  assert.equal(a.meanAbsoluteMs, 40);
  const b = alignTurns('222', truth, [turn('U'), turn('R'), turn('F')]);
  assert.equal(b.distance, 2);
  assert.equal(b.matched, 2);
  assert.deepEqual(b.differences.map(d => d.kind).sort(), ['exact', 'exact', 'extra', 'missing']);
});

test('single-turn equivalence respects the puzzle order and preserves the notation', () => {
  const seven = alignTurns('777', referenceTurns(["3r2'", 'x'])!, [turn('3Rw2'), turn('x')]);
  assert.equal(seven.sameTurns, true);
  assert.equal(seven.literalSequence, false);
  assert.equal(seven.differences[0].reference?.token, "3r2'");
  assert.equal(alignTurns('minx', [{ token: "U2'" }], [turn('U2')]).sameTurns, false);
  assert.equal(alignTurns('sq1', referenceTurns('(-6, 0) /')!, [turn('(6,0)'), turn('/')]).sameTurns, true);
});

test('replay Megaminx simulator aliases without changing the literal comparison', async () => {
  const result = { ...prediction('BF', "B'"), event: 'minx' as const, puzzle: 'minx' as const };
  const score = await scoreResult(result, 'BF', referenceTurns(["BF'"]));
  assert.equal(score.state.reference, 'solved');
  assert.equal(score.state.prediction, 'solved');
  assert.equal(score.alignment?.literalSequence, false);
  assert.equal(score.alignment?.sameTurns, true);
});

test('replay even-cube M/E/S as the two central layers, preserving detector notation', async () => {
  for (const id of ['444', '666'] as const) {
    const first = Number(id[0]) / 2, last = first + 1;
    // Build the independent scramble with single slices. On 6x6 turning all
    // four interior layers would give a different permutation.
    const scramble = `${first}L ${last}L ${first}D' ${last}D' ${first}F2 ${last}F2`;
    const result = { ...prediction(scramble, "S2'", 'E', "M'"), event: id, puzzle: id };
    const score = await scoreResult(result, scramble, referenceTurns("S2 E M'"));
    assert.equal(score.state.prediction, 'solved');
    assert.equal(score.state.reference, 'solved');
    assert.equal(score.alignment?.literalSequence, false);
    assert.equal(score.alignment?.sameTurns, true);
    assert.equal((await scoreResult(result, scramble + ' U', null)).state.prediction, 'unsolved');
  }
});

test('Megaminx lower faces match physical x2 conjugates across the cubing.js boundary', async () => {
  // Keep the scramble free of lower-ring names. A wrong two-sided
  // translation could still cancel when applying a move and its inverse.
  const scramble = "R++ D-- x2 BR2 BL' L2' F R' x2";
  const truth = referenceTurns("DBR B' DBL2 DL DR2' D++ R--");
  const result = { ...prediction(scramble, 'E', "BF'", 'I2', 'A', "C2'", 'D++', 'R--'),
    event: 'minx' as const, puzzle: 'minx' as const };
  const score = await scoreResult(result, scramble, truth);
  assert.equal(score.state.reference, 'solved');
  assert.equal(score.state.prediction, 'solved');
  assert.equal(score.alignment?.literalSequence, false);
  assert.equal(score.alignment?.sameTurns, true);
  assert.equal(score.trajectory?.sameTurns, true);
  const wrong = { ...result, moves: [turn("DR'")] };
  assert.equal((await scoreResult(wrong, 'x2 R x2', null)).state.prediction, 'unsolved');
});

test('a self-consistent blind guess or a different solution cannot prove a reconstruction', async () => {
  const truth = referenceTurns(["R'"]);
  const blind = prediction('U', "U'");
  const wrong = await scoreResult(blind, 'R', truth);
  assert.equal(wrong.alignment?.matched, 0);
  assert.deepEqual(wrong.state, { reference: 'solved', prediction: 'unsolved', sameSetup: false });
  const alternate = await scoreResult(prediction('R', "R'", 'U', "U'"), 'R', truth);
  assert.equal(alternate.state.prediction, 'solved');
  assert.equal(alternate.alignment?.sameTurns, false);
  const noLabels = await scoreResult(blind, 'U', null);
  assert.equal(noLabels.state.prediction, 'solved');
  assert.equal(noLabels.alignment, null);
  assert.equal((await scoreResult(blind, '', null)).state.prediction, 'unchecked');
  const pyra = { ...blind, event: 'pyram' as const, puzzle: 'pyram' as const };
  assert.equal((await scoreResult(pyra, 'U', referenceTurns(["U'"]))).state.reference, 'solved');
});

test('compare hand-relative moves in a second frame without optimizing against the answer', async () => {
  const truth = referenceTurns(["R'"]);
  const held = { ...prediction('R', "F'"), initialGrip: 'y' };
  const score = await scoreResult(held, 'R', truth);
  assert.equal(score.state.prediction, 'solved');
  assert.equal(score.alignment?.sameTurns, false);
  assert.equal(score.alignment?.predicted, 2);
  assert.equal(score.alignment?.differences[0].prediction?.token, 'y');
  const recordedGrip = await scoreResult(held, 'R', referenceTurns(['y', "F'"]));
  assert.equal(recordedGrip.alignment?.literalSequence, true);
  assert.equal(score.scrambleFrame?.sameTurns, true);
  const missingGrip = await scoreResult(prediction('R', "F'"), 'R', truth);
  assert.equal(missingGrip.scrambleFrame?.sameTurns, false);
  const embedded = await scoreResult(prediction('R', 'y', "F'"), 'R', truth);
  assert.equal(embedded.scrambleFrame?.sameTurns, true);
  assert.equal(embedded.alignment?.predicted, 2);
  const invalid = await scoreResult({ ...held, initialGrip: 'R' }, 'R', truth);
  assert.equal(invalid.state.prediction, 'invalid');
  assert.equal(invalid.scrambleFrame, null);
  assert.ok(invalid.trajectory?.error);
});

test('a physical trajectory permits whole-puzzle rotations without losing intermediate steps', async () => {
  const truth = referenceTurns(["R'"]);
  const opposite = prediction('R', "L'");
  const two = await scoreResult(opposite, 'R', truth);
  assert.equal(two.trajectory?.orientations, 24);
  assert.equal(two.trajectory?.sameTurns, true);
  assert.equal(two.alignment?.sameTurns, false);
  assert.equal(two.scrambleFrame?.sameTurns, false);
  const four = await scoreResult({ ...opposite, event: '444', puzzle: '444' }, 'R', truth);
  assert.equal(four.trajectory?.sameTurns, false);
  const alternate = await scoreResult(prediction('R', 'U', "U'", "R'"), 'R', truth);
  assert.equal(alternate.trajectory?.sameTurns, false);
  assert.equal(alternate.trajectory?.distance, 2);
  assert.equal((await scoreResult(opposite, '', truth)).trajectory, null);
  for (const [event, token, rotations] of [
    ['minx', 'U', 60], ['fto', 'R', 24], ['skewb', 'R', 24], ['pyram', 'U', 12], ['sq1', '/', 4],
  ] as const) {
    const solution = token === '/' ? '/' : token + "'";
    const score = await scoreResult({ ...prediction(token, solution), event, puzzle: event }, token, referenceTurns([solution]));
    assert.equal(score.trajectory?.orientations, rotations);
    assert.equal(score.trajectory?.sameTurns, true);
  }
});

test('Square-1 inverted grips preserve physical slash paths but remain explicit in raw notation', async () => {
  for (const initialGrip of ['x2', 'z2']) {
    const result = { ...prediction('/', '/'), event: 'sq1' as const, puzzle: 'sq1' as const, initialGrip };
    const s = await scoreResult(result, '/', referenceTurns('/'), { solvedAtEnd: true });
    assert.equal(s.alignment?.literalSequence, false);
    assert.equal(s.trajectory?.sameTurns, true);
    assert.equal(s.stickerPath?.samePath, true);
    assert.equal(s.state.prediction, 'solved');
  }
});

test('one initial grip, explicit regrips and forced complements, with no use of inferred setups', async () => {
  const truth = referenceTurns(["R'", "R'"]);
  const complementary = prediction('not-a-scramble', "L'", "R'");
  const raw = await scoreResult(complementary, '', truth);
  assert.equal(raw.fixedGrip?.sameTurns, false);
  assert.equal(raw.stickerPath, null);
  const annotated = await scoreResult(complementary, '', truth, { solvedAtEnd: true });
  assert.equal(annotated.stickerPath?.samePath, true);
  assert.ok(annotated.stickerPath && 'inducedRotations' in annotated.stickerPath);
  assert.deepEqual(annotated.stickerPath.inducedRotations, [1]);
  assert.equal(annotated.state.prediction, 'unchecked');
  assert.equal(annotated.trajectory, null);
  const fixed = await scoreResult(prediction('', "U'", "U'"), '', truth, { solvedAtEnd: false });
  assert.equal(fixed.fixedGrip?.sameTurns, true);
  assert.equal(fixed.stickerPath, null);
  const explicit = await scoreResult(prediction('', "R'", 'y', "F'"), '', truth, { solvedAtEnd: true });
  assert.equal(explicit.fixedGrip?.sameTurns, true);
  assert.equal(explicit.stickerPath?.samePath, true);
  const inconsistent = await scoreResult(prediction('', "L'", "U'"), '', truth, { solvedAtEnd: true });
  assert.equal(inconsistent.fixedGrip?.sameTurns, false);
  assert.equal(inconsistent.stickerPath?.samePath, false);
  const seven = await scoreResult({ ...prediction('', '3Rw', "2U'"), event: '777', puzzle: '777' }, '',
    referenceTurns(['3r', "2U'"]), { solvedAtEnd: true });
  assert.equal(seven.stickerPath?.samePath, true);
});

test('LowCubes FTO slice axes may reverse, without changing the raw reference', async () => {
  const truth = referenceTurns(['F', 'R', 'Rs', 'U', 'B']);
  const observed: MultiResult = { ...prediction('', 'D', 'BR', "Ls'", 'F', 'U'), event: 'fto', puzzle: 'fto' };
  const checked = await scoreResult(observed, '', truth, { notation: 'lowcubes' });
  assert.equal(checked.fixedGrip?.sameTurns, true);
  assert.equal(checked.alignment?.literalSequence, false);
  assert.equal(checked.stickerPath, null);
  const opposite = { ...observed, moves: observed.moves.map(m => m.token === "Ls'" ? turn('Ls') : m) };
  assert.equal((await scoreResult(opposite, '', truth, { notation: 'lowcubes' })).fixedGrip?.sameTurns, false);
});

test('partial segments require independent timing, valid anchoring and their own setup', async () => {
  const truth = [{ token: 'R', startSeconds: .2, endSeconds: .5 },
    { token: 'U', startSeconds: .7, endSeconds: 1.2 }, { token: 'F', startSeconds: 2, endSeconds: 2.2 }];
  const result: MultiResult = { ...prediction(''), status: 'partial', moves: [turn('F', 2, 2.2)],
    segment: { kind: 'suffix', start: 1.99, end: 2.23, setup: "F'" } };
  const external = "F' U' R'";
  const s = await scoreResult(result, external, truth, { solvedAtEnd: true });
  assert.equal(s.segment?.verified, true);
  assert.equal(s.segment?.comparison?.reference[0].index, 3);
  assert.equal(s.segment?.comparison?.startDeltaMs, -10);
  assert.equal(s.segment?.comparison?.endDeltaMs, 30);
  assert.equal(s.stickerPath?.samePath, false);
  assert.equal(s.state.prediction, 'unchecked');
  assert.equal(s.trajectory, null);
  const untimed = await scoreResult(result, external, referenceTurns('R U F'));
  assert.equal(untimed.segment?.verified, null);
  const wrong = await scoreResult({ ...result, segment: { ...result.segment!, setup: "U'" } }, '', truth);
  assert.equal(wrong.segment?.verified, false);
  const prefix = { ...result, moves: [turn('R', .2, .5)],
    segment: { kind: 'prefix' as const, start: .2, end: .5, setup: external } };
  const first = await scoreResult(prefix, external, truth);
  assert.equal(first.segment?.solved, false);
  assert.equal(first.segment?.verified, true);
  const mislabelled = await scoreResult({ ...result, segment: { ...result.segment!, kind: 'prefix' } }, '', truth);
  assert.equal(mislabelled.segment?.verified, false);
});

function attempt(result: MultiResult, truth: Attempt['truth'], score: Attempt['score']): Attempt {
  return {
    set: 'test', mode: 'blind', id: 'clip', event: '222', file: '', sha256: '', manifest: '', manifestSha256: '',
    selection: {}, truth, scramble: result.scramble, scrambleOrigin: 'provided', result, score, at: '', analyzerSha256: '', wallMs: 3, probeMs: 1, analyzeMs: 2,
    input: { event: '222', duration: 1, scramble: '' },
    video: { start: 0, end: 1, tick: 1, rotation: 0, display: [1, 1], transform: undefined,
      cropPixels: { width: 1, height: 1, x: 0, y: 0 }, width: 1, height: 1, sourceFrames: 1,
      frameTimes: [0], pixelsSha256: '' },
  };
}

test('failed and partial attempts stay in the denominator, unlabelled cases do not', async () => {
  const result = prediction('R', "R'");
  const truth = referenceTurns(["R'"]);
  const row = attempt(result, truth, await scoreResult(result, 'R', truth));
  const failed = { ...result, status: 'failed' as const, moves: [] };
  const [s] = summarize([
    row, { ...row, result: { ...result, status: 'partial' } },
    { ...row, result: failed, score: await scoreResult(failed, 'R', truth) },
    { ...row, truth: null, score: await scoreResult(result, 'R', null) },
  ]);
  assert.deepEqual([s.attempted, s.scored, s.unlabelled, s.full, s.matched, s.expected], [4, 3, 1, 1, 2, 3]);
});

test('validate source digests and reject the training split before reading labels', async () => {
  const base = join(root, '.tmp/scratch');
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, 'bench-manifest-'));
  try {
    const source = join(dir, 'clip.mp4'), manifest = join(dir, 'manifest.json');
    writeFileSync(source, 'source checksum fixture');
    const reference = 'https://example.org/recon/1?view=solve';
    writeFileSync(manifest, JSON.stringify([{ id: 'real', event: '222', file: 'clip.mp4', sha256: digest(source), reference }]));
    const [clip] = await loadClips(dir, ['manifest'], [], [], manifest);
    assert.equal(clip.reference, reference);
    assert.equal(clip.scramble, '');
    assert.equal(clip.truth, null);
    writeFileSync(manifest, JSON.stringify([{ id: 'demo', event: '222', file: 'clip.mp4', sha256: digest(source),
      scramble: 'R', scrambleOrigin: 'derived', moves: ["R'"], reference: 'demo.json' }]));
    const [demo] = await loadClips(dir, ['manifest'], [], [], manifest);
    assert.equal(demo.reference, relative(root, join(dir, 'demo.json')));
    assert.equal(demo.scrambleOrigin, 'derived');
    assert.equal(demo.scramble, '');
    assert.equal(demo.truth?.length, 1);
    const metadata = join(dir, 'evaluation.json');
    writeFileSync(metadata, JSON.stringify([{ id: 'demo', sha256: digest(source), solvedAtEnd: false }]));
    const [labelled] = await loadClips(dir, ['manifest'], [], [], manifest);
    assert.equal(labelled.evaluation?.solvedAtEnd, false);
    writeFileSync(metadata, JSON.stringify([{ id: 'demo', sha256: digest(manifest), solvedAtEnd: true }]));
    await assert.rejects(loadClips(dir, ['manifest'], [], [], manifest), /Conflicting evaluation metadata/);
    writeFileSync(source, 'changed file');
    await assert.rejects(loadClips(dir, ['manifest'], [], [], manifest), /Video digest changed/);
    mkdirSync(join(dir, 'real/train-only'), { recursive: true });
    await assert.rejects(loadClips(dir, ['real/train-only'], [], []), /Training data/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('each disjoint portion owns its entry state and overlapping portions receive no credit', async () => {
  const truth = [{ token: 'R', startSeconds: .2, endSeconds: .5 }, { token: 'U', startSeconds: 1, endSeconds: 1.2 },
    { token: 'F', startSeconds: 2, endSeconds: 2.2 }];
  const scramble = "F' U' R'";
  const result: MultiResult = {
    ...prediction(scramble), status: 'partial', moves: [turn('R', .2, .5)],
    segment: { kind: 'prefix', setup: scramble, start: .2, end: .5 },
    additionalSegments: [{ segment: { kind: 'suffix', setup: "F'", start: 2, end: 2.2 },
      moves: [turn('F', 2, 2.2)] }],
  };
  const ok = await scoreResult(result, scramble, truth);
  assert.equal(ok.segment?.verified, true);
  assert.equal(ok.additionalSegments[0].verified, true);
  assert.equal(ok.additionalSegments[0].solved, true);
  assert.equal(ok.state.prediction, 'unchecked');
  assert.equal(ok.alignment?.predicted, 1);
  const row = attempt(result, truth, ok);
  const [both] = summarize([row]);
  assert.deepEqual([both.completed, both.segmentReported, both.segmentVerified, both.segmentVerifiedActions], [0, 2, 2, 2]);
  assert.match(markdown('test', [row], []), /独立核对通过 2 段/);
  result.additionalSegments![0].segment.start = .4;
  const clash = await scoreResult(result, scramble, truth);
  assert.equal(clash.segment?.rejected, 'overlap');
  assert.equal(clash.additionalSegments[0].rejected, 'overlap');
  assert.equal(clash.additionalSegments[0].reliable, false);
  assert.equal(clash.additionalSegments[0].verified, null);
  const [rejected] = summarize([attempt(result, truth, clash)]);
  assert.deepEqual([rejected.segmentOverlapping, rejected.segmentActions, rejected.segmentScored], [2, 0, 0]);
});

test('range annotations do not crop the input, replace a scramble, or certify unlabelled moves', async () => {
  const base = join(root, '.tmp/scratch');
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, 'bench-ranges-'));
  try {
    const folder = join(dir, 'real/eval');
    mkdirSync(folder, { recursive: true });
    const file = join(folder, 'source.mp4');
    writeFileSync(file, 'range fixture');
    const parent = { id: 'a', file: 'source.mp4', event: '222', sha256: digest(file), scramble: 'R' };
    const range = { id: 'a-last', parentId: 'a', event: '222', kind: 'suffix', start: 8, end: 9,
      sha256: parent.sha256, moves: [{ token: 'F', startSeconds: 8.2, endSeconds: 8.4 }] };
    writeFileSync(join(folder, 'manifest.json'), JSON.stringify([parent]));
    writeFileSync(join(folder, 'ranges.json'), JSON.stringify([range]));
    const [clip] = await loadClips(dir, ['real'], [], []);
    assert.equal(clip.selection.start, undefined);
    assert.equal(clip.selection.end, undefined);
    assert.equal(clip.scramble, 'R');
    assert.equal(clip.truth, null);
    const suffix: MultiResult = { ...prediction('R'), status: 'partial', moves: [turn('F', 8.2, 8.4)],
      segment: { kind: 'suffix', start: 8.15, end: 8.45, setup: "F'" } };
    const checked = await scoreResult(suffix, clip.scramble, clip.truth, clip.evaluation);
    assert.equal(checked.alignment, null);
    assert.equal(checked.segment?.verified, true);
    assert.equal(checked.segment?.comparison?.rangeId, range.id);
    const longer = { ...suffix, moves: [turn('U', 7.1, 7.3), ...suffix.moves],
      segment: { ...suffix.segment!, start: 7, setup: "F' U'" } };
    const partial = await scoreResult(longer, clip.scramble, clip.truth, clip.evaluation);
    assert.equal(partial.segment?.comparison?.fullyCovered, false);
    assert.equal(partial.segment?.verified, null);
    await assert.rejects(loadClips(dir, ['real/eval/ranges.json'], [], []), /scoring-only/);
    writeFileSync(join(folder, 'ranges.json'), JSON.stringify([{ ...range, start: 8.3 }]));
    await assert.rejects(loadClips(dir, ['real'], [], []), /out-of-range reference timing/);
    writeFileSync(join(folder, 'ranges.json'), JSON.stringify([{ ...range, sha256: 'wrong' }]));
    await assert.rejects(loadClips(dir, ['real'], [], []), /conflicting range/);

    const high = join(dir, 'public/development-high');
    mkdirSync(high, { recursive: true });
    writeFileSync(join(high, 'manifest-666.json'), JSON.stringify([{ ...parent, file, excludeFromScoring: true, moves: ['R'] }]));
    const [excluded] = await loadClips(dir, ['development-high/manifest-666'], [], []);
    assert.equal(excluded.excludedFromScoring, true);
    assert.equal(excluded.truth, null);
    assert.equal(excluded.scramble, '');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('one unsealed answer per movie, checked against the original input', async () => {
  const base = join(root, '.tmp/scratch');
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, 'bench-answer-'));
  try {
    const folder = join(dir, 'real/eval');
    mkdirSync(folder, { recursive: true });
    const file = join(folder, 'source.mp4');
    writeFileSync(file, 'answer fixture');
    const parent = { id: 'a', file: 'source.mp4', event: 'sq1', sha256: digest(file), scramble: '/' };
    const answer = { ...parent, moves: ['/'], solvedAtEnd: true };
    const path = join(folder, 'answers-sq1.json');
    writeFileSync(join(folder, 'manifest.json'), JSON.stringify([parent]));
    writeFileSync(path, JSON.stringify([answer]));
    const [clip] = await loadClips(dir, ['real'], [], []);
    assert.equal(clip.answerSha256, digest(path));
    assert.equal(clip.truth?.[0].token, '/');
    assert.equal(clip.evaluation?.solvedAtEnd, true);
    await assert.rejects(loadClips(dir, ['real', 'real/eval/answers-sq1'], [], []), /Duplicate independent/);
    writeFileSync(path, JSON.stringify([{ ...answer, sha256: 'bad' }]));
    await assert.rejects(loadClips(dir, ['real'], [], []), /Conflicting independent/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('nonzero variable PTS, 60 fps bursts, display rotation then crop, and repeatable RGBA', async () => {
  const base = join(root, '.tmp/scratch');
  mkdirSync(base, { recursive: true });
  const dir = mkdtempSync(join(base, 'bench-pixels-'));
  try {
    const source = join(dir, 'grid.mp4'), rotated = join(dir, 'display.mp4');
    const encode = (...args: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-filter_threads', '1', ...args]);
    encode('-f', 'lavfi', '-i', 'color=red:s=96x48:r=60:d=0.3', '-vf',
      "drawbox=x=48:y=0:w=48:h=48:color=blue:t=fill,select='not(eq(n,8))',setpts=PTS+2/TB",
      '-fps_mode', 'passthrough', '-c:v', 'libx264', '-threads', '1', '-pix_fmt', 'yuv420p', source);
    encode('-copyts', '-display_rotation', '90', '-i', source, '-c', 'copy', rotated);
    const selection = {
      start: 2 + 4 / 60, end: 2 + 14 / 60, crop: { x: 0, y: 0, width: 1, height: .25 },
      transform: { rotation: 90, flipH: true, flipV: false },
    } as const;
    const plan = probeClip(rotated, selection);
    const sample = () => decodeClip(rotated, plan, async frame => {
      assert.deepEqual([frame.width, frame.height], [24, 48]);
      assert.ok(frame.data[0] < 20 && frame.data[2] > 230 && frame.data[3] === 255);
    });
    const first = await sample();
    assert.deepEqual(first.frameTimes.map(t => Math.round((t - 2) * 60)), [4, 6, 9, 10, 12]);
    assert.deepEqual(first, await sample());
    assert.equal('denseFrameTimes' in first, false);
    assert.equal(supportsExtraFrames('222', 6), true);
    assert.equal(supportsExtraFrames('222', 6.001), false);
    assert.equal(supportsExtraFrames('sq1', 12, 60), true);
    assert.equal(supportsExtraFrames('sq1', 12, 120), false);
    assert.equal(supportsExtraFrames('sq1', 12.001, 60), false);
    const fallback = probeClip(rotated, selection, { event: '444bf', denseFps: 60 });
    assert.equal(fallback.sampling, undefined);
    assert.equal(fallback.info.requestedDenseFps, 60);
    assert.deepEqual(fallback.selected, plan.selected);
    for (const denseFps of [60, 120] as const) {
      const extra: number[] = [];
      const dense = await decodeClip(rotated, probeClip(rotated, selection, { event: '222', denseFps }), async frame => {
        if (frame.extra) extra.push(Math.round((frame.time - 2) * 60));
        else assert.equal('extra' in frame, false);
      });
      assert.deepEqual(dense.frameTimes, first.frameTimes);
      assert.equal(dense.pixelsSha256, first.pixelsSha256);
      assert.notEqual(dense.densePixelsSha256, dense.pixelsSha256);
      assert.deepEqual(extra, [5, 7, 11, 13]);
      assert.equal(dense.denseFrameTimes?.length, first.frameTimes.length + extra.length);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('shared search preserves tied arcs, empty slots and shape-dependent cuts in both directions', async () => {
  const kernel = await Kernel.fromBytes(readFileSync(join(import.meta.dirname, '../../public/vendor/video-recon/nxn/kernel.wasm')));
  const before = Uint8Array.of(0, 1, EMPTY);
  const after = Uint8Array.of(EMPTY, 0, 1);
  const turn = { token: 'a', inverse: 'b', to: Uint16Array.of(1, 2, 0), spins: [] };
  const delta = Float32Array.of(2, 0, 0, 1, 99, 99);
  const action = { turn, slots: [0, 1, 2], forward: delta, reverse: delta, penalty: .5 };
  const tied = { ...action, turn: { ...turn, token: 'other' } };
  const blocked = { ...action, penalty: 0, turn: { ...turn, legal: () => false } };
  const edge = { values: new Float32Array(6), counts: new Float32Array(3), visible: new Float32Array(3), colors: 2 };
  const span = { interval: { from: 0, to: 1, peak: 1 }, start: edge, end: edge, colors: 2,
    hold: edge.values, choices: [action, tied, blocked] };
  for (const backwards of [false, true]) {
    const paths = [{ score: 4, state: backwards ? after : before }];
    const { total, next } = kernel.advance(paths, span, backwards, 2, true);
    assert.equal(total, 3);
    assert.equal(next.length, 2);
    assert.deepEqual(next[0], { parent: 0, turn, score: 6.5, gain: 2.5, margin: 0, state: backwards ? before : after });
    assert.equal(next[1].turn, undefined);
    assert.equal(next[1].margin, -2.5);
    assert.deepEqual(kernel.advance(paths, span, backwards, 2, false).next, next.slice(0, 1));
  }
});

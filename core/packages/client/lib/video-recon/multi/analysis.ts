import type { Kernel } from './native/kernel';
import type { InputCrop } from '../engine/source-crop';
import type { ObserveCube } from './cube-preview';
import { createColorModel } from './color-model';
import { createVideoColorModel } from './color-balance';
import { createCornerTracker } from './corner-tracker';
import { estimateFtoPose } from './fto-pose';
import { createFtoTracker } from './fto-tracker';
import { evidenceOf, fixedReadout, samplingCaps, spanEvidence, type SpanEvidence } from './evidence';
import { playTurns, type PuzzleGeometry, type Turn } from './geometry';
import { gridInverse } from './grid-actions';
import { readTrackedGrid } from './grid-tracked';
import { createGridTracker } from './grid-tracker';
import { orientGridResult } from './grid-grip';
import { locatePuzzle, type PuzzleLocation } from './locator-model';
import { estimateCubePose, type CubePoseEstimate } from './locator-pose';
import { backIntervals, restrictHidden, separatedFlicks } from './minx-hidden';
import { createMinxTracker } from './minx-tracker';
import { percentile, proposeIntervals, settledIntervals, steadyCamera, traceVideo, type TrackingMode } from './motion';
import { measureFrame, observationEdge, PIXEL_BUDGET, SEAM, type Observation } from './pixels';
import { puzzleGeometry } from './puzzles';
import { createPyramTracker } from './pyram-tracker';
import { supportsExtraFrames } from './review-sampling';
import { jointIntervals, sameState, searchTurns } from './search';
import { createSkewbTracker } from './skewb-tracker';
import { normalizeSq1Setup, sq1Yaw } from './sq1-grip';
import { flippedSquare } from './sq1-reorientation';
import { fixedSquare } from './square-fixed';
import { createSquareTracker } from './square-tracker';
import { coalesceSweeps, fillGaps, mixedOpening, witnesses } from './verification';
import { VIDEO_EVENTS, videoPuzzle, type MultiIssue, type MultiProgress, type MultiResult, type PixelFrame, type VideoEvent } from './types';

function stop(issue: MultiIssue): never {
  throw Object.assign(new Error(issue), { issue });
}

function readSetup(puzzle: PuzzleGeometry, scramble: string, replay: typeof playTurns) {
  if (!scramble) return;
  try {
    if (scramble.length > 12000) throw new RangeError('Scramble too long');
    const tokens = puzzle.parse(scramble);
    if (!tokens.length || tokens.length > 2048) throw new RangeError('Invalid setup length');
    return replay(puzzle, tokens);
  } catch {
    stop('invalid-scramble');
  }
}

function actionsFor(puzzle: PuzzleGeometry) {
  const actions = puzzle.turns.filter(turn => !turn.setupOnly || puzzle.id === 'fto');
  // A half-turn may have either sweep direction. On an NxN both sweeps
  // have the same endpoint but their intermediate projections differ.
  const half = new Set(actions.map(t => t.inverse));
  for (const t of puzzle.turns) if (t.setupOnly && t.token.endsWith("2'") && half.has(t.token)) actions.push(t);
  return actions;
}

function hasColors(frames: Observation[]) {
  const counts = new Uint32Array(SEAM);
  const n = Math.max(1, Math.floor(frames.length / 8));
  for (let i = 0; i < frames.length; i += n) {
    const ink = frames[i].ink;
    counts.fill(0);
    for (let j = 0; j < ink.length; j++) if (ink[j] >= 96 && (ink[j] & 15) < SEAM) counts[ink[j] & 15]++;
    let visible = 0;
    for (const count of counts) if (count >= Math.max(6, ink.length * .00055)) visible++;
    if (visible >= 2) return true;
  }
  return false;
}

function lowLight(frame: PixelFrame) {
  const { data } = frame;
  const step = 4 * (1 | Math.floor(data.length / 4096));
  let dark = 0, sampled = 0;
  for (let k = 0; k < data.length; k += step) {
    if ((data[k] + 2 * data[k + 1] + data[k + 2]) < 192) dark++;
    sampled++;
  }
  return dark > .58 * sampled;
}

interface Tracker {
  name: string;
  first?: boolean;
  retryCrop?: () => InputCrop | undefined;
  add: (frame: PixelFrame, hint?: PuzzleLocation, estimate?: CubePoseEstimate) => void;
  addDense?: (frame: PixelFrame & { extra?: true }) => void;
  finish: (scramble: string, progress: (fraction: number) => void) => MultiResult | undefined;
}

/** A second pass can replace the primary result only with a complete,
 * unambiguous reconstruction of the supplied setup. */
export function verifiedRetry(result?: MultiResult): result is MultiResult & {
  diagnostics: NonNullable<MultiResult['diagnostics']>;
} {
  return result?.status === 'matched' && !!result.diagnostics && !result.issue && !result.segment &&
    !result.referenceOnly && result.moves.length > 0 && result.moves.every(move => !move.uncertain);
}

/** A fast tip or diagonal turn can fall between 30 Hz samples. Keep the
 * standard track intact and retry with the same recognizer on the full
 * clock only if there was extra evidence and a setup to verify it against.
 * Each tracker owns its bounded masks (some use them as mutable scratch).
 * No video frames or previously recognized moves are retained for retry. */
function withDenseRetry(
  event: 'pyram' | 'skewb', name: string, duration: number, opening: Uint8Array | undefined,
  create: (duration: number, fps: 30 | 60) => Pick<Tracker, 'add' | 'finish' | 'retryCrop'>,
): Tracker {
  const primary = create(duration, 30);
  if (!supportsExtraFrames(event, duration)) return { name, ...primary };
  const dense = opening && create(duration, 60);
  let extra = false;
  return {
    name,
    retryCrop: primary.retryCrop,
    add(frame) {
      primary.add(frame);
      dense?.add(frame);
    },
    addDense(frame) {
      extra = true;
      dense?.add(frame);
    },
    finish(scramble, progress) {
      if (!dense || !extra) return primary.finish(scramble, progress);
      const regular = primary.finish(scramble, f => progress(f / 2));
      if (regular?.status === 'matched') {
        progress(1);
        return regular;
      }
      const retry = dense.finish(scramble, f => progress((1 + f) / 2));
      if (!verifiedRetry(retry)) return regular;
      retry.diagnostics.version = event + '-dense-1';
      return retry;
    },
  };
}

function trackerFor(event: VideoEvent, puzzle: PuzzleGeometry, duration: number, scramble: string, opening?: Uint8Array, observe?: ObserveCube): Tracker | undefined {
  switch (event) {
    case '222': return { name: 'corner-grid', ...createCornerTracker(duration, observe) };
    case '444': case '555': case '666': case '777': case '444bf': case '555bf':
      // A supplied scramble gives the grid tracker an exact starting state.
      // Prefer that verified path before the generic projection tracker. The
      // latter can emit a longer but unanchored draft when the camera moves.
      return { name: 'nxn-grid', first: !!scramble.trim(), ...createGridTracker(puzzle, event, duration, scramble, observe) };
    case 'pyram': return withDenseRetry(event, 'pyram', duration, opening, createPyramTracker);
    case 'skewb': return withDenseRetry(event, 'skewb-diagonal', duration, opening, createSkewbTracker);
    case 'fto': return { name: 'fto-grid', first: true, ...createFtoTracker(duration) };
    case 'minx': return { name: 'minx-caps', first: duration > 10, ...createMinxTracker(duration, !!opening) };
    case 'sq1': {
      const square = createSquareTracker(duration);
      return {
        name: 'square-slice', add: square.add, addDense: square.addDense,
        finish: (scramble, progress) => square.finish(opening, scramble, progress),
      };
    }
  }
}

/** An unanchored draft can have many visible frames but few supported moves.
 * Compare only supported moves against a replayable NxN segment. Never add
 * the lengths of disjoint segments or join them across an unseen gap. */
export function preferGridSegment(current: MultiResult, candidate: MultiResult): boolean {
  return current.status === 'partial' && candidate.status === 'partial'
    && current.puzzle === candidate.puzzle && /^[4567]/.test(current.puzzle)
    && !current.segment && !!candidate.segment && candidate.moves.every(m => !m.uncertain)
    && candidate.moves.length > current.moves.filter(m => !m.uncertain).length;
}

/** Accepts only time-stamped pixels. File I/O, source names, player metadata
 * and ground-truth annotations stay out of this interface. */
export function createAnalyzer(
  event: VideoEvent, text: string, onProgress: (progress: MultiProgress) => void, duration: number,
  kernel: Kernel, observe?: ObserveCube,
) {
  const replay = kernel.play.bind(kernel);
  const started = performance.now();
  if (!VIDEO_EVENTS.includes(event)) stop('engine');
  if (!(duration > 0 && duration <= 300.001)) stop('limit');
  const puzzle = puzzleGeometry(videoPuzzle(event));
  const scramble = text.trim();
  const opening = readSetup(puzzle, scramble, replay);
  const colors = createColorModel(puzzle.palette);
  const balance = createVideoColorModel(colors);
  const specialist = trackerFor(event, puzzle, duration, scramble, opening, observe);
  const frames: Observation[] = [];
  let edge: number | undefined;
  let pixels = 0;
  let finished = false;
  let lastPass: ReturnType<typeof traceVideo> | undefined;
  const progress = (phase: MultiProgress['phase'], fraction: number) => onProgress({ phase, fraction, frames: frames.length });

  function check(frame: PixelFrame, previous?: number) {
    const { time, width, height } = frame;
    if (finished) stop('engine');
    if (!(time >= 0 && Number.isFinite(time)) || !Number.isInteger(width) || !Number.isInteger(height) ||
        width < 2 || height < 2 || frame.data.length !== width * height * 4 ||
        (previous !== undefined && previous >= time)) stop('decode');
  }
  // A supplemental stream may include both main and intervening samples.
  // Never change the cadence of the generic solver or count a main frame twice.
  const denseTimes: number[] = [];
  const addDense = specialist?.addDense && supportsExtraFrames(event, duration)
    ? (frame: PixelFrame & { extra?: true }) => {
      check(frame, denseTimes.at(-1));
      if (denseTimes.length >= 730) stop('limit');
      denseTimes.push(frame.time);
      if (frame.extra) specialist.addDense!(frame);
    } : undefined;
  function add(frame: PixelFrame) {
    const { time, width } = frame;
    check(frame, frames.at(-1)?.time);
    if (frames.length >= 9002) stop('limit');
    const hint = frames.length % 6 === 0 ? locatePuzzle(frame) : undefined;
    // The black Square-1 face overlaps the seam distribution. Preserve its
    // original luminance when the bright side vanishes between cuts.
    const fixed = puzzle.id === 'sq1' && lowLight(frame);
    edge ??= observationEdge(width, frame.height, duration);
    const observation = measureFrame(frame, edge, fixed ? colors : balance(frame.data, time), hint);
    let pose: CubePoseEstimate | undefined;
    if (hint && (/^\d/.test(puzzle.id) || puzzle.id === 'skewb' || puzzle.id === 'fto')) {
      pose = puzzle.id === 'fto' ? estimateFtoPose(frame, hint) : estimateCubePose(frame, hint);
      if (pose && pose.confidence > .58) {
        const scale = observation.width / width;
        observation.estimate = { ...pose, x: pose.x * scale, y: pose.y * scale, scale: pose.scale * scale };
      }
    }
    if (frames.length && (frames[0].width !== observation.width || frames[0].height !== observation.height)) stop('decode');
    pixels += observation.ink.length;
    if (pixels > PIXEL_BUDGET) stop('limit');
    specialist?.add(frame, hint, pose);
    frames.push(observation);
    return pose;
  }

  function run(mode: TrackingMode | 'joint' | 'flip' | 'flow-joint' | 'square-fixed', start: number, share: number,
    confirmation?: MultiResult): MultiResult {
    let coverage = 0;
    let diagnostics: MultiResult['diagnostics'];
    const result = (values: Pick<MultiResult, 'status' | 'issue'> & Partial<MultiResult>): MultiResult => {
      return {
        event, puzzle: puzzle.id, scramble, frames: frames.length, elapsedMs: performance.now() - started,
        coverage, moves: [], diagnostics, ...values,
      };
    };
    if (frames.length < 4) return result({ status: 'failed', issue: 'insufficient' });
    if (!hasColors(frames)) return result({ status: 'failed', issue: 'no-puzzle' });
    progress('tracking', start);
    const fixed = mode === 'square-fixed' ? fixedSquare(puzzle, frames) : undefined;
    if (mode === 'square-fixed' && !fixed) return result({ status: 'failed', issue: 'ambiguous' });
    if (mode !== 'joint' && mode !== 'flip' && mode !== 'square-fixed') {
      lastPass = traceVideo(puzzle, frames, f => progress('tracking', start + share * .61 * f),
        mode === 'flow-joint' ? 'flow' : mode);
    }
    if (mode === 'edges' && specialist?.name === 'nxn-grid') {
      const result = readTrackedGrid(puzzle, event, frames, scramble, opening, lastPass);
      if (result) return result;
    }
    const { anchor, finishScore } = fixed ?? lastPass!;
    const flip = mode === 'flip' ? flippedSquare(puzzle, lastPass!.track, anchor) : undefined;
    if (mode === 'flip' && !flip) return result({ status: 'failed', issue: 'ambiguous' });
    const track = fixed?.track ?? flip?.track ?? lastPass!.track;
    const model = flip?.projected ?? puzzle;
    const caps = samplingCaps(puzzle);
    // On separated movements the interior samples can distinguish the
    // two directions of a half turn, even though their permutations agree.
    const actions = fixed ? model.turns.filter(t => !t.setupOnly || t.token.startsWith('(')) : actionsFor(model);
    const joint = mode === 'joint' || mode === 'flow-joint' ? jointIntervals(kernel, puzzle, caps, track, anchor, actions,
      f => progress('searching', start + share * (mode === 'joint' ? .61 * f : .61 + .15 * f))) : undefined;
    let pauses = mode === 'edges' && (specialist?.name === 'nxn-grid' || puzzle.id === 'minx')
      ? settledIntervals(track, anchor) : undefined;
    if (pauses && frames.length > 300 && steadyCamera(track) && puzzle.id === 'minx') {
      pauses = backIntervals(pauses, track);
    }
    let intervals = fixed?.intervals ?? flip?.intervals ?? joint?.intervals ?? pauses ?? fillGaps(puzzle, caps, track, anchor, proposeIntervals(track, anchor));
    const terminal = evidenceOf(model.solved, fixedReadout(puzzle, caps, track[anchor]));
    coverage = track.filter(row => row.fit > .32).length / track.length;
    diagnostics = {
      version: 'sticker-projection-2-' + (pauses ? 'pauses' : mode), width: frames[0].width, height: frames[0].height, anchor, finishScore,
      track: track.map(({ frame, view, motion, fit }, i) => ({
        time: frame.time, pose: [view.x, view.y, view.scale,
          view.yaw - (flip && i >= flip.intervals[0].to ? sq1Yaw(1) : 0), view.pitch, view.roll, view.perspective], fit, motion,
      })),
      intervals, candidates: 0,
    };
    if (coverage < .1 || terminal.coverage < .07) return result({ status: 'failed', issue: 'no-puzzle' });
    if (!intervals.length) return result({ status: 'failed', issue: 'no-motion' });
    if (intervals.length > 1200) return result({ status: 'failed', issue: 'limit' });

    const bytes = intervals.length * actions.length * puzzle.slots.length * (8 * puzzle.palette.length + 8);
    const cache = new Map<number, SpanEvidence>();
    const getSpan = (i: number) => {
      const cached = cache.get(i);
      if (cached) return cached;
      const choices = flip && i ? actions.filter(turn => !turn.rotation) : actions;
      const span = spanEvidence(model, caps, track, intervals[i], choices, false,
        intervals[i - 1]?.to ?? 0, intervals[i + 1]?.from ?? anchor);
      if (intervals[i].hidden) restrictHidden(span);
      if (opening && bytes < 36 * 1024 * 1024) cache.set(i, span);
      return span;
    };
    const show = observe && ((i: number, state: Uint8Array, reverse: boolean) => {
      const { frame, pose } = track[reverse ? intervals[i].from : intervals[i].to];
      observe(frame.time, frame.width, pose, state, reverse);
    });
    progress('searching', start + share * .61);
    let found = searchTurns(kernel, model, opening, intervals.length, getSpan, f => progress('searching', start + share * (.61 + .29 * f)), show);
    cache.clear();
    const reduced = coalesceSweeps(track, intervals, found.decisions, actions);
    let additional = 0;
    if (reduced.length < intervals.length) {
      additional = found.candidates;
      intervals = reduced;
      found = searchTurns(kernel, model, opening, intervals.length, getSpan, f => progress('searching', start + share * (.9 + .09 * f)), show);
      cache.clear();
    }
    progress('verifying', start + share);
    const { decisions, joined, grip } = found;
    const support = witnesses(model, caps, track, intervals, decisions);
    const matchFraction = support.reduce((sum, item) => sum + item.agreement, 0) / decisions.length;
    const confidentEnd = finishScore > .22 && terminal.agreement > .77 && terminal.coverage > .24;
    diagnostics.candidates = found.candidates + additional + (joint?.candidates ?? 0);
    diagnostics.alternatives = found.alternatives;
    diagnostics.matchFraction = matchFraction;
    diagnostics.intervals = intervals.map((span, i) => ({
      ...span, fit: support[i].agreement, margin: decisions[i].margin,
      gain: decisions[i].gain, historyGain: support[i].extra, token: decisions[i].turn?.token,
    }));
    const turns: Turn[] = [];
    const moves = decisions.flatMap(({ turn, margin, gain }, i) => {
      if (!turn) return [];
      turns.push(turn);
      const { from, to } = intervals[i];
      const { agreement, coverage: visible, extra } = support[i];
      const corroborated = margin >= .75 && gain > 1 && extra > 1 && matchFraction >= .83;
      const uncertain = !confidentEnd || agreement < .58 || visible < .14 || gain + Math.max(0, extra) <= 0 ||
        (!joined && ((margin < .06 && extra < .55) || (!corroborated && agreement < .70) || visible < .19));
      const inferredTiming = intervals[i].hidden;
      return [{ token: turn.token, start: frames[from].time, end: frames[to].time, uncertain,
        ...(inferredTiming && { inferredTiming }) }];
    });
    if (fixed && (moves.length !== intervals.length || !turns.some(t => t.token === '/') || matchFraction < .90
        || support.some(v => v.agreement < .80 || v.coverage < .32) || decisions.some(v => v.gain < .8 || v.margin < .2))) {
      return result({ status: 'failed', issue: 'ambiguous' });
    }
    if (!turns.some(turn => !turn.rotation)) return result({ status: 'failed', issue: 'no-motion' });
    if (flip && (!['x2', 'z2'].includes(decisions[0].turn?.token ?? '') || decisions[0].gain < 2)) {
      return result({ status: 'failed', issue: 'ambiguous' });
    }
    const inverse = turns.map(gridInverse).reverse();
    if (flip?.finalGrip) inverse.unshift(flip.finalGrip);
    const setup = opening ? scramble : flip ? normalizeSq1Setup(inverse) : inverse.join(' ');
    // Replay through the notation parser as an independent last gate. This
    // checks legality and exact state, not whether the video was read well.
    let legal = false;
    try {
      const before = replay(puzzle, puzzle.parse((setup + ' ' + (grip ?? '')).trim()));
      // A few glimpses of a single monochrome face can alternate between
      // two fits when a hand passes. A guessed solved-to-solved loop is
      // not enough to claim the complete reconstruction of a solve.
      if (!mixedOpening(puzzle, before)) return result({ status: 'failed', issue: 'ambiguous' });
      legal = sameState(replay(puzzle, moves.map(m => m.token), before), model.solved);
    } catch { /* A replay mismatch can only yield a draft. */ }
    // A black cap in shadow can lower the mean while every slice is
    // individually visible. Require two pose estimators, both time-lattice
    // paths, legal shape transitions and the same physical actions.
    const corroboratedSquare = confirmation && confirmation.moves.length === moves.length
      && joint?.tokens.length === moves.length && support.every(step => step.agreement > .68)
      && moves.every((m, i) => {
        const earlier = confirmation.moves[i];
        return earlier.token === m.token && joint.tokens[i] === m.token &&
          Math.max(Math.abs(earlier.start - m.start), Math.abs(earlier.end - m.end)) < .07;
      });
    let issue: MultiIssue | undefined;
    if (!confidentEnd) issue = 'no-finish';
    else if (!legal || (opening && !joined)) issue = 'inconsistent';
    else if (coverage < .55 || matchFraction < (joined ? .63 : corroboratedSquare ? .79 : .84) || found.loss > 2.5 ||
        (!joined && found.margin < .16) || moves.some(move => move.uncertain)) issue = 'ambiguous';
    return result({
      status: issue ? 'partial' : joined ? 'matched' : 'inferred', issue,
      initialGrip: grip, moves, scramble: setup,
    });
  }
  function finish(): MultiResult {
    if (finished) stop('engine');
    finished = true;
    const attempts: NonNullable<NonNullable<MultiResult['diagnostics']>['attempts']> = [];
    function complete(r: MultiResult) {
      return r.status === 'inferred' || r.status === 'matched';
    }
    function record(method: string, before: number, r?: MultiResult) {
      attempts.push({ method, status: r?.status ?? 'failed', issue: r?.issue,
        moves: r?.moves.length ?? 0, ms: performance.now() - before });
    }
    function finalize(chosen: MultiResult) {
      if (chosen.diagnostics) chosen.diagnostics.attempts = attempts;
      // Keep weak hypotheses in downloadable diagnostics, away from the
      // replay and copy controls. There may be hundreds of guessed actions
      // after a lost track, with no trustworthy reference state.
      if (chosen.status === 'partial' && !chosen.segment && chosen.diagnostics?.version.startsWith('sticker-projection-')
        && ((chosen.diagnostics.matchFraction ?? 0) < .55 || chosen.coverage < .32)) {
        chosen = { ...chosen, status: 'failed', moves: [], initialGrip: undefined, scramble };
      }
      const frameTimes = /^(corner|square|pyram|skewb)-dense-/.test(chosen.diagnostics?.version ?? '') && denseTimes.length
        ? denseTimes : frames.map(f => f.time);
      onProgress({ phase: 'verifying', fraction: 1, frames: frameTimes.length });
      return { ...orientGridResult(puzzle, chosen), frames: frameTimes.length, frameTimes, elapsedMs: performance.now() - started };
    }
    try {
      let at = performance.now();
      let early: MultiResult | undefined;
      const earlyCheck = specialist?.first && !(puzzle.id === 'minx' && separatedFlicks(frames));
      if (specialist && earlyCheck && frames.length >= 5) {
        early = specialist.finish(scramble, f => progress('tracking', .65 + f * .11));
        record(specialist.name, at, early);
        if (early?.status === 'failed' && early.issue === 'no-motion') return finalize(early);
        if (early && (complete(early) || early.segment || (early.status === 'partial' && duration > 12))) return finalize(early);
        at = performance.now();
      }
      const primary = puzzle.id === 'sq1' ? 'stable' : 'edges';
      let chosen = earlyCheck ? run(primary, .76, .06) : run(primary, .65, .17);
      record(primary, at, chosen);
      if (puzzle.id === 'sq1' && !complete(chosen)) {
        at = performance.now();
        const separated = run('square-fixed', .82, .02);
        if (separated.diagnostics) record('square-fixed', at, separated);
        if (complete(separated)) return finalize(separated);
      }
      if (puzzle.id === 'sq1' && !complete(chosen) && lastPass && lastPass.finishScore > .25) {
        at = performance.now();
        const other = run('flip', .84, .02);
        if (other.diagnostics) record('flip', at, other);
        if (complete(other)) return finalize(other);
      }
      const first = chosen.diagnostics;
      const medianMotion = percentile(first?.track.map(row => row.motion) ?? [], .50);
      const rate = (first?.intervals.length ?? 0) / duration;
      const dense = (rate > 2.5 && medianMotion > .052) || rate > 4.5;
      if (lastPass && first && frames.length <= 145 && dense && (first.matchFraction ?? 0) < .97
        && chosen.status !== 'failed' && first.finishScore > .19) {
        at = performance.now();
        const other = puzzle.id === 'sq1' ? run('joint', .86, .05) : run('joint', .82, .09);
        record('joint', at, other);
        if ((complete(other) || (!complete(chosen) && other.status === 'partial'))
          && (other.diagnostics?.matchFraction ?? 0) >= (first.matchFraction ?? 0) - (complete(chosen) ? 0 : .02)) {
          chosen = other;
        }
      }
      if (puzzle.id === 'sq1' && !opening && chosen.issue === 'ambiguous' &&
        chosen.diagnostics?.version.endsWith('-joint') && (chosen.diagnostics.matchFraction ?? 0) >= .79 &&
        chosen.moves.filter(m => m.token === '/').length >= 3 &&
        chosen.moves.every(m => !m.uncertain) && chosen.diagnostics.intervals.every(m => (m.fit ?? 0) > .68)) {
        at = performance.now();
        const other = run('flow-joint', .91, .04, chosen);
        record('flow-joint', at, other);
        if (complete(other)) return finalize(other);
      }
      // Tips and a whole tetrahedron rotation can look alike in the first
      // few frames. Use the dedicated path as a second visual opinion.
      const checkTips = puzzle.id === 'pyram' && chosen.status === 'inferred'
        && (chosen.diagnostics?.matchFraction ?? 0) < .92;
      if ((!complete(chosen) || checkTips) && frames.length >= 5 && (specialist || chosen.issue !== 'no-motion')) {
        const late = specialist && !earlyCheck;
        if (late) {
          at = performance.now();
          const other = specialist.finish(scramble, f => progress('tracking', .91 + f * .08));
          record(specialist.name, at, other);
          if (checkTips && !other) chosen = { ...chosen, status: 'partial', issue: 'ambiguous' };
          if (other && (complete(other) || (other.status === 'partial'
            && (puzzle.id !== 'sq1' || other.moves.some(move => move.token === '/'))))) {
            const longerEvidence = other.moves.length > chosen.moves.length &&
              other.coverage >= chosen.coverage * .45;
            if (complete(other) || chosen.status === 'failed' || longerEvidence || preferGridSegment(chosen, other)) {
              chosen = other;
            }
          }
        } else if (early?.status === 'partial') {
          chosen = early;
        }
        if ((!late || puzzle.id === 'sq1' || puzzle.id === 'minx' || specialist.name === 'nxn-grid') && early?.status !== 'partial'
          && !chosen.segment && !(puzzle.id === 'sq1' && chosen.moves.some(move => move.token === '/'))
          && frames.length <= 280 && chosen.status === 'partial') {
          // At speed, the moving grid can be more prominent than the
          // stationary one. Retry without the line constraints on short takes.
          at = performance.now();
          const other = run('flow', late ? .99 : .91, late ? .01 : .08);
          record('flow', at, other);
          if (complete(other) || (other.status === 'partial'
            && (other.diagnostics?.matchFraction ?? 0) > (chosen.diagnostics?.matchFraction ?? 0))) chosen = other;
        }
      }
      return finalize(chosen);
    } finally {
      lastPass = undefined;
      frames.length = 0;
    }
  }
  return { add, addDense, finish, puzzle, retryCrop: specialist?.retryCrop };
}

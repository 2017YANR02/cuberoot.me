import { gridOptions } from './grid-options';
import { evidenceOf } from './evidence';
import { applyTurn, playTurns, type PuzzleGeometry } from './geometry';
import { rigidOrientations } from './cube-geometry';
import type { GridFrame } from './grid-observation';
import { openingMotion, openingResult, openingWindow } from './grid-open';
import { openAnchor, openAnchorFrom, type OpenAnchor } from './grid-open-locate';
import { cameraSearch, layerSearch, refineLayerAliases, suppressStalledReversals, type OpenSearch } from './grid-open-search';
import { verifyOpening } from './grid-open-verify';
import type { OpeningModel } from './grid-open-votes';
import type { MultiResult, VideoTurn } from './types';

type Diagnostics = NonNullable<MultiResult['diagnostics']>;

const WINDOW = 126;
const OVERLAP = 32;
// Keep enough compact sticker history for a full competition take. The
// previous 16 MiB cap stopped 7x7 known-setup analysis at roughly 54 seconds
// even when the source film continued, forcing a tail-only result.
const READ_BUDGET = 64 * 1024 * 1024;

function confidence(model: OpeningModel, anchor: OpenAnchor, scored: OpenSearch) {
  const size = model.n * model.n;
  return scored.path.map(({ state, pose, index, action }, k) => {
    const roi = anchor.regions[index], read = scored.reads[k];
    const { agreement: fit, mass } = evidenceOf(state, read);
    const shift = Math.hypot(roi.x - pose.x, roi.y - pose.y) / (3 * pose.scale);
    let white = 0, colour = 0;
    for (let i = 0; i < state.length; i++) {
      const hit = Math.max(0, read.values[6 * i + state[i]] + .62 * read.counts[i]);
      if (state[i] === 0) white += hit;
      else colour += hit;
    }
    const weight = (fit - .36) * mass / size;
    // A white shirt behind the puzzle can match a solved centre even as
    // it moves away. Require the other colours and check the detector.
    const value = .6 * fit + .3 * weight + .16 * colour / size
      - .3 * Math.max(0, white / size - .45) - .15 * Math.max(0, shift - .25);
    return { fit, value, action, shift };
  });
}

type Quality = ReturnType<typeof confidence>;

/** Keep enough overlap to choose a sharp restart frame away from a turn.
 * All frames after it will be read again with the next window. */
function handoff(rows: Quality, target: number) {
  let best = -Infinity, selected = Math.min(rows.length - 1, target);
  for (let k = Math.max(5, target - 12); k < Math.min(rows.length - 5, target + 12); k++) {
    const weight = rows[k].value + .34 * rows[k + 1].value + .25 * rows[k - 1].value;
    const change = (rows[k].action ? .1 : 0) + (rows[k + 1].action ? .45 : 0) + (rows[k + 2].action ? .25 : 0);
    const score = weight - change - .04 * Math.abs(target - k);
    if (score > best) { selected = k; best = score; }
  }
  return selected;
}

/** A sudden sustained quality loss makes later apparent turns unsafe, even
 * if the search can find a new plausible local alignment after the gap. */
function lossOfLock(rows: Quality) {
  for (let i = 12; i + 10 <= rows.length; i++) {
    if (rows[i].fit >= .70 && rows[i].shift < .45) continue;
    let prior = 0, next = 0, confidence = 0;
    for (let k = i - 12; k < i; k++) prior += rows[k].fit / 12;
    for (let k = i; k < i + 10; k++) {
      next += rows[k].fit / 10;
      confidence += rows[k].value / 10;
    }
    if (confidence < .40) return i;
    if (prior > .76 && next < .68 && prior - next > .15) {
      // A fast regrip can lower the fit for a third of a second without
      // moving the camera off the puzzle. Check the next clear frames.
      const n = Math.min(12, rows.length - i - 10);
      let recovery = 0;
      for (let k = 0; k < n; k++) recovery += rows[i + 10 + k].fit / n;
      if (n < 6 || recovery < .74) return i;
    }
  }
  return rows.length;
}

function retryWindow(frames: GridFrame[], model: OpeningModel, anchor: OpenAnchor, progress: (p: number) => void, stableScale?: number) {
  // Re-register the known state at the beginning of every overlap. A pose
  // extrapolated from the previous window can drift after a hand regrip even
  // though the sticker state is still exact. Keep the window origin fixed so
  // no frames are silently skipped when the re-registration succeeds.
  const located = openAnchor(frames, model, anchor.state);
  // Keep the previous pose as the primary registration. Re-locating from a
  // moving overlap can land one completed turn later and pair the old state
  // with a new image. The optional locator remains a fallback for genuine
  // camera jumps.
  const directPose = stableScale && stableScale > 1
    ? { ...anchor.pose, scale: stableScale }
    : anchor.pose;
  const direct = gridOptions.retryDirect
    ? openAnchorFrom(frames, directPose, anchor.state)
    : undefined;
  const registered = direct ?? (located ? openAnchorFrom(frames, located.pose, anchor.state) : anchor);
  if (stableScale && stableScale > 1) registered.typical = stableScale * 2.7;
  const camera = cameraSearch(frames, model, registered, true, p => progress(.8 * p), { whiteWeight: .25 });
  const result = layerSearch(frames, model, camera.path, p => progress(.8 + .19 * p));
  const aliasChanges = refineLayerAliases(model, result);
  if (aliasChanges && gridOptions.debug) console.error('RETRY_ALIAS_REFINEMENT', JSON.stringify({ aliasChanges }));
  const stalledReversals = suppressStalledReversals(frames, model, result);
  if (stalledReversals && gridOptions.debug) console.error('RETRY_STALLED_REVERSALS', JSON.stringify({ stalledReversals }));
  if (gridOptions.debug) console.error('RETRY_REGISTER', JSON.stringify({
    direct: !!direct, located: !!located, anchorState: Array.from(anchor.state.slice(0, 12)),
    pose: [registered.pose.x, registered.pose.y, registered.pose.scale],
    pathStart: Array.from((result.path[0]?.state ?? new Uint8Array()).slice(0, 12)),
  }));
  return { model, anchor: registered, result, candidates: camera.candidates + result.candidates };
}

function meanFit(rows: Quality) {
  return rows.reduce((sum, r) => sum + r.fit, 0) / rows.length;
}

/** Adjacent complementary widths in one direction produce only a rigid
 * rotation. One intermediate sample can be an artefact of a changing
 * viewpoint. Re-read before counting either as a turn. */
function suspectChange(rows: Quality, n: number) {
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1].action, b = rows[i].action;
    if (!a || !b) continue;
    if (a.interior || b.interior) return i - 1;
    if (a.axis === b.axis && a.width + b.width === n && (a.high + 1 === b.low || b.high + 1 === a.low)
      && a.turn.spins[0].radians === b.turn.spins[0].radians) return i - 1;
  }
  return rows.length;
}

interface Sample {
  width: number;
  height: number;
  time: number;
  motion: number;
}

function sameState(a: Uint8Array | undefined, b: Uint8Array | undefined) {
  return !!a && !!b && a.length === b.length && a.every((value, i) => value === b[i]);
}

function bridgeTurns(puzzle: PuzzleGeometry, from: Uint8Array, to: Uint8Array) {
  const matches: string[] = [];
  for (const turn of puzzle.turns) {
    try {
      if (sameState(applyTurn(from, turn), to)) matches.push(turn.token);
    } catch {
      // A legal turn can still be state-blocked on polyhedral puzzles.
    }
  }
  return matches;
}

function acceptedSupportCut(accepted: number, priorLength: number, prior: boolean) {
  // `accepted` is measured in the current window's path. The accumulated
  // history length is a different coordinate system and must not be
  // subtracted here. Continuation windows duplicate only their first state.
  void priorLength;
  return Math.max(0, accepted - (prior ? 1 : 0));
}

/** Long known-setup forward pass. Retain just one overlapping image window.
 * Earlier checkpoints store compact sticker observations for verification,
 * never RGBA surfaces, decoded samples, or a second copy of the film. */
export function createGridOpening(puzzle: PuzzleGeometry, scramble: string, frameLimit = Infinity) {
  const frames: GridFrame[] = [], samples: Sample[] = [];
  const windowSize = WINDOW;
  const history: OpenSearch = { path: [], reads: [], candidates: 0 };
  const bytesPerFrame = puzzle.slots.length * 34 + 320;
  const limit = Math.min(Math.floor(READ_BUDGET / bytesPerFrame), Math.floor(frameLimit));
  let model: OpeningModel | undefined;
  let stableScale: number | undefined;
  let active = !!scramble.trim() && /^[4567]/.test(puzzle.id) && limit >= 12;
  let offset = 0, processed = 0, elapsed = 0, best: MultiResult | undefined;
  let stitched: { start: Uint8Array; end: Uint8Array; moves: VideoTurn[]; intervals: Diagnostics['intervals']; track: Diagnostics['track']; candidates: number } | undefined;

  function consume(last: boolean, progress: (p: number) => void) {
    const begin = performance.now();
    const prior = history.path.at(-1);
    const initial = (p: number) => progress(.7 * p);
    const attempt = prior && model ? retryWindow(frames, model,
      openAnchorFrom(frames, prior.pose, prior.state), initial, stableScale)
      : openingWindow(frames, puzzle, scramble, initial);
    if (!attempt) { active = false; return; }
    // The first row of an overlapping retry must be the exact compact state
    // retained at the handoff. A camera-only match is insufficient because a
    // duplicate or skipped turn would otherwise be stitched into the prefix.
    if (prior && !sameState(attempt.result.path[0]?.state, prior.state)) {
      active = false;
      return;
    }
    model = attempt.model;
    processed = samples.length;
    const { anchor } = attempt;
    if (!prior && anchor.pose.scale > 1) stableScale = anchor.pose.scale;
    let { result, candidates } = attempt;
    const priorLength = history.path.length;
    let rows = confidence(model, anchor, result);
    let stop = lossOfLock(rows);
    const suspect = suspectChange(rows, model.n);
    if (model.n <= 5 && (prior ? suspect < stop : stop < rows.length && meanFit(rows) < .81)) {
      const alternative = retryWindow(frames, model,
        prior ? { ...anchor, typical: (stableScale ?? anchor.pose.scale) * 2.7 * 1.04 } : anchor,
        p => progress(.7 + .3 * p));
      candidates += alternative.candidates;
      const retry = confidence(model, alternative.anchor, alternative.result);
      const limit = Math.min(lossOfLock(retry), suspectChange(retry, model.n));
      if (limit > Math.min(stop, suspect) && meanFit(retry) > meanFit(rows) + (prior ? -.018 : .04)) {
        rows = retry;
        result = alternative.result;
        stop = limit;
      } else if (prior) stop = Math.min(stop, suspect);
    }
    if (!prior && model.n >= 6) stop = rows.length;
    progress(1);
    history.candidates += candidates;
    for (let k = prior ? 1 : 0; k < stop; k++) {
      const { index, pose, action, state, score, gain } = result.path[k];
      const i = offset + index;
      samples[i].motion = openingMotion(frames, index, pose);
      // Keep a flat history. Keeping parent links here would retain all
      // discarded overlap frames and camera-search alternatives.
      history.path.push({ index: i, pose, action, state, score, gain });
      history.reads.push(result.reads[k]);
    }
    const verified = verifyOpening(samples, model, history);
    let safeCut = 0;
    if (verified) {
      if (gridOptions.debug && stitched) console.error('STITCH_BOUNDARY', JSON.stringify({
        same: sameState(stitched.end, result.path[0]?.state),
        stitched: Array.from(stitched.end.slice(0, 10)),
        current: Array.from((result.path[0]?.state ?? new Uint8Array()).slice(0, 10)),
      }));
      // Compute the same conservative handoff used below before building the
      // stitched result. A local verifier can see farther into the overlap
      // than the state we are allowed to carry into the next window. Only
      // keep moves ending at this independently verified handoff.
      const accepted = verified.support.length;
      const supportCut = acceptedSupportCut(accepted, priorLength, !!prior);
      const target = Math.min(windowSize - OVERLAP - anchor.index, stop - 1, supportCut - 2);
      const cut = last ? stop - 1 : Math.min(
        target >= 5 ? handoff(rows, target) : target, stop - 1, supportCut - 2);
      safeCut = verified && supportCut >= 3
        ? Math.min(Math.max(1, cut), supportCut - 2)
        : 0;
      // Build a second, forward-only result from the current overlap window.
      // Each continuation starts at the exact state retained from the prior
      // window, so appending it is safe when the state boundary matches.
      const localVerified = verifyOpening(frames, model, result);
      const local = localVerified && openingResult(frames, puzzle, scramble, result, localVerified, candidates,
        begin - elapsed, () => 0);
      if (gridOptions.debug) console.error('STITCH_LOCAL', JSON.stringify({
        local: !!local, localMoves: local?.moves.length ?? 0, stitched: stitched?.moves.length ?? 0,
        path: result.path.length, pathActions: result.path.filter(row => !!row.action).length,
        pathTokens: result.path.filter(row => !!row.action).map(row => row.action!.turn.token), support: verified.support.length,
      }));
      if (gridOptions.debug && !local) {
        const raw = localVerified?.intervals.map(row => ({
          token: row.token, start: frames[result.path[row.from].index].time,
          end: frames[result.path[row.to].index].time, uncertain: false,
        })) ?? [];
        const replay = playTurns(puzzle, puzzle.parse(raw.map(move => move.token).join(' ')), result.path[0].state);
        let expected = localVerified?.state ?? result.path[0].state;
        for (const change of localVerified?.rotations ?? []) expected = applyTurn(expected, change.grip);
        console.error('STITCH_CHECK', JSON.stringify({
          raw: raw.length, replay: replay.every((value, i) => value === expected[i]),
          start: Array.from(result.path[0].state.slice(0, 8)), end: Array.from((localVerified?.state ?? result.path[0].state).slice(0, 8)),
          expected: Array.from(expected.slice(0, 8)),
        }));
      }
      if (local) {
        const boundary = Math.min(safeCut, result.path.length - 1);
        const boundaryTime = frames[result.path[boundary]?.index]?.time ?? Infinity;
        const prefixMoves = local.moves.filter(move => move.end <= boundaryTime + .001);
        const prefixIntervals = local.diagnostics?.intervals?.filter(row =>
          (frames[row.to]?.time ?? Infinity) <= boundaryTime + .001) ?? [];
        const prefixTrack = (local.diagnostics?.track ?? []).filter(row => row.time <= boundaryTime + .001);
        const boundaryState = result.path[boundary]?.state ?? localVerified!.state;
        const start = result.path[0].state;
        if (!stitched) {
          stitched = {
            start: start.slice(), end: boundaryState.slice(), moves: prefixMoves,
            intervals: prefixIntervals.map(row => ({ ...row })),
            track: prefixTrack.slice(), candidates,
          };
        } else if (sameState(stitched.end, start)) {
          const byTime = new Map(samples.map((sample, index) => [sample.time, index]));
          const mapped = prefixIntervals.map(row => ({
            ...row, from: byTime.get(frames[row.from].time) ?? row.from,
            to: byTime.get(frames[row.to].time) ?? row.to,
            peak: byTime.get(frames[row.peak].time) ?? row.peak,
          })) ?? [];
          stitched.moves.push(...prefixMoves);
          stitched.intervals.push(...mapped);
          stitched.track.push(...prefixTrack.filter(row =>
            !stitched!.track.some(previous => previous.time === row.time)));
          stitched.end = boundaryState.slice();
          stitched.candidates += candidates;
        } else {
          const bridge = bridgeTurns(puzzle, stitched.end, start);
          if (gridOptions.debug) console.error('STITCH_MISMATCH', JSON.stringify({
            priorMoves: stitched.moves.length, localMoves: local.moves.length,
            start: Array.from(start.slice(0, 12)), end: Array.from(stitched.end.slice(0, 12)), bridge,
          }));
          // A single action can finish exactly at an overlap boundary. Carry
          // it across the window only when the full sticker state proves the
          // transition and there is one unambiguous canonical token. This is
          // a state-level bridge, never a video-specific correction.
          const canonical = [...new Set(bridge.map(token => token.replace(/2'$/, '2')))].filter(token => token);
          if (canonical.length === 1 && bridge.length <= 2) {
            const token = bridge[0];
            const startTime = stitched.moves.at(-1)?.end ?? 0;
            const endTime = frames[result.path[0].index]?.time ?? startTime;
            if (endTime >= startTime && endTime - startTime <= .35) {
              stitched.moves.push({ token, start: startTime, end: endTime, uncertain: true });
              stitched.intervals.push({ from: Math.max(0, samples.findIndex(s => s.time === startTime)),
                to: Math.max(0, samples.findIndex(s => s.time === endTime)), peak: 0,
                token, fit: 0, margin: 0, gain: 0, historyGain: 0 });
              stitched.end = start.slice();
              if (gridOptions.debug) console.error('STITCH_BRIDGE', JSON.stringify({ token, startTime, endTime }));
            }
          }
        }
      } else if (stitched) {
        // If the strict boundary verifier cannot score the first frame of a
        // continuation, keep only the physically chained path rows. Every
        // emitted row still carries the exact state produced by its action,
        // and the final solved-state check below decides whether this fallback
        // is acceptable.
        try {
          let startRow = result.path.findIndex(row => sameState(stitched!.end, row.state));
          // Never advance from an unrelated hypothesis. The old fallback
          // silently used row 0 when the boundary state was absent, which
          // appended plausible-looking but physically disconnected turns and
          // poisoned every later window.
          if (startRow < 0) {
            const boundaryState = result.path[0]?.state;
            const bridge = boundaryState ? bridgeTurns(puzzle, stitched.end, boundaryState) : [];
            const canonical = [...new Set(bridge.map(token => token.replace(/2'$/, '2')))].filter(token => token);
            if (gridOptions.debug) console.error('STITCH_RAW_BOUNDARY', JSON.stringify({
              bridge, canonical, from: Array.from(stitched.end.slice(0, 12)), to: Array.from((boundaryState ?? new Uint8Array()).slice(0, 12)),
            }));
            const startTime = stitched.moves.at(-1)?.end ?? 0;
            const endTime = frames[result.path[0]?.index ?? 0]?.time ?? startTime;
            if (boundaryState && canonical.length === 1 && bridge.length <= 2 && endTime >= startTime && endTime - startTime <= .35) {
              const token = bridge[0];
              stitched.moves.push({ token, start: startTime, end: endTime, uncertain: true });
              stitched.intervals.push({ from: Math.max(0, samples.findIndex(s => s.time === startTime)),
                to: Math.max(0, samples.findIndex(s => s.time === endTime)), peak: 0,
                token, fit: 0, margin: 0, gain: 0, historyGain: 0 });
              stitched.end = boundaryState.slice();
              startRow = 0;
              if (gridOptions.debug) console.error('STITCH_RAW_BRIDGE', JSON.stringify({ token, startTime, endTime }));
            } else {
              if (gridOptions.debug) console.error('STITCH_RAW_SKIP', JSON.stringify({ reason: 'boundary-state-missing', path: result.path.length }));
              throw new Error('boundary-state-missing');
            }
          }
          let state = startRow >= 0 ? result.path[startRow].state : result.path[0].state;
          let lastRow = startRow;
          let added = 0, skipped = 0, invalid = 0, noAction = 0;
          const lastTime = () => stitched!.moves.at(-1)?.end ?? -Infinity;
          // The verifier may stop its *trusted prefix* early during a fast
          // 7x7 flick. The search path still contains later physical
          // transitions, so inspect the complete path for chained rows while
          // leaving `stop` as the conservative history handoff point.
          const stitchStop = Math.min(result.path.length, safeCut + 1);
          for (const row of result.path.slice(Math.max(0, startRow) + 1, stitchStop)) {
            if (!row.action || !row.parent) {
              if (!sameState(state, row.state)) break;
              lastRow = row.index;
              noAction++;
              continue;
            }
            const start = frames[row.parent.index].time, end = frames[row.index].time;
            if (!(start > lastTime() && end >= start)) { skipped++; break; }
            const next = applyTurn(state, row.action.turn);
            if (!sameState(next, row.state)) { invalid++; break; }
            if (gridOptions.debug) console.error('STITCH_RAW_STEP', JSON.stringify({
              token: row.action.turn.token, start, end,
              before: Array.from(state.slice(0, 12)), after: Array.from(row.state.slice(0, 12)),
            }));
            stitched.moves.push({ token: row.action.turn.token, start, end, uncertain: true });
            stitched.intervals.push({ from: offset + row.parent.index, to: offset + row.index,
              peak: offset + row.index, token: row.action.turn.token, fit: 0, margin: 0, gain: row.gain, historyGain: 0 });
            stitched.end = state = row.state;
            lastRow = row.index;
            added++;
          }
          // Keep the archived checkpoint at the same frame as the last
          // transported row. Previously safeCut advanced past rows that were
          // not emitted, so the next overlap started from a different state.
          if (lastRow < safeCut) safeCut = Math.max(1, lastRow);
          stitched.end = state.slice();
          if (gridOptions.debug) console.error('STITCH_RAW', JSON.stringify({ added, skipped, invalid, noAction, startRow, path: result.path.length, stop, stitchStop, lastTime: lastTime(), firstTime: frames[result.path[0].index]?.time, rowTimes: result.path.slice(0, stitchStop).map(row => frames[row.index]?.time) }));
        } catch (error) {
          if (gridOptions.debug) console.error('STITCH_RAW_ERROR', String(error));
        }
      }
      const candidate = openingResult(samples, puzzle, scramble, history, verified, history.candidates,
        begin - elapsed, i => samples[i].motion);
      if (candidate && (!best || candidate.moves.length > best.moves.length)) best = candidate;
    }
    elapsed += performance.now() - begin;
    const accepted = verified?.support.length ?? 0;
    const supportCut = verified
      ? acceptedSupportCut(accepted, priorLength, !!prior)
      : 0;
    // Re-anchor from the last independently verified state when a long-film
    // window loses lock. Never carry an unverified row across the boundary.
    // The retained overlap is deliberately wider than OVERLAP when support
    // ends early, giving camera search enough unchanged frames to recover.
    const target = Math.min(windowSize - OVERLAP - anchor.index, stop - 1, supportCut - 2);
    const cut = last ? stop - 1 : Math.min(
      target >= 5 ? handoff(rows, target) : target, stop - 1, supportCut - 2);
    // A long solve can contain a brief occlusion or hand regrip inside the
    // first 126-frame window. Keep the last independently verified state and
    // restart from its overlap instead of abandoning the whole opening pass.
    // The previous guard treated that local loss as a terminal failure, which
    // left only a short prefix and forced the tail-only fallback.
    safeCut = Math.min(safeCut, verified && supportCut >= 3
      ? Math.min(Math.max(1, cut), supportCut - 2)
      : 0);
    if (gridOptions.debug) console.error('OPEN_CONSUME', JSON.stringify({
      last, frames: frames.length, samples: samples.length, priorLength, stop,
      accepted, supportCut, target, cut, safeCut, verified: !!verified,
      bestMoves: best?.moves.length ?? 0,
    }));
    if (last || !verified || safeCut <= 0) {
      active = false;
      return;
    }
    const length = priorLength + safeCut + (prior ? 0 : 1);
    history.path.length = history.reads.length = length;
    const remove = result.path[safeCut].index;
    frames.splice(0, remove);
    offset += remove;
  }

  function add(frame: GridFrame, progress: (p: number) => void = () => {}) {
    if (!active) return;
    const prev = samples.at(-1);
    if (!Number.isFinite(frame.time) || (prev && (frame.time <= prev.time || frame.time - prev.time > .18 ||
      frame.width !== prev.width || frame.height !== prev.height))) {
      active = false;
      return;
    }
    samples.push({ width: frame.width, height: frame.height, time: frame.time, motion: 0 });
    frames.push(frame);
    if (frames.length === windowSize || samples.length >= limit) consume(samples.length >= limit, progress);
    if (!active) frames.length = 0;
  }

  function finish(progress: (p: number) => void = () => {}) {
    if (active && frames.length >= 12 && samples.length > processed) consume(true, progress);
    active = false;
    if (stitched && stitched.moves.length > (best?.moves.length ?? 0)) {
      try {
        const given = scramble ? playTurns(puzzle, puzzle.parse(scramble)) : undefined;
        const grip = given && rigidOrientations(puzzle).find(r => sameState(applyTurn(given, r), stitched!.start));
        const solved = sameState(playTurns(puzzle, puzzle.parse(stitched.moves.map(move => move.token).join(' ')), stitched.start), puzzle.solved);
        best = {
          event: puzzle.id, puzzle: puzzle.id, status: solved && (!given || !!grip) ? 'matched' : 'partial',
          issue: solved && (!given || !!grip) ? undefined : 'ambiguous', scramble,
          moves: stitched.moves, segment: solved && (!given || !!grip) ? undefined : {
            kind: 'prefix', start: stitched.moves[0]?.start ?? 0, end: stitched.moves.at(-1)?.end ?? 0, setup: scramble,
          }, frames: samples.length, coverage: 1, elapsedMs: elapsed,
          diagnostics: {
            version: 'grid-opening-stitched-1', width: samples[0]?.width ?? 0, height: samples[0]?.height ?? 0,
            intervals: stitched.intervals, track: stitched.track, anchor: 0, finishScore: solved ? 1 : 0,
            matchFraction: stitched.moves.length / Math.max(1, samples.length), candidates: stitched.candidates,
          },
        };
      } catch (error) {
        if (gridOptions.debug) console.error('STITCH_FINISH_ERROR', String(error));
      }
    }
    frames.length = samples.length = history.reads.length = history.path.length = 0;
    progress(1);
    return best;
  }
  return { add, finish, get active() { return active; } };
}


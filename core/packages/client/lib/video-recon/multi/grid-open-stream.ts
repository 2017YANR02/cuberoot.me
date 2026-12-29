import { evidenceOf } from './evidence';
import type { PuzzleGeometry } from './geometry';
import type { GridFrame } from './grid-observation';
import { openingMotion, openingResult, openingWindow } from './grid-open';
import { openAnchorFrom, type OpenAnchor } from './grid-open-locate';
import { cameraSearch, layerSearch, type OpenSearch } from './grid-open-search';
import { verifyOpening } from './grid-open-verify';
import type { OpeningModel } from './grid-open-votes';
import type { MultiResult } from './types';

const WINDOW = 126;
const OVERLAP = 32;
const READ_BUDGET = 16 * 1024 * 1024;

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

function retryWindow(frames: GridFrame[], model: OpeningModel, anchor: OpenAnchor, progress: (p: number) => void) {
  const camera = cameraSearch(frames, model, anchor, true, p => progress(.8 * p), { whiteWeight: .25 });
  const result = layerSearch(frames, model, camera.path, p => progress(.8 + .19 * p));
  return { model, anchor, result, candidates: camera.candidates + result.candidates };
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

function acceptedSupportCut(accepted: number, priorLength: number, prior: boolean) {
  // For the first window history contains result.path[0].., while every
  // continuation omits the duplicate overlap frame at result.path[0].
  return Math.max(0, accepted - priorLength - (prior ? 0 : 1));
}

/** Long known-setup forward pass. Retain just one overlapping image window.
 * Earlier checkpoints store compact sticker observations for verification,
 * never RGBA surfaces, decoded samples, or a second copy of the film. */
export function createGridOpening(puzzle: PuzzleGeometry, scramble: string, frameLimit = Infinity) {
  const frames: GridFrame[] = [], samples: Sample[] = [];
  const history: OpenSearch = { path: [], reads: [], candidates: 0 };
  const bytesPerFrame = puzzle.slots.length * 34 + 320;
  const limit = Math.min(Math.floor(READ_BUDGET / bytesPerFrame), Math.floor(frameLimit));
  let model: OpeningModel | undefined;
  let active = !!scramble.trim() && /^[4567]/.test(puzzle.id) && limit >= 12;
  let offset = 0, processed = 0, elapsed = 0, best: MultiResult | undefined;

  function consume(last: boolean, progress: (p: number) => void) {
    const begin = performance.now();
    const prior = history.path.at(-1);
    const initial = (p: number) => progress(.7 * p);
    const attempt = prior && model ? retryWindow(frames, model,
      openAnchorFrom(frames, prior.pose, prior.state), initial)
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
    let { result, candidates } = attempt;
    let rows = confidence(model, anchor, result);
    let stop = lossOfLock(rows);
    const suspect = suspectChange(rows, model.n);
    if (model.n <= 5 && (prior ? suspect < stop : stop < rows.length && meanFit(rows) < .81)) {
      const alternative = retryWindow(frames, model,
        prior ? { ...anchor, typical: anchor.typical * 1.04 } : anchor,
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
    const priorLength = history.path.length;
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
    if (verified) {
      const candidate = openingResult(samples, puzzle, scramble, history, verified, history.candidates,
        begin - elapsed, i => samples[i].motion);
      if (candidate) best = candidate;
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
    const target = Math.min(WINDOW - OVERLAP - anchor.index, stop - 1, supportCut - 2);
    const cut = last ? stop - 1 : Math.min(
      target >= 5 ? handoff(rows, target) : target, stop - 1, supportCut - 2);
    const weak = !verified || cut <= 0 || accepted < priorLength + cut - 12;
    if (last || weak) {
      active = false;
      return;
    }
    const length = priorLength + cut + (prior ? 0 : 1);
    history.path.length = history.reads.length = length;
    const remove = result.path[cut].index;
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
    if (frames.length === WINDOW || samples.length >= limit) consume(samples.length >= limit, progress);
    if (!active) frames.length = 0;
  }

  function finish(progress: (p: number) => void = () => {}) {
    if (active && frames.length >= 12 && samples.length > processed) consume(true, progress);
    active = false;
    frames.length = samples.length = history.reads.length = history.path.length = 0;
    progress(1);
    return best;
  }
  return { add, finish, get active() { return active; } };
}


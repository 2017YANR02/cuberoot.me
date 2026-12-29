import type { PixelFrame, MultiResult } from './types';
import { gripTo, writeTurns } from './minx-notation';
import { playTurns } from './geometry';
import { viewpoint, type Viewpoint } from './camera-fit';
import { imageChange, type Observation } from './pixels';
import { area, minxFrame } from './minx-observation';
import { puzzle, diameter } from './minx-camera';
import { agreement, pairMargins, readCaps } from './minx-evidence';
import { path, type Node } from './minx-track';
import { openingBuffer, reviewPrefix } from './minx-prefix';
import { lastLayer } from './minx-phase';
import { extendLastLayer } from './minx-layer';
import {
  terminal,
  rough,
  readSequence,
  summarize,
  sequence,
  type Anchor,
  type PathResult,
} from './minx-sequence';

interface TimedMove {
  turn: string;
  time: number;
}
function steps(rows: Node[], frames: Observation[], reverse: boolean) {
  const oriented = reverse ? [...rows].reverse() : rows;
  const out: TimedMove[] = [];
  for (const { action, k } of oriented) {
    const token = reverse ? action.inverse : action.token;
    if (!token) continue;
    const angle = token.includes('2') ? 2 : 1;
    const next = k + (reverse ? 1 : -1);
    const time = (frames[k].time + frames[next].time) * 0.5;
    for (let j = 0; j < angle; j++) out.push({ turn: token.replace('2', ''), time });
  }
  return out;
}
function aligned(a: TimedMove[], b: TimedMove[]) {
  return (
    a.length === b.length &&
    a.every(({ turn, time }, i) => turn === b[i].turn && Math.abs(time - b[i].time) < 0.135)
  );
}
function verifyPairs(t: PathResult, frames: Observation[]) {
  const alternate = t.chain.map((n) => readCaps(n.pose, frames[n.k], !t.flanks));
  const first = pairMargins(t.chain, t.read);
  const second = pairMargins(t.chain, alternate);
  return first.every((p, i) => p + second[i] > 0.2);
}
/** Re-read the complementary sample points in forward order without a terminal constraint.
 * A single reverse trajectory must also pass a fresh camera search. If
 * two camera scales already agree, verify their order at fixed poses.
 * The outer plastic around a sticker cap adds about 2% to its radius. */
function forward(t: PathResult, frames: Observation[], scale: number, fresh: boolean, cost: number) {
  const initial = t.chain.at(-1)!;
  const last = t.chain[0];
  const trial = fresh
    ? path(
        rough(frames, initial, last.k, (1.02 * scale * last.pose.scale) / initial.pose.scale, initial.state)[0],
      )
    : [...t.chain].reverse();
  const read = trial.map((n) => readCaps(n.pose, frames[n.k], !t.flanks));
  const result = sequence(trial, read, { beam: 384, cost, look: 0.6 });
  const atEnd = result.nodes.at(-1)!.state;
  const solved = atEnd.every((c, i) => c === puzzle.solved[i]);
  const turnList = steps(result.nodes, frames, false);
  const valid = solved && aligned(steps(t.chain, frames, true), turnList);
  return { valid, probes: result.probes };
}

const budget = 36 * 1024 * 1024;
function same(a: Uint8Array, b: Uint8Array) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
function ready(anchor: Anchor) {
  const { stats: k, score, pose } = anchor;
  return (
    score >= 19 && k.fraction >= 0.91 && k.visible >= 19 && k.coverage >= 0.56 && pose.scale * diameter >= 44
  );
}
/** Require two independently fitted solved views. If the solver drops
 * the puzzle, look just before the rapid tumble for a clearer anchor. */
function release(frames: Observation[], peak: number) {
  let target = peak;
  while (target > 0 && frames[peak].time - frames[target].time < 0.19) target--;
  const picks: Anchor[] = [];
  for (const offset of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
    const k = target + offset;
    if (k < 14 || k >= peak) continue;
    const a = terminal(frames[k], k);
    if (ready(a)) picks.push(a);
    if (picks.length >= 3) break;
  }
  if (picks.length < 2) return;
  const quality = (a: Anchor) => a.stats.score + 0.7 * a.score + 3 * a.stats.coverage;
  picks.sort((a, b) => quality(b) - quality(a));
  const best = picks[0];
  const stable = (p: Anchor) =>
    Math.abs(p.k - best.k) <= 2 &&
    Math.abs(Math.log(p.pose.scale / best.pose.scale)) < 0.14 &&
    Math.hypot(p.pose.x - best.pose.x, p.pose.y - best.pose.y) < 0.47 * best.pose.scale * diameter;
  if (!picks.slice(1).some(stable)) return;
  // The puzzle must still look solved after it rolls away.
  for (const k of [peak + 3, peak + 6, peak + 9]) {
    if (k >= frames.length) break;
    const p = terminal(frames[k], k);
    if (ready(p) && Math.abs(Math.log(p.pose.scale / best.pose.scale)) < 0.2) return best;
  }
}
function anchors(frames: Observation[], changes: number[], cut: boolean) {
  const end = frames.length - 1;
  const final = terminal(frames[end], end);
  const picks = [final];
  let peak = end;
  for (let k = end - 1; k > 4 && frames[k].time >= frames[end].time - 1.05; k--) {
    if (changes[k] > changes[peak]) peak = k;
  }
  const drop = changes[peak] > 0.52 && frames[end].time - frames[peak].time > 0.15;
  if (!ready(final)) return cut && drop ? release(frames, peak) : undefined;
  if (drop) {
    let target = peak;
    while (target > 0 && frames[peak].time - frames[target].time < 0.19) target--;
    for (const k of [target, target - 2, target + 2]) {
      if (k < 4 || k >= end) continue;
      const attempt = terminal(frames[k], k);
      if (ready(attempt) && Math.abs(Math.log(attempt.pose.scale / final.pose.scale)) < 0.18)
        picks.push(attempt);
    }
    if (picks.length > 1) picks.shift();
  }
  if (picks.length < 2) {
    const k = Math.max(1, picks[0].k - 2);
    const extra = terminal(frames[k], k);
    if (!ready(extra) || Math.abs(Math.log(extra.pose.scale / picks[0].pose.scale)) > 0.15) return;
    picks.push(extra);
  }
  const quality = (a: Anchor) => a.stats.score + 0.7 * a.score + 3 * a.stats.coverage;
  if (picks[0] !== final) picks.sort((a, b) => quality(b) - quality(a));
  return picks;
}

function pause(changes: number[], frames: Observation[], end: number, cut: boolean) {
  if (!cut && frames[end].time - frames[0].time < 3.8) return 0;
  let last = 0,
    active = 0;
  for (let k = end; k >= 1; k--) {
    if (changes[k] > 0.33) active++;
    if (changes[k] < 0.221 && active > 10) {
      if (!last) last = k;
    } else if (last) {
      if (frames[last].time - frames[k].time >= 0.2 && frames[end].time - frames[last].time > 0.48) {
        return Math.floor((k + last + 1) / 2);
      }
      last = 0;
    }
  }
  return 0;
}
interface Run {
  track: PathResult;
  summary: ReturnType<typeof summarize>;
  anchor: Anchor;
  support?: ReturnType<typeof forward>;
  pairs?: boolean;
}
function corroborated(a: Run, b: Run, frames: Observation[]) {
  return aligned(steps(a.track.chain, frames, true), steps(b.track.chain, frames, true));
}
function reliable(r: Run) {
  const { summary: s, track: t } = r;
  if (
    !t.evidence.moves.length ||
    s.identity === 0 ||
    s.coverage < 0.84 ||
    s.fit < 0.83 ||
    s.cross < 1 ||
    s.strength < 0.68
  )
    return false;
  const moves = t.evidence.moves;
  if (
    moves.some(
      (m, i) =>
        m.fit < 0.64 ||
        m.coverage < 0.3 ||
        m.historyGain < 2.7 ||
        (i > 0 && m.turn.inverse === moves[i - 1].turn.token && moves[i - 1].step - m.step < 14),
    )
  )
    return false;
  const start = t.read.length - 1;
  if (moves.at(-1)!.i >= start || moves[0].i < 2) return false;
  let distinct = 0;
  for (let i = start; i >= Math.max(0, start - 4); i--) {
    const raw = agreement(puzzle.solved, t.read[i]);
    const matched = t.evidence.metrics[i];
    if (matched.fraction > 0.82 && matched.score - raw.score > 1) distinct++;
  }
  return distinct >= 2;
}

/** On a still camera, two quiet samples on each side isolate a burst.
 * A turn completely behind a thumb may leave a clear motion signature
 * even if an alternate colour path happens to end on solved faces. */
function motionBursts(changes: number[], start: number, end: number) {
  const levels = changes.slice(start + 1, end + 1).sort((a, b) => a - b);
  const baseline = levels[Math.floor(levels.length / 4)];
  if (baseline > 0.095) return [];
  const threshold = Math.max(0.093, baseline * 1.65);
  const bursts = [];
  for (let k = start + 1; k < end; k++) {
    if (changes[k] <= threshold) continue;
    const from = k - 1;
    let peak = k;
    while (k < end && changes[k + 1] > threshold) {
      k++;
      if (changes[k] > changes[peak]) peak = k;
    }
    if (
      k - from >= 3 &&
      changes[peak] >= 0.16 &&
      from > start + 1 &&
      changes[from - 1] <= threshold &&
      k + 2 <= end &&
      changes[k + 2] <= threshold
    )
      bursts.push({ from, to: k, peak });
  }
  return bursts;
}

function search(
  frames: Observation[],
  changes: number[],
  anchors: Anchor[],
  start: number,
  progress: (value: number) => void,
) {
  const runs: Run[] = [];
  const active = changes.slice(start + 1, anchors[0].k + 1).sort((a, b) => a - b);
  const cost = active[Math.floor(active.length * 0.75)] < 0.29 ? 3.5 : 1.25;
  const attempts = [
    [0, 1],
    [0, 0.93],
    [1, 0.9],
    [1, 1],
    [1, 0.93],
    [0, 0.965],
  ];
  for (const [i, [idx, scale]] of attempts.entries()) {
    const first = anchors[idx];
    const paths = rough(frames, first, start, scale);
    const track = readSequence(frames, path(paths[0]), { beam: 384, cost, look: 0.6 });
    const run: Run = { track, summary: summarize(track), anchor: first };
    runs.push(run);
    progress(0.2 + (0.75 * (i + 1)) / attempts.length);
    if (!reliable(run)) continue;
    if (motionBursts(changes, start, first.k).length > track.evidence.moves.length) continue;
    run.pairs = verifyPairs(track, frames);
    if (!run.pairs) continue;
    const peer = runs.find((p) => p !== run && p.pairs && corroborated(p, run, frames));
    run.support = forward(track, frames, scale, !peer, 1.25);
    if (run.support.valid) return { better: run, runs };
  }
  return { runs, better: undefined };
}

function searchRelease(frames: Observation[], anchor: Anchor, progress: (fraction: number) => void) {
  const runs: Run[] = [];
  // Estimate diameter while the puzzle is in hand independently of the
  // final view. A second camera scale and both unconstrained forward passes
  // must reproduce the same state, exact turns and transition times.
  const scales = [0.9, 0.94, 1];
  for (const [i, scale] of scales.entries()) {
    const tracks = lastLayer(frames, anchor, scale);
    progress(0.2 + (0.7 * (i + 1)) / scales.length);
    if (!tracks) continue;
    const valid: Run[] = [];
    for (const track of tracks) {
      if (!verifyPairs(track, frames)) continue;
      const support = forward(track, frames, scale, false, 1.9);
      if (!support.valid) continue;
      const run: Run = { track, anchor, summary: summarize(track), support, pairs: true };
      const peer = runs.find(
        (p) => same(p.track.chain.at(-1)!.state, track.chain.at(-1)!.state) && corroborated(p, run, frames),
      );
      if (peer) return { runs: [...runs, ...valid, run], better: run };
      valid.push(run);
    }
    runs.push(...valid);
  }
  return { runs, better: undefined };
}

function minxReview(
  frames: Observation[],
  times: number[],
  text: string,
  progress: (value: number) => void,
  started: number,
): MultiResult | undefined {
  if (frames.length < 8 || text.length > 12000) return;
  let opening: Uint8Array | undefined;
  if (text) {
    try {
      const tokens = puzzle.parse(text);
      if (!tokens.length || tokens.length > 2048) return;
      opening = playTurns(puzzle, tokens);
    } catch {
      return;
    }
  }
  const cut = times.length > frames.length;
  const regions = frames.map((obs) => area(obs));
  if (regions.filter((r) => r.confidence > 0.23).length < frames.length * 0.5) return;
  const changes = frames.map((obs, i) =>
    i ? imageChange(obs, frames[i - 1], { ...regions[i], size: regions[i].size * 1.24 }) : 0,
  );
  if (!changes.some((x) => x > 0.145)) return;
  progress(0.06);
  const ends = anchors(frames, changes, cut);
  if (!ends) return;
  progress(0.2);
  const { better, runs } = Array.isArray(ends)
    ? search(frames, changes, ends, pause(changes, frames, ends[0].k, cut), progress)
    : searchRelease(frames, ends, progress);
  if (!better) return;
  const { anchor } = better;
  const extra = cut ? extendLastLayer(frames, better.track) : [];
  // Extending a visible last layer is optional. A failed timing or
  // playback check must not invalidate the independently verified tail.
  const render = (t: PathResult): MultiResult | undefined => {
    const extended = t !== better.track;
    const summary = extended ? summarize(t) : better.summary;
    const { chain, evidence: e } = t;
    const start = chain.at(-1)!.k;
    const full = !cut && start === 0;
    const written = writeTurns(t, frames);
    if (!written) return;
    const { setup, moves, poses, intervals } = written;
    const bursts = motionBursts(changes, start, anchor.k);
    if (bursts.length > moves.length) return;
    if (
      bursts.length === moves.length &&
      bursts.every(({ peak }, i) => Math.abs(frames[peak].time - (moves[i].start + moves[i].end) / 2) < 0.26)
    ) {
      bursts.forEach(({ from, to, peak }, i) => {
        moves[i].start = frames[from].time;
        moves[i].end = frames[to].time;
        Object.assign(intervals[i], moves[i], { from: from - start, to: to - start, peak: peak - start });
      });
    }
    const grip = full && opening ? gripTo(opening, playTurns(puzzle, puzzle.parse(setup))) : undefined;
    if (full && opening && grip === undefined) return;
    const replay = full && text ? text + ' ' + (grip ?? '') : setup;
    if (
      !same(playTurns(puzzle, puzzle.parse(replay + ' ' + moves.map((m) => m.token).join(' '))), puzzle.solved)
    )
      return;
    let prior: Viewpoint | undefined;
    const trace: NonNullable<MultiResult['diagnostics']>['track'] = [...chain].reverse().map(({ k }, i) => {
      const v = viewpoint(poses[i], prior);
      prior = v;
      return {
        time: frames[k].time,
        pose: [v.x, v.y, v.scale, v.yaw, v.pitch, v.roll, v.perspective],
        fit: e.metrics[chain.length - i - 1].fraction,
        motion: changes[k],
      };
    });
    progress(1);
    return {
      event: 'minx',
      puzzle: 'minx',
      status: full ? (text ? 'matched' : 'inferred') : 'partial',
      issue: full ? undefined : 'ambiguous',
      scramble: text || setup,
      initialGrip: grip || undefined,
      moves,
      frames: times.length,
      frameTimes: times.slice(),
      segment: full
        ? undefined
        : { kind: 'suffix', start: frames[start].time, end: frames[anchor.k].time, setup },
      elapsedMs: performance.now() - started,
      coverage: (summary.coverage * chain.length) / times.length,
      diagnostics: {
        version: extended ? 'minx-layer-1' : 'minx-caps-1',
        width: frames[0].width,
        height: frames[0].height,
        anchor: trace.length - 1,
        finishScore: anchor.stats.fraction,
        track: trace,
        intervals,
        candidates: runs.reduce(
          (s, r) => s + r.track.probes + (r.support?.probes ?? 0),
          (extra[0]?.probes ?? better.track.probes) - better.track.probes,
        ),
        alternatives: runs.length + extra.length * 2,
        matchFraction: summary.fit,
      },
    };
  };
  for (const candidate of extra) {
    const output = render(candidate);
    if (output) return output;
  }
  return render(better.track);
}
/** Verified ends are independent. Each has its own camera coordinates
 * and entry state. Never imply a path across an unobserved middle. */
function combine(prefix: MultiResult | undefined, suffix: MultiResult | undefined, started: number) {
  if (!prefix?.segment || !suffix?.segment) {
    const result = suffix ?? prefix;
    if (result) result.elapsedMs = performance.now() - started;
    return result;
  }
  const [main, other] = prefix.moves.length > suffix.moves.length ? [prefix, suffix] : [suffix, prefix];
  if (prefix.segment.end < suffix.segment.start) {
    const { segment, moves, initialGrip, diagnostics } = other;
    if (segment) main.additionalSegments = [{ segment, moves, initialGrip, diagnostics }];
    main.coverage = Math.min(1, main.coverage + other.coverage);
  }
  main.elapsedMs = performance.now() - started;
  return main;
}
/** High-resolution supplement to the general tracker. Keep a bounded
 * tail, and a cropped opening only for long clips with a supplied setup.
 * Omitted frames force an explicitly partial result. */
export function createMinxTracker(duration: number, wantOpening = true) {
  const started = performance.now();
  const opening = wantOpening && duration > 5.4 ? openingBuffer() : undefined;
  const frames: Observation[] = [],
    times: number[] = [];
  let done = !(duration > 0 && duration <= 300.001),
    bytes = 0;
  function add(frame: PixelFrame) {
    if (done) return;
    if (
      times.length >= 9002 ||
      !(frame.time >= 0) ||
      !Number.isFinite(frame.time) ||
      (times.length && frame.time <= times[times.length - 1])
    ) {
      done = true;
      opening?.clear();
      frames.length = 0;
      times.length = 0;
      return;
    }
    times.push(frame.time);
    const tail = frame.time - times[0] >= duration - 5.4;
    if (!tail && (!opening || opening.done)) return;
    const obs = minxFrame(frame);
    opening?.add(obs);
    if (!tail) return;
    frames.push(obs);
    bytes += obs.ink.length + obs.light.length;
    while (bytes > budget || frames.length > 168) {
      const first = frames.shift()!;
      bytes -= first.ink.length + first.light.length;
    }
  }
  function finish(text = '', progress: (value: number) => void = () => {}) {
    if (done) return;
    done = true;
    try {
      const setup = text.trim();
      const check = opening && setup;
      const suffix = minxReview(frames, times, setup, check ? (v) => progress(v * 0.45) : progress, started);
      if (!opening || !setup || (suffix && !suffix.segment)) return suffix;
      const prefix = reviewPrefix(opening, setup, times, started, (v) => progress(0.45 + 0.55 * v));
      return combine(prefix, suffix, started);
    } finally {
      opening?.clear();
      frames.length = 0;
      times.length = 0;
    }
  }
  return { add, finish };
}

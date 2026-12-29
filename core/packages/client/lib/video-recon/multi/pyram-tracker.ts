import { createColorModel } from './color-model';
import { playTurns } from './geometry';
import { polyGeometry } from './poly-geometry';
import { capture, localize } from './pyram-observation';
import { bank, buildGeometry, projectFrames, rotation, agreement } from './pyram-pose';
import { type Context, matched, poseCost, stateKey } from './pyram-search';
import { search, type Reading, stableTail } from './pyram-readout';
import { MAX_STEP_ANGLE, unexpectedJump, unstableCorrection } from './pyram-verify';
import { alignTips } from './pyram-tips';
import type { MultiResult, PixelFrame } from './types';

const MAX_FRAMES = 216;
const BYTE_BUDGET = 32 * 1024 * 1024;
const puzzle = polyGeometry('pyram');
type Step = Reading['observed']['steps'][number];

function hasTurnEvidence(s: Step) {
  return s.margin > 0.5 && s.before > 0.1 && s.after > 0.1 && s.fit > 0.5 && (s.token[0] < 'a' || s.gain > 1);
}

// Repeating the same signed turns under two independent scale priors
// can confirm a strong forward track when the first reverse pose is weak.
function scaleEvidence(r: Reading) {
  const o = r.observed;
  if (
    !r.reached ||
    r.forwardAgreement !== 1 ||
    !r.signed ||
    o.overall < 0.92 ||
    o.coverage < 0.92 ||
    o.begin < 0.92 ||
    o.finish < 0.92 ||
    o.lastColors < 2 ||
    o.steps.some((s) => s.margin < 2 || s.before < 1 || s.after < 1 || s.fit < 0.65)
  )
    return;
  return { reverse: r.reverseAgreement, steps: o.steps };
}
function bridgeSteps(r: Reading) {
  const o = r.observed;
  if (
    !r.verifiedBridge ||
    o.firstColors < 3 ||
    o.lastColors < 2 ||
    o.startMass < 4 ||
    o.endMass < 4 ||
    o.overall < 0.93 ||
    o.coverage < 0.94 ||
    o.missing ||
    o.angle95 > 0.8 ||
    o.steps.some(
      (s) =>
        !hasTurnEvidence(s) || s.before < 0.4 || s.after < 0.4 || s.margin < 2 || s.fit < 0.7 || s.jump > 1,
    )
  )
    return;
  return o.steps;
}
// A tip may occupy only a few decoded pixels in the frame separating
// it from a main turn. Keep the first candidate if a second scale cannot
// confirm the move order and timing with the usual confidence tests.
function marginalTiming(r: Reading, uncertain: boolean[]) {
  const { steps, overall, coverage, missingTip, missing } = r.observed;
  if (overall < 0.9 || coverage < 0.9 || missingTip || missing || !r.signed || r.cut.croppedOpening)
    return false;
  return steps.every((s, i) => {
    if (!uncertain[i]) return true;
    if (
      s.ambiguous ||
      s.local < 0.1 ||
      s.before < 0.5 ||
      s.after < 0.5 ||
      s.span > 0.2 ||
      s.fit < 0.7 ||
      s.jump > 0.58
    )
      return false;
    const tip = s.token[0] >= 'a';
    return [steps[i - 1], steps[i + 1]].some(
      (neighbor) =>
        neighbor &&
        (tip ? neighbor.token[0] < 'a' : neighbor.token[0] >= 'a') &&
        Math.abs(s.index - neighbor.index) === 1 &&
        (neighbor.index < s.index
          ? neighbor.visibleAfter <= s.visibleBefore
          : s.visibleAfter <= neighbor.visibleBefore),
    );
  });
}
function assess(
  r: Reading,
  opening: Uint8Array | undefined,
  prior: ReturnType<typeof scaleEvidence>,
  priorBridge?: Step[],
) {
  const { observed: o, forwardAgreement, directionAgreement, reverseAgreement } = r;
  const steps = o.steps;
  if (
    !steps.length ||
    o.firstColors < 2 ||
    o.begin < 0.71 ||
    o.finish < 0.76 ||
    o.startMass < 2.4 ||
    o.endMass < 2.4 ||
    o.coverage < 0.7 ||
    o.overall < 0.81
  )
    return;
  const intersects = (a: Step | undefined, b: Step | undefined) =>
    a &&
    b &&
    (unstableCorrection(r.cut.change, a, b) ||
      a.index === b.index ||
      // Adjacent tip rotations commute. To assert their order require at
      // least a quarter cap of evidence both ways. A sudden pose jump
      // without corresponding colour motion can counterfeit a transition.
      (a.token[0] >= 'a' &&
        b.token[0] >= 'a' &&
        b.center - a.center < 0.3 &&
        (Math.min(a.before, a.after, b.before, b.after) < 0.25 ||
          (a.jump > 0.58 && r.cut.change[a.index] < 0.42) ||
          (b.jump > 0.58 && r.cut.change[b.index] < 0.42))) ||
      // A moving hand can hide the tip just as the main layer turns.
      // Do not assert an order from adjacent peaks when the visibility
      // windows overlap or their common frame is poorly explained.
      ((a.token[0] >= 'a' || b.token[0] >= 'a') &&
        ((b.index === a.index + 1 &&
          (a.visibleAfter > b.visibleBefore ||
            (a.token[0] >= 'a' && b.token[0] < 'a' && a.local < 0.25) ||
            (b.token[0] >= 'a' && a.token[0] < 'a' && b.local < 0.25))) ||
          (a.visibleAfter >= b.visibleBefore && Math.min(a.fit, b.fit) < 0.72))) ||
      // Two adjacent equal 120-degree turns have the same endpoints
      // as one reverse turn. Short intermediate holds can be misleading.
      (a.token === b.token && b.center - a.center < 0.32) ||
      (a.token[0] >= 'a' && b.token[0] >= 'a' && a.visibleAfter > b.visibleBefore));
  const ambiguousTiming = steps.map(
    (s, i) =>
      s.ambiguous ||
      s.jump > MAX_STEP_ANGLE ||
      s.span > 0.5 ||
      intersects(steps[i - 1], s) ||
      intersects(s, steps[i + 1]),
  );
  if (r.cut.beforeDrop || unexpectedJump(r.cut.change, steps, r.cut.start, r.cut.end)) return;
  // A wrong input can make the beam "correct" the setup in the first
  // stationary frames. Require motion at a proposed initial body turn.
  const firstBody = steps.find((s) => s.token[0] < 'a');
  if (
    firstBody &&
    Math.max(...r.cut.change.slice(Math.max(r.cut.start + 1, firstBody.index - 1), firstBody.index + 2)) <
      0.065
  )
    return;
  if (firstBody && firstBody.index === r.cut.start + 1 && firstBody.local < 0.3) return;
  // Do not use the tip alone to establish a main turn. An unobserved
  // first main turn could be absorbed into the inferred starting state.
  const bodySupported = (s: Step) =>
    s.token[0] >= 'a' ||
    (s.bodyBefore > (!opening && s === firstBody ? 0.75 : 0.25) &&
      s.bodyAfter > 0.25 &&
      s.bodyBefore + s.bodyAfter > 1);
  const replay = playTurns(
    puzzle,
    r.selected.changes.map((x) => x.turn.token),
    opening ?? r.selected.start,
  );
  const solved = stateKey(replay) === stateKey(puzzle.solved);
  const body = stateKey(alignTips(replay)) === stateKey(puzzle.solved);
  if (!body) return;

  // Require the two tracking directions to agree. In fast clips they can
  // lose the end of their own paths. A bridge must intersect in a physical
  // state, have strong evidence on both sides of every turn, and pass
  // stricter opening, ending and per-frame checks.
  const mutual = r.opened && r.reached && forwardAgreement === 1 && directionAgreement >= 0.95;
  const rival =
    r.reverseSupported &&
    r.reached &&
    forwardAgreement === 1 &&
    directionAgreement >= 0.85 &&
    !!opening &&
    steps.every((s) => s.margin > 1 && s.before > 0.25 && s.after > 0.25);
  const strongBridge =
    r.bridge &&
    Math.min(forwardAgreement, directionAgreement, reverseAgreement) >= 0.5 &&
    Math.max(forwardAgreement, reverseAgreement) > 0.8 &&
    o.overall > 0.9 &&
    o.coverage > 0.9 &&
    o.begin > 0.9 &&
    o.finish > 0.9 &&
    steps.every((s) => s.margin > 2 && s.before > 1 && s.after > 1 && s.fit > 0.6);
  const confirmed =
    r.reproduced &&
    o.overall > 0.89 &&
    forwardAgreement >= 2 / 3 &&
    r.reverseSupported &&
    steps.every((s) => s.margin > 1);
  const other = prior && scaleEvidence(r);
  const repeat =
    other &&
    prior &&
    Math.max(prior.reverse, other.reverse) > 0.7 &&
    Math.min(prior.reverse, other.reverse) > 0.4 &&
    other.steps.length === prior.steps.length &&
    other.steps.every(
      (s, i) => s.token === prior.steps[i].token && Math.abs(s.center - prior.steps[i].center) < 0.1,
    );
  const full =
    solved &&
    r.signed &&
    (mutual || strongBridge || confirmed || rival || repeat) &&
    (opening !== undefined || steps.length > 1) &&
    !r.cut.croppedOpening &&
    (!!opening || (!o.missingTip && !o.missing)) &&
    o.lastColors >= 2 &&
    o.begin > 0.84 &&
    o.finish > 0.86 &&
    o.startMass >= 3 &&
    o.endMass >= 3 &&
    o.coverage > 0.86 &&
    o.overall > 0.87 &&
    o.angle95 < 1.16 &&
    steps.every(hasTurnEvidence) &&
    steps.every(bodySupported) &&
    !ambiguousTiming.some(Boolean);
  if (!full) {
    // A partial result still needs independent directional support. In
    // particular, a guessed inverse by itself is never a reconstruction.
    const bridge = priorBridge && bridgeSteps(r);
    // Two different pose priors and matching timings may establish a
    // reviewable candidate. Keep the original forward disagreement visible.
    const verified =
      bridge &&
      priorBridge &&
      priorBridge.length === bridge.length &&
      bridge.every(
        (s, i) => s.token === priorBridge[i].token && Math.abs(s.center - priorBridge[i].center) < 0.1,
      );
    if (
      !verified &&
      (Math.min(forwardAgreement, reverseAgreement) < 0.75 ||
        directionAgreement < 0.72 ||
        !(r.reached || r.reproduced) ||
        steps.filter(hasTurnEvidence).length < 0.72 * steps.length)
    )
      return;
    if (!opening && !r.opened && !r.reproduced) return;
  }
  const gap = !opening ? o.missing?.index : undefined;
  const nearest =
    gap === undefined
      ? -1
      : steps.reduce((j, s, i) => (Math.abs(s.index - gap) < Math.abs(steps[j].index - gap) ? i : j), 0);
  const uncertain = steps.map(
    (s, i) =>
      !full &&
      (((r.cut.croppedOpening || (!opening && o.missingTip)) && i === 0) ||
        i === nearest ||
        ambiguousTiming[i] ||
        !hasTurnEvidence(s) ||
        !bodySupported(s) ||
        (!solved && s.token[0] >= 'a') ||
        (!mutual && s.gain < 0.3)),
  );
  if (!full && !uncertain.some(Boolean)) uncertain.fill(true);
  return { full, solved, uncertain };
}

function buildResult(
  ctx: Context,
  r: Pick<Reading, 'selected' | 'observed' | 'cut'>,
  scramble: string,
  checks: NonNullable<ReturnType<typeof assess>>,
): MultiResult {
  const { frames, poses } = ctx;
  const { observed: o, cut, selected } = r;
  const { steps } = o;
  const { start, end } = cut;
  const times = frames.map((f) => f.time);
  const moves = steps.map(({ token, index, center, visibleBefore, visibleAfter }, i) => {
    const before = steps[i - 1],
      after = steps[i + 1];
    const group = steps.filter((s) => s.index === index);
    // Multiple tips can move between the same two samples. Split only
    // that interval for playback and mark its internal order uncertain.
    if (group.length > 1) {
      const n = group.indexOf(steps[i]);
      const left = steps[i - n - 1],
        right = steps[i - n + group.length];
      const lo = Math.max(times[index - 1], left ? (left.center + center) * 0.5 : times[index - 1]);
      const hi = Math.min(times[index], right ? (right.center + center) * 0.5 : times[index]);
      const dt = (hi - lo) / group.length;
      const t = lo + n * dt;
      return { token, start: t, end: t + dt, uncertain: true };
    }
    return {
      token,
      start: Math.max(
        times[Math.max(0, Math.min(index - 2, visibleBefore))],
        before ? (before.center + center) * 0.5 : times[0],
      ),
      end: Math.min(
        times[Math.min(times.length - 1, Math.max(index + 1, visibleAfter))],
        after ? (after.center + center) * 0.5 : times.at(-1)!,
      ),
      uncertain: checks.uncertain[i],
    };
  });
  const chosen = selected.rows.map((row) => row.pose);
  const track = frames.map((_, i) => chosen[i - start]);
  const fits = frames.map((_, i) => o.fit[i - start] ?? 0);
  for (const direction of [-1, 1]) {
    const s = direction === 1 ? puzzle.solved : selected.start;
    for (let i = direction === 1 ? end + 1 : start - 1; i >= 0 && i < frames.length; i += direction) {
      const adjacent = track[i - direction];
      const cost = (v: typeof adjacent) => matched(v, s) - poseCost(adjacent, v, 1, ctx.width, 5.5);
      const best = poses[i].reduce((a, b) => (cost(a) > cost(b) ? a : b));
      track[i] = best;
      fits[i] = agreement(best, s) / Math.max(0.1, best.total);
    }
  }
  const diagnostics: NonNullable<MultiResult['diagnostics']> = {
    version: 'pyram-grid-1',
    width: frames[0].width,
    height: frames[0].height,
    anchor: end,
    finishScore: o.finish,
    candidates: poses.reduce((n, x) => n + x.length, 0),
    matchFraction: o.overall,
    intervals: steps.map((s) => ({
      from: s.visibleBefore,
      to: s.visibleAfter,
      peak: s.index,
      margin: s.margin,
      token: s.token,
      fit: s.fit,
      gain: s.local,
      historyGain: s.margin - s.local,
    })),
    track: track.map((p, i) => ({ time: times[i], pose: rotation(p), fit: fits[i], motion: cut.change[i] })),
  };
  return {
    puzzle: 'pyram',
    event: 'pyram',
    status: checks.full ? (scramble ? 'matched' : 'inferred') : 'partial',
    issue: checks.full ? undefined : checks.solved ? 'ambiguous' : 'inconsistent',
    scramble:
      scramble ||
      selected.changes
        .map((q) => q.turn.inverse)
        .reverse()
        .join(' '),
    moves,
    frames: frames.length,
    frameTimes: times,
    elapsedMs: 0,
    coverage: fits.filter((v, i) => v > 0.63 && track[i].total > 2).length / frames.length,
    diagnostics,
  };
}

/** Optional Pyraminx pass. Accept only RGBA pixels, their original times,
 * and the user setup. No file, reference sequences or puzzle-solver tables. */
export function createPyramTracker(duration: number) {
  const started = performance.now();
  const input: ReturnType<typeof capture>[] = [];
  const classifier = createColorModel(puzzle.palette);
  const period = duration * 30 > MAX_FRAMES - 3 ? duration / (MAX_FRAMES - 3) : 0;
  let next = 0,
    bytes = 0,
    disabled = !(duration > 0 && duration <= 45);
  function add(frame: PixelFrame) {
    if (disabled || frame.time + 1e-7 < next) return;
    if (
      !(
        frame.width > 0 &&
        frame.height > 0 &&
        frame.data.length === frame.width * frame.height * 4 &&
        Number.isFinite(frame.time)
      )
    ) {
      disabled = true;
      input.length = 0;
      return;
    }
    const obs = capture(frame, classifier, 256);
    bytes += obs.ink.byteLength + obs.learned.byteLength;
    if (
      bytes > BYTE_BUDGET ||
      input.length >= MAX_FRAMES ||
      (input.length &&
        (obs.width !== input[0].width || obs.height !== input[0].height || obs.time <= input.at(-1)!.time))
    ) {
      disabled = true;
      input.length = 0;
      return;
    }
    if (period) next = input.length ? next + period : frame.time + period;
    input.push(obs);
  }
  function analyze(scramble: string, progress: (f: number) => void): MultiResult | undefined {
    if (input.length < 6 || scramble.length > 12000) return;
    let opening: Uint8Array | undefined;
    if (scramble) {
      try {
        opening = playTurns(puzzle, puzzle.parse(scramble));
      } catch {
        return;
      }
    }
    const { frames, rois, width, moving } = localize(input);
    if (width < 18 || rois.filter((r) => r.confidence > 0.2).length < frames.length * 0.48) return;
    const model = buildGeometry(puzzle),
      samples = bank(model);
    let candidate: MultiResult | undefined;
    let prior: ReturnType<typeof scaleEvidence>;
    let clipped = false;
    let priorBridge: Step[] | undefined;
    let timingCheck: Step[] | undefined;
    let priorTail: Reading['back']['changes'] | undefined;
    for (let attempt = 0; attempt < (moving ? 1 : 2); attempt++) {
      const report = (v: number) => progress(0.02 + 0.48 * (attempt + v));
      // Use a smaller prior when the coloured region includes clutter.
      // At a clipped border, avoid propagating that error into its neighbours.
      // When foreground colours have been removed, the surviving components
      // often include parts of the neighbouring object. Prefer the tight fit.
      const extent = moving || (attempt && !clipped) ? 4.35 : 3.76;
      const flow = !clipped;
      const poses = projectFrames(model, frames, samples, rois, width, extent, flow, (f) => report(f * 0.62));
      const ctx = { frames, rois, width, poses, model, puzzle };
      const read = search(ctx, opening, { width: 180, main: flow ? 1.5 : 1.7, tip: 2, flow }, (f) =>
        report(0.62 + f * 0.38),
      );
      if (!read) continue;

      clipped = read.observed.lastColors < 2 || read.observed.firstColors < 3;
      const checks = assess(read, opening, prior, priorBridge);
      priorBridge = bridgeSteps(read);
      prior = scaleEvidence(read);
      if (checks) {
        const current = read.observed.steps;
        if (
          timingCheck &&
          (!checks.full ||
            !read.opened ||
            !read.reached ||
            read.directionAgreement !== 1 ||
            timingCheck.length !== current.length ||
            timingCheck.some(
              (s, i) => s.token !== current[i].token || Math.abs(s.center - current[i].center) > 0.08,
            ))
        )
          break;
        candidate = buildResult(ctx, read, scramble, checks);
        if (checks.full) break;
        if (read.reached && read.opened && read.directionAgreement === 1) {
          if (!checks.solved || !marginalTiming(read, checks.uncertain)) break;
          timingCheck = current;
        }
      } else if (priorTail && !candidate && (read.cut.beforeDrop || read.cut.croppedOpening || !opening)) {
        const tail = stableTail(ctx, read, priorTail, { width: 84, main: 2.1, tip: 2, flow });
        if (tail) {
          const { uncertain } = tail;
          candidate = buildResult(ctx, tail, '', { full: false, solved: true, uncertain });
          const first = candidate.moves[0],
            last = candidate.moves.at(-1)!;
          first.start = Math.max(first.start, frames[tail.cut.start].time);
          last.end = Math.min(last.end, frames[tail.cut.end].time);
          candidate.segment = {
            kind: 'suffix',
            start: frames[tail.cut.start].time,
            end: frames[tail.cut.end].time,
            setup: candidate.scramble,
          };
          if (scramble) candidate.scramble = scramble;
        }
      }
      priorTail = read.back.changes;
    }
    progress(1);
    if (candidate) candidate.elapsedMs = performance.now() - started;
    return candidate;
  }
  function finish(scramble = '', progress: (f: number) => void = () => {}): MultiResult | undefined {
    if (disabled) return;
    disabled = true;
    try {
      return analyze(scramble.trim(), progress);
    } finally {
      input.length = 0;
    }
  }
  return { add, finish };
}

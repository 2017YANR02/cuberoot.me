import {
  playTurns,
  type PuzzleGeometry,
} from './geometry';
import type { Observation } from './pyram-observation';
import { path, type Choice, type Context, beam, join, cuts, stateKey, type Config } from './pyram-search';
import { starts } from './pyram-opening';
import { validation, MAX_STEP_ANGLE, unexpectedJump, unstableCorrection } from './pyram-verify';
import { placeTips, alignTips } from './pyram-tips';
import { align, type Change, type Sequence } from './pyram-align';

function fromRows(
  p: PuzzleGeometry,
  rows: Choice[],
  main: Change[],
  penalty: number,
  frames?: Observation[],
): Sequence {
  const visual = placeTips(p, rows, penalty, frames);
  const changes = [...main, ...visual].sort((a, b) => a.index - b.index);
  const start = playTurns(p, changes.map((q) => q.turn.inverse).reverse());
  return { rows, changes, start };
}

function sequence(p: PuzzleGeometry, left: Choice | undefined, right: Choice | undefined, penalty: number) {
  const forward = path(left),
    back = path(right, true);
  const rows = forward.concat(back.slice(forward.length ? 1 : 0));
  const main: Change[] = [];
  for (const q of forward) if (q.move) main.push({ turn: q.move, index: q.index, gain: q.delta });
  for (const q of back) if (q.move) main.push({ turn: q.move, index: q.index + 1, gain: q.delta });
  return fromRows(p, rows, main, penalty);
}

function agreement(a: Sequence, b: Sequence) {
  const sequence1 = a.changes.filter((q) => q.turn.token[0] < 'a').map((q) => q.turn.token),
    sequence2 = b.changes.filter((q) => q.turn.token[0] < 'a').map((q) => q.turn.token);
  const dp = new Uint16Array(sequence2.length + 1);
  for (const v of sequence1) {
    let last = 0;
    for (let j = 1; j <= sequence2.length; j++) {
      const old = dp[j];
      dp[j] = v === sequence2[j - 1] ? last + 1 : Math.max(dp[j - 1], old);
      last = old;
    }
  }
  return dp.at(-1)! / Math.max(1, sequence1.length, sequence2.length);
}

export function search(
  ctx: Context,
  opening: Uint8Array | undefined,
  config: Config,
  progress: (f: number) => void,
) {
  const { puzzle } = ctx;
  const cut = cuts(ctx);
  const { start, end } = cut;
  if (end - start < 4 || !cut.change.some((x) => x > 0.11)) return;
  const reverse = beam(ctx, puzzle.solved, end, start, config);
  if (!reverse) return;
  progress(0.38);
  const initial = opening ? undefined : starts(puzzle, ctx.poses[start], start, config.width * 2);
  const fw = beam(ctx, opening ?? puzzle.solved, start, end, config, initial);
  if (!fw) return;
  progress(0.72);
  const joined = join(fw, reverse, start, end);
  const back = sequence(puzzle, undefined, reverse[start][0], config.tip);
  const forward = sequence(puzzle, fw[end][0], undefined, config.tip);
  const bridge = joined.left ? sequence(puzzle, joined.left, joined.right, config.tip) : undefined;
  const reached = stateKey(fw[end][0].state) === stateKey(puzzle.solved);
  const opened = opening
    ? stateKey(back.rows[0].state) === stateKey(alignTips(opening))
    : initial!.some((q) => q.key === back.rows[0].key);
  const original = reached ? forward : (bridge ?? back);
  let refined = align(ctx, original, cut.finish);
  const directionAgreement = agreement(forward, back);
  let recombined = false;
  const rivals = [
    back,
    ...reverse[start]
      .slice(1, 3)
      .filter((q) => q.score >= reverse[start][0].score - 1.5)
      .map((q) => sequence(puzzle, undefined, q, config.tip)),
  ];
  // The two passes can resolve different details of the tips and main
  // turns under occlusion. Tip and body offsets commute on this
  // puzzle. Compare the reverse body tracks with the forward tip reads,
  // applying the same turn penalty to every retimed trajectory.
  if (
    !opening &&
    refined &&
    (reached ||
      (original === bridge &&
        agreement(original, forward) < directionAgreement &&
        agreement(original, back) < directionAgreement)) &&
    directionAgreement >= 0.5 &&
    directionAgreement < 1
  ) {
    const rank = (s: NonNullable<ReturnType<typeof align>>) => s.score - s.changes.length * config.main;
    let best = rank(refined) + config.main;
    for (const rival of rivals) {
      const changes = [
        ...rival.changes.filter((q) => q.turn.token[0] < 'a'),
        ...forward.changes.filter((q) => q.turn.token[0] >= 'a'),
      ].sort((a, b) => a.index - b.index);
      const start = playTurns(puzzle, changes.map((q) => q.turn.inverse).reverse());
      const combo = align(ctx, { rows: rival.rows, changes, start }, cut.finish);
      if (combo && rank(combo) > best) {
        best = rank(combo);
        refined = combo;
        recombined = true;
      }
    }
  }
  if (!refined) return;
  // Re-read the tiny tips at the refined poses before comparing to the
  // entered setup. Do not carry initial tip values into this check.
  function readAligned(seq: Sequence) {
    const selected = fromRows(
      puzzle,
      seq.rows,
      seq.changes.filter((q) => q.turn.token[0] < 'a'),
      config.flow ? 1.5 : config.tip,
      ctx.frames,
    );
    return { selected, observed: validation(ctx, selected, !opening) };
  }
  let { selected, observed } = readAligned(refined);
  let corrected = false,
    jointUsed = original === bridge && !recombined;
  // Check a disputed extra turn only when the two-way physical join
  // independently proposed it. Require a better fit at the additional
  // taps and new evidence on both sides of every move.
  if (!opening && observed.missing && bridge && original === forward && directionAgreement === 1) {
    const possible = selected.changes.filter((c) => c.turn.token[0] < 'a');
    possible.push(observed.missing);
    possible.sort((a, b) => a.index - b.index);
    const joint = bridge.changes.filter((c) => c.turn.token[0] < 'a');
    if (joint.length === possible.length && joint.every((c, i) => possible[i].turn.token === c.turn.token)) {
      const altern = align(ctx, bridge, cut.finish);
      if (altern) {
        const next = readAligned(altern);
        const check = next.observed;
        if (
          !check.missing &&
          check.overall > observed.overall &&
          check.steps.every((z) => z.margin > 0.5 && z.before > 0.1 && z.after > 0.1)
        ) {
          selected = next.selected;
          observed = next.observed;
          corrected = true;
          jointUsed = true;
        }
      }
    }
  }
  // If a turn coincides with a sharp camera jump, check the physical
  // alternative without that turn. Preserve the original when its
  // fit or pose continuity is stronger. Repeat the forward pass below.
  const jump = observed.steps.findIndex((step) => step.jump > MAX_STEP_ANGLE);
  if (!opening && jump >= 0 && selected.changes[jump].turn.token[0] < 'a' && selected.changes.length > 1) {
    const changes = selected.changes.filter((_, i) => i !== jump);
    const start = playTurns(puzzle, changes.map((z) => z.turn.inverse).reverse());
    const refit = align(ctx, { ...selected, changes, start }, cut.finish);
    if (refit && refit.score > refined.score) {
      const next = readAligned(refit);
      const check = next.observed;
      if (
        !check.missing &&
        check.overall > observed.overall - 0.002 &&
        check.steps.every((z) => z.jump < MAX_STEP_ANGLE)
      ) {
        selected = next.selected;
        observed = next.observed;
        corrected = true;
        jointUsed = false;
      }
    }
  }
  // Adjacent tip and main turns commute. A pose jump between the two
  // may mask the order. Compare the two time alignments at equal cost.
  // Only retain a revised candidate when the separate tip Viterbi also
  // sees the new order. Leave both affected turns marked for review.
  const step = observed.steps;
  const disputed = step.findIndex((b, i) => {
    const a = step[i - 1];
    if (!a) return false;
    const firstTip = a.token[0] >= 'a',
      nextTip = b.token[0] >= 'a';
    return (
      a.index < b.index &&
      b.center - a.center < 0.2 &&
      firstTip !== nextTip &&
      Math.max(a.jump, b.jump) > 0.72 &&
      Math.min(a.fit, b.fit) < 0.86
    );
  });
  if (disputed > 0) {
    const j = disputed;
    const changes = selected.changes.slice();
    const left = changes[j - 1],
      right = changes[j];
    changes[j - 1] = { ...right, index: left.index };
    changes[j] = { ...left, index: right.index };
    const baseline = align(ctx, selected, cut.finish);
    const alternate = align(ctx, { ...selected, changes }, cut.finish);
    if (baseline && alternate && alternate.score > baseline.score + 1) {
      const next = readAligned(alternate);
      const o = next.observed;
      if (
        o.overall > observed.overall - 0.005 &&
        o.coverage >= observed.coverage - 0.02 &&
        o.steps.length === changes.length &&
        o.steps.every((s, i) => s.token === changes[i].turn.token) &&
        [o.steps[j - 1], o.steps[j]].every((s) => s.jump < 0.58 && s.before > 1 && s.after > 1 && s.fit > 0.7)
      ) {
        selected = next.selected;
        observed = o;
        o.steps[j - 1].ambiguous = o.steps[j].ambiguous = true;
      }
    }
  }
  const signed = !opening || stateKey(selected.start) === stateKey(opening);
  const reverseSupported = rivals.some((v) => agreement(selected, v) === 1);
  const forwardAgreement = agreement(selected, forward),
    reverseAgreement = agreement(selected, back);
  let reproduced = false;
  let verifiedBridge = false;
  // A dominant opening colour can make an unconstrained forward track
  // prefer a shorter, unsolved path. Check a physical join with the
  // independently observed initial states, without supplying move hints.
  const checkJoin =
    !opening &&
    original === bridge &&
    opened &&
    reverseAgreement === 1 &&
    !reached &&
    forwardAgreement < 0.75 &&
    observed.overall > 0.91 &&
    observed.begin > 0.92 &&
    observed.finish > 0.92 &&
    observed.steps.length >= 4;
  // In a hand-obscured opening, even hundreds of plausible edge layouts
  // can miss a hidden pair. Verify a reverse-only hypothesis by tracking
  // forward with its candidate initial arrangement and no action hints.
  if (
    checkJoin ||
    (!opening &&
      (original === back || recombined || corrected) &&
      forwardAgreement >= 2 / 3 &&
      observed.overall > 0.86 &&
      observed.begin > 0.82)
  ) {
    const test = beam(ctx, selected.start, start, end, config)?.[end]?.[0];
    if (test && stateKey(test.state) === stateKey(puzzle.solved)) {
      const confirmation = sequence(puzzle, test, undefined, config.tip);
      if (checkJoin) {
        const c = confirmation.changes;
        verifiedBridge =
          c.length === selected.changes.length &&
          selected.changes.every(
            (s, i) =>
              s.turn.token === c[i].turn.token &&
              Math.abs(ctx.frames[s.index].time - ctx.frames[c[i].index].time) < 0.115,
          );
      } else reproduced = agreement(selected, confirmation) === 1;
    }
  }
  progress(1);
  return {
    selected,
    signed,
    observed,
    back,
    reverseSupported,
    bridge: jointUsed,
    cut,
    reached,
    opened,
    directionAgreement,
    forwardAgreement,
    reverseAgreement,
    reproduced,
    verifiedBridge,
  };
}
export type Reading = NonNullable<ReturnType<typeof search>>;
/** Recover a visible suffix only when two reverse pose searches agree.
 * The prefix may contain hidden moves. Replay the retained suffix from
 * its own entry state, run a fresh forward pass without move hints, then
 * check each turn's colour evidence at the separate validation taps. */
export function stableTail(ctx: Context, r: Reading, other: Change[], config: Config) {
  const { frames, puzzle } = ctx;
  const { back, cut } = r;
  const { end } = cut;
  let count = 0;
  for (; count < Math.min(other.length, back.changes.length); count++) {
    const a = other.at(-count - 1)!,
      b = back.changes.at(-count - 1)!;
    if (a.turn.token !== b.turn.token || Math.abs(frames[a.index].time - frames[b.index].time) > 0.2) break;
  }
  // Delete only a left prefix of the candidate. Never join across a gap.
  for (let attempt = 0; count >= 4 && attempt < 4; attempt++) {
    const changes = back.changes.slice(-count);
    const first = changes[0].index;
    const prev = back.changes.at(-count - 1)?.index ?? cut.start;
    if (prev === first) {
      count--;
      continue;
    }
    let start = first - 1;
    while (start > prev && frames[first].time - frames[start - 1].time < 0.2) start--;
    const entry = playTurns(puzzle, changes.map((z) => z.turn.inverse).reverse());
    const rows = back.rows.slice(start - cut.start);

    const trial = align(ctx, { rows, changes, start: entry }, cut.finish);
    if (!trial) break;
    const selected = fromRows(
      puzzle,
      trial.rows,
      trial.changes.filter((q) => q.turn.token[0] < 'a'),
      config.tip,
      frames,
    );
    const observed = validation(ctx, selected, true);
    const { steps } = observed;

    let common = 0;
    for (; common < Math.min(changes.length, steps.length); common++) {
      const a = steps.at(-common - 1)!,
        b = changes.at(-common - 1)!;
      if (
        a.token !== b.turn.token ||
        a.jump > MAX_STEP_ANGLE ||
        unstableCorrection(cut.change, steps[steps.length - common - 2], a) ||
        a.span > 0.4 ||
        a.fit < 0.57 ||
        a.before < 0.15 ||
        a.after < 0.15 ||
        a.margin < 1 ||
        (a.token[0] >= 'a' ? a.gain <= 1 : a.bodyBefore < 0.15 || a.bodyAfter < 0.15) ||
        (observed.missing && observed.missing.index >= a.index)
      )
        break;
    }
    if (
      common !== count ||
      steps.length !== count ||
      observed.missing ||
      observed.begin < 0.79 ||
      observed.startMass < 3
    ) {
      count = Math.min(common, count - 1);
      continue;
    }
    if (unexpectedJump(cut.change, steps, start, end)) return;
    if (
      observed.overall < 0.89 ||
      observed.coverage < 0.86 ||
      observed.finish < 0.9 ||
      observed.endMass < 3 ||
      observed.firstColors < 2 ||
      (!cut.beforeDrop && observed.lastColors < 2) ||
      steps[0].local < 0.4 ||
      steps.some((s) => s.local < -0.15) ||
      steps.filter((s) => s.token[0] < 'a').length < 3 ||
      steps.some(
        (s, i) =>
          s.token[0] >= 'a' &&
          ((steps[i - 1]?.token[0] === s.token[0].toUpperCase() &&
            s.visibleBefore <= steps[i - 1].visibleAfter) ||
            (steps[i + 1]?.token[0] === s.token[0].toUpperCase() &&
              s.visibleAfter >= steps[i + 1].visibleBefore)),
      ) ||
      observed.angle95 > 1.16
    )
      return;
    const fw = beam(ctx, selected.start, start, end, config);
    if (!fw) return;
    const frow = fw[end][0],
      proof = sequence(puzzle, frow, undefined, config.tip);

    if (
      stateKey(frow.state) === stateKey(puzzle.solved) &&
      proof.changes.length === steps.length &&
      proof.changes.every((v, i) => v.turn.token === steps[i].token)
    ) {
      const uncertain = steps.map(
        (s, i) =>
          s.ambiguous ||
          s.margin < 2 ||
          s.local < 0.25 ||
          s.before < 0.4 ||
          s.after < 0.4 ||
          s.fit < 0.7 ||
          Math.abs(frames[proof.changes[i].index].time - s.center) > 0.1 ||
          s.visibleAfter >= (steps[i + 1]?.visibleBefore ?? Infinity) ||
          s.visibleBefore <= (steps[i - 1]?.visibleAfter ?? -Infinity) ||
          (s.token[0] >= 'a' && observed.lastColors < 2),
      );
      return { selected, observed, cut: { ...cut, start }, uncertain };
    }
    count--;
  }
}

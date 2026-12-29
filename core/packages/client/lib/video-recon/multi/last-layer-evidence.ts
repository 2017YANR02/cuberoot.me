import { angleLoss } from './grid-fit';
import { border, outerActions, reduced, type GridEvidence } from './grid-readout';
import { challengeLayer } from './last-layer-challenge';
import { beforeTurn } from './last-layer-plans';
import { support, type LayerProbe, type LayerSampler } from './last-layer-pose';
import type { LayerAlignment, PoseCache } from './last-layer-refine';
import { imageChange } from './pixels';

function delta(probe: LayerProbe, a: Uint8Array, b: Uint8Array) {
  return support(probe, a) - support(probe, b);
}

/** Reject paths that spend a whole turn on a frozen frame, repeat an
 * identical moving shot, or rely on a short span whose two splice points
 * are substantially smoother in the reverse order. */
export function continuousLayer(rows: GridEvidence[], fit: LayerAlignment, motion: Float32Array) {
  const begin = fit.intervals[0].from, end = fit.intervals.at(-1)!.to;
  const distance = (i: number, j: number) => {
    const { pose, frame } = rows[i];
    return imageChange(frame, rows[j].frame, { x: pose.x, y: pose.y, size: pose.scale * 3.36, confidence: 1 });
  };
  for (const { from, to } of fit.intervals) {
    let change = 0;
    for (let i = from; i < to; i++) change += motion[i];
    if (change < .012) return false;
  }
  for (let i = begin; i < end; i++) {
    if (rows[i + 1].frame.time - rows[i].frame.time > .125) return false;
    for (let j = i + 1; j < end; j++) {
      if (j > i + 2 && motion[i] > .04 && Math.abs(motion[i] - motion[j]) < .003 &&
          distance(i, j) < .002 && distance(i + 1, j + 1) < .002) return false;
      if (i === begin || j > i + 7) continue;
      const original = motion[i - 1] + motion[j];
      if (original < .75) continue;
      const reversed = distance(i - 1, j) + distance(i, j + 1);
      if (reversed < .72 * original && original - reversed > .22) return false;
    }
  }
  return true;
}

/** A correction may leave the net permutation unchanged. Flag observed
 * excursions to a different state, including those inside an interval
 * that dynamic time warping might otherwise stretch to hide them. */
function excursion(probe: LayerProbe, expected: Uint8Array[]) {
  const current = Math.max(...expected.map(state => support(probe, state)));
  if (current > .91 * probe.mass || probe.mass < 5) return 0;
  let better = current;
  for (const state of expected) for (const turn of outerActions) {
    if (turn.setupOnly) continue;
    let possible = 0;
    for (const i of border) possible += probe.votes[6 * i + state[turn.to[i]]];
    better = Math.max(better, possible);
  }
  return better > (current < .72 * probe.mass ? .77 : .92) * probe.mass ? better - current : 0;
}

/** Give an inserted turn and its inverse the same camera fitting budget
 * as the proposed pause. A pose fitted only to the main path can hide
 * the intermediate state on the far side of the cube. */
function idleRival(
  row: GridEvidence, raw: LayerProbe, state: Uint8Array, time: number, sampler: LayerSampler, cache: PoseCache,
) {
  const baseline = support(raw, state), fit = cache(state)(time);
  for (const turn of outerActions) {
    if (turn.setupOnly) continue;
    const other = beforeTurn(state, turn);
    if (support(raw, other) < baseline + 1) continue;
    const rival = cache(other)(time);
    if (rival.score < fit.score + .05) continue;
    const probe = sampler.probe(row, rival.pose);
    const hit = support(probe, other);
    if (hit > .78 * probe.mass && hit > support(probe, state) + 1.5) return true;
  }
  return false;
}

export function inspectLayer(
  best: LayerAlignment, rows: GridEvidence[], sampler: LayerSampler, cache: PoseCache,
) {
  const { intervals, plan, middle } = best;
  const { states } = plan;
  const votes: Float32Array[] = [], original: Float32Array[] = [];
  const begin = intervals[0].from, end = intervals.at(-1)!.to;
  const poses = rows.map(r => r.pose);
  const motions = new Float32Array(rows.length);
  let motion = 0, jump = 0, excess = 0, repeated = 0, streak = 0;
  for (let i = begin; i < end; i++) {
    const { pose, frame } = rows[i], other = rows[i + 1];
    const size = 3 * pose.scale;
    const change = imageChange(frame, other.frame, { x: pose.x, y: pose.y, size: size * 1.12, confidence: 1 });
    motion += change;
    motions[i] = change;
    const d = Math.hypot(pose.x - other.pose.x, pose.y - other.pose.y) / size;
    jump = Math.max(jump, d, .37 * angleLoss(pose, other.pose));
  }
  let matched = 0, observed = 0, visible = 0, rawMatched = 0, rawMass = 0, contrast = 0;
  let center = 0, total = 0, other = 0;
  const phases = states.map((state, k) => {
    const lo = intervals[k - 1]?.to ?? begin;
    const hi = intervals[k]?.from ?? Math.min(rows.length - 1, end + 2);
    const sum = new Float32Array(324), raw = new Float32Array(324);
    const weight = 1 / Math.sqrt(hi - lo + 1);
    let before = 0, after = 0, hit = 0, mass = 0;
    const fit = cache(state);
    for (let i = lo; i <= hi; i++) {
      const item = fit(i);
      poses[i] = item.pose;
      const probe = sampler.probe(rows[i], item.pose);
      const unadjusted = sampler.probe(rows[i], rows[i].pose);
      const score = support(probe, state), rawScore = support(unadjusted, state);
      for (let j = 0; j < sum.length; j++) {
        raw[j] += weight * unadjusted.votes[j];
        sum[j] += weight * probe.votes[j];
      }
      if (k > 0) before += delta(probe, state, states[k - 1]);
      if (k + 1 < states.length) after += delta(probe, state, states[k + 1]);
      hit += score;
      mass += probe.mass;
      matched += score;
      observed += probe.mass;
      visible += probe.visible;
      rawMatched += rawScore;
      rawMass += unadjusted.mass;
      contrast += delta(probe, state, reduced.solved);
      center += item.fit;
      total++;
      other += Number(probe.mass > 5 && score > .62 * probe.mass);
    }
    votes.push(sum);
    original.push(raw);
    return { lo, hi, fit: hit / Math.max(.01, mass), mass: mass * weight ** 2, before, after };
  });
  const sweeps = middle.map((mid, k) => {
    if (!mid) return 0;
    const { pose } = cache(mid.state)(mid.at);
    poses[mid.at] = pose;
    const probe = sampler.probe(rows[mid.at], pose);
    return Math.min(delta(probe, mid.state, states[k]), delta(probe, mid.state, states[k + 1]));
  });
  let unpaired = 0, mixed = 0, idleExcursion = 0;
  for (let i = begin, k = 0; i <= end; i++) {
    while (k < intervals.length && intervals[k].to <= i) k++;
    const expected = [states[k]];
    if (k < intervals.length && intervals[k].from < i) {
      expected.push(states[k + 1]);
      const mid = middle[k];
      if (mid) expected.push(mid.state);
    }
    const raw = sampler.probe(rows[i], rows[i].pose);
    const score = Math.max(excursion(sampler.probe(rows[i], poses[i]), expected), excursion(raw, expected));
    // At an intermediate frame surrounded by the same state there is
    // no adjacent turn whose sweep could explain a different colour.
    if (i > phases[k].lo && i < phases[k].hi) {
      if (idleRival(rows[i], raw, states[k], i, sampler, cache)) idleExcursion = Infinity;
      idleExcursion = Math.max(idleExcursion, score);
    }
    excess = Math.max(excess, score);
    streak = score > 1.65 ? streak + 1 : 0;
    repeated = Math.max(repeated, streak);
    const split = sampler.mismatchedCenters(rows[i], rows[i].pose) &&
      sampler.mismatchedCenters(rows[i], poses[i]);
    mixed = split ? mixed + 1 : 0;
    unpaired = Math.max(unpaired, mixed);
  }
  const summary = {
    fit: matched / Math.max(1, observed), raw: rawMatched / Math.max(1, rawMass),
    center: center / total, coverage: observed / Math.max(1, visible), strong: other / total,
    contrast: contrast / total, jump, motion: motion / (end - begin), excess, repeated, unpaired, idleExcursion,
  };
  return {
    summary, poses, motions, phases, sweeps,
    challenges: challengeLayer(plan, votes), original: challengeLayer(plan, original),
  };
}

export type LayerEvidence = ReturnType<typeof inspectLayer>;

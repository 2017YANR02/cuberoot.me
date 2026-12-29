import { viewpoint } from './camera-fit';
import { evidenceOf, fixedReadout, samplingCaps } from './evidence';
import { applyTurn, type PuzzleGeometry } from './geometry';
import { angleLoss } from './grid-fit';
import { nearestCubePose } from './locator-orientation';
import { evenModel, inColorFrame, makePlan } from './even-paths';
import type { EvenFrame, EvenGeometry } from './even-readout';
import type { EvenAlignment } from './even-refine';

/** Do a second read with the independent perspective fit. These poses
 * were estimated before the sequence was known. Use the winning grip
 * to disambiguate the 24 rigid camera orientations only. */
function independent(rows: EvenFrame[], winner: EvenAlignment, puzzle: PuzzleGeometry, side: number) {
  const caps = samplingCaps(puzzle);
  return rows.map(({ frame, pose: seed }, i) => {
    const prior = winner.fits[i].pose;
    let quality = -.1, selected;
    for (const c of frame.candidates) {
      const p = c.refined;
      if (!p || p.confidence < .31) continue;
      const distance = Math.hypot(p.x - seed.x, p.y - seed.y) / side;
      const size = Math.abs(Math.log(3 * p.scale / side));
      const score = p.confidence + .4 * c.confidence - 1.6 * (distance + size);
      if (score > quality) { quality = score; selected = p; }
    }
    if (!selected) return;
    const pose = nearestCubePose(selected, prior);
    const angle = angleLoss(pose, prior);
    if (angle > .65) return;
    const read = fixedReadout(puzzle, caps, { frame, pose, view: viewpoint(pose), fit: 0, motion: 0 });
    return { pose, read, angle };
  });
}

type Reads = ReturnType<typeof independent>;

function observations(best: EvenAlignment, reads: Reads, geometry: EvenGeometry) {
  const { option, plan } = best.candidate;
  const expand = (state: Uint8Array) => {
    const physical = inColorFrame(state, option.grip);
    return Uint8Array.from(geometry.index, i => physical[i]);
  };
  const phases = plan.phases.map(group => group.map(expand));
  const data = reads.map((r, i) => {
    if (!r) return;
    const k = best.path[i];
    const values = phases.map(group => Math.max(...group.map(cell => evidenceOf(cell, r.read).agreement)));
    const q = evidenceOf(phases[k][0], r.read);
    const peak = Math.max(...values);
    const near = Math.max(...values.slice(Math.max(0, k - 2), k + 3));
    const weight = Math.max(0, Math.min(1, (r.pose.confidence - .4) * 4, (q.coverage - .42) * 3, 1.15 - 2 * r.angle));
    return { ...r, k, ...q, at: values[k], peak, near, weight, values };
  });
  const opening = option.reverse ? phases.length - 1 : 0;
  let strong = 0, initial = 0, sum = 0, quality = 0;
  for (const d of data) if (d) {
    sum += d.weight * (d.near - .75);
    quality += d.weight;
    if (d.weight < .45) continue;
    if (d.k === opening) initial = Math.max(initial, d.at);
    if (d.at >= .92) strong++;
  }
  let weakness = 0;
  if (geometry.order === 6) for (let j = 0; j < plan.moves.length; j++) {
    if (!plan.moves[j].token.startsWith('2')) continue;
    const k = plan.boundaries[j] + 1;
    let mid = 0;
    for (let i = 0; i < best.path.length; i++) if (best.path[i] === k) {
      const v = best.fits[i];
      mid = Math.max(mid, Math.min(v.before, v.after));
    }
    if (mid < .05) weakness++;
  }
  return { best, data, sum, quality, initial, strong, expand, weakness };
}

type Evaluated = ReturnType<typeof observations>;

/** Look inside an unusually long stationary phase. A turn immediately
 * followed by its inverse preserves the final state, yet may have clear
 * evidence on the observed outer stickers. Compare an alternative with
 * every phase already predicted by the path, including half-turn sweeps. */
function correction(item: Evaluated, motions: number[]) {
  const { best, data, expand } = item;
  const { candidate, path, fits } = best;
  const { plan } = candidate;
  const { cube, lookup } = evenModel();
  const turns = cube.turns.filter(t => /^[URFDLB]'?$/.test(t.token));
  let updated;
  for (let j = 1; j < plan.moves.length; j++) {
    const k = plan.boundaries[j];
    const from = path.indexOf(k), to = path.lastIndexOf(k);
    if (from < 0 || to - from < 4 || (to - from + 1) * plan.moves.length < .90 * path.length) continue;
    const start = plan.phases[k][0];
    const ranks = turns.map(turn => {
      const other = expand(applyTurn(start, turn));
      let rank = -Infinity, left = from, right = to;
      const audit = data.slice(from, to + 1).map(d => {
        if (!d || d.k !== k) return;
        const q = evidenceOf(other, d.read);
        const diff = q.score - d.score;
        const gain = diff - d.mass * (d.peak - d.at);
        const stable = d.at > .58 && diff < -1.25 && d.coverage > .42;
        const middle = q.agreement > .85 && d.coverage > .5 && gain > .5;
        return { ...q, diff, gain, stable, middle };
      });
      for (let a = 1; a < audit.length - 2; a++) {
        if (!audit[a]?.middle || !audit.slice(0, a).some(v => v?.stable)) continue;
        let score = 0, count = 0;
        for (let b = a; b < audit.length - 1; b++) {
          const v = audit[b];
          score += v?.middle ? v.gain - .45 : -1.5;
          if (v?.middle && v.agreement > .93 && v.gain > 1) count++;
          if (score <= rank || count < 2 || !v?.middle || !audit.slice(b + 1).some(w => w?.stable)) continue;
          rank = score; left = a; right = b;
        }
      }
      return { turn, rank, left, right, audit };
    }).sort((a, b) => b.rank - a.rank);
    const { turn, rank, left, right, audit } = ranks[0];
    const gap = rank - ranks[1].rank;
    const pulse = motions.slice(from + 1, to + 1).reduce((s, v) => s + v, 0);
    if (rank < 2.4 || gap < 1.2) {
      // An unaccounted burst of activity inside a long hold makes this
      // reconstruction unsafe, even if both endpoints are compatible.
      if ((to - from + 1) * plan.moves.length > 1.45 * path.length && pulse > .28 && j > 1 && j < plan.moves.length - 1) return;
      continue;
    }
    if (updated) return;
    const moves = [...plan.moves];
    moves.splice(j, 0, turn, lookup.get(turn.inverse)!);
    const amended = makePlan(plan.phases[0][0], moves);
    const route = path.map((p, i) => p + Number(i >= from + left) + Number(i > from + right));
    const corrected = fits.map((v, i) => {
      if (i < from || i > to) return v;
      const view = data[i], alt = audit[i - from];
      const gain = alt ? alt.diff / (4 + .45 * alt.mass) : 0;
      if (i < from + left) return { ...v, after: -gain };
      if (i > from + right) return { ...v, before: -gain };
      if (!view || !alt) return { ...v, before: 0, after: 0, fit: 0 };
      return { ...v, pose: { ...view.pose, score: v.pose.score }, fit: alt.agreement, before: gain, after: gain };
    });
    updated = { ...best, candidate: { ...candidate, plan: amended }, path: route, fits: corrected };
  }
  return updated ?? best;
}

export function auditEven(
  results: EvenAlignment[], rows: EvenFrame[], geometry: EvenGeometry, puzzle: PuzzleGeometry, side: number, motions: number[],
) {
  if (!results.length) return;
  const reads = independent(rows, results[0], puzzle, side);
  const items = results.map(best => observations(best, reads, geometry));
  const base = items[0];
  for (const item of items) {
    const penalty = .16 * item.weakness;
    item.best.score += (item.sum - base.sum) - penalty;
  }
  items.sort((a, b) => b.best.score - a.best.score);
  const first = items[0], second = items[1];
  if (second && first.best.score - second.best.score < .02) return;
  // A persistent contradiction from a well-supported independent
  // projection is stronger evidence than a single stripe at the edge.
  const { quality, sum, strong, initial } = first;
  if (quality > .55 * rows.length && (sum < .05 * quality || strong < .22 * quality && initial < .91)) return;
  const { best, data } = first, { boundaries } = best.candidate.plan;
  // A turn on a nearly hidden face can change the thin outside strip
  // for only one frame. Recover a uniquely visible halfway view when
  // the orthographic estimate missed it.
  for (let j = 0; j < boundaries.length - 1; j++) {
    const a = boundaries[j], b = boundaries[j + 1];
    if (b - a !== 2) continue;
    const from = best.path.indexOf(a), to = best.path.lastIndexOf(b);
    if (from < 0 || to < from + 2) continue;
    let peak = -1, value = .047, amount = 0;
    for (let i = from + 1; i < to; i++) {
      const d = data[i], v = best.fits[i];
      if (best.path[i] === a + 1) amount = Math.max(amount, Math.min(v.before, v.after));
      if (!d || d.weight < .60 || d.values[a + 1] < .90) continue;
      const gain = d.values[a + 1] - Math.max(d.values[a], d.values[b]);
      if (gain > value) { peak = i; value = gain; }
    }
    if (peak < 0 || amount >= .05) continue;
    for (let i = from + 1; i < to; i++) {
      const d = data[i], v = best.fits[i];
      const k = i < peak ? a : i > peak ? b : a + 1;
      if (k !== a + 1 && k === best.path[i]) continue;
      best.path[i] = k;
      const ratio = d ? d.mass / (4 + .45 * d.mass) : 0;
      if (d) best.fits[i] = { ...v, pose: { ...d.pose, score: v.pose.score }, fit: d.values[k],
        before: ratio * (d.values[k] - d.values[a]), after: ratio * (d.values[k] - d.values[b]) };
    }
  }
  return correction(first, motions);
}

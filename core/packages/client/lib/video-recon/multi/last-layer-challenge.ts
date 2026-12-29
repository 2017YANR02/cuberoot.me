import { border, outerActions } from './grid-readout';
import type { LayerPlan } from './last-layer-plans';

const singles = outerActions.filter(t => !t.setupOnly);
const identity = Uint16Array.from(singles[0].to, (_, i) => i);
const one = [identity, ...singles.map(t => t.to)];
const two = [...one, ...singles.flatMap(a => singles.map(b => a.to.map(i => b.to[i])))];

/** Carry two disjoint histories of pixel votes up to each boundary.
 * The turn under test never transports its own votes. */
function histories(plan: LayerPlan, votes: Float32Array[]) {
  const left = votes.map(v => v.slice()), right = votes.map(v => v.slice());
  for (let k = 0; k < plan.turns.length; k++) {
    const next = k + 1, end = plan.turns.length - k;
    const forward = plan.turns[k].to, backward = plan.turns[end - 1].to;
    for (const i of border) for (let c = 0; c < 6; c++) {
      left[next][6 * forward[i] + c] += .9 * left[k][6 * i + c];
      right[end - 1][6 * i + c] += .9 * right[end][6 * backward[i] + c];
    }
  }
  return { left, right };
}

/** Test omission and every possible one- or two-step replacement. These
 * include swaps, inversions, cancellations and turns absent in the catalog.
 * Compare both travel directions against the observed per-colour votes. */
export function challengeLayer(plan: LayerPlan, votes: Float32Array[]) {
  const { left, right } = histories(plan, votes);
  function margin(k: number, length: 1 | 2) {
    const from = plan.states[k], to = plan.states[k + length];
    const before = left[k], after = right[k + length];
    const first = plan.turns[k].to, second = length === 2 ? plan.turns[k + 1].to : identity;
    let best = Infinity, leading = Infinity, prior = 0, post = 0;
    for (const perm of length === 1 ? one : two) {
      let a = 0, b = 0, differs = false;
      for (const i of border) {
        const j = perm[i], u = from[i], v = to[j];
        if (j !== second[first[i]]) differs = true;
        if (u === v) continue;
        a += before[6 * i + u] - before[6 * i + v];
        b += after[6 * j + v] - after[6 * j + u];
      }
      if (!differs) continue;
      best = Math.min(best, a + b);
      // A rival sequence ending in the very same solved state changes
      // every preceding colour prediction. Perfect *later* observations
      // cannot veto earlier pixels that favour such a replacement.
      leading = Math.min(leading, a);
      if (perm === identity) { prior = a; post = b; }
    }
    return { margin: best, leading, prior, post };
  }
  return plan.turns.map((turn, k) => {
    const single = margin(k, 1);
    const next = plan.turns[k + 1];
    const pair = next ? margin(k, 2) : undefined;
    let swapped: number | undefined;
    // Opposite layers commute. Only the intermediate view can decide
    // their order, even when there is strong evidence for both changes.
    if (next && turn.to.every((j, i) => next.to[j] === turn.to[next.to[i]])) {
      const mid = votes[k + 1];
      swapped = 0;
      for (const i of border) {
        const other = plan.states[k + 2][turn.to[i]];
        swapped += mid[6 * i + plan.states[k + 1][i]] - mid[6 * i + other];
      }
    }
    return { ...single, leading: Math.min(single.leading, pair?.leading ?? Infinity), pair: pair?.margin ?? Infinity, swapped };
  });
}

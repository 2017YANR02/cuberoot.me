import type { PuzzleGeometry } from './geometry';
import type { Pose } from './pyram-pose';
import type { Change } from './pyram-align';
import type { Choice, Context } from './pyram-search';
/** Each vertex has three tips followed by three centre stickers. Track
 * the tip relative to its centre. Main turns preserve that offset, so
 * four three-state filters replace an 81-fold expansion of the beam. */
export function alignTips(s: Uint8Array) {
  const out = s.slice();
  for (let i = 0; i < 24; i += 6) for (let j = 0; j < 3; j++) out[i + j] = s[i + 3 + j];
  return out;
}
function offsets(s: Uint8Array) {
  const r = new Uint8Array(4);
  for (let i = 0; i < 24; i += 6) r[i / 6] = s[i + 3] === s[i] ? 0 : s[i + 4] === s[i] ? 1 : 2;
  return r;
}
export function initialBelief(s: Uint8Array) {
  const state = new Float32Array(12).fill(-1e3);
  offsets(s).forEach((offset, i) => (state[i * 3 + offset] = 0));
  return state;
}
export function tipValues(v: Float32Array, s: Uint8Array, i: number, into: Float32Array) {
  const n = 6 * i,
    a = s[n + 3],
    b = s[n + 4],
    c = s[n + 5];
  const j = 4 * n,
    k = 3 * i;
  into[k] = v[j + a] + v[j + 4 + b] + v[j + 8 + c];
  into[k + 1] = v[j + b] + v[j + 4 + c] + v[j + 8 + a];
  into[k + 2] = v[j + c] + v[j + 4 + a] + v[j + 8 + b];
}
const temp = new Float32Array(12);
export function evaluatePose(
  p: Pose,
  s: Uint8Array,
  belief: Float32Array,
  penalty: number,
  out?: Float32Array,
) {
  const v = p.values;
  let score = p.seed.score * 0.24 - p.total * 0.62;
  for (let i = 3; i < 24; i += 6)
    score += v[i * 4 + s[i]] + v[i * 4 + 4 + s[i + 1]] + v[i * 4 + 8 + s[i + 2]];
  for (let i = 24; i < 36; i++) score += v[i * 4 + s[i]];
  for (let i = 0; i < 4; i++) {
    tipValues(v, s, i, temp);
    const j = i * 3;
    const a = temp[j] + Math.max(-penalty, belief[j]),
      b = temp[j + 1] + Math.max(-penalty, belief[j + 1]),
      c = temp[j + 2] + Math.max(-penalty, belief[j + 2]);
    const m = Math.max(a, b, c);
    score += m;
    if (out) {
      out[j] = a - m;
      out[j + 1] = b - m;
      out[j + 2] = c - m;
    }
  }
  return score;
}
/** Recover tips from their own visible transitions. Do not force the
 * initial offsets from the entered scramble. A disagreement must remain
 * visible rather than be corrected by an unsupported turn. */
export function placeTips(p: PuzzleGeometry, rows: Choice[], penalty: number, frames?: Context['frames']) {
  type TimedTip = Change & { visibleBefore: number; visibleAfter: number };
  const moves: TimedTip[] = [],
    stronger: TimedTip[] = [];
  const k = rows.length;
  for (let axis = 0; axis < 4; axis++) {
    const scores = new Float32Array(3);
    const links = new Uint8Array(k * 3),
      evidence = new Float32Array(k * 3),
      raw = new Float32Array(k * 3);
    const suffix = 'ulrb'[axis];
    const turn = p.turns.find((t) => t.token === suffix)!;
    const direction = (turn.to[axis * 6 + 1] - axis * 6 + 2) % 3;
    for (let j = 0; j < k; j++) {
      const { state, pose, move } = rows[j];
      tipValues(pose.values, state, axis, temp);
      const a = scores[0],
        b = scores[1],
        c = scores[2],
        best = Math.max(a, b, c);
      const top = best === a ? 0 : best === b ? 1 : 2;
      for (let o = 0; o < 3; o++) {
        const prior = scores[o];
        const strength = Math.max(temp[axis * 3], temp[axis * 3 + 1], temp[axis * 3 + 2]);
        // Cap the correction for a foreshortened tip. A tiny sliver still
        // needs repeated observations before it can support a transition.
        const q =
          temp[axis * 3 + o] *
          (frames ? Math.min(1.8, Math.max(1, Math.sqrt(0.5 / Math.max(0.05, strength)))) : 1);
        const switchCost =
          (o === 0 ? penalty * 0.83 : penalty * 2.4) + (move?.token[0] === suffix.toUpperCase() ? 0.4 : 0);
        const change = j && prior < best - switchCost;
        links[j * 3 + o] = change ? top : o;
        evidence[j * 3 + o] = q;
        raw[j * 3 + o] = temp[axis * 3 + o];
        scores[o] = q + (change ? best - switchCost : prior);
      }
    }
    let cur = 0;
    for (let j = k - 1; j > 0; j--) {
      const prev = links[j * 3 + cur];
      if (prev === cur) continue;
      const token = (prev - cur + 3) % 3 === direction ? suffix : suffix + "'";
      let before = 0,
        after = 0;
      for (let n = 0; n < k; n++) {
        const d = evidence[n * 3 + prev] - evidence[n * 3 + cur];
        if (n < j) before += d;
        else after -= d;
      }
      // A hand can hide a tip between its last and first reliable views.
      // Place the change between those observations, not at the first loss.
      let left = j - 1,
        right = j;
      while (left > 0 && evidence[left * 3 + prev] - evidence[left * 3 + cur] < 0.09) left--;
      while (right < k - 1 && evidence[right * 3 + cur] - evidence[right * 3 + prev] < 0.09) right++;

      const place = (left: number, right: number): TimedTip => {
        let mid = j;
        const visibleBefore = rows[left].index,
          visibleAfter = rows[right].index;
        if (frames && frames[visibleAfter].time - frames[visibleBefore].time > 0.18) {
          const center = (frames[visibleBefore].time + frames[visibleAfter].time) * 0.5;
          const delta = (n: number) =>
            Math.abs(center - (frames[rows[n].index].time + frames[rows[n - 1].index].time) * 0.5);
          for (let t = left + 1; t <= right; t++) if (delta(t) < delta(mid)) mid = t;
        }
        return {
          turn: p.turns.find((t) => t.token === token)!,
          index: rows[mid].index,
          visibleBefore,
          visibleAfter,
          gain: Math.min(before, after),
        };
      };
      moves.push(place(left, right));
      if (frames) {
        // A sliver next to a finger may match the neighbouring centre.
        // Look for a second timing based on at least a quarter cap of
        // raw evidence, before boosting foreshortened observations.
        const seen = (n: number, offset: number, other: number) =>
          raw[n * 3 + offset] - raw[n * 3 + other] >= 0.25;
        let prior = left,
          next = right;
        while (prior > 0 && !seen(prior, prev, cur)) prior--;
        while (next < k - 1 && !seen(next, cur, prev)) next++;
        stronger.push(place(seen(prior, prev, cur) ? prior : left, seen(next, cur, prev) ? next : right));
      }
      cur = prev;
    }
  }
  // Only re-order tips whose visual windows overlap. Never cross a
  // main turn or turn this playback convention into a completion claim.
  if (frames && moves.length > 1) {
    const overlaps = (a: TimedTip, b: TimedTip) =>
      a.visibleBefore < b.visibleAfter && b.visibleBefore < a.visibleAfter;
    const collides = moves.map((a, i) => moves.some((b, j) => i !== j && overlaps(a, b)));
    if (collides.some(Boolean)) {
      const updated = stronger.map((a, i) => {
        const lo = Math.min(a.index, moves[i].index),
          hi = Math.max(a.index, moves[i].index);
        if (!collides[i] && !stronger.some((b, j) => collides[j] && overlaps(a, b))) return moves[i];
        const crossed = rows.some((r) => r.move && r.index > lo && r.index <= hi);
        return { ...(crossed ? moves[i] : a), ambiguous: true };
      });
      return updated.sort((a, b) => a.index - b.index || a.visibleAfter - b.visibleAfter);
    }
  }
  return moves;
}

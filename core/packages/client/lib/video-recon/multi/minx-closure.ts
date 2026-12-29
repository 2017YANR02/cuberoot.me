import { type Turn } from './geometry';
import { dot } from './projection';
import { actions } from './minx-track';
import { puzzle } from './minx-camera';
import { remainingLayers } from './minx-phase';

const turns = actions.slice(1);
const face = (t: Turn) => t.token.replace(/['2]/g, '');
const family = (turn: Turn) => turns.filter((t) => face(t) === face(turn));
const index = new Map(turns.map((t) => [t.token, t]));
export const inverse = (t: Turn) => index.get(t.inverse)!;
interface Library {
  sequences: Turn[][];
  singles: Turn[];
  adjustments: Turn[];
}

/** Derive short sequences from geometry alone. Enumerate half paths of
 * at most four turns on a layer and two neighbours. Their outer stickers
 * must occupy exactly the same locations at the meeting point. Reversing
 * one half then preserves every sticker outside the layer. */
function enumerate(faceTurn: Turn, mask: Uint8Array): Library {
  const neighbors = turns.filter(
    (t) => !/[2']/.test(t.token) && t !== faceTurn && dot(t.spins[0].axis, faceTurn.spins[0].axis) > 0,
  );
  const outside = Array.from(mask).flatMap((v, i) => (!v && i >= 12 ? [i] : []));
  const maps = Array.from({ length: 5 }, () => Uint8Array.from(outside));
  const adjusted = family(faceTurn);
  const sequences: Turn[][] = [];
  const seen = new Set<string>();
  const trail: Turn[] = [];
  for (let i = 0; i < neighbors.length; i++)
    for (let j = 0; j < i; j++) {
      const choices = [adjusted, family(neighbors[i]), family(neighbors[j])];
      const buckets = new Map<string, Turn[][]>();
      function visit(previous: number) {
        const depth = trail.length;
        const key = String.fromCharCode(...maps[depth]);
        if (depth) {
          let rest = buckets.get(key);
          if (!rest) buckets.set(key, (rest = []));
          rest.push(trail.slice());
        }
        if (depth === 4) return;
        for (let h = 0; h < choices.length; h++) {
          if (h === previous || (!depth && h === 0)) continue;
          for (const turn of choices[h]) {
            const from = maps[depth],
              next = maps[depth + 1];
            for (let k = 0; k < from.length; k++) next[k] = turn.to[from[k]];
            trail.push(turn);
            visit(h);
            trail.pop();
          }
        }
      }
      visit(-1);
      for (const group of buckets.values()) {
        if (group.length < 2) continue;
        for (const left of group)
          for (const right of group) {
            if (
              left.length < right.length ||
              left.length > right.length + 1 ||
              face(left.at(-1)!) === face(right.at(-1)!)
            )
              continue;
            const path = left.concat(right.slice().reverse().map(inverse));
            const key = path.map((t) => t.token).join(' ');
            if (seen.has(key)) continue;
            // Commuting axes can produce an identity path. It contributes
            // no permutation evidence for a last-layer transition.
            const changed = faceTurn.spins[0].slots.some((start) => {
              let at = start;
              for (const action of path) at = action.to[at];
              return puzzle.solved[start] !== puzzle.solved[at];
            });
            if (!changed) continue;
            seen.add(key);
            sequences.push(path);
          }
      }
    }
  const singles = [...neighbors, faceTurn].flatMap((t) => [t, inverse(t)]);
  return { sequences, singles, adjustments: adjusted };
}
const tables = new Map<Turn, Library>();
export function layerLibrary(state: Uint8Array) {
  const remaining = remainingLayers(state);
  if (remaining.length !== 1) return;
  const { turn, mask } = remaining[0];
  let result = tables.get(turn);
  if (!result) {
    result = enumerate(turn, mask);
    tables.set(turn, result);
  }
  return result;
}

type Sample = { k: number; votes: Float32Array };
export type Mark = { k: number; turn: Turn };
interface Candidate {
  turns: Turn[];
  score: number;
}

/** An alignment consumes the frames in order from a known endpoint,
 * assigning either one turn or a hold per sample. There is no constraint
 * on the opposite endpoint. Reuse a short time/score table across all
 * sequences to keep worker memory bounded. */
export function alignLayer(rows: Sample[], goal: Uint8Array, library: Library) {
  const n = rows.length;
  if (n < 7 || n > 255) return;
  const table = Array.from({ length: n }, () => ({
    state: new Uint8Array(goal.length),
    fit: new Float32Array(n),
    score: new Float32Array(n),
    changed: new Uint8Array(n),
  }));
  const first = table[0];
  first.state.set(goal);
  let total = 0,
    probes = 0;
  for (let i = 0; i < n; i++) {
    const v = rows[i].votes;
    let sum = 0;
    for (let j = 0; j < goal.length; j++) sum += v[j * 12 + goal[j]];
    first.fit[i] = sum;
    first.score[i] = total += first.fit[i];
  }
  function measure(turns: Turn[]) {
    if (turns.length >= n) return -Infinity;
    probes++;
    for (let d = 1; d <= turns.length; d++) {
      const turn = turns[turns.length - d],
        active = turn.spins[0].slots;
      const prev = table[d - 1],
        next = table[d];
      next.state.set(prev.state);
      for (const id of active) next.state[id] = prev.state[turn.to[id]];
      const penalty = 0.6 + (turn.token.includes('2') ? 0.24 : 0);
      let best = -Infinity,
        at = 0;
      for (let i = d; i < n; i++) {
        const v = rows[i].votes;
        let fit = prev.fit[i];
        for (const id of active) fit += v[12 * id + next.state[id]] - v[12 * id + prev.state[id]];
        next.fit[i] = fit;
        const score = prev.score[i - 1] - penalty - (d > 1 && prev.changed[i - 1] === i - 1 ? 0.72 : 0);
        if (score > best) {
          best = score;
          at = i;
        }
        next.score[i] = best += fit;
        next.changed[i] = at;
      }
    }
    return table[turns.length].score[n - 1] - first.score[n - 1];
  }
  const ranked: Candidate[] = [];
  for (const turns of library.sequences) {
    ranked.push({ turns, score: measure(turns) });
    for (const step of library.adjustments) {
      const more = turns.concat(step);
      ranked.push({ turns: more, score: measure(more) });
    }
  }
  ranked.sort((a, b) => b.score - a.score);
  if (!ranked.length || ranked[0].score <= 0) return;
  // Verify a split double and an actual out-and-back motion where the
  // intermediate state is visible. Penalise every added turn.
  const tested: Candidate[] = [];
  for (const row of ranked.slice(0, 6)) {
    tested.push(row);
    const split = row.turns.flatMap((t) => {
      if (!t.token.includes('2')) return [t];
      const single = index.get(t.token.replace('2', ''))!;
      return [single, single];
    });
    if (split.length !== row.turns.length) tested.push({ turns: split, score: measure(split) });
    for (let i = 1; i < split.length; i++)
      for (const action of library.singles) {
        if (face(split[i - 1]) === face(action) || face(split[i]) === face(action)) continue;
        const trial = split.slice(0, i).concat([action, inverse(action)], split.slice(i));
        tested.push({ turns: trial, score: measure(trial) });
      }
  }
  tested.sort((a, b) => b.score - a.score);
  const best = tested[0],
    marks: Mark[] = [];
  measure(best.turns);
  let when = n - 1;
  for (let d = best.turns.length; d > 0; d--) {
    when = table[d].changed[when] - 1;
    marks.push({ k: rows[when].k, turn: best.turns[best.turns.length - d] });
  }
  return {
    marks,
    inferred: table[best.turns.length].state.slice(),
    score: best.score,
    margin: best.score - tested[1].score,
    probes,
  };
}

import { applyTurn } from './geometry';
import { composeGrip, ftoActions, ftoGrips, relativeAction } from './fto-actions';
import { ftoMotions, nameFtoMotions, physicalLayer } from './fto-motions';
import { clamp, fto } from './fto-observation';
import { endpoint, matchSetup, observedPalette } from './fto-path';
import { sweepSupport, type FtoSilhouette } from './fto-silhouette';
import type { FtoTrack } from './fto-trajectory';

interface Step { at: number; action: number; next?: Step }
interface Path {
  state: Uint8Array;
  grip: number;
  cost: number;
  step?: Step;
}

interface Reading {
  slots: number[];
  ink: Uint8Array;
  weight: Float32Array;
  total: number;
  confidence: number;
}

const quantile = (values: number[], f: number) => values.sort((a, b) => a - b)[Math.floor(f * values.length)];
const inverse = ftoMotions.map(a => a.inverse);
const direct = ftoMotions.map(a => a.to);

// Fixed-grip footage supports silhouette measurements. A moving camera
// needs the larger set of transitions, including whole-puzzle rotations.
function price(edge: FtoSilhouette | undefined, penalty: number, at: number, action: number,
  state: Uint8Array, forward: boolean, wideView?: FtoSilhouette) {
  if (!action) return 0;
  if (!edge) {
    const m = ftoMotions[action];
    if (!wideView) return penalty * m.price;
    // With a stable view, prefer the coupled wide turn over a separate
    // slice and cap unless the intermediate state can be seen.
    const cost = m.wide ? 1.15 : ftoActions[m.action].token.includes('s') ? 1.25 : m.price;
    // A measured, short excursion may be the only evidence of a far-side
    // flick and its undo. Require both halves of the projected sweep.
    const support = action < ftoActions.length ? sweepSupport(wideView, at, action, state, forward, true) : 0;
    return .5 * penalty * (cost - Math.max(0, support - .5));
  }
  const support = sweepSupport(edge, at, action, state, forward);
  return penalty * (1 - support) + (ftoActions[action].token.includes('s') ? .8 : 0);
}

function readings(rows: FtoTrack[], exponent: number): Reading[] {
  const good = quantile(rows.map(row => row.fit), .8);
  return rows.map(({ ink, weight, total, fit }) => {
    const slots = [];
    for (let k = 0; k < 72; k++) if (weight[k] > .09) slots.push(k);
    return { slots, ink, weight, total, confidence: clamp((fit + .01) / good) ** exponent };
  });
}

function mismatch(row: Reading, state: Uint8Array, map = direct[0]) {
  let loss = 0;
  for (const k of row.slots) {
    const a = row.ink[k], b = state[map[k]];
    if (a !== b) loss += row.weight[k] * ((a === 0 && b === 6 || a === 6 && b === 0) ? .35 : 1);
  }
  return loss * row.confidence;
}

/** A fast turn may have just one aligned frame. Avoid requiring an
 * independently segmented pause on each side.
 * Only commit a transition across distinct source timestamps. */
function follow(rows: Reading[], penalty: number, gap: number, edge?: FtoSilhouette,
  opening?: Uint8Array, wideView?: FtoSilhouette) {
  const maps = opening ? inverse : direct;
  const limit = edge ? ftoActions.length : ftoMotions.length;
  const slack = edge ? 12 : wideView ? 11 : 10;
  let nodes: Path[] = ftoGrips.map((rotation, grip) => ({
    state: applyTurn(opening ?? fto.solved, rotation), grip, cost: 0,
  }));
  let count = 0;
  const history: Path[][] = [];
  for (let i = 0; i < rows.length; i++) {
    const t = opening ? i : rows.length - i - 1, row = rows[t];
    const options: { parent: Path; action: number; cost: number }[] = [];
    let best = Infinity;
    for (const parent of nodes) {
      const cost = parent.cost + mismatch(row, parent.state);
      best = Math.min(best, cost);
      options.push({ parent, cost, action: 0 });
    }
    // Reuse the beam before the minimum turn spacing. Two histories that
    // currently look identical can differ in when they can next turn.
    if (i) {
      const at = Math.max(0, i - gap);
      for (const parent of history[at]) {
        let prior = parent.cost;
        for (let j = at + 1; j < i; j++) prior += mismatch(rows[opening ? j : rows.length - j - 1], parent.state);
        if (prior + (edge || wideView ? -penalty : penalty) > best + slack) continue;
        for (let action = 1; action < limit; action++) {
          const fee = price(edge, penalty, opening ? t : t + 1, action, parent.state, !!opening, wideView);
          const cost = prior + mismatch(row, parent.state, maps[action]) + fee;
          if (cost < best) best = cost;
          if (cost < best + slack) options.push({ parent, action, cost });
        }
      }
    }
    count += options.length;
    options.sort((a, b) => a.cost - b.cost);
    const keys = new Set<string>();
    nodes = [];
    for (const { parent, action, cost } of options) {
      if (cost > best + slack) break;
      const state = action ? parent.state.map((_, k) => parent.state[maps[action][k]]) : parent.state;
      const key = String.fromCharCode(...state);
      if (keys.has(key)) continue;
      keys.add(key);
      const step = action ? { at: t, action, next: parent.step } : parent.step;
      nodes.push({ state, step, grip: parent.grip, cost });
      if (nodes.length >= (edge ? 192 : 160)) break;
    }
    history.push(nodes);
    if (i >= gap) history[i - gap] = [];
  }
  return { count, nodes };
}

function actions(path: Path, forward: boolean) {
  const steps: { at: number; action: number }[] = [];
  for (let s = path.step; s; s = s.next) steps.push({ at: s.at + (forward ? 0 : 1), action: s.action });
  return forward ? steps.reverse() : steps;
}

/** When the visible stickers barely change, several adjacent timestamps
 * can explain a hidden turn equally well. Estimate its time from the
 * relative evidence on both sides, without changing the move sequence. */
function refineTimes(rows: Reading[], turns: ReturnType<typeof actions>, states: Uint8Array[],
  edge: FtoSilhouette, minGap: number, penalty: number, radius: number) {
  const times = turns.map(t => t.at);
  for (const [i, { at, action }] of turns.entries()) {
    const from = Math.max((times[i-1] ?? 0) + minGap, at - radius);
    const to = Math.min((times[i+1] ?? rows.length) - minGap, at + radius);
    if (from > at || to < at || from === to) continue;
    let delta = 0;
    const costs = [];
    for (let j = from; j <= to; j++) {
      costs.push(delta - penalty * sweepSupport(edge, j, action, states[i+1]));
      // Moving the boundary forward by one assigns frame j to the
      // preceding state instead of the following state.
      delta += mismatch(rows[j], states[i]) - mismatch(rows[j], states[i+1]);
    }
    const best = Math.min(...costs);
    let support = 0, moment = 0;
    for (const [j, cost] of costs.entries()) {
      const w = Math.exp(2 * (best - cost));
      support += w;
      moment += w * (from + j);
    }
    times[i] = Math.round(moment / support);
  }
  return turns.map((t, i) => ({ ...t, at: times[i] }));
}

function edgeReading(rows: FtoTrack[], start: number, end: number) {
  const counts = new Float32Array(72 * 8), weight = new Float32Array(72), ink = new Uint8Array(72);
  let total = 0;
  for (let i = start; i < end; i++) {
    for (let k = 0; k < 72; k++) counts[8 * k + rows[i].ink[k]] += rows[i].weight[k];
  }
  for (let k = 0; k < 72; k++) {
    for (let c = 0; c < 8; c++) if (counts[8 * k + c] > weight[k]) {
      weight[k] = counts[8 * k + c];
      ink[k] = c;
    }
    weight[k] /= end - start;
    total += weight[k];
  }
  return { ink, weight, total };
}

export function denseFto(track: FtoTrack[], edge?: FtoSilhouette, opening?: Uint8Array,
  wideView?: FtoSilhouette) {
  const n = track.length, fps = clamp((n - 1) / (track[n - 1].time - track[0].time), 1, 30);
  const duration = clamp(Math.round(fps * .15), 1, Math.floor(n / 2));
  const end = edgeReading(track, n - duration, n);
  const finish = endpoint(end.ink, end.weight);
  // Extra grip freedom can overfit a partly solved tutorial. Require
  // independent evidence for a held solved endpoint before using it.
  if (!finish.visible || (!edge && finish.score < .93)) return;
  // On a fixed body the camera fit is smoothed across the active layers.
  // A clear pause between wide turns can have low raw grid confidence.
  const rows = readings(track, wideView ? 2 : 4);
  const penalty = clamp(.008 * fps * quantile(rows.map(r => r.total), .65), 1.9, 5.5);
  const gap = Math.max(2, Math.round(fps * .108));
  const result = follow(rows, penalty, gap, edge, undefined, wideView);
  let candidates = result.count, best = result.nodes[0], mapping = 0, joined = false, forward = false;
  let initialGrip: string | undefined;
  if (opening) {
    // The setup must match the whole path after factoring out regrips.
    const find = (paths: Path[], direction: boolean) => {
      // A wrong setup can force a forward search to "undo" it in the
      // opening hold. Use the same evidence budget as the unconstrained
      // reverse search, even when every forward hypothesis is costly.
      const ceiling = Math.min(paths[0].cost, result.nodes[0].cost) + 2 * penalty;
      for (const path of paths) {
        if (path.cost > ceiling) break;
        const { moves } = nameFtoMotions(actions(path, direction), path.grip, direction);
        const grip = matchSetup(moves, opening);
        if (!grip) continue;
        best = path;
        ({ mapping, initialGrip } = grip);
        joined = true;
        forward = direction;
        break;
      }
    };
    find(result.nodes, false);
    if (!joined) {
      const other = follow(rows, penalty, gap, edge, opening, wideView);
      candidates += other.count;
      find(other.nodes, true);
    }
  }
  let turns = actions(best, forward);
  if (!turns.length || turns.length > 120) return;
  const { grips, moves } = nameFtoMotions(turns, best.grip, forward);
  if (!moves.some(Boolean) || (!edge && n - turns[turns.length-1].at < Math.max(2, .1 * fps))) return;
  // Use native wide notation when the held frame remains unchanged
  // overall and no independent body rotation needs to be factored out.
  const explicitWide = grips[0] === grips[turns.length] && moves.every(Boolean) &&
    turns.some(t => ftoMotions[t.action].wide);
  const frame = composeGrip[mapping][grips[0]];
  const states = [applyTurn(fto.solved, ftoGrips[grips[turns.length]])];
  for (let i = turns.length - 1; i >= 0; i--) {
    const after = states[0], permutation = direct[turns[i].action];
    states.unshift(after.map((_, k) => after[permutation[k]]));
  }
  if (edge) turns = refineTimes(rows, turns, states, edge, gap, penalty, Math.round(.32 * fps));
  const boundaries = [0, ...turns.map(s => s.at), n];
  const pauses = boundaries.slice(1).map((to, j) => {
    const start = boundaries[j], end = to - 1;
    return { start, end, center: (start + end) >> 1, support: end - start + 1,
      ...edgeReading(track, start, to) };
  });
  const start = endpoint(pauses[0].ink, pauses[0].weight);
  let loss = 0, total = 0;
  const costs = pauses.map((p, i) => {
    let delta = 0;
    for (let j = p.start; j <= p.end; j++) {
      delta += mismatch(rows[j], states[i]);
      total += rows[j].confidence * rows[j].total;
    }
    loss += delta;
    return delta;
  });
  const steps = turns.map(({ action }, i) => {
    const a = pauses[i], b = pauses[i + 1];
    let overlap = 0, diff = 0;
    for (let k = 0; k < 72; k++) {
      const j = direct[action][k], w = Math.min(a.weight[k], b.weight[j]);
      overlap += w;
      if (a.ink[k] !== b.ink[j]) diff += w;
    }
    // Replace just this move and replay the entire earlier history. A
    // hidden change may become observable only after another face turns.
    let margin = Infinity, gain = 0;
    const limit = edge ? ftoActions.length : ftoMotions.length;
    for (let alt = 0; alt < limit; alt++) {
      if (alt === action) continue;
      let state = states[i+1].map((_, k) => states[i+1][direct[alt][k]]);
      let extra = edge ? penalty * (sweepSupport(edge, turns[i].at, action, states[i + 1]) -
        sweepSupport(edge, turns[i].at, alt, states[i + 1])) :
        price(edge, penalty, turns[i].at, alt, states[i+1], false, wideView) -
        price(edge, penalty, turns[i].at, action, states[i+1], false, wideView);
      for (let p = i; p >= 0; p--) {
        extra -= costs[p];
        for (let j = pauses[p].start; j <= pauses[p].end; j++) extra += mismatch(rows[j], state);
        if (extra > 20 || !p) break;
        state = state.map((_, k) => state[direct[turns[p-1].action][k]]);
      }
      if (!alt) gain = extra;
      margin = Math.min(margin, extra);
    }
    const m = ftoMotions[action];
    return { action: m.action, move: relativeAction[mapping][moves[i]], grip: m.grip,
      display: explicitWide ? physicalLayer(action, frame) : undefined,
      overlap, gain, margin, fit: 1 - diff / Math.max(1, overlap) };
  });
  const agreement = 1 - loss / Math.max(1, total);
  return {
    count: moves.filter(Boolean).length, candidates, reverse: true, joined, unknown: false, pauses, steps, start, finish,
    orientation: grips.map(grip => explicitWide ? frame : composeGrip[mapping][grip]),
    initialGrip, paletteOrder: joined && mapping ? observedPalette[mapping] : undefined,
    margin: Math.min(...steps.filter(s => s.move).map(s => s.margin)), agreement, mutual: undefined,
    cost: (loss + penalty * turns.length) / Math.max(1, total),
  };
}

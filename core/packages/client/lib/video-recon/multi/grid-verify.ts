import { border, gridAgreement, outerActions, outerActionsFor, reduced, rowSize, type GridEvidence } from './grid-readout';
import type { PuzzleGeometry, Turn } from './geometry';
import { gridAlias, sameGridLayers } from './grid-actions';
import type { GridPath } from './grid-search';

const canonical = (token: string) => token.replace("2'", '2');
const centerFit = (row: GridEvidence) => .5 + row.centerScore / Math.max(.01, row.mass);

/** Locate the first convincing solved plateau. A released puzzle can roll
 * through several orientations on the mat. Searching past the release can
 * create a spurious pair of turns that cancel each other. */
export function gridTerminal(rows: GridEvidence[]) {
  const end = rows.map(row => ({ ...gridAgreement(row, reduced.solved), center: centerFit(row) }));
  for (let i = Math.max(3, end.length - 55); i <= end.length - 3; i++) {
    const a = end[i];
    if (a.fit < .9 || a.center < .86 || a.coverage < .43) continue;
    const next = end.slice(i, i + 8);
    const reliable = next.filter(t => t.fit > .78 && t.center > .83 && t.coverage > .42);
    if (reliable.length < Math.min(6, next.length) || reliable.filter(t => t.faces >= 2).length < 2) continue;
    if (a.faces >= 2) return { anchor: i + 1, confidence: a.fit, plateau: true };
    const other = next.findIndex(t => t.faces >= 2 && t.fit >= .86 && t.center > .86);
    if (other >= 0 && other <= 3) return { anchor: i + other, confidence: next[other].fit, plateau: true };
  }
  // Trimmed videos may contain just a single frame before the hands leave.
  for (let i = end.length - 1; i >= Math.max(3, end.length - 3); i--) {
    const e = end[i];
    if (e.faces < 2 || e.center < .89 || e.coverage < .50 || e.mass < 6) continue;
    const p = rows[i].pose, q = rows[i - 1].pose;
    const displaced = Math.hypot(p.x - q.x, p.y - q.y) > 1.05 * p.scale;
    if (e.fit >= .89 || (displaced && e.fit >= .78 && e.center > .96 && e.coverage >= .8)) {
      return { anchor: i, confidence: e.fit, plateau: false };
    }
  }
}

interface Support {
  action: Turn;
  token: string;
  from: number;
  to: number;
  fit: number;
  margin: number;
  before: number;
  after: number;
}

function inverseState(state: Uint8Array, turn: Turn) {
  const next = new Uint8Array(state.length);
  for (let i = 0; i < state.length; i++) next[i] = state[turn.to[i]];
  return next;
}

function fullAgreement(row: GridEvidence, state: Uint8Array) {
  const values = row.fullValues, counts = row.fullCounts;
  if (!values || !counts) return 0;
  let hit = 0, mass = 0;
  for (let i = 0; i < state.length; i++) {
    const count = counts[i];
    if (!(count > 0)) continue;
    mass += count;
    const color = state[i];
    if (color < 6) hit += Math.max(0, values[6 * i + color] + .62 * count);
  }
  return hit / Math.max(.01, mass);
}

export interface GridAliasResolution<T extends { token: string; from: number; to: number }> {
  steps: T[];
  changed: number;
  meanMargin: number;
}

/** Resolve a reduced move's layer-width aliases from the full sticker
 * readout. This runs backwards from the observed solved anchor and never
 * consumes a supplied scramble or reference move list. A replacement is
 * accepted only with a strong absolute score and a clear margin, so missing
 * inner stickers leave the reduced token untouched. */
export function disambiguateGridAliases<T extends { token: string; from: number; to: number }>(
  puzzle: PuzzleGeometry, rows: GridEvidence[], source: readonly T[],
): GridAliasResolution<T> {
  const selected = source.slice();
  const order = Number(puzzle.id[0]);
  const reducedActions = outerActionsFor(order);
  const byName = new Map(puzzle.turns.map(t => [t.token, t]));
  const corners = Array.from({ length: 6 }, (_, face) => {
    const start = face * order * order, end = start + order * order - 1;
    return [start, start + order - 1, end - order + 1, end];
  }).flat();
  let after = puzzle.solved.slice();
  let changed = 0, marginTotal = 0, marginCount = 0;
  for (let i = selected.length - 1; i >= 0; i--) {
    const step = selected[i];
    const reducedAction = reducedActions.find(t => t.token === step.token);
    const choices = reducedAction
      ? puzzle.turns.filter(turn => gridAlias(order, reducedAction, turn))
      : [];
    if (choices.length <= 1) {
      const turn = byName.get(step.token);
      if (turn) after = inverseState(after, turn);
      continue;
    }
    const row = rows[step.from];
    const ranked = choices.map(turn => ({ turn, state: inverseState(after, turn), score: 0 }));
    for (const candidate of ranked) candidate.score = fullAgreement(row, candidate.state);
    ranked.sort((a, b) => b.score - a.score);
    const best = ranked[0], second = ranked[1];
    const margin = best.score - second.score;
    marginTotal += margin;
    marginCount++;
    // A single blurred boundary cannot overturn the observed corner motion.
    // Require a second, distinct pre-turn frame to confirm an inner slice.
    const original = byName.get(step.token);
    const preservesCorners = original && corners.every(k => best.turn.to[k] === original.to[k]);
    const confirmsSlice = () => {
      const previous = rows[step.from - 1];
      if (!previous || (i > 0 && selected[i - 1].to >= step.from) || previous.frame.time >= row.frame.time) return false;
      const score = fullAgreement(previous, best.state);
      // Require the same winner and a clear average margin across both frames.
      return score >= .72 && ranked.slice(1).every(other => {
        const lead = score - fullAgreement(previous, other.state);
        return lead > 0 && (lead + best.score - other.score) / 2 >= .08;
      });
    };
    const use = best.score >= .72 && margin >= .08 && (preservesCorners || confirmsSlice());
    const chosen = use ? best : ranked.find(candidate => candidate.turn.token === step.token) ?? best;
    if (chosen.turn.token !== step.token) {
      selected[i] = { ...step, token: chosen.turn.token };
      changed++;
    }
    after = chosen.state;
  }
  return { steps: selected, changed, meanMargin: marginTotal / Math.max(1, marginCount) };
}

/** Transport observations with the actual stickers. At each boundary,
 * compare this action to holding still on *both* sides independently.
 * This pass uses no text statistics, motion prior or supplied setup. */
export function gridSupport(rows: GridEvidence[], path: GridPath, actions: readonly Turn[] = outerActions) {
  let prior = new Float32Array(rowSize), temp = new Float32Array(rowSize);
  const points = [];
  const steps: Support[] = [];
  function collect(index: number) {
    const { fixed } = rows[index];
    for (let i = 0; i < fixed.length; i++) prior[i] = prior[i] * .84 + fixed[i];
  }
  for (let row: GridPath | undefined = path; row; row = row.parent) {
    const { action, state, index, parent } = row;
    const ev = gridAgreement(rows[index], state);
    points.push({ ...ev, center: centerFit(rows[index]), row });
    collect(index);
    if (!action || !parent) continue;
    const token = canonical(action.token);
    let before = 0, margin = Infinity;
    for (const candidate of [undefined, ...actions]) {
      if (candidate && canonical(candidate.token) === token) continue;
      let delta = 0;
      for (const i of border) {
        const alternate = parent.state[candidate ? candidate.to[i] : i];
        delta += prior[6 * i + state[i]] - prior[6 * i + alternate];
      }
      if (!candidate) before = delta;
      else margin = Math.min(margin, delta);
    }
    steps.push({ action, token, from: index, to: parent.index, fit: ev.fit, margin, before, after: 0 });
    for (let i = 0; i < 54; i++) {
      const j = action.to[i];
      for (let c = 0; c < 6; c++) temp[6 * j + c] = prior[6 * i + c];
    }
    [prior, temp] = [temp, prior];
  }
  prior.fill(0);
  let index = steps.length;
  for (let j = points.length - 1; j >= 0; j--) {
    const { action, state, parent, index: i } = points[j].row;
    if (action && parent) {
      const step = steps[--index];
      for (const k of border) step.after += prior[6 * k + parent.state[k]] - prior[6 * k + state[k]];
      for (let k = 0; k < 54; k++) {
        const m = action.to[k];
        for (let c = 0; c < 6; c++) temp[6 * k + c] = prior[6 * m + c];
      }
      [prior, temp] = [temp, prior];
    }
    collect(i);
  }
  return { points, steps };
}

type Evidence = ReturnType<typeof gridSupport>;
function quality(points: Evidence['points']) {
  const count = Math.max(1, points.length);
  const mean = (fn: (p: Evidence['points'][number]) => number) => points.reduce((s, v) => s + fn(v), 0) / count;
  const sorted = points.map(p => p.fit).sort((a, b) => a - b);
  return {
    fit: mean(p => p.fit), coverage: mean(p => p.coverage), center: mean(p => p.center),
    low: sorted[Math.floor(count * .15)] ?? 0,
    multi: mean(p => Number(p.faces >= 2)),
  };
}

/** Return the largest suffix supported by a second search and sustained
 * colour observations. Never silently skip a disputed action in the middle. */
export function reliableGridRange(rows: GridEvidence[], primary: Evidence, alternate: Evidence) {
  const { points, steps } = primary;
  let first = steps.length;
  for (let i = steps.length - 1; i >= 0; i--) {
    const a = steps[i], b = alternate.steps[i + alternate.steps.length - steps.length];
    if (!b || a.token !== b.token || Math.abs(a.to - b.to) > 3 || Math.abs(a.from - b.from) > 3) break;
    if (a.before < 1.1 || a.after < 1.1 || a.margin < .75 || a.before + a.after < 7.5) break;
    const next = steps[i + 1];
    if (next && sameGridLayers(a.action, next.action) && rows[next.from].frame.time - rows[a.to].frame.time < .24) break;
    first = i;
  }
  for (; first + 4 <= steps.length; first++) {
    const begin = first === 0 ? 0 : steps[first].from;
    const stats = quality(points.filter(p => p.row.index >= begin));
    if (stats.fit < .71 || stats.coverage < .46 || stats.low < .46 || stats.center < .87 || stats.multi < .7) continue;
    // A pair of opposite flicks is real only if there are distinct,
    // persistent views. A small pose jump can duplicate a single edge.
    if (first && sameGridLayers(steps[first - 1].action, steps[first].action)) continue;
    if (first && steps[first].fit < .63) continue;
    return { first, stats };
  }
}

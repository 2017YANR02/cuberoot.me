import {
  INV_MOVE, formatMoves, parseMoves,
} from '@cuberoot/puzzle-solvers/kociemba/cube';
import type { MovesResult } from '@cuberoot/timer-ui/stage-solver/rust-cross-client';
import {
  atHome, complete, coordinate, cornerBase, cross, crossHome, filled, joined,
  relative, slots, slotsHome, trace, type Position, type Slot, type Stage, type State,
} from './geometry';
import { commute, extendPlan, findDetour, triggerAt, type Insertion, type Detour } from './insertions';

export interface Keyhole {
  from: number;
  slot: Slot;
  kept: number;
  added: number;
  /** The corner occupying the slot before D, not necessarily its target. */
  occupant: number;
}
export type Method = 'direct' | 'relative' | 'ready' | 'pair' | 'block' | 'keyhole' | 'crossFirst' | 'preserve' | 'insert' | 'split' | 'together';
export interface Bond {
  slot: Slot;
  edge: number;
  /** The connection survives every turn from this point to the end. */
  from: number;
}
export interface Plan {
  moves: number[];
  states: State[];
  targets: Slot[];
  bonds: Bond[];
  keyholes: Keyhole[];
  method: Method;
  crossAt: number;
  insertion?: Insertion;
  detour?: Detour;
  score: number;
}
export interface Lesson {
  pos: Position;
  stage: Stage;
  min: number;
  count: number;
  guide: Plan;
  shortest: Plan;
  alternative?: Plan;
  simpleCross?: Plan;
  fixed?: Slot[];
  bridge?: { base: Plan; result: 'edit' | 'free' | 'other' };
}

/** D, a three-move insertion, then the matching D undo. The key is what
 * physically stayed put during the trigger. A D move alone proves nothing. */
export function findKeyholes(states: State[], moves: number[], targets: Slot[]) {
  const result: Keyhole[] = [];
  for (let i = 0; i + 4 < moves.length; i++) {
    const d = moves[i];
    if (d < 9 || d > 11 || moves[i + 4] !== INV_MOVE[d] || !triggerAt(moves, i + 1)) continue;
    for (const slot of targets) {
      const start = states[i], end = states[i + 5];
      if (!filled(end, slot) || filled(start, slot)) continue;
      for (const [kept, added] of [[slot.corner, slot.edge], [slot.edge, slot.corner]]) {
        if (!atHome(start, kept) || atHome(start, added)) continue;
        const parked = coordinate(states[i + 1], kept);
        if (!states.slice(i + 2, i + 5).every(s => coordinate(s, kept) === parked)) continue;
        if (!cross.every(e => coordinate(start, e) === coordinate(end, e))) continue;
        const occupant = cornerBase + start.cp[slot.corner - cornerBase];
        result.push({ from: i, slot, kept, added, occupant });
      }
    }
  }
  return result;
}

function bondsFor(states: State[], targets: Slot[]) {
  return targets.flatMap(slot => [slot.edge, ...slot.neighbours].map(edge => {
    let from = states.length - 1;
    while (from > 0 && joined(states[from - 1], slot, edge)) from--;
    return { from, edge, slot };
  })).sort((a, b) => a.from - b.from || Number(a.edge !== a.slot.edge) - Number(b.edge !== b.slot.edge));
}

function classify(states: State[], moves: number[], targets: Slot[], bonds: Bond[], keys: Keyhole[], crossAt: number, insertion?: Insertion): Method {
  if (!targets.length) return states.some(s => {
    const { edges, turn } = relative(s);
    return edges.length > 1 && turn !== -1;
  }) ? 'relative' : 'direct';
  if (keys.length) return 'keyhole';
  if (targets.every(x => states.every(s => filled(s, x)))) return 'preserve';
  const anchor = bonds.find(b => !states.every(s => filled(s, b.slot)));
  if (crossAt < states.length - 1 && (!anchor || anchor.from >= crossAt || (insertion && insertion.before === parseMoves(insertion.base).length))) return 'crossFirst';
  if (anchor && (anchor.from <= 2 || (anchor.from === 3 && triggerAt(moves, 0)))) {
    if (anchor.edge !== anchor.slot.edge) return 'block';
    return anchor.from === 0 ? 'ready' : 'pair';
  }
  if (insertion) return 'insert';
  return 'together';
}

/** Scores only choose an itinerary. Every displayed statement about a piece
 * comes from a replay, not from these weights. Early, durable anchors matter
 * more than shaving a turn by dismantling and rebuilding them. */
function effort(plan: Omit<Plan, 'score'>) {
  const { moves, states, targets, bonds, method, insertion } = plan;
  let cost = moves.length, wait = 0;
  // Use the number of decisions before a connection, not just the number
  // of face turns. A familiar open/top/close is a single prediction.
  let triggerEnd = 0;
  const unit = [0];
  const counts = states.map(s => relative(s).edges.length);
  const ids = [...cross, ...targets.flatMap(t => [t.edge, t.corner])];
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i], a = states[i], b = states[i + 1];
    const inside = i < triggerEnd;
    if (!inside && triggerAt(moves, i)) triggerEnd = i + 3;
    unit.push(unit[i] + (inside ? 0 : 1));
    cost += (m >= 15 ? 0.32 : 0) + (m % 3 === 1 ? 0.08 : 0);
    const moving = ids.filter(id => coordinate(a, id) !== coordinate(b, id));
    // Count a moved block as one thing to follow, not as separate stickers.
    const grouped = new Set(bonds.filter(link => link.from <= i && moving.includes(link.edge)).map(link => link.edge));
    cost += Math.max(0, moving.length - grouped.size - 2) * 0.23;
    const progress = counts[i + 1] > counts[i] || crossHome(b).length > crossHome(a).length
      || bonds.some(link => link.from === i + 1);
    wait = progress ? 0 : wait + (i + 1 >= triggerEnd ? 1 : 0);
    if (i + 1 >= triggerEnd) cost += wait * 0.23;
    if (counts[i] > counts[i + 1] && !triggerAt(moves, i)) cost += 0.46;
    if (triggerAt(moves, i)) cost -= 0.8;
    if (!targets.length && counts[i] === 4 && crossHome(b).length === 4) cost -= 1;
    // When two independent endings tie, put the easy-to-lose pairs
    // down first. The remaining single edges are easier to follow.
    if (targets.length === 2) cost -= targets.filter(t => filled(b, t)).length * 0.08;
  }
  const cues: number[] = [];
  for (const slot of slots) {
    const target = targets.includes(slot);
    for (const e of [slot.edge, ...(target ? slot.neighbours : [])]) {
      // Also protect a free pair in an unrelated slot for the next F2L.
      if (!joined(states[0], slot, e)) continue;
      const lost = states.findIndex(s => !joined(s, slot, e));
      if (lost > 0) cost += target ? (e === slot.edge ? 3.8 : 1.8) : 0.9;
    }
    if (!target) continue;
    const from = bonds.find(b => b.slot === slot)!.from;
    const half = states.findIndex(s => atHome(s, slot.edge) || atHome(s, slot.corner));
    const first = Math.min(unit[from], unit[half] + 1);
    cues.push(first);
    if (unit[from] <= 1) cost -= 0.7;
    // A pair / block and a cross edge landing on the same turn are
    // especially easy to plan backwards from that side.
    const landed = states.findIndex((s, i) => i > 0 && filled(s, slot) && !filled(states[i - 1], slot));
    if (landed > 0 && cross.some(e => !atHome(states[landed - 1], e) && atHome(states[landed], e))) cost -= 0.55;
  }
  // With two pairs it is reasonable to look for the second only once the
  // first becomes a stable block. Do not reset both clocks at crossAt.
  cues.sort((a, b) => a - b);
  let seen = 0;
  for (const cue of cues) {
    const delay = method === 'crossFirst' && cue >= unit[plan.crossAt] ? cue - unit[plan.crossAt] : cue - seen;
    cost += Math.min(4, Math.max(0, delay - 1)) * 0.85;
    seen = cue;
  }
  if (method === 'keyhole') cost -= 1.65;
  if (method === 'ready') cost -= 0.9;
  if (plan.detour) cost -= 1.7;
  else if (insertion) cost -= 0.75;
  if (method === 'crossFirst') cost -= 0.6;
  return cost;
}

/** Moving only unrelated pieces never helps these goals. Keep such moves
 * in personal replays, but don't recommend them as part of a lesson. */
export function hasIdleTurn(plan: Plan, from = 0, to = plan.moves.length) {
  const tracked = [...cross, ...plan.targets.flatMap(s => [s.edge, s.corner])];
  for (let i = from; i < to; i++) {
    if (tracked.every(id => coordinate(plan.states[i], id) === coordinate(plan.states[i + 1], id))) return true;
  }
  return false;
}

export function inspect(start: State, moves: number[], targets: Slot[], insertion?: Insertion): Plan | null {
  if (new Set(targets).size !== targets.length || targets.length > 2) return null;
  const states = trace(start, moves);
  const last = states.at(-1)!;
  if (crossHome(last).length !== 4 || !targets.every(t => filled(last, t))) return null;
  const crossAt = states.findIndex(s => crossHome(s).length === 4);
  const bonds = bondsFor(states, targets);
  const keyholes = findKeyholes(states, moves, targets);
  const detour = targets.length && !keyholes.length ? findDetour(states, moves, targets) : undefined;
  const method: Method = detour ? (detour.kind === 'split' ? 'split' : 'insert')
    : classify(states, moves, targets, bonds, keyholes, crossAt, insertion);
  const path = { moves, targets, states, crossAt, keyholes, bonds, method, insertion, detour };
  return { ...path, score: effort(path) };
}

function compare(a: Plan, b: Plan) {
  return a.score - b.score || a.moves.length - b.moves.length || formatMoves(a.moves).localeCompare(formatMoves(b.moves), 'en');
}

function zeroPlan(start: State, stage: Stage, fixed?: Slot[]) {
  return inspect(start, [], fixed ?? slotsHome(start).slice(0, stage))!;
}

/** The exact distance is kept separate from the teaching choice. A useful
 * option can be absent from a short solver list, even after broadening it to
 * all slots. Also build routes from an easier Cross (or XCross) at its gaps. */
export function choosePlans(start: State, stage: Stage, raw: MovesResult, bases: Plan[] = [], fixed?: Slot[]) {
  const result = new Map<string, Plan>();
  if (complete(start, stage, fixed)) return [zeroPlan(start, stage, fixed)];
  const max = raw.len + (stage === 0 ? 2 : 3);
  function add(moves: number[], targets: Slot[], insertion?: Insertion) {
    if (moves.length > max || moves.length < raw.len || targets.length !== stage) return;
    if (fixed && !fixed.every(s => targets.includes(s))) return;
    const key = formatMoves(moves);
    const prior = result.get(key);
    if (prior && (!insertion || prior.insertion)) return;
    const path = inspect(start, moves, targets, insertion);
    if (!path || hasIdleTurn(path) || path.states.slice(0, -1).some(s => complete(s, stage, fixed))) return;
    result.set(key, path);
  }
  for (const item of raw.sols) {
    const targets = item.c.split(/\s+/).filter(Boolean).map(name => slots.find(t => t.name === name));
    if (targets.some(t => !t)) continue;
    add(parseMoves(item.m), targets as Slot[]);
  }
  // Bound the extra work independently of the solver's output size.
  for (const base of bases.slice(0, 48)) extendPlan(base, max, add);
  for (const plan of [...result.values()]) {
    for (const swapped of commute(plan.moves)) add(swapped, plan.targets);
  }
  const plans = [...result.values()].sort(compare);
  if (!plans.some(p => p.moves.length === raw.len)) throw new Error('No verified minimum');
  return plans;
}

export function makeLesson(pos: Position, stage: Stage, results: MovesResult[], fixed?: Slot[],
  collect?: (stage: Stage, plans: Plan[]) => void): Lesson {
  if (complete(pos.start, stage, fixed)) {
    const guide = zeroPlan(pos.start, stage, fixed);
    return { pos, stage, fixed, min: 0, count: 1, guide, shortest: guide };
  }
  let plans: Plan[] = [], simpleCross: Plan | undefined;
  for (let index = 0; index <= stage; index++) {
    plans = choosePlans(pos.start, index as Stage, results[index], plans, index === stage ? fixed : undefined);
    collect?.(index as Stage, plans);
    if (index === 0) simpleCross = plans[0];
  }
  const guide = plans[0], min = results[stage].len;
  const shortest = plans.find(p => p.moves.length === min)!;
  const other = plans.filter(p => p !== guide && p !== shortest && p.method !== guide.method);
  const alternative = other.find(p => (p.method === 'crossFirst') !== (guide.method === 'crossFirst')) ?? other[0];
  return { pos, stage, fixed, min, count: plans.length, guide, shortest, alternative, simpleCross };
}

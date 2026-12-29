import {
  applyMove, INV_MOVE, formatMoves, parseMoves,
} from '@cuberoot/puzzle-solvers/kociemba/cube';
import type { MovesResult } from '@cuberoot/timer-ui/stage-solver/rust-cross-client';
import {
  alignment, atHome, complete, coordinate, cornerBase, cross, crossHome, filled, joined,
  relative, slots, slotsHome, trace, type Position, type Slot, type Stage, type State,
} from './geometry';
import { commute, extendPlan, fold, findDetour, triggerAt, type Insertion, type Detour } from './insertions';
import { contact } from './contacts';
import { buildBlocks } from './bricks';
import { orderPuzzle } from './order';
import { decisions, type Beat } from './decisions';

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
  /** At most one short, replayed continuation per distinct opening. */
  openings?: Plan[];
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

/** Judge the same questions the student will get. A plan which repeatedly
 * asks them to fill a slot and then empties it, or has a run of unexplained
 * setups, can look deceptively good when counting only moves and bonds. */
function teachingCost(p: Plan, minimum: number) {
  const steps = decisions(p);
  function retained({ aim, focus, slot }: Beat, s: State) {
    if (aim === 'slot') return filled(s, slot!);
    if (aim === 'edge' || aim === 'align') return focus.every(e => atHome(s, e));
    if (aim === 'relative') {
      const offset = alignment(s, focus[0]);
      return offset !== undefined && focus.every(e => offset === alignment(s, e));
    }
    return true;
  }
  // Reserve the third extra move for an appreciable teaching benefit.
  const extra = p.moves.length - minimum;
  let penalty = extra * 0.42 + (extra >= 3 ? 1.3 : 0);
  for (const [i, step] of steps.entries()) {
    if (step.moves.length > 2 && !step.shelter && !triggerAt(step.moves, 0)
      && step.aim !== 'split' && step.aim !== 'setup') penalty += 1.9;
    if ((step.aim === 'block' || step.aim === 'pair') && step.moves.length > 1) {
      const quick = contact(p.states[step.from], { slot: step.slot!, edge: step.focus[0] });
      if (quick.turn !== undefined) penalty += 0.9;
    }
    if (step.aim === 'position') {
      const wouldSplit = p.bonds.some(b => b.from <= step.from && step.to < p.moves.length
        && !joined(applyMove(p.states[step.from], p.moves[step.to]), b.slot, b.edge));
      penalty += (step.slot || wouldSplit ? 1.1 : 3.2) + (i === 0 ? 1.6 : 0);
      if (steps[i - 1]?.aim === 'position') penalty += 2;
    }
    if (steps.some((other, j) => j > i && !retained(step, p.states[other.to]))) penalty += 2.6;
  }
  const first = p.bonds[0];
  if (first && first.from > 1 && !p.keyholes.length) {
    penalty += 2.3;
    if (first.from > 2) penalty += triggerAt(p.moves, 0) ? 1.15 : 2.5;
  }
  return penalty + 0.1 * steps.length;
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
export function choosePlans(start: State, stage: Stage, raw: MovesResult, bases: Plan[] = [], fixed?: Slot[],
  onKeyhole?: (p: Plan) => void) {
  const result = new Map<string, Plan>();
  if (complete(start, stage, fixed)) return [zeroPlan(start, stage, fixed)];
  const max = raw.len + (stage === 0 ? 2 : 3);
  function add(moves: number[], targets: Slot[], insertion?: Insertion) {
    // A commutation or a block extension can expose a repeated face.
    // Count its single combined turn before ranking and replaying.
    if (moves.some((m, i) => i && Math.floor(m / 3) === Math.floor(moves[i - 1] / 3))) moves = fold(moves);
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
  if (stage === 1 && crossHome(start).length < 4) buildBlocks(start, max, fixed, add);
  // Bound the extra work independently of the solver's output size.
  for (const base of bases.slice(0, 48)) {
    if (!onKeyhole || stage !== 1) { extendPlan(base, max, add); continue; }
    // An intact five-turn keyhole is often cut off by the normal
    // teaching budget. Reserve ONE optional exercise. It never enters
    // the pool ranked for the recommendation or an adaptive hint.
    extendPlan(base, raw.len + 5, (moves, targets, proof) => {
      if (moves.length <= max) { add(moves, targets, proof); return; }
      if (proof.before === base.moves.length || parseMoves(proof.insert).length < 5 ||
          (fixed && !fixed.every(s => targets.includes(s)))) return;
      const p = inspect(start, moves, targets, proof);
      if (!p || p.crossAt !== moves.length || hasIdleTurn(p)) return;
      const key = p.keyholes[0];
      if (!key || orderPuzzle(p)?.kind !== 'borrow' ||
          !p.states.slice(key.from + 5).every(s => filled(s, key.slot))) return;
      onKeyhole(p);
    });
  }
  for (const plan of [...result.values()]) {
    for (const swapped of commute(plan.moves)) add(swapped, plan.targets);
  }
  const plans = [...result.values()];
  for (const p of plans) p.score += teachingCost(p, raw.len);
  // Teach a genuine XCross/XXCross if we found one in budget. A plan
  // that adds a pair after the cross remains available for comparison.
  plans.sort((a, b) => Number(a.crossAt < a.moves.length) - Number(b.crossAt < b.moves.length) || compare(a, b));
  if (!plans.some(p => p.moves.length === raw.len)) throw new Error('No verified minimum');
  return plans;
}

/** The selected link must be visible now, or made by a genuine setup
 * and join. A connection reached much later is not an inspection clue. */
export function firstLink(plan: Plan) {
  const link = plan.bonds.find(b => b.from <= 2 && !plan.states.every(s => filled(s, b.slot)));
  if (!link || plan.keyholes[0]?.from === 0) return;
  if (link.from === 2) {
    const before = contact(plan.states[0], link);
    if (before.reason === 'joined' || before.reason === 'one') return;
  }
  return link;
}

function openingPlans(plans: Plan[], exercise?: Plan) {
  const choices = new Map<string, Plan>();
  let keyhole: Plan | undefined, wait: Plan | undefined, split: Plan | undefined;
  for (const p of plans) {
    if (p.crossAt < p.moves.length) continue;
    if (p.keyholes.length && !keyhole) keyhole = p;
    if (!wait && orderPuzzle(p)?.kind === 'wait') wait = p;
    if (!split && p.detour?.kind === 'split') split = p;
    const link = firstLink(p);
    const key = link ? link.slot.name + '/' + link.edge : p.method;
    if ((p === plans[0] || link) && !choices.has(key)) choices.set(key, p);
  }
  // Keep different starting pieces AND techniques, without filling
  // the selector with near-identical endings for one corner.
  const list = [...choices.values()].slice(0, 3);
  if (keyhole && !list.some(p => p.keyholes.length)) list.push(keyhole);
  if (wait && !list.some(p => orderPuzzle(p)?.kind === 'wait')) list.push(wait);
  if (split && !list.some(p => p.detour?.kind === 'split')) list.push(split);
  for (const p of choices.values()) {
    if (list.length >= 5) break;
    if (!list.includes(p)) list.push(p);
  }
  // The optional drill must not displace a shorter opening.
  if (exercise && !keyhole) list.push(exercise);
  return list.length > 1 ? list : undefined;
}

export function makeLesson(pos: Position, stage: Stage, results: MovesResult[], fixed?: Slot[],
  collect?: (stage: Stage, plans: Plan[]) => void): Lesson {
  if (complete(pos.start, stage, fixed)) {
    const guide = zeroPlan(pos.start, stage, fixed);
    return { pos, stage, fixed, min: 0, count: 1, guide, shortest: guide };
  }
  let plans: Plan[] = [], simpleCross: Plan | undefined, exercise: Plan | undefined;
  function reserve(p: Plan) {
    if (!exercise || p.moves.length < exercise.moves.length ||
      (p.moves.length === exercise.moves.length && compare(p, exercise) < 0)) exercise = p;
  }
  for (let index = 0; index <= stage; index++) {
    plans = choosePlans(pos.start, index as Stage, results[index], plans, index === stage ? fixed : undefined,
      stage === 1 && index === stage ? reserve : undefined);
    collect?.(index as Stage, plans);
    if (index === 0) simpleCross = plans[0];
  }
  const guide = plans[0], min = results[stage].len;
  const shortest = plans.find(p => p.moves.length === min)!;
  const other = plans.filter(p => p !== guide && p !== shortest && p.method !== guide.method);
  const alternative = other.find(p => (p.method === 'crossFirst') !== (guide.method === 'crossFirst')) ?? other[0];
  const openings = stage && guide.moves.length === guide.crossAt ? openingPlans(plans, exercise) : undefined;
  return { pos, stage, fixed, min, count: plans.length, guide, shortest, alternative, simpleCross, openings };
}

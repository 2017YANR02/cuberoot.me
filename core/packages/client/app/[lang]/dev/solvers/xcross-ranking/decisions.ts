import { applyMove, applySequence, formatMoves, INV_MOVE, MOVE_NAMES, type CubieCube } from '@cuberoot/puzzle-solvers/kociemba/cube';
import {
  alignment, atHome, complete, coordinate, cross, crossHome, filled, joined,
  type Slot, type Stage, type State,
} from './geometry';
import { skipping } from './consequence';
import { triggerAt, type Detour } from './insertions';
import type { Keyhole, Plan } from './planner';

export type Aim = 'park' | 'insert' | 'restore' | 'split' | 'setup' | 'slot' | 'pair' | 'block' | 'shelter'
  | 'align' | 'relative' | 'edge' | 'bottom' | 'half' | 'position';
export interface Beat {
  from: number;
  to: number;
  moves: number[];
  aim: Aim;
  focus: number[];
  slot?: Slot;
  key?: Keyhole;
  shelter?: Pick<Detour, 'ordinary' | 'slot' | 'changed' | 'plain'> & { rider: number };
}
export interface Choice {
  label: string;
  moves: number[];
  after: CubieCube;
  correct: boolean;
}

/** A simple middle turn gets one piece right but would sweep its partner
 * away. Prove the first and last turns move ONLY the partner of the pair
 * and restore it precisely. The parked piece may carry a cross edge too. */
function shelterAt(p: Plan, from: number): Beat['shelter'] {
  const ordinary = p.moves[from + 1];
  if (ordinary < 3 || from + 3 > p.moves.length || p.moves[from + 2] !== INV_MOVE[p.moves[from]]) return;
  const bond = p.bonds.find(b => b.from === from + 3 && b.edge === b.slot.edge);
  if (!bond) return;
  const { slot } = bond;
  const [start, aside, sent, end] = p.states.slice(from, from + 4);
  const plain = applyMove(start, ordinary);
  const same = (id: number, a: State, b: State) => coordinate(a, id) === coordinate(b, id);
  for (const [rider, parked] of [[slot.edge, slot.corner], [slot.corner, slot.edge]]) {
    if (same(rider, start, end) || !same(rider, start, aside) || !same(rider, plain, end) || !same(rider, sent, end)) continue;
    if (!same(parked, start, end) || same(parked, start, plain) || same(parked, start, aside) || !same(parked, aside, sent)) continue;
    const attached = slot.neighbours.filter(id => joined(start, slot, id) && joined(aside, slot, id)
      && joined(sent, slot, id) && joined(end, slot, id) && !same(id, start, plain));
    return { ordinary, slot, changed: [parked, ...attached], plain, rider };
  }
}

/** A two-turn question must have one visible goal. If the first turn or
 * the second alone achieves it, the child would have to guess the other.
 * Score whole partitions, since a useful setup can straddle a greedy cut. */
function partition(p: Plan) {
  const n = p.moves.length;
  const special = new Map<number, number>();
  for (const k of p.keyholes) {
    special.set(k.from, 1);
    special.set(k.from + 1, 3);
    special.set(k.from + 4, 1);
  }
  if (p.detour) special.set(p.detour.from, 3);
  for (const link of p.bonds) {
    const at = link.from - 3;
    if (at >= 0 && ![at, at + 1, at + 2].some(i => special.has(i)) && shelterAt(p, at)) special.set(at, 3);
  }
  const costs = new Float64Array(n + 1);
  const steps: Beat[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const rigid = special.get(i);
    if (rigid) {
      steps[i] = identify(p, i, i + rigid);
      costs[i] = costs[i + rigid];
      continue;
    }
    const one = identify(p, i, i + 1);
    steps[i] = one;
    costs[i] = costs[i + 1] + stepCost(one);
    if (i + 2 > n || special.has(i + 1)) continue;
    // A connection already visible in one turn deserves its own stop.
    const canJoin = one.aim === 'pair' || one.aim === 'block' || one.aim === 'slot';
    if (!canJoin) {
      const two = identify(p, i, i + 2);
      if (two.aim !== 'position' && needsBoth(p, two)) {
        const cost = costs[i + 2] + stepCost(two);
        if (cost < costs[i]) { steps[i] = two; costs[i] = cost; }
      }
    }
    // Two independent setups, one per piece, can be read as a single
    // meeting. Keep their common goal when the first setup alone would
    // otherwise be an unexplained position change.
    if (i + 3 <= n && !special.has(i + 2) && !canJoin && one.aim === 'position') {
      const three = identify(p, i, i + 3);
      if (separateSetups(p, three)) {
        const cost = costs[i + 3] + 2.45;
        if (cost < costs[i]) { steps[i] = three; costs[i] = cost; }
      }
    }
    if (triggerAt(p.moves, i) && !special.has(i + 2)) {
      const trigger = identify(p, i, i + 3);
      // Do not swallow an easy connection and give the last two moves
      // no purpose just because the three moves look like a trigger.
      if (trigger.aim !== 'position' && trigger.focus.some(id =>
        coordinate(p.states[i + 2], id) !== coordinate(p.states[i + 3], id))) {
        const cost = costs[i + 3] + 0.63;
        if (cost < costs[i]) { steps[i] = trigger; costs[i] = cost; }
      }
    }
  }
  const parts: Beat[] = [];
  for (let i = 0; i < n; i = steps[i].to) parts.push(steps[i]);
  return parts;
}

export function separateSetups(p: Plan, beat: Beat) {
  if (beat.moves.length !== 3 || (beat.aim !== 'block' && beat.aim !== 'pair')) return false;
  const { from, moves, slot } = beat;
  const [edge, corner] = beat.focus;
  const movesAt = (i: number, id: number) => coordinate(p.states[i], id) !== coordinate(p.states[i + 1], id);
  if (movesAt(from, edge) === movesAt(from, corner)
    || movesAt(from, edge) !== movesAt(from + 1, corner)
    || movesAt(from, corner) !== movesAt(from + 1, edge)) return false;
  return !joined(p.states[from + 2], slot!, edge) && [0, 1].every(i =>
    !joined(applySequence(p.states[from], [moves[i], moves[2]]), slot!, edge));
}

function stepCost(b: Beat) {
  if (b.aim === 'position') return b.slot ? 2 : 5;
  return (b.moves.length === 1 ? 0.5 : 1.1) + (b.aim === 'bottom' ? 0.46 : b.aim === 'half' ? 0.15 : 0);
}

function needsBoth(p: Plan, b: Beat) {
  const start = p.states[b.from], goal = p.states[b.to];
  const middle = p.states[b.from + 1];
  if (b.focus.every(id => coordinate(start, id) === coordinate(middle, id))) return false;
  const skip = applyMove(start, b.moves[1]);
  return !meets(b, goal, middle) && !meets(b, goal, skip);
}

function identify(p: Plan, from: number, to: number): Beat {
  const prev = p.states[from], next = p.states[to];
  const moves = p.moves.slice(from, to);
  const beat = (aim: Aim, focus: number[], slot?: Slot, key?: Keyhole): Beat =>
    ({ from, to, moves, aim, focus: [...new Set(focus)], slot, key });
  for (const k of p.keyholes) {
    if (from === k.from && to === from + 1) return beat('park', [k.kept, k.occupant, k.added], k.slot, k);
    if (from === k.from + 1 && to === from + 3) return beat('insert', [k.added, k.kept], k.slot, k);
    if (from === k.from + 4 && to === from + 1) return beat('restore', [k.kept, k.added], k.slot, k);
  }
  if (p.detour && from === p.detour.from && to === from + 3) {
    const { slot, changed, kind } = p.detour;
    const landing = cross.filter(e => alignment(next, e) !== undefined && alignment(prev, e) === undefined);
    return beat(kind, [...changed, slot.edge, slot.corner, ...landing], slot);
  }
  const shelter = to === from + 3 && shelterAt(p, from);
  if (shelter) return { ...beat('shelter', [shelter.rider, ...shelter.changed], shelter.slot), shelter };
  const aligned = crossHome(next).filter(e => !atHome(prev, e));
  const finish = p.targets.find(slot => !filled(prev, slot) && filled(next, slot));
  if (finish) return beat('slot', [finish.edge, finish.corner, ...aligned], finish);
  const link = p.bonds.find(b => b.from > from && b.from <= to && !joined(prev, b.slot, b.edge));
  if (link) return beat(link.edge === link.slot.edge ? 'pair' : 'block', [link.edge, link.slot.corner], link.slot);
  if (aligned.length) {
    return beat(aligned.length > 1 && moves.length === 1 && Math.floor(moves[0] / 3) === 3 ? 'align' : 'edge', aligned);
  }
  for (const slot of p.targets) {
    for (const id of [slot.edge, slot.corner]) {
      if (!atHome(prev, id) && atHome(next, id) && p.states.slice(to + 1).every(s => atHome(s, id))) {
        return beat('half', [id, id === slot.edge ? slot.corner : slot.edge], slot);
      }
    }
  }
  // Name the NEW edge, even when the reference edge turned on D first.
  // Looking only at the largest group misses a second group of two.
  for (const id of cross) {
    const d = alignment(next, id);
    if (d === undefined || d < 0 || alignment(prev, id) !== undefined) continue;
    const others = cross.filter(e => e !== id && alignment(next, e) === d);
    if (others.length) {
      const ref = others.findIndex(e => alignment(prev, e) !== undefined);
      if (ref > 0) [others[0], others[ref]] = [others[ref], others[0]];
      return beat('relative', [id, ...others]);
    }
  }
  const down = cross.find(e => alignment(prev, e) === undefined && alignment(next, e) !== undefined
    && p.states.slice(to + 1).every(s => alignment(s, e) !== undefined));
  if (down !== undefined) return beat('bottom', [down]);
  // Work back from the next genuine gain. Of the pieces being moved now,
  // follow the one used soonest, including a corner needed a turn later.
  const pieces = [...cross, ...p.targets.flatMap(x => [x.edge, x.corner])];
  const moved = pieces.filter(id => coordinate(prev, id) !== coordinate(next, id));
  const involved = moved.length ? moved : pieces;
  const meeting = p.bonds.find(link => link.from === to + 1 && moved.includes(link.edge) && moved.includes(link.slot.corner));
  if (meeting) return beat('position', [meeting.edge, meeting.slot.corner], meeting.slot);
  if (moves.length === 1) {
    const reason = skipping(p, from, to);
    if (reason) return beat('position', reason.ids);
  }
  for (let i = to + 1; i < p.states.length; i++) {
    const affected = involved.find(id => atHome(p.states[i], id) || p.bonds.some(b => b.from === i && (b.edge === id || b.slot.corner === id)));
    if (affected !== undefined) return beat('position', [affected]);
  }
  return beat('position', involved.slice(0, 1));
}

export function decisions(plan: Plan, cuts?: number[]) {
  if (!cuts) return partition(plan);
  return cuts.map((end, i) => identify(plan, cuts[i - 1] ?? 0, end));
}

function meets(beat: Beat, target: State, actual: State) {
  const { aim, focus, slot } = beat;
  if (aim === 'pair' || aim === 'block') return joined(actual, slot!, focus[0]);
  if (aim === 'shelter') return joined(actual, slot!);
  if (aim === 'slot' || aim === 'restore') {
    return filled(actual, slot!) && crossHome(target).every(e => atHome(actual, e));
  }
  if (aim === 'bottom') return alignment(actual, focus[0]) !== undefined;
  if (aim === 'half') return atHome(actual, focus[0]);
  if (aim === 'relative') {
    const d = alignment(actual, focus[0]);
    return d !== undefined && focus.every(id => alignment(actual, id) === d);
  }
  if (aim === 'park') {
    // Parking a corner has several good choices. Do not call another
    // working keyhole wrong. This question explicitly names its destination.
    return coordinate(target, beat.key!.occupant) === coordinate(actual, beat.key!.occupant)
      && cross.every(e => coordinate(target, e) === coordinate(actual, e));
  }
  return focus.every(id => coordinate(target, id) === coordinate(actual, id));
}

/** Ask about a specific checkpoint. Discard distractors that also reach it,
 * or that would finish the stage with the exact same remaining moves. */
export function choicesFor(plan: Plan, beat: Beat, fixed?: Slot[]): Choice[] {
  const { moves, from, to } = beat;
  const target = plan.states[to], start = plan.states[from];
  const options: Choice[] = [{ moves, label: formatMoves(moves), correct: true, after: target }];
  const stage = plan.targets.length as Stage;
  function tryOption(variant: number[]) {
    const label = formatMoves(variant);
    if (options.length >= 3 || options.some(o => o.label === label)) return;
    const after = applySequence(start, variant);
    if (meets(beat, target, after) || complete(after, stage, fixed)
        || complete(applySequence(after, plan.moves.slice(to)), stage, fixed)) return;
    options.push({ moves: variant, label, correct: false, after });
  }
  if (beat.aim === 'split' || beat.aim === 'setup') tryOption([plan.detour!.ordinary]);
  if (beat.shelter) tryOption([beat.shelter.ordinary]);
  const pivot = moves.length === 3 ? [1, 0, 2] : moves.map((_, i) => moves.length - 1 - i);
  for (const i of pivot) {
    for (let n = 0; n < 3; n++) {
      const candidate = moves.slice();
      candidate[i] = 3 * Math.floor(moves[i] / 3) + n;
      tryOption(candidate);
    }
  }
  for (let m = 0; m < MOVE_NAMES.length && options.length < 3; m++) tryOption([m]);
  // Stable positions on reload, without always putting the answer first.
  const seed = start.ep.reduce((s, e) => (s * 31 + e) >>> 0, from + 7);
  const correct = options.shift()!;
  options.splice(seed % (options.length + 1), 0, correct);
  return options;
}

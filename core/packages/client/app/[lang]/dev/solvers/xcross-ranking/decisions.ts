import { applyMove, applySequence, formatMoves, INV_MOVE, MOVE_NAMES, type CubieCube } from '@cuberoot/puzzle-solvers/kociemba/cube';
import {
  alignment, atHome, complete, coordinate, cross, crossHome, filled, joined, relative,
  type Slot, type Stage, type State,
} from './geometry';
import { triggerAt, type Detour } from './insertions';
import type { Keyhole, Plan } from './planner';

export type Aim = 'park' | 'insert' | 'restore' | 'split' | 'setup' | 'slot' | 'pair' | 'block' | 'shelter'
  | 'align' | 'relative' | 'edge' | 'position';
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

/** Cut the plan at something a learner can check. Never split a three-move
 * insertion, or hide a borrowed D layer and its restoration in one caption. */
function boundaries(p: Plan) {
  const cuts: number[] = [];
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
  let from = 0;
  while (from < p.moves.length) {
    const crossesBoundary = special.has(from + 1) || special.has(from + 2);
    const unit = special.get(from) ?? (!crossesBoundary && triggerAt(p.moves, from) ? 3 : 0);
    let end = from + unit;
    if (!unit) {
      const prev = p.states[from];
      for (let i = from + 1; i <= p.moves.length; i++) {
        end = i;
        const next = p.states[i];
        if (i - from === 2 || special.has(i) || triggerAt(p.moves, i)
          || p.bonds.some(b => b.from === i)
          || p.targets.some(x => !filled(prev, x) && filled(next, x))
          || relative(next).edges.length > relative(prev).edges.length
          || crossHome(next).length > crossHome(prev).length) break;
      }
      // If only one turn serves the stated goal, asking for both at once
      // makes the other turn a guess. Give that turn its own purpose.
      if (end === from + 2) {
        const { focus } = identify(p, from, end);
        const silent = (i: number) => focus.every(id => coordinate(p.states[i], id) === coordinate(p.states[i + 1], id));
        if (silent(from) || silent(from + 1)) end--;
      }
    }
    cuts.push(end);
    from = end;
  }
  return cuts;
}

function identify(p: Plan, from: number, to: number): Beat {
  const prev = p.states[from], next = p.states[to];
  const moves = p.moves.slice(from, to);
  const beat = (aim: Aim, focus: number[], slot?: Slot, key?: Keyhole): Beat =>
    ({ from, to, moves, aim, focus: [...new Set(focus)], slot, key });
  for (const k of p.keyholes) {
    if (from === k.from && to === from + 1) return beat('park', [k.kept, k.added], k.slot, k);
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
  const link = p.bonds.find(b => b.from > from && b.from <= to);
  if (link) return beat(link.edge === link.slot.edge ? 'pair' : 'block', [link.edge, link.slot.corner], link.slot);
  if (aligned.length) {
    return beat(aligned.length > 1 && moves.length === 1 && Math.floor(moves[0] / 3) === 3 ? 'align' : 'edge', aligned);
  }
  const group = relative(next);
  const added = group.edges.filter(e => alignment(prev, e) === undefined || !group.edges.every(o => alignment(prev, e) === alignment(prev, o)));
  if (group.edges.length > 1 && added.length && group.turn !== -1) {
    const sorted = group.edges.slice().sort((a, b) => Number(coordinate(prev, b) !== coordinate(next, b)) - Number(coordinate(prev, a) !== coordinate(next, a)));
    return beat('relative', sorted);
  }
  // Work back from the next genuine gain. Of the pieces being moved now,
  // follow the one used soonest, including a corner needed a turn later.
  const pieces = [...cross, ...p.targets.flatMap(x => [x.edge, x.corner])];
  const moved = pieces.filter(id => coordinate(prev, id) !== coordinate(next, id));
  const involved = moved.length ? moved : pieces;
  const meeting = p.bonds.find(link => link.from === to + 1 && moved.includes(link.edge) && moved.includes(link.slot.corner));
  if (meeting) return beat('position', [meeting.edge, meeting.slot.corner], meeting.slot);
  // A setup that parks a piece clear of the next face can be discovered
  // by trying that next turn on the unprepared position.
  if (to < p.moves.length) {
    const skipped = applySequence(prev, [p.moves[to]]);
    const sheltered = moved.find(id => coordinate(prev, id) !== coordinate(skipped, id)
      && coordinate(next, id) === coordinate(p.states[to + 1], id));
    if (sheltered !== undefined) return beat('position', [sheltered]);
  }
  for (let i = to + 1; i < p.states.length; i++) {
    const affected = involved.find(id => atHome(p.states[i], id) || p.bonds.some(b => b.from === i && (b.edge === id || b.slot.corner === id)));
    if (affected !== undefined) return beat('position', [affected]);
  }
  return beat('position', involved.slice(0, 1));
}

export function decisions(plan: Plan, cuts = boundaries(plan)) {
  return cuts.map((end, i) => identify(plan, cuts[i - 1] ?? 0, end));
}

function meets(beat: Beat, target: State, actual: State) {
  const { aim, focus, slot } = beat;
  if (aim === 'pair' || aim === 'block') return joined(actual, slot!, focus[0]);
  if (aim === 'shelter') return joined(actual, slot!);
  if (aim === 'slot' || aim === 'restore') {
    return filled(actual, slot!) && crossHome(target).every(e => atHome(actual, e));
  }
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

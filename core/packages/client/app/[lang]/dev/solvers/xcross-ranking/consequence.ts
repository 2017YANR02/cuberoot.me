import { applyMove, applySequence } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { alignment, atHome, coordinate, cross, crossHome, joined, type State } from './geometry';
import { contact, type Link } from './contacts';
import type { Beat } from './decisions';
import type { Plan } from './planner';

export interface Consequence {
  effect: 'keep' | 'connect' | 'home' | 'line' | 'dodge' | 'reach';
  ids: number[];
  withSetup: State;
  without: State;
  suffix: number[];
}

/** A why-question must have a testable answer. Omit the proposed setup
 * and replay exactly the same short continuation. Prefer a piece the
 * student already tracks and a difference they can see on the cube. */
export function skipping(p: Plan, from: number, to: number): Consequence | undefined {
  if (to >= p.moves.length) return;
  const start = p.states[from];
  const pieces = [...cross, ...p.targets.flatMap(s => [s.edge, s.corner])];
  const moved = pieces.filter(id => coordinate(start, id) !== coordinate(p.states[to], id));
  let without = start;
  let first: Consequence | undefined;
  // Prefer evidence within the next three turns. Occasionally the
  // setup waits longer. Follow that piece to its first provable gain
  // instead of inventing an immediate use for it.
  for (let i = to + 1; i <= p.moves.length; i++) {
    if (i > to + 3 && first) return first;
    without = applyMove(without, p.moves[i - 1]);
    const withSetup = p.states[i];
    const result = (effect: Consequence['effect'], ids: number[]): Consequence =>
      ({ effect, ids, withSetup, without, suffix: p.moves.slice(to, i) });
    for (const b of p.bonds) {
      if (b.from > i || joined(without, b.slot, b.edge)) continue;
      const ids = [b.slot.corner, b.edge];
      if (!ids.some(id => moved.includes(id))) continue;
      if (!moved.includes(ids[0])) ids.reverse();
      return result(b.from <= from ? 'keep' : 'connect', ids);
    }
    const solved = moved.find(id => atHome(withSetup, id) && !atHome(without, id));
    if (solved !== undefined) return result('home', [solved]);
    for (const id of moved) {
      if (!cross.includes(id)) continue;
      const d = alignment(withSetup, id);
      if (d === undefined) continue;
      const ref = cross.find(e => e !== id && alignment(withSetup, e) === d
        && (alignment(without, id) === undefined || alignment(without, e) !== alignment(without, id)));
      if (ref !== undefined) return result('line', [id, ref]);
    }
    if (i !== to + 1) continue;
    for (const id of moved) {
      const goes = coordinate(p.states[to], id) !== coordinate(withSetup, id);
      if (goes === (coordinate(start, id) !== coordinate(without, id))) continue;
      first = result(goes ? 'reach' : 'dodge', [id]);
      break;
    }
  }
  return first;
}

export interface Fork {
  link: Link;
  suffix: number[];
}

/** Stop at the first observable difference. One branch can lose a
 * connection OR miss an additional one. Never call both a split. */
function afterJoin(plan: Plan, plain: State, to: number): Fork | undefined {
  let left = plain;
  for (let i = to; i < Math.min(to + 3, plan.moves.length); i++) {
    left = applyMove(left, plan.moves[i]);
    const link = plan.bonds.find(b => b.from <= i + 1 && !joined(left, b.slot, b.edge)
      && joined(plain, b.slot, b.edge) === joined(plan.states[to], b.slot, b.edge));
    if (link) return { link, suffix: plan.moves.slice(to, i + 1) };
  }
}

/** Some one-turn joins really do work. Compare them to the longer
 * route by replaying the identical suffix, not by assuming the shorter
 * start is a mistake. */
export function shorterJoin(plan: Plan, beat: Beat) {
  if (beat.moves.length < 2 || !beat.slot || (beat.aim !== 'block' && beat.aim !== 'pair')) return;
  const { slot, from, to, focus } = beat;
  const edge = focus[0];
  const { turn } = contact(plan.states[from], { slot, edge });
  if (turn === undefined) return;
  const plain = applyMove(plan.states[from], turn);
  const stop = plan.states[to];
  const dropped = plan.bonds.find(b => b.from <= from && !joined(plain, b.slot, b.edge));
  const gained = cross.filter(e => atHome(stop, e) && !atHome(plain, e));
  const changed = [slot.corner, ...dropped ? [dropped.edge] : gained];
  const extra = dropped && dropped.slot !== slot ? [dropped.slot.corner] : [];
  const end = applySequence(plain, plan.moves.slice(to));
  const missed = [...cross, ...plan.targets.flatMap(s => [s.edge, s.corner])].find(id => !atHome(end, id));
  const fork = !dropped && crossHome(stop).length <= crossHome(plain).length && missed !== undefined
    ? afterJoin(plan, plain, to) : undefined;
  return { turn, slot, edge, plain, stop, dropped, gained, fork, changed: [...changed, edge, ...extra], missed };
}
export type Shortcut = NonNullable<ReturnType<typeof shorterJoin>>;

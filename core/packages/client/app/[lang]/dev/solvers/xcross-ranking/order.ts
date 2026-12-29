import { applyMove, applySequence } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { atHome, coordinate, cross, crossHome, filled, type Slot, type State } from './geometry';
import { triggerAt } from './insertions';
import type { Plan } from './planner';

export interface OrderPuzzle {
  kind: 'borrow' | 'wait';
  slot: Slot;
  from: number;
  kept: number;
  added: number;
  bottom: number;
  right: number[];
  plain: number[];
  aligned: number;
  before: State;
  after: State;
  miss: State;
}

/** Two *different* lessons. Keyhole moves D out of the way and back.
 * A delayed alignment does no extra moves at all. Only show it when
 * swapping the order actually changes whether this slot gets solved. */
export function orderPuzzle(p: Plan): OrderPuzzle | undefined {
  const { states, moves } = p;
  for (const key of p.keyholes) {
    const { slot, from, kept, added } = key;
    const before = states[from], after = states[from + 5];
    const plain = moves.slice(from + 1, from + 4);
    const miss = applySequence(before, plain);
    if (filled(miss, slot)) continue;
    return { kind: 'borrow', slot, from, kept, added, bottom: moves[from], right: moves.slice(from, from + 5),
      plain, aligned: crossHome(before).length, before, after, miss };
  }
  for (let i = moves.length - 1; i > 0; i--) {
    const bottom = moves[i];
    if (bottom < 9 || bottom > 11) continue;
    const after = states[i + 1];
    if (crossHome(after).length < 2 || crossHome(after).length <= crossHome(states[i]).length) continue;
    for (const slot of p.targets) {
      if (!filled(after, slot) || filled(states[i], slot)) continue;
      for (let from = Math.max(0, i - 3); from < i; from++) {
        if (i - from === 3 && !triggerAt(moves, from)) continue;
        const insert = moves.slice(from, i);
        if (insert.some(m => m >= 9 && m <= 11)) continue;
        const before = states[from], early = applyMove(before, bottom);
        const aligned = crossHome(early).length;
        if (aligned < 2 || aligned <= crossHome(before).length || filled(early, slot)) continue;
        // The parked piece must be ready for the bottom turn AND stay
        // still through every move used to bring in the other piece.
        const kept = [slot.corner, slot.edge].find(id => atHome(early, id)
          && states.slice(from + 1, i + 1).every(s => coordinate(before, id) === coordinate(s, id)));
        if (kept === undefined) continue;
        const added = kept === slot.corner ? slot.edge : slot.corner;
        const miss = applySequence(early, insert);
        if (filled(miss, slot)) continue;
        return { kind: 'wait', slot, from, kept, added, bottom,
          right: [...insert, bottom], plain: [bottom, ...insert], aligned, before, after, miss };
      }
    }
  }
}

/** Avoid a silent claim that both orders solve exactly the same cross. */
export const sameCross = (q: Pick<OrderPuzzle, 'miss' | 'after'>) => cross.every(e => coordinate(q.miss, e) === coordinate(q.after, e));

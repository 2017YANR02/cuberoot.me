import { applyMove, INV_MOVE, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import type { Link } from './contacts';
import { alignment, atHome, brokenSpacing, cross, crossHome, filled, joined, location, slots, type State } from './geometry';
import type { Plan } from './planner';

/** Where must each edge wait for a particular bottom turn? Rewind from
 * home so the child's viewpoint never changes the answer. */
export function waitingSide(id: number, bottom: number) {
  return location(applyMove(solvedCubie(), INV_MOVE[bottom]), id)[1];
}

/** Both orders are played on the actual cube. Taking the D turn now
 * must work for the original group. Waiting must bring another edge
 * home without breaking the chosen block or taking apart a solved slot. */
export function bringOneMore(before: State, bottom: number, keep: Link[], chosen?: number) {
  if (bottom < 9 || bottom > 11 || crossHome(before).length) return;
  const waiting = cross.filter(id => alignment(before, id) === bottom);
  if (!waiting.length || waiting.length === 4) return;
  const options = cross.filter(id => !waiting.includes(id));
  const solved = slots.filter(s => filled(before, s));
  const safe = (state: State) => keep.every(b => joined(state, b.slot, b.edge)) && solved.every(s => filled(state, s));
  const early = applyMove(before, bottom);
  if (!safe(early)) return;
  for (let move = chosen ?? 3; move <= (chosen ?? 17); move++) {
    if (move < 3 || (move >= 9 && move <= 11)) continue;
    const after = applyMove(before, move);
    const id = options.find(e => alignment(after, e) === bottom);
    if (id === undefined || !safe(after) || waiting.some(e => alignment(after, e) !== bottom)) continue;
    // Do not recommend displacing another group which already shares
    // a different offset, even if it is not at home yet.
    if (brokenSpacing(before, after)) continue;
    const finish = applyMove(after, bottom);
    const reversed = applyMove(early, move);
    if (!safe(finish) || !atHome(finish, id) || !waiting.every(e => atHome(finish, e))
        || [id, ...waiting].every(e => atHome(reversed, e))) continue;
    return { id, move, bottom, waiting, options, before, after, finish };
  }
}

export type SpacingPuzzle = NonNullable<ReturnType<typeof bringOneMore>>;

/** Stop once per route. Only ask about a D move the learner will
 * actually make, with all the same edges still in order at that time. */
export function spacingPuzzle(p: Plan, candidates: number[]) {
  for (const from of candidates) {
    const move = p.moves[from];
    if (move < 3 || (move >= 9 && move <= 11)) continue;
    const next = p.moves.slice(from + 1, from + 4).findIndex(m => m >= 9 && m <= 11);
    if (next < 0) continue;
    const at = from + 1 + next;
    const quiz = bringOneMore(p.states[from], p.moves[at], p.bonds.filter(b => b.from <= from), move);
    if (quiz && quiz.options.length > 1 && [quiz.id, ...quiz.waiting].every(id => p.states.slice(from + 1, at + 1)
      .every(s => alignment(s, id) === quiz.bottom))) return { ...quiz, from };
  }
}

import { applyMove, applySequence, FACE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { contact, liveLinks, type Link } from './contacts';
import { atHome, brokenSpacing, cross, crossHome, faces, filled, joined, location, slotsHome, stickers, type Slot, type State } from './geometry';
import type { Plan } from './planner';

/** Two bonds at one corner form an L. Their edges share exactly one
 * colour. Its current face is the only one that carries all three
 * pieces. The other two corner faces each break one bond. The faces
 * missing the corner move none of the three. So while the L stays
 * together its common colour can NEVER change which face it is on. */
export function elbowAt(s: State, slot: Slot) {
  const edges = [slot.edge, ...slot.neighbours].filter(id => joined(s, slot, id));
  if (edges.length !== 2) return;
  const colour = faces(edges[0]).find(f => faces(edges[1]).includes(f))!;
  const ids = [slot.corner, ...edges];
  const common = ids.map(id => stickers(id)[faces(id).indexOf(colour)]);
  const face = location(s, slot.corner)[faces(slot.corner).indexOf(colour)];
  const home = (state: State) => ids.every(id => atHome(state, id));
  const options = location(s, slot.corner);
  const solved = home(s);
  const first = FACE_NAMES.indexOf(face) * 3;
  const direct = solved || colour !== face ? undefined :
    [first, first + 1, first + 2].find(m => home(applyMove(s, m)));
  return { slot, ids, edges, colour, face, options, common, solved, direct, start: s };
}
export type Elbow = NonNullable<ReturnType<typeof elbowAt>>;

/** Before dropping an edge that could go home now, can it catch the
 * existing pair? Its shared colour must already face its own centre.
 * Verify the join AND the one-turn landing against the existing work. */
export function growElbow(s: State, keep: Link, edge: number) {
  const { slot } = keep;
  if (edge === keep.edge || !slot.neighbours.includes(edge) || !joined(s, slot, keep.edge)) return;
  const next = contact(s, { slot, edge });
  if (next.turn === undefined) return;
  const after = applyMove(s, next.turn);
  const elbow = elbowAt(after, slot);
  if (!elbow || elbow.direct === undefined) return;
  const before = liveLinks(s), home = slotsHome(s), placed = crossHome(s);
  const safe = (state: State) => before.every(b => joined(state, b.slot, b.edge))
    && placed.every(e => atHome(state, e)) && home.every(t => filled(state, t))
    && brokenSpacing(s, state) === undefined;
  if (!safe(after) || !safe(applyMove(after, elbow.direct))) return;
  return { next, turn: next.turn, elbow };
}

/** Once the second connection is stable, ask immediately before the
 * L has to travel. A spacing question can take the earlier turn.
 * Put the single direct turn first and replay all the other turns in
 * the SAME order. Only claim a benefit when an actual piece misses. */
export function elbowLesson(plan: Plan, from: number) {
  for (const slot of plan.targets) {
    const bonds = plan.bonds.filter(b => b.slot === slot);
    if (!bonds[1] || bonds[1].from > from) continue;
    const elbow = elbowAt(plan.states[from], slot);
    if (!elbow || elbow.direct === undefined) continue;
    const { ids, face, direct, start } = elbow;
    const to = plan.states.findIndex((s, i) => i > from && ids.every(id => atHome(s, id)));
    if (to < 0) continue;
    const right = plan.moves.slice(from, to);
    const others = right.filter(m => FACE_NAMES[Math.floor(m / 3)] !== face);
    const plain = [direct, ...others];
    const miss = applySequence(start, plain), after = plan.states[to];
    const extra = [...cross, ...plan.targets.flatMap(t => [t.corner, t.edge])]
      .find(e => !ids.includes(e) && atHome(after, e) && !atHome(miss, e));
    const comparison = extra !== undefined && right.length <= 4 && ids.every(id => atHome(miss, id))
      ? { extra, plain, right, miss, after } : undefined;
    if (comparison || FACE_NAMES[Math.floor(right[0] / 3)] === face) return { elbow, comparison };
  }
}

export type ElbowLesson = NonNullable<ReturnType<typeof elbowLesson>>;

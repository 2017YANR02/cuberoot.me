import {
  applyMove, formatMoves, INV_MOVE, MOVE_NAMES, parseMoves, solvedCubie,
} from '@cuberoot/puzzle-solvers/kociemba/cube';
import {
  complete, coordinate, cross, crossHome, filled, fixedSlots, joined, location, moveTable, normalizeInput, slotCombo, slots, slotsHome, trace,
  type Position, type Slot, type Stage, type State,
} from './geometry';
import { tokenizeMoves } from '@cuberoot/shared/alg-notation';
import { orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { rotateMovesToFrame } from '@cuberoot/shared/timer/scramble-variants';
import { extendPlan, fold, originalFrame, triggerAt } from './insertions';
import { hasIdleTurn, inspect, type Lesson, type Plan } from './planner';

/** A shorter route can be an exact before/after comparison or just a
 * simpler way to solve the cross. The latter is useful, but it does not
 * justify promising that only one section needs to change. */
export function simplerPlan(lesson: Lesson) {
  const { guide, pos, stage, simpleCross } = lesson;
  if (!stage || !guide.moves.length) return null;
  if (lesson.bridge) return lesson.bridge.result === 'free' ? null : lesson.bridge.base;
  const base = guide.detour?.base ?? guide.insertion?.base;
  const slot = guide.detour?.slot.name ?? guide.insertion?.slot;
  if (base) return inspect(pos.start, parseMoves(base), guide.targets.filter(t => t.name !== slot));
  if (!simpleCross?.moves.length || complete(simpleCross.states.at(-1)!, stage, lesson.fixed)) return null;
  return simpleCross;
}

export function changeToStudy(lesson: Lesson, base: Plan | null) {
  if (!base || base.targets.length + 1 !== lesson.stage || lesson.bridge?.result === 'other') return;
  const edit = editBetween(base, lesson.guide);
  if (!edit || !edit.moved.length || edit.from === edit.to || edit.oldTo - edit.from > 2) return;
  return edit;
}

/** Ask where to pause an original half turn, before pointing out the edit.
 * Only offer this question when a connected pair genuinely rides up together
 * and exactly one of the original half turns can lift it, in either direction. */
export function findHalfTurns(base: Plan, plan: Plan) {
  const edit = editBetween(base, plan);
  if (!edit || edit.oldTo - edit.from !== 1 || edit.to - edit.from !== 3) return;
  const { from, extra } = edit;
  const first = plan.moves[from], side = base.moves[from];
  if (side % 3 !== 1 || Math.abs(first - side) !== 1 || first !== plan.moves[from + 2] || plan.moves[from + 1] >= 3) return;
  const ids = [extra.edge, extra.corner];
  const onTop = (s: State) => ids.every(id => location(s, id).includes('U'));
  if (!joined(base.states[from], extra) || onTop(base.states[from])) return;
  if (!joined(plan.states[from + 1], extra) || !onTop(plan.states[from + 1])) return;
  if (!ids.every(id => coordinate(plan.states[from + 2], id) === coordinate(plan.states[edit.to], id))) return;
  let start = from;
  while (start && joined(base.states[start - 1], extra) && !onTop(base.states[start - 1])) start--;
  const halves = base.moves.flatMap((move, at) => {
    const before = base.states[at];
    if (at < start || move % 3 !== 1 || !joined(before, extra) || onTop(before)) return [];
    const turns = [move - 1, move + 1].map(m => {
      const after = applyMove(before, m);
      const lifted = joined(after, extra) && onTop(after);
      return { move: m, after, lifted };
    });
    const still = turns.every(o => ids.every(id => coordinate(o.after, id) === coordinate(before, id)));
    return [{ at, move, before, turns, still }];
  });
  if (halves.length < 2 || halves.length > 5 || halves.filter(h => h.turns.some(o => o.lifted)).length !== 1) return;
  return { start, ids, extra, halves };
}

export type HalfTurns = NonNullable<ReturnType<typeof findHalfTurns>>;

/** Determine what the student actually has to rethink. Compare positions
 * just before the unchanged suffix, not matching characters in notation. */
export function editBetween(base: Plan, plan: Plan) {
  const a = base.moves, b = plan.moves;
  let from = 0;
  while (from < a.length && a[from] === b[from]) from++;
  let oldTo = a.length, to = b.length;
  while (oldTo > from && to > from && a[oldTo - 1] === b[to - 1]) { oldTo--; to--; }
  const extra = plan.targets.find(s => !base.targets.includes(s));
  if (!extra || !base.targets.every(s => plan.targets.includes(s))) return;
  const changed = (piece: number) => coordinate(base.states[oldTo], piece) !== coordinate(plan.states[to], piece);
  if (cross.some(changed) || base.targets.some(s => changed(s.corner) || changed(s.edge))) return;
  return { from, oldTo, to, extra, moved: [extra.edge, extra.corner].filter(changed) };
}

// Index at most three turns on either side of a meeting point. Each tracked
// cubie has 24 coordinates. 24^8 is below Number.MAX_SAFE_INTEGER, so this
// is an exact key for four cross edges and up to two F2L slots.
const turns = MOVE_NAMES.map((_, i) => i);
const pairs = turns.flatMap(a => turns.filter(b => Math.floor(a / 3) !== Math.floor(b / 3)).map(b => [a, b]));
const paths = [[], ...turns.map(m => [m]), ...pairs];
let extended: { left: number[][]; right: number[][] } | undefined;

function deeperPaths() {
  if (extended) return extended;
  const left = pairs.flatMap(([a, b]) => turns
    .filter(c => Math.floor(c / 3) !== Math.floor(b / 3))
    .map(c => [a, b, c]));
  extended = { left, right: [...pairs, ...left] };
  return extended;
}

function codes(ids: number[], before: State, after: State, needed: State) {
  const steps = ids.map(moveTable);
  const start = ids.map(id => coordinate(before, id));
  // Only the extra pair is new. All other pieces must return to *exactly*
  // where the original solution placed them at this boundary.
  const end = ids.map((id, i) => coordinate(i >= ids.length - 2 ? needed : after, id));
  return (moves: number[], reverse: boolean) => {
    let key = 0;
    for (let j = 0; j < ids.length; j++) {
      const table = steps[j];
      let c = reverse ? end[j] : start[j];
      if (reverse) {
        for (let i = moves.length - 1; i >= 0; i--) c = table[INV_MOVE[moves[i]]][c];
      } else {
        for (const m of moves) c = table[m][c];
      }
      key = key * 24 + c;
    }
    return key;
  };
}

/** Keep all but at most two consecutive original turns. An edit can
 * insert a move between the two halves of F2, take a pair on a ride, or
 * put a solved corner out of the way while its partner is inserted. */
function replacements(base: Plan, cap: number, open: Slot[], emit: (moves: number[], extra: Slot) => void, longer = false) {
  const { moves, states, targets } = base;
  if (longer && cap < moves.length + 3) return;
  const parts = longer ? deeperPaths() : { left: paths, right: paths };
  const split = longer ? 3 : 2;
  const locked = [...cross, ...targets.flatMap(s => [s.edge, s.corner])];
  let needed = solvedCubie();
  for (let end = moves.length; end >= 0; end--) {
    for (let start = end; start >= Math.max(0, end - 2); start--) {
      const limit = cap - moves.length + end - start;
      if (limit < (longer ? 5 : 1)) continue;
      for (const extra of open) {
        const code = codes([...locked, extra.edge, extra.corner], states[start], states[end], needed);
        const left = new Map<number, number[][]>();
        for (const path of parts.left) {
          if (path.length > limit) break;
          const key = code(path, false);
          const seen = left.get(key);
          if (seen) seen.push(path);
          else left.set(key, [path]);
        }
        // First try 1–4 moves with a 2+2 split. Only if those and the
        // familiar insertions fail, try the two longer shapes 3+2 and 3+3.
        for (const right of parts.right) {
          if (right.length && right.length + split > limit) break;
          const matches = left.get(code(right, true));
          if (!matches) continue;
          for (const first of matches) {
            if (!first.length || (right.length && first.length < split)) continue;
            const route = [...moves.slice(0, start), ...first, ...right, ...moves.slice(end)];
            if (fold(route).length === route.length) emit(route, extra);
          }
        }
      }
    }
    if (end) needed = applyMove(needed, INV_MOVE[moves[end - 1]]);
  }
}

export function oneChange(base: Plan, maxLength: number, fixed?: Slot[]) {
  const stage = (base.targets.length + 1) as Stage;
  if (stage > 2 || base.moves.length > maxLength + 2) return;
  const seen = new Set<string>();
  let best: Plan | undefined, cost = Infinity;
  function consider(moves: number[], extra: Slot) {
    if (moves.length > maxLength) return;
    if (fixed && !fixed.includes(extra)) return;
    const key = formatMoves(moves) + '/' + extra.name;
    if (seen.has(key)) return;
    seen.add(key);
    const plan = inspect(base.states[0], moves, [...base.targets, extra]);
    if (!plan || plan.states.slice(0, -1).some(s => complete(s, stage, fixed))) return;
    const edit = editBetween(base, plan);
    if (!edit || !edit.moved.length) return;
    const { from, oldTo, to } = edit;
    if (oldTo - from > 2 || to === from) return;
    // A visually familiar trigger can have an unnecessary closing move.
    // Never teach a new turn that does nothing to any target piece.
    if (hasIdleTurn(plan, from, to)) return;
    const size = to - from;
    const simple = size < 3 || triggerAt(moves, from) || plan.detour?.from === from || plan.keyholes.some(k => k.from === from);
    const afterCross = plan.crossAt < moves.length && !filled(plan.states[plan.crossAt], extra);
    const effort = plan.score + (oldTo - from) * 0.6 + size * 0.3 + (simple ? 0 : 1.4) + (afterCross ? 2 : 0);
    if (effort < cost) { best = plan; cost = effort; }
  }
  const open = (fixed ?? slots).filter(s => !base.targets.includes(s));
  replacements(base, maxLength, open, consider);
  // Includes longer familiar patterns such as borrowing and undoing D.
  extendPlan(base, maxLength, (moves, targets) => consider(moves, targets[targets.length - 1]));
  if (!best) replacements(base, maxLength, open, consider, true);
  return best;
}

export type Proposal = { via: string; keep: string };

/** An alg typed at the desk uses the displayed bottom and front. A copied
 * alg may also include the full initial rotation from white-up, green-front.
 * Store moves in the same default frame as timer slots and link parameters. */
export function readProposal(pos: Position, text: string, stage: Stage, fixed?: Slot[]) {
  if (!stage || text.length > 512) return { error: 'syntax' } as const;
  const { moves, junk } = tokenizeMoves(text);
  if (junk.length) return { error: 'syntax' } as const;
  const frame: string[] = [];
  while (moves.length && /^[xyz]2?'?$/.test(moves[0].raw)) frame.push(moves.shift()!.raw.replace("2'", '2'));
  // Do not let scramble normalisation silently change a student's own
  // sequence into equivalent slice, wide or rotation-free notation.
  if (moves.some(m => !/^[URFDLB]2?'?$/.test(m.raw))) return { error: 'syntax' } as const;
  const turns = normalizeInput(moves.map(m => m.raw).join(' '));
  if (!turns || frame.length > 4) return { error: 'syntax' } as const;
  const held = frame.every(m => m[0] === 'y') ? [pos.orientation, ...frame].filter(Boolean).join(' ') : frame.join(' ');
  if (orientedFaceColors(held).D !== pos.colors.D) return { error: 'bottom' } as const;
  const via = rotateMovesToFrame(originalFrame(held, turns), pos.orientation);
  const last = trace(pos.start, parseMoves(via)).at(-1)!;
  const edges = crossHome(last).length;
  if (edges !== 4) return { error: 'edges', edges } as const;
  if (stage === 1) return { via, keep: '' } as const;
  const ready = slotsHome(last);
  const keep = ready.find(slot => !fixed || fixed.includes(slot));
  if (!keep) return { error: 'slot' } as const;
  return { via, keep: slotCombo([keep]) } as const;
}

/** A shared URL is untrusted. Only teach from a base we can physically
 * replay on this exact scramble, bottom and old slot. */
export function buildOn(lesson: Lesson, via: string, keep: string): Lesson {
  if (!via || !lesson.stage || !lesson.guide.moves.length) return lesson;
  const previous = lesson.stage === 1 ? [] : fixedSlots(keep, 1);
  const alg = normalizeInput(via);
  if (!previous || !alg || (lesson.fixed && previous.some(s => !lesson.fixed!.includes(s)))) return lesson;
  const base = inspect(lesson.pos.start, parseMoves(alg), previous);
  if (!base) return lesson;
  const extra = slotsHome(base.states.at(-1)!).find(s => !previous.includes(s) && (!lesson.fixed || lesson.fixed.includes(s)));
  const cap = lesson.min + 3;
  if (extra && base.moves.length > cap) return { ...lesson, bridge: { base, result: 'other' } };
  const withFree = extra && inspect(lesson.pos.start, base.moves, [...previous, extra]);
  const guide = withFree ?? oneChange(base, cap, lesson.fixed);
  if (!guide) return { ...lesson, bridge: { base, result: 'other' } };
  const same = (p: Plan) => formatMoves(p.moves) === formatMoves(guide.moves);
  const shortest = same(lesson.shortest) ? guide : lesson.shortest;
  const alternative = [lesson.guide, lesson.alternative].find(p => p && !same(p) && p !== lesson.shortest);
  return {
    ...lesson, guide, shortest, alternative, bridge: { base, result: withFree ? 'free' : 'edit' },
  };
}

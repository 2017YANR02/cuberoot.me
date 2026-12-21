import { applySequence, formatMoves, invertSequence, parseMoves, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { rotateMovesToFrame, Y_ROT_LABEL } from '@cuberoot/shared/timer/scramble-variants';
import { atHome, coordinate, crossHome, filled, joined, location, normalizeInput, slots, slotsHome, type Slot, type State } from '../dev/solvers/xcross-ranking/geometry';
import { space } from '../dev/solvers/xcross-ranking/forecast';
import { extendPlan, fold, triggers } from '../dev/solvers/xcross-ranking/insertions';
import { turnSlots } from '../dev/solvers/xcross-ranking/holding';
import practice from '../tutorial/f2l/data/practice-algs.json';

export const pieces = (slot: Slot) => [slot.corner, slot.edge];
export const stages = ['foreign', 'standard', 'top', 'paired', 'solved'] as const;
export type PairStage = typeof stages[number];
const up = (state: State, piece: number) => location(state, piece).includes('U');

export function pairStage(state: State, slot: Slot): PairStage {
  if (filled(state, slot)) return 'solved';
  const corner = up(state, slot.corner), edge = up(state, slot.edge);
  if (corner && edge) return joined(state, slot) ? 'paired' : 'top';
  if ((corner || space(state, slot.corner) === slot.corner)
    && (edge || space(state, slot.edge) === slot.edge)) return 'standard';
  return 'foreign';
}

export const rank = (s: State, slot: Slot) => stages.indexOf(pairStage(s, slot));
export const remaining = (s: State) => slots.filter(x => !filled(s, x));
export const pairKey = (s: State, x: Slot) => coordinate(s, x.corner) * 24 + coordinate(s, x.edge);

type Entry = { name: string; moves: number[] };
const catalog = new Map<string, Map<number, Entry[]>>();

/** The same 41 cases as the F2L tutorial. Index their verified solutions in the
 * classroom's coordinates. A solution also has to return the other slots and
 * the cross, including on a change of grip or a nontrivial U adjustment. */
function indexFor(slot: Slot) {
  const cached = catalog.get(slot.name);
  if (cached) return cached;
  const index = new Map<number, Entry[]>();
  const front = slots.find(x => x.name === 'FR')!;
  const yaw = Y_ROT_LABEL.findIndex((_, n) => turnSlots([front], n)[0] === slot);
  for (const { name, algs } of practice.cases) for (const { alg } of algs) {
    const plain = normalizeWcaScramble(alg);
    if (!plain) continue;
    const route = parseMoves(rotateMovesToFrame(plain, Y_ROT_LABEL[yaw]));
    const from = applySequence(solvedCubie(), invertSequence(route));
    if (crossHome(from).length !== 4 || remaining(from).some(x => x !== slot) || filled(from, slot)) continue;
    for (const auf of [[], [0], [1], [2]]) {
      const moves = fold([...auf, ...route]);
      const key = pairKey(applySequence(from, invertSequence(auf)), slot);
      const list = index.get(key) ?? [];
      if (!list.some(e => formatMoves(e.moves) === formatMoves(moves))) list.push({ name, moves });
      index.set(key, list);
    }
  }
  catalog.set(slot.name, index);
  return index;
}

export function standardCase(s: State, slot: Slot) {
  return indexFor(slot).get(pairKey(s, slot))?.[0]?.name;
}

export type Insertion = { moves: number[]; end: State; slot: Slot };

/** Free-form insertions are checked from the learner's actual checkpoint,
 * not against a list of strings. Count even redundant turns in the budget. */
export function tryInsertion(start: State, slot: Slot, raw: string, max: number) {
  const alg = normalizeInput(raw);
  if (!alg) return { error: 'syntax' } as const;
  const moves = parseMoves(alg);
  const end = applySequence(start, moves);
  if (crossHome(end).length !== 4) return { error: 'cross' } as const;
  const lost = slotsHome(start).find(x => !filled(end, x));
  if (lost) return { error: 'lost', lost } as const;
  if (!filled(end, slot)) return { error: 'slot' } as const;
  if (moves.length > max) return { error: 'budget', length: moves.length } as const;
  return { moves, end, slot };
}

/** Start at a real cross. Each misplaced target may need one extraction.
 * Try only triggers from Cross Lab which free a target without burying the
 * other one. An optional setup on a standard case yields a second route. */
export function insertions(start: State, slot: Slot): Insertion[] {
  if (filled(start, slot) || crossHome(start).length !== 4) return [];
  const keep = slotsHome(start);
  const table = indexFor(slot);
  const paths = new Map<string, Insertion>();
  function offer(moves: number[]) {
    const line = fold(moves);
    const key = formatMoves(line);
    if (paths.has(key)) return;
    const end = applySequence(start, line);
    if (crossHome(end).length === 4 && filled(end, slot) && keep.every(x => filled(end, x))) {
      paths.set(key, { moves: line, end, slot });
    }
  }
  const buried = (s: State) => pieces(slot).filter(id => !up(s, id) && space(s, id) !== id);
  function visit(s: State, before: number[]) {
    if (filled(s, slot)) { offer(before); return; }
    const wrong = buried(s);
    for (const entry of table.get(pairKey(s, slot)) ?? []) offer([...before, ...entry.moves]);
    if (!wrong.length && before.length) return;
    for (const trigger of triggers) {
      const after = applySequence(s, trigger);
      if (wrong.length ? buried(after).length >= wrong.length :
        buried(after).length || pairKey(s, slot) === pairKey(after, slot)) continue;
      visit(after, [...before, ...trigger]);
    }
  }
  visit(start, []);
  // A half slot can borrow space with D, a trigger and the inverse D.
  // Reuse the classroom's insertions, including an optional initial U.
  if (pieces(slot).some(id => atHome(start, id))) {
    extendPlan({ moves: [], states: [start], targets: keep }, 6, (moves, _, proof) => {
      if (proof.slot === slot.name) offer(moves);
    });
  }
  return [...paths.values()].sort((a, b) => a.moves.length - b.moves.length);
}

export type Relay = { current: Slot; next?: Slot; choices: Insertion[]; best: number[]; min: number };

/** A genuine trade-off requires a better result for the same next pair.
 * Merely spending more moves on a tie is not an extra-move lesson. */
export function comparisonKind(q: Relay) {
  if (q.choices.length < 2 || q.best.length !== 1) return;
  if (q.choices[q.best[0]].moves.length > q.min) return 'extra';
  if (q.choices.every(path => path.moves.length === q.min)) return 'same';
}

/** Prefer a pair the learner can see on top already. Among paths within the
 * chosen move allowance, compare outcomes for ONE fixed next pair. */
export function relay(s: State, allowance: number, chosen?: Slot, following?: Slot, kind?: 'extra' | 'same'): Relay | undefined {
  let result: Relay | undefined;
  let score = -Infinity;
  const open = remaining(s);
  for (const current of open) {
    if (chosen && current !== chosen) continue;
    const routes = insertions(s, current);
    if (!routes.length) continue;
    const min = routes[0].moves.length;
    const available = routes.filter(x => x.moves.length <= min + allowance);
    if (open.length === 1) return kind ? undefined : { current, choices: [available[0]], best: [0], min };
    for (const next of open) {
      if (current === next || (following && next !== following)) continue;
      const value = (r: Insertion) => rank(r.end, next);
      const best = available.reduce((a, b) => value(b) > value(a) ? b : a);
      const other = available.find(r => value(r) < value(best))
        ?? available.find(r => pairKey(r.end, next) !== pairKey(best.end, next));
      const gain = other ? value(best) - value(other) : 0;
      const weight = (gain ? 100 : other ? 15 : 0) + (rank(s, next) >= 2 ? 16 : 0)
        + rank(s, current) * 2 + value(best) * 4 - min - (best.moves.length - min);
      if (weight <= score) continue;
      const choices = other ? [other, best] : [best];
      // A deterministic order keeps shared exercises identical without making
      // "always choose B" a strategy.
      if ((pairKey(s, current) + pairKey(s, next)) % 2) choices.reverse();
      const question = { current, next, choices, min,
        best: choices.flatMap((r, i) => value(r) === value(best) ? [i] : []) };
      if (kind && comparisonKind(question) !== kind) continue;
      result = question;
      score = weight;
    }
  }
  return result;
}

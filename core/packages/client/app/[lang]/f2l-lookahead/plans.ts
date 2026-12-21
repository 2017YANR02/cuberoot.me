import { formatMoves, invertSequence, parseMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import {
  complete, coordinate, cross, filled, joined, location, position, slots, slotsHome, trace,
  type Bottom, type Position, type Slot, type State,
} from '../dev/solvers/xcross-ranking/geometry';
import { drills, readDrill } from '../dev/solvers/xcross-ranking/drills';
import { actions, deqing, firstEight, lastTwo, redGreen } from '../dev/solvers/xcross-ranking/deqing';
import { fold, originalFrame } from '../dev/solvers/xcross-ranking/insertions';
import { inspect, type Plan } from '../dev/solvers/xcross-ranking/planner';
import { placeEdge } from '../dev/solvers/xcross-ranking/oneEdge';
import { insertions, pairStage, pieces, remaining } from './pairs';

export const topics = ['pivot', 'track', 'relay', 'compare'] as const;
export type Topic = typeof topics[number];
export type Course = {
  pos: Position;
  cross: Plan;
  alternatives: Plan[];
  combined: Plan[];
  example?: Topic;
  personal?: boolean;
};

function examplePosition(setup: string, bottom: Bottom) {
  return position(originalFrame(position('', bottom).orientation, setup), bottom);
}

export function example(topic: Topic): Course {
  const fromCourse = (id: string) => readDrill(drills.find(d => d.id === id)!).lesson;
  if (topic === 'compare') {
    const { pos, guide } = fromCourse('compare');
    const ordinary = inspect(pos.start, guide.moves.slice(0, guide.crossAt), [])!;
    return { pos, cross: ordinary, alternatives: [], combined: [fromCourse('split').guide], example: topic };
  }
  if (topic === 'pivot') {
    const baseline = inspect(deqing.pos.start, parseMoves(firstEight + ' ' + lastTwo), [redGreen])!;
    return { pos: deqing.pos, cross: baseline, alternatives: [], combined: [], example: topic };
  }
  const line = topic === 'track' ? parseMoves("F R2 D' L B'") : [];
  const setup = topic === 'track'
    ? "R U R' L' U2 L B' U' B R' U2 R " + formatMoves(invertSequence(line))
    : formatMoves(invertSequence(parseMoves("U R U' R' U' L' U L U' R' U R")));
  const pos = examplePosition(setup, topic === 'track' ? 'R' : 'Y');
  return { pos, cross: inspect(pos.start, line, [])!, alternatives: [], combined: [], example: topic };
}

// The classroom's constructive lesson works even when the WASM worker cannot load.
export function byHand(pos: Position): Plan {
  const moves: number[] = [];
  let state = pos.start;
  for (const id of cross) {
    const leg = placeEdge(state, id);
    moves.push(...leg.moves);
    state = leg.states.at(-1)!;
  }
  return inspect(pos.start, fold(moves), [])!;
}

export function shortestInsert(s: State) {
  return remaining(s).map(slot => insertions(s, slot)[0]).filter(Boolean)
    .sort((a, b) => a.moves.length - b.moves.length)[0];
}

/** When the cross is already there, use the very next F2L insertion as the
 * observation interval. Do not substitute an unrelated scramble. */
export function observation(course: Course) {
  const { pos, cross: plan } = course;
  if (plan.moves.length) return plan;
  const insert = shortestInsert(pos.start);
  return insert ? inspect(pos.start, insert.moves, [insert.slot])! : plan;
}

export function route(start: State, moves: number[]) {
  const states = trace(start, moves);
  return { moves, states, end: states.at(-1)! };
}
export type Route = ReturnType<typeof route>;

export function movingSteps(line: Pick<Route, 'states' | 'moves'>, id: number) {
  return line.moves.flatMap((_, i) => coordinate(line.states[i], id) === coordinate(line.states[i + 1], id) ? [] : [i]);
}

/** Suggest a starting point from the inspection only. No knowledge of
 * the final F2L case or of a particular solver's private selection rule. */
export function trackingOptions(line: Pick<Route, 'states' | 'moves'>) {
  const start = line.states[0];
  const options = slots.map(slot => {
    const [corner, edge] = pieces(slot).map(id => movingSteps(line, id));
    const turns = [...new Set([...corner, ...edge])].sort((a, b) => a - b);
    const onTop = pieces(slot).filter(id => location(start, id).includes('U')).length;
    const connected = joined(start, slot);
    const cost = turns.length - onTop - Number(connected) * 2;
    return { slot, corner, edge, turns, cost, connected, onTop, solved: filled(start, slot) };
  });
  const suggested = [...options].sort((a, b) => Number(a.solved) - Number(b.solved) || a.cost - b.cost)[0].slot;
  return { options, suggested };
}

function choice(start: State, tail: number[], locked: Slot[], action: typeof actions[number]) {
  const path = route(start, [...parseMoves(action), ...tail]);
  const legal = complete(path.end, 0) && locked.every(x => filled(path.end, x));
  const free = slots.filter(x => !locked.includes(x));
  const ready = free.filter(x => ['paired', 'solved'].includes(pairStage(path.end, x)));
  const standard = free.filter(x => pairStage(path.end, x) !== 'foreign');
  return { ...path, action, legal, ready, standard };
}

function question(plan: Plan, gap: number) {
  const locked = slotsHome(plan.states.at(-1)!);
  const start = plan.states[gap], tail = plan.moves.slice(gap);
  const choices = actions.map(a => choice(start, tail, locked, a));
  const valid = choices.filter(c => c.legal);
  const spread = (counts: number[]) => Math.max(...counts) - Math.min(...counts);
  const pairs = spread(valid.map(r => r.ready.length));
  const standard = spread(valid.map(r => r.standard.length));
  const goal = pairs ? 'ready' : standard ? 'standard' : 'keep';
  const value = (c: typeof choices[number]) => !c.legal ? -1 : goal === 'keep' ? 0 : c[goal].length;
  const top = Math.max(...choices.map(value));
  const best = choices.flatMap((c, i) => value(c) === top ? [i] : []);
  const helpful = top > value(choices[0]);
  // In a tied position extra turns are optional. Do not invent a unique answer.
  const watch = slots.filter(x => !locked.includes(x) && valid.some(r =>
    pairStage(r.end, x) !== pairStage(choices[0].end, x)));
  // Put pairs responsible for the score first. A different unrelated piece
  // might also happen to land in a new position (e.g. the green-orange edge).
  const changesScore = (x: Slot) => goal !== 'keep' && valid.some(c => c[goal].includes(x))
    && valid.some(c => !c[goal].includes(x));
  const targets = watch.length ? watch.sort((a, b) => Number(changesScore(b)) - Number(changesScore(a))) : locked;
  const weight = (pairs ? 120 : standard ? 60 : valid.length < 4 ? 10 : 0)
    + (helpful ? 25 : 0) + Math.max(pairs, standard) * 4 - tail.length - plan.moves.length * .3;
  return { plan, gap, choices, locked, goal, best, weight, targets } as const;
}

export type Pivot = ReturnType<typeof question>;
export function pivot(course: Course) {
  if (course.example === 'pivot') return question(course.cross, parseMoves(firstEight).length);
  const first = observation(course);
  if (!first.moves.length) return;
  let best: Pivot | undefined;
  for (const plan of [first, ...course.alternatives]) {
    // Never offer a redundant U directly before or after a U. Prefer a real
    // decision near the end where at least two choices finish the cross.
    for (let i = plan.moves.length - 1; i >= 0; i--) {
      if (plan.moves[i] < 3 || plan.moves[i - 1] < 3) continue;
      const q = question(plan, i);
      if (!best || q.weight > best.weight) best = q;
      if (best.weight >= 148) return best;
    }
  }
  return best ?? question(first, 0);
}

function crossFirst(pos: Position, plan: Plan) {
  const end = plan.states.at(-1)!;
  const solved = slotsHome(end);
  const target = solved.find(slot => !filled(pos.start, slot)) ?? (plan.crossAt ? solved[0] : undefined);
  if (target) return inspect(pos.start, plan.moves, [target]);
  const extra = shortestInsert(end);
  return extra && inspect(pos.start, [...plan.moves, ...extra.moves], [extra.slot]);
}

export const isIntegrated = (plan: Plan) => plan.crossAt > 0 && plan.crossAt === plan.moves.length
  && slotsHome(plan.states[plan.crossAt]).length > 0;

/** Classify by the physical first completed cross, never by the name of
 * the solver's stage. In particular a Cross+1 must not be sold as an XC. */
export function comparison(course: Course) {
  const { pos, cross: base, alternatives, combined } = course;
  if (complete(pos.start, 0) && !remaining(pos.start).length) return;
  if (course.example === 'compare') {
    const left = readDrill(drills.find(d => d.id === 'compare')!).lesson.guide;
    return { left, right: combined[0] };
  }
  const plans = [base, ...alternatives];
  const ordinary = plans.find(p => !slotsHome(p.states.at(-1)!).length) ?? base;
  const initial = crossFirst(pos, ordinary);
  if (!initial) return;
  // Keep the learner's line verbatim. Otherwise include verified Cross+1
  // routes from the same search so XC is compared to a competitive plan.
  const lengthThenEase = (a: Plan, b: Plan) => a.moves.length - b.moves.length || a.score - b.score;
  const serial = combined.filter(p => p.crossAt < p.moves.length && !slotsHome(p.states[p.crossAt]).length);
  if (!isIntegrated(initial)) serial.push(initial);
  serial.sort(lengthThenEase);
  const left = course.personal ? initial : serial[0] ?? initial;
  const different = (p: Plan) => formatMoves(p.moves) !== formatMoves(left.moves);
  if (isIntegrated(left) && serial[0]) return { left, right: serial[0] };
  const merged = combined.filter(p => isIntegrated(p) && different(p)).sort(lengthThenEase)[0];
  if (merged) return { left, right: merged };
  const included = plans.find(p => isIntegrated(p) && different(p));
  if (included) return { left, right: crossFirst(pos, included)! };
  const second = serial.find(different);
  if (second) return { left, right: second };
  // Compare from the first completed cross. The learner's line may already
  // include an insertion. Appending another would measure a second pair.
  const prefix = ordinary.moves.slice(0, ordinary.crossAt);
  const after = ordinary.states[ordinary.crossAt];
  if (prefix.length && slotsHome(after).length) {
    const fallback = crossFirst(pos, byHand(pos));
    return { left, right: fallback && different(fallback) ? fallback : undefined };
  }
  const target = left.targets[0];
  const original = formatMoves(left.moves);
  function firstPairOptions(slot: Slot) {
    const choices = insertions(after, slot)
      .filter(x => formatMoves([...prefix, ...x.moves]) !== original);
    // Break equal-length ties with the same verified connections and
    // keyholes as Cross Lab, not the ordering of the formula catalogue.
    return choices.filter(x => x.moves.length === choices[0].moves.length)
      .map(x => inspect(pos.start, [...prefix, ...x.moves], [slot])!);
  }
  const right = firstPairOptions(target).sort(lengthThenEase)[0]
    ?? remaining(after).filter(x => x !== target).flatMap(firstPairOptions).sort(lengthThenEase)[0];
  return { left, right };
}

export function pivotPieces(q: Pivot) {
  return q.targets.slice(0, 2).flatMap(pieces);
}

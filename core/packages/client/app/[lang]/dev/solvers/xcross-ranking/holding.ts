import { formatMoves, parseMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { rotateMovesToFrame, Y_ROT_LABEL } from '@cuberoot/shared/timer/scramble-variants';
import { faces, position, slots, type Position, type Slot } from './geometry';
import { inspect, type Lesson, type Plan } from './planner';

export function turnSlots(targets: Slot[], yaw: number) {
  return targets.map(target => {
    const sides = rotateMovesToFrame(faces(target.edge).join(' '), Y_ROT_LABEL[yaw]).split(' ');
    return slots.find(s => sides.every(face => s.name.includes(face)))!;
  });
}

/** Rotating the notation and target coordinates must preserve all physical
 * pieces. Replay in the requested frame, including the simpler comparison. */
export function turnPlan(plan: Plan, pos: Position, yaw: number) {
  const rotate = (alg: string) => rotateMovesToFrame(alg, Y_ROT_LABEL[yaw]);
  const moves = parseMoves(rotate(formatMoves(plan.moves)));
  const targets = turnSlots(plan.targets, yaw);
  const ins = plan.insertion;
  const proof = ins && {
    base: rotate(ins.base), before: ins.before, insert: rotate(ins.insert),
    slot: targets[plan.targets.findIndex(t => t.name === ins.slot)].name,
  };
  return inspect(pos.start, moves, targets, proof)!;
}

export function turnLesson(source: Lesson, pos: Position, yaw: number): Lesson {
  const visited = new Map<Plan, Plan>();
  const turn = (p: Plan) => {
    if (!visited.has(p)) visited.set(p, turnPlan(p, pos, yaw));
    return visited.get(p)!;
  };
  const guide = turn(source.guide);
  return {
    ...source, pos, guide, shortest: source.shortest === source.guide ? guide : turn(source.shortest),
    openings: source.openings?.map(turn),
    alternative: source.alternative && turn(source.alternative),
    simpleCross: source.simpleCross && turn(source.simpleCross),
    fixed: source.fixed && turnSlots(source.fixed, yaw),
    bridge: source.bridge && { ...source.bridge, base: turn(source.bridge.base) },
  };
}

/** Unlike a new exercise, keep the exact physical scramble and change the
 * colour facing the student. Always derive from the original to avoid drift. */
export function hold(source: Lesson, yaw: number) {
  if (!yaw) return source;
  return turnLesson(source, position(source.pos.scramble, source.pos.bottom, yaw), yaw);
}

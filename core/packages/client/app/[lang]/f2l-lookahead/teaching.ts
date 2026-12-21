import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { pieceName, place, side, takeaway, type Translate } from '../dev/solvers/xcross-ranking/explain';
import { atHome, coordinate, cross, filled, joined, location, type Position, type Slot, type State } from '../dev/solvers/xcross-ranking/geometry';
import type { Plan } from '../dev/solvers/xcross-ranking/planner';
import { pairStage, pieces, type Insertion, type Relay } from './pairs';
import { isIntegrated, movingSteps, route, type Pivot, type Route } from './plans';
import type { Moment } from './Walkthrough';

type Line = Pick<Route, 'states' | 'moves'>;
const stepName = (i: number, t: Translate) => i ? t(`第 ${i} 步`, `move ${i}`) : t('起点', 'the start');
const onTop = (s: State, id: number) => location(s, id).includes('U');

function movement(line: Line, step: number, slot: Slot, t: Translate) {
  const from = line.states[step - 1], end = line.states[step];
  const [corner, edge] = pieces(slot).map(id => coordinate(from, id) !== coordinate(end, id));
  const move = MOVE_NAMES[line.moves[step - 1]];
  return corner && edge ? t(`${move} 同时带走角和棱，两块相对位置不变。`, `${move} carries both pieces, so their relative position stays the same.`)
    : corner ? t(`${move} 只带动角，棱留在${place(end, slot.edge, t)}。`, `${move} carries just the corner. The edge stays at the ${place(end, slot.edge, t)}.`)
      : edge ? t(`${move} 只带动棱，角留在${place(end, slot.corner, t)}。`, `${move} carries just the edge. The corner stays at the ${place(end, slot.corner, t)}.`)
        : t(`${move} 碰不到这两块，它们的位置都不变。`, `${move} leaves both pieces in place.`);
}

/** Prefer the actual turn that separates or connects a pair. If neither
 * occurs, find the last change of layer or the last turn touching the pair. */
export function turningPoint(line: Line, slot: Slot) {
  const indices = line.moves.map((_, i) => i + 1);
  const apart = indices.find(i => joined(line.states[i - 1], slot) !== joined(line.states[i], slot));
  const layer = indices.findLast(i => pairStage(line.states[i - 1], slot) !== pairStage(line.states[i], slot));
  const touch = indices.findLast(i => pieces(slot).some(id => coordinate(line.states[i - 1], id) !== coordinate(line.states[i], id)));
  return apart ?? layer ?? touch ?? 0;
}

export function relayTurn(start: State, path: Insertion, next: Slot, t: Translate) {
  const line = route(start, path.moves);
  const step = turningPoint(line, next);
  if (!step) return { step, text: t('整段都没动到下一组，角和棱保留原来的位置和朝向。',
    'Neither piece of the next pair moves. Their positions and orientations stay the same.') };
  const before = joined(line.states[step - 1], next);
  const after = joined(line.states[step], next);
  const effect = before === after ? '' : after
    ? t('这一步把下一组配上了。', ' This joins the next pair.')
    : t('这一步把下一组拆开了。', ' This separates the next pair.');
  return { step, text: movement(line, step, next, t) + effect };
}

export function pivotStops(pos: Position, q: Pivot, target: Slot | undefined, t: Translate): Moment[] {
  const keep = [...cross, ...q.locked.flatMap(pieces)];
  const start = q.plan.states[q.gap];
  const top = keep.filter(id => onTop(start, id));
  const slot = target ?? q.targets[0];
  const first: Moment = {
    at: q.gap, watch: slot ? [slot.corner, ...keep] : keep,
    title: t('先判断顶层能不能动', 'Is the top free to turn?'),
    text: top.length
      ? t(`${pieceName(pos, top[0], t)}还在顶层。先记住它的位置，顶层一动，原来的收尾可能接不上。`,
        `The ${pieceName(pos, top[0], t)} is still on top. A top turn could spoil the planned finish.`)
      : t(`原计划要归位的 ${keep.length} 块都不在顶层。现在转 U，收尾还可以照旧。`,
        `All ${keep.length} pieces needed for the finish are below the top layer. A U adjustment will leave their paths unchanged.`),
  };
  if (!slot) return [first];
  const baseline = q.choices[0];
  const step = turningPoint(baseline, slot) || 1;
  const broken = joined(baseline.states[step - 1], slot) && !joined(baseline.states[step], slot);
  const stops: Moment[] = [first, {
    from: q.gap, at: q.gap + step, watch: pieces(slot),
    title: t('试一次不转顶层', 'Try the finish without a U turn'),
    text: movement(baseline, step, slot, t) + (broken
      ? t('刚配好的两块在这里分开了。', ' This breaks the pair.')
      : t('观察侧面两种颜色有没有对齐。', ' Check whether both side colours match.')),
  }];
  const another = q.targets.find(x => x !== slot && q.choices.some(c => c.legal && c.ready.includes(x)));
  stops.push({
    at: q.gap, watch: pieces(another ?? slot),
    title: another ? t('再找第二组', 'Now look for a second pair') : t('回到调整之前', 'Return to the decision'),
    text: another ? t(`${pieceName(pos, another.edge, t)}在${place(start, another.edge, t)}。它的角在${place(start, another.corner, t)}。怎样调整顶层，能让收尾顺便把它们配上？`,
      `The ${pieceName(pos, another.edge, t)} is at the ${place(start, another.edge, t)}. Find its corner at the ${place(start, another.corner, t)}. Can a top turn set up both pairs?`)
      : broken ? t('想象把整对转出下一面会切到的区域。不要只盯着角，还要确认棱能一起避开。', 'Picture moving the pair clear of the next cut. Check the edge as well as the corner.')
        : t('在脑中分别试不转、转四分之一圈和半圈。效果相同就省一步。', 'Compare no turn, quarter turns and a half turn in your head. Save the move if it changes nothing.'),
  });
  return stops;
}

export function trackStops(pos: Position, line: Line, slot: Slot, t: Translate): Moment[] {
  const start = line.states[0];
  const involved = [...new Set(pieces(slot).flatMap(id => movingSteps(line, id)))].sort((a, b) => a - b);
  const first = involved[0];
  const result: Moment[] = [
    { at: 0, watch: pieces(slot), title: t('从角的颜色认出搭档', 'Match the corner to its edge'),
      text: t(`找到${place(start, slot.corner, t)}的${pieceName(pos, slot.corner, t)}。去掉底色，剩下的两种颜色就是要找的${pieceName(pos, slot.edge, t)}。`,
        `Find the ${pieceName(pos, slot.corner, t)} at the ${place(start, slot.corner, t)}. Ignore its bottom colour. The other two identify the ${pieceName(pos, slot.edge, t)}.`) },
    { at: 0, watch: [slot.edge, slot.corner], title: t('缩小要追的范围', 'Narrow your attention'),
      text: t(`棱在${place(start, slot.edge, t)}。这条路线只有 ${involved.length} 步会动到其中一块或两块。选组时，可以先试顶层可见、受影响步骤少的那组。`,
        `The edge is at the ${place(start, slot.edge, t)}. Just ${involved.length} moves affect either piece. Try a visible pair with few moves to track.`) },
  ];
  if (first !== undefined) result.push({
    from: first, at: first + 1, watch: pieces(slot), title: t(`看第 ${first + 1} 步`, `Watch move ${first + 1}`),
    text: movement(line, first + 1, slot, t) + t('接着只追标出的动作，最后检查它们在哪一层、是否连好。', ' Track the marked turns, then check the layer and the connection.'),
  });
  return result;
}

export function relayStops(start: State, q: Relay, offset: number, t: Translate): Moment[] {
  const { current, next } = q;
  const first: Moment = {
    at: offset, watch: pieces(current), title: t('先确定这组怎么入槽', 'Plan this insertion'),
    text: t(`${side(current.name, t)}的角在${place(start, current.corner, t)}，棱在${place(start, current.edge, t)}。本次列出的最短候选要 ${q.min} 步。`,
      `For the ${side(current.name, t)} pair, the corner is at the ${place(start, current.corner, t)} and the edge at the ${place(start, current.edge, t)}. The shortest candidate here takes ${q.min} moves.`),
  };
  if (!next) return [first];
  const line = route(start, q.choices[0].moves);
  const step = turningPoint(line, next);
  return [first, {
    at: offset, watch: pieces(next), title: t('视线移到下一组', 'Shift your eyes to the next pair'),
    text: pieces(next).every(id => onTop(start, id))
      ? t('这组角棱都在三楼。做当前组时，先找哪一下会把其中一块压下去，再看后面能不能把它带回来。', 'Both pieces are on top. Which turn takes one down? Can a later turn bring it back?')
      : t('有块在顶层以外。先看做当前组时，能否顺便把它带上来。', 'At least one piece is below the top. Can your insertion bring it up?'),
  }, {
    from: offset + Math.max(0, step - 1), at: offset + step, watch: pieces(next),
    title: t('试走 A 的关键一步', 'Check the critical turn in A'),
    text: step ? movement(line, step, next, t) + t('回到起点，再想想其他走法。', ' Return to the start and consider your options.')
      : t('A 整段都没有带动下一组。它们会保持现在的相对位置和朝向。', 'A leaves both pieces untouched. Their positions and orientations stay the same.'),
  }];
}

/** The Cross Lab planner has already verified these patterns by replay.
 * Stop on the relevant turns of this route, never on a canned algorithm. */
function buildingStep(pos: Position, plan: Plan, id: 'A' | 'B', t: Translate): Moment | undefined {
  const hole = plan.keyholes[0];
  if (hole) {
    const park = MOVE_NAMES[plan.moves[hole.from]], undo = MOVE_NAMES[plan.moves[hole.from + 4]];
    const insert = formatMoves(plan.moves.slice(hole.from + 1, hole.from + 4));
    return {
      side: id, from: hole.from, at: hole.from + 5, watch: [hole.kept, hole.added],
      title: hole.kept === hole.slot.corner ? t('角已好，借位补棱', 'Keep the corner and add the edge')
        : t('棱已好，借位补角', 'Keep the edge and add the corner'),
      text: t(`盯住已归位的${pieceName(pos, hole.kept, t)}。用 ${park} 借位，${insert} 放入${pieceName(pos, hole.added, t)}，最后用 ${undo} 把底层转回。`,
        `Watch the solved ${pieceName(pos, hole.kept, t)}. Use ${park} to borrow space, ${insert} to place the ${pieceName(pos, hole.added, t)}, then ${undo} to restore the bottom.`),
    };
  }
  if (plan.detour) {
    const { from, ordinary, slot } = plan.detour;
    const turns = formatMoves(plan.moves.slice(from, from + 3));
    return {
      side: id, from, at: from + 3, watch: pieces(slot),
      title: t(`把 ${MOVE_NAMES[ordinary]} 换成 ${turns}`, `Replace ${MOVE_NAMES[ordinary]} with ${turns}`),
      text: takeaway(pos, plan, t),
    };
  }
  const slot = plan.targets[0];
  const [corner, edge] = pieces(slot).map(piece => atHome(pos.start, piece));
  if (corner !== edge) {
    const [kept, missing] = corner ? pieces(slot) : [slot.edge, slot.corner];
    return {
      side: id, at: 0, watch: [kept, missing],
      title: corner ? t('半槽里已有角，去找棱', 'The corner is home. Find the edge')
        : t('半槽里已有棱，去找角', 'The edge is home. Find the corner'),
      text: t(`${pieceName(pos, kept, t)}已经归位。${pieceName(pos, missing, t)}在${place(pos.start, missing, t)}。看这条路线怎样把缺的那一块送进槽里。`,
        `The ${pieceName(pos, kept, t)} is home. Locate the ${pieceName(pos, missing, t)} at the ${place(pos.start, missing, t)} and follow it into the slot.`),
    };
  }
  const block = plan.bonds[0];
  if (block && block.edge !== block.slot.edge) return {
    side: id, at: block.from, from: Math.max(0, block.from - 1), watch: [block.slot.corner, block.edge],
    title: t('先让角和十字棱连成柱块', 'Build a block with a cross edge'),
    text: t(`从${stepName(block.from, t)}开始，${pieceName(pos, block.slot.corner, t)}会跟着${pieceName(pos, block.edge, t)}一起走。接下来只要追这根柱块和中层棱。`,
      `From ${stepName(block.from, t)}, the ${pieceName(pos, block.slot.corner, t)} stays with the ${pieceName(pos, block.edge, t)}. Follow this block and the middle-layer edge.`),
  };
}

export function compareStops(pos: Position, left: Plan, right: Plan, t: Translate): Moment[] {
  const connection = isIntegrated(left) && !isIntegrated(right) ? left : right;
  const other = left === connection ? right : left;
  const id = connection === left ? 'A' : 'B';
  const otherId = id === 'A' ? 'B' : 'A';
  const bond = connection.bonds.find(b => b.edge === b.slot.edge)!;
  const atCross = other.states[other.crossAt];
  const wait = other.moves.length - other.crossAt;
  const keyholeFirst = !isIntegrated(connection) && !!other.keyholes.length;
  const building = !keyholeFirst ? buildingStep(pos, connection, id, t) : undefined;
  const opening = !building && !isIntegrated(connection) ? buildingStep(pos, other, otherId, t) : undefined;
  const pairing: Moment = {
    at: bond.from, from: Math.max(0, bond.from - 1), side: id, watch: pieces(bond.slot),
    title: t(`再看 ${id} 怎样保住连接`, `Follow the connection in ${id}`),
    text: t(`从${stepName(bond.from, t)}开始，${pieceName(pos, bond.edge, t)}和角不再分开。接下来把它们当成一块追。`,
      `From ${stepName(bond.from, t)}, the ${pieceName(pos, bond.edge, t)} and its corner stay together. Track them as one block.`),
  };
  const middle = building ? [building, pairing].sort((a, b) => a.at - b.at) : [pairing];
  return [{
    at: other.crossAt, from: Math.max(0, other.crossAt - 1), side: otherId, watch: pieces(other.targets[0]),
    title: t(`先看 ${otherId} 的十字`, `Check the cross in ${otherId}`),
    text: filled(atCross, other.targets[0])
      ? t('最后一条十字棱归位时，这个槽也已经好了。', 'The slot is already solved when the last cross edge lands.')
      : t(`十字在${stepName(other.crossAt, t)}完成。${side(other.targets[0].name, t)}槽还没好，这条路线接下来用了 ${wait} 步。`,
        `The cross is solved at ${stepName(other.crossAt, t)}. This plan takes ${wait} more moves to finish the ${side(other.targets[0].name, t)} slot.`),
  }, ...(opening ? [opening] : []), ...middle, {
    at: connection.moves.length, from: Math.max(bond.from, connection.moves.length - 3), side: id, watch: pieces(bond.slot),
    title: t('把步数和手感分开看', 'Weigh length and feel separately'),
    text: t(`A 走 ${left.moves.length} 步，B 走 ${right.moves.length} 步。再想想哪一条更好记、换手更少、能更早看到下一组。`,
      `A takes ${left.moves.length} moves and B takes ${right.moves.length}. Which is easier to remember, requires fewer regrips or lets you spot the next pair earlier?`),
  }];
}

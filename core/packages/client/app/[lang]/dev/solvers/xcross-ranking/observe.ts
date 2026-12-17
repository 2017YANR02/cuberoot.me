import { MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import type { Beat } from './decisions';
import { coordinate, cross, faces, filled, isCorner, joined, location, type Position } from './geometry';
import { triggerAt } from './insertions';
import { colorName, pieceName, place, type Translate } from './explain';
import type { Plan } from './planner';

/** Identify a second piece the learner can pick out before turning. Only ask
 * about relationships that matter now. A pair found at the very end gives
 * no useful clue during inspection. */
export function partner(plan: Plan, first: number, beat: Beat) {
  const key = plan.keyholes.find(k => !k.from && k.kept === first);
  if (key) return { id: key.added, kind: 'keyhole' } as const;
  const link = plan.bonds.find(b => (b.edge === first || b.slot.corner === first)
    && b.from <= Math.max(1, beat.to) && !plan.states.every(s => filled(s, b.slot)));
  if (!link) return undefined;
  const id = first === link.edge ? link.slot.corner : link.edge;
  const kind = link.edge === link.slot.edge ? 'pair' : 'block';
  return { id, kind, together: !link.from } as const;
}

export function secondQuestion(pos: Position, first: number, second: NonNullable<ReturnType<typeof partner>>, t: Translate) {
  const name = pieceName(pos, first, t);
  if (second.kind === 'keyhole') return t(`${name}已经在自己的槽里。找到同槽缺的另一块，想想怎样借个位置把它补上。`,
    `The ${name} is already home. Find the missing half of that slot. Where could you borrow room to insert it?`);
  if (second.together) return t(`沿着${name}往旁边看。点一下两面都和它同色的那一块。`,
    `Look beside the ${name}. Tap the neighbouring piece that matches on two faces.`);
  if (second.kind === 'block' && isCorner(first)) return t(`找到能和${name}连成柱块的十字棱。它们在哪一面能碰头？`,
    `Find the cross edge that can form a block with the ${name}. Which face can they meet on?`);
  if (second.kind === 'block') return t(`试着把${name}和角连成柱块。先点出这块角，看看它们能在哪一面碰头。`,
    `Build a block with the ${name}. Tap the corner and look for a face where the two could meet.`);
  return t(`找出${name}的搭档。转动时，想办法只移动其中一块，让两种颜色都接上。`,
    `Find the partner of the ${name}. Think of a turn that moves just one of them so both colours meet.`);
}

export function watch(plan: Plan, beat: Beat, override?: number[]) {
  if (override) return override;
  const { from, to, focus, aim } = beat;
  if (aim === 'align' || (aim === 'position' && beat.slot)) return focus;
  // When inserting a corner the solved edge stays put. Also trace the
  // occupant of the borrowed space so the D offset is visible.
  if (aim === 'park' && beat.key) return [...new Set([...focus, beat.key.occupant])];
  // Drawing six outlines at once obscures a pair. Leave non-moving
  // reference pieces in colour in the focused view instead.
  if (aim === 'slot' || aim === 'split') return focus.slice(0, 3);
  if (aim === 'edge' || aim === 'position') {
    const bond = plan.bonds.find(b => b.from <= from && !filled(plan.states[from], b.slot)
      && coordinate(plan.states[from], b.edge) !== coordinate(plan.states[to], b.edge));
    if (bond) return [...new Set([focus[0], bond.edge, bond.slot.corner])];
  }
  return focus.slice(0, 3);
}

/** A clue to reason with before revealing notation. Each assertion is about
 * the original position, the first turn or the named checkpoint. */
export function clue(pos: Position, p: Plan, beat: Beat, ids: number[], t: Translate) {
  const { aim, from, to, moves, slot, key } = beat;
  const s = p.states[from], after = p.states[to], first = p.states[from + 1];
  const name = (id: number) => pieceName(pos, id, t);
  const face = (id: number) => colorName(pos, faces(id)[1], t);
  const moving = ids.filter(id => coordinate(s, id) !== coordinate(first, id));
  if (beat.shelter) {
    const { changed: [parked], ordinary } = beat.shelter;
    return t(`先把${name(parked)}挪到${place(first, parked, t)}。在这里，${MOVE_NAMES[ordinary]} 碰不到它。第三步再把第一步倒过来。`,
      `Park the ${name(parked)} at the ${place(first, parked, t)}, out of reach of ${MOVE_NAMES[ordinary]}. Undo the first turn at the end.`);
  }
  if (aim === 'park') {
    return key!.kept === key!.slot.edge
      ? t('中层棱不会跟底层走。把它下方的角位挪到待会能插角的一侧。', 'The middle edge stays still. Send the space below it to the side where you can insert the corner.')
      : t('先看哪一侧要打开插棱。把已经做好的角移到另一侧，别让它被带上去。', 'Which side must open to insert the edge? Park the solved corner away from it.');
  }
  if (aim === 'restore') return t(`想一想借位时做的 ${MOVE_NAMES[p.moves[key!.from]]}，现在往回走。`,
    `Remember the ${MOVE_NAMES[p.moves[key!.from]]} you borrowed. Reverse it now.`);
  if (aim === 'split' || aim === 'setup') {
    const piece = p.detour!.changed[0];
    if (aim === 'split') return t(`转到一半，${name(piece)}会在${place(first, piece, t)}。趁它还在顶层，把它送走。`,
      `Halfway through, the ${name(piece)} is at the ${place(first, piece, t)}. Move it away while it is on top.`);
    if (coordinate(s, piece) === coordinate(after, piece)) return t(`先把${name(piece)}移到${place(first, piece, t)}，避开要转的面，转完再接回来。`,
      `Park the ${name(piece)} at the ${place(first, piece, t)} to avoid the next turn. Then bring it back.`);
    if (location(s, piece).includes('U')) return t(`先把${name(piece)}带到${place(first, piece, t)}，让它搭上下一转。最后记得把顶层转回来。`,
      `Take the ${name(piece)} to the ${place(first, piece, t)} so the next turn can pick it up. Remember to restore the top.`);
    return t(`想象${name(piece)}刚来到顶层。你希望它往哪个方向走？先把顶层往反方向挪一下。`,
      `Picture the ${name(piece)} arriving on top. Where should it go? Start by moving the top the opposite way.`);
  }
  if (aim === 'align') return t(`只盯${name(ids[0])}，把它的${face(ids[0])}色对准同色中心，其他棱也会跟上。`,
    `Track just the ${name(ids[0])}. Line up ${face(ids[0])} with its centre. The others will follow.`);
  if (slot && (aim === 'block' || aim === 'pair') && moves.length === 1) {
    const still = beat.focus.find(id => !moving.includes(id));
    const active = beat.focus.find(id => moving.includes(id));
    if (still !== undefined && active !== undefined) return t(`让${name(still)}留在原地。试着只动${name(active)}，两面的颜色都要接上。`,
      `Leave the ${name(still)} still. Move only the ${name(active)} to match both sides.`);
  }
  if (triggerAt(p.moves, from) && moves.length === 3) {
    const rider = ids.find(id => location(first, id).includes('U') && coordinate(first, id) !== coordinate(p.states[from + 2], id));
    if (rider !== undefined) return t(`第一下打开，最后一下关上。关键看中间那一下怎样把${name(rider)}送到${place(p.states[from + 2], rider, t)}。`,
      `Open the side, then close it again. Which top turn takes the ${name(rider)} to the ${place(p.states[from + 2], rider, t)} in between?`);
  }
  const carry = p.bonds.find(b => b.from <= from && ids.includes(b.edge) && moving.includes(b.edge)
    && joined(first, b.slot, b.edge));
  if (carry) return t(`${name(carry.edge)}和${name(carry.slot.corner)}已经连好，找能同时带走它们的面。`,
    `The ${name(carry.edge)} and ${name(carry.slot.corner)} are connected. Look for a face that can carry them together.`);
  const edge = moving.find(e => cross.includes(e));
  if (edge !== undefined && location(s, edge)[0] === 'U' && location(after, edge)[0] === 'D' && moves.length === 1) {
    return t('底色现在朝上。一面转四分之一圈只会到中层，再转同样一下才会到底层。', 'The bottom colour is facing up. A quarter turn only gets it to the middle. Another takes it down.');
  }
  const id = moving[0] ?? [...cross, ...p.targets.flatMap(x => [x.edge, x.corner])]
    .find(e => coordinate(s, e) !== coordinate(first, e)) ?? beat.focus[0];
  if (moves.length > 1) return t(`先看第一下，${name(id)}要去${place(first, id, t)}。从那里再想下一转。`,
    `Start by taking the ${name(id)} to the ${place(first, id, t)}. Think of the next turn from there.`);
  return t(`想象${name(id)}沿着一面转动，从${place(s, id, t)}到${place(after, id, t)}。`,
    `Picture the ${name(id)} moving on one face from the ${place(s, id, t)} to the ${place(after, id, t)}.`);
}

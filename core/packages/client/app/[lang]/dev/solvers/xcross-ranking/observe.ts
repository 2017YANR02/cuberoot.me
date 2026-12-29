import { MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import type { Beat } from './decisions';
import { coordinate, cross, faces, filled, isCorner, joined, location, type Position } from './geometry';
import { contact } from './contacts';
import { joinHint, prepareJoin } from './contactText';
import { triggerAt } from './insertions';
import { colorName, pieceName, place, spacing, type Translate } from './explain';
import type { Plan } from './planner';

/** A split exercise must still say which two pieces it is building.
 * Mention a previous connection only if it survived to this point
 * and survives every subsequent turn of this plan. */
export function connectionGoal(pos: Position, plan: Plan, part: Beat, t: Translate) {
  if (!part.slot || (part.aim !== 'block' && part.aim !== 'pair')) return;
  const name = (id: number) => pieceName(pos, id, t);
  const { slot, focus: [edge] } = part;
  const pair = name(slot.corner), target = name(edge);
  const prior = plan.bonds.filter(b => b.from <= part.from);
  const held = prior.find(b => b.slot === slot) ?? prior.at(-1);
  const keep = held ? [held.slot.corner, held.edge] : undefined;
  const first = keep ? t(`保住${name(keep[0])}和${name(keep[1])}。`,
    `Keep the ${name(keep[0])} and ${name(keep[1])} together. `) : '';
  const text = first + t(`让${pair}接上${target}。`, `Join the ${pair} to the ${target}. `);
  return { keep, goal: [slot.corner, edge], text };
}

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
  return t(`找出${name}的搭档。看看角上比棱多了哪种颜色。最后转它朝着的面，让角来接棱。`,
    `Find the partner of the ${name}. Look for the extra colour on the corner. Turn the face it points to when you are ready to join them.`);
}

export function watch(plan: Plan, beat: Beat, override?: number[]) {
  if (override) return override;
  const { from, to, focus, aim } = beat;
  if (aim === 'align' || (aim === 'position' && focus.length > 1)) return focus;
  // When inserting a corner the solved edge stays put. Also trace the
  // occupant of the borrowed space so the D offset is visible.
  if (aim === 'park') return focus;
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
  const { aim, from, to, moves, key } = beat;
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
  const link = p.bonds.find(link => link.from === to && link.from > from
    && ids.includes(link.slot.corner) && ids.includes(link.edge) && !joined(s, link.slot, link.edge));
  if (link && (aim === 'block' || aim === 'pair' || aim === 'slot' || aim === 'position')) {
    if (moves.length === 1) return joinHint(pos, s, link, t);
    if (moves.length === 2) {
      const setup = prepareJoin(pos, s, first, link, t);
      if (setup) return setup;
    }
  }
  if (aim === 'relative') {
    const [edge, ref] = beat.focus;
    if (coordinate(s, ref) !== coordinate(after, ref)) return spacing(pos, edge, ref, t);
    return t(`${name(ref)}在${place(s, ref, t)}。保持这个顺序，${name(edge)}要落在${place(after, edge, t)}。`,
      `The ${name(ref)} is at the ${place(s, ref, t)}. With that spacing, aim the ${name(edge)} at the ${place(after, edge, t)}.`);
  }
  if (aim === 'half') return t(`看${name(ids[0])}的侧色。让每种颜色都对上自己的中心，另一块留到下一段再看。`,
    `Match each sticker on the ${name(ids[0])} to its centre. Leave the other piece for later.`);
  if (aim === 'bottom' && moving.includes(ids[0])) return t(`盯住${name(ids[0])}的${colorName(pos, 'D', t)}色。先把它送到${place(first, ids[0], t)}，侧色先不用对准中心。`,
    `Track the ${colorName(pos, 'D', t)} sticker of the ${name(ids[0])}. Take it to the ${place(first, ids[0], t)}. The side colour can wait.`);
  if (triggerAt(p.moves, from) && moves.length === 3) {
    const rider = ids.find(id => location(first, id).includes('U') && coordinate(first, id) !== coordinate(p.states[from + 2], id));
    if (rider !== undefined) return t(`第一下打开，最后一下关上。关键看中间那一下怎样把${name(rider)}送到${place(p.states[from + 2], rider, t)}。`,
      `Open the side, then close it again. Which top turn takes the ${name(rider)} to the ${place(p.states[from + 2], rider, t)} in between?`);
  }
  const carry = p.bonds.find(b => b.from <= from && ids.includes(b.edge) && moving.includes(b.edge)
    && joined(first, b.slot, b.edge));
  if (carry && (beat.focus[0] === carry.edge || beat.focus[0] === carry.slot.corner)) {
    const guard = contact(s, carry);
    return t(`${name(carry.slot.corner)}上多出的${colorName(pos, guard.extra, t)}色朝 ${guard.face}。避开 ${guard.face}，找能一起带走它和${name(carry.edge)}的面。`,
      `The extra ${colorName(pos, guard.extra, t)} on the ${name(carry.slot.corner)} faces ${guard.face}. Avoid ${guard.face}. Find a face carrying it and the ${name(carry.edge)} together.`);
  }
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

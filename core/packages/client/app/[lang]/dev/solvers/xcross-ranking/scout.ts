import { applyMove, formatMoves, INV_MOVE, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import {
  alignment, atHome, coordinate, cross, faces, filled, joined, location, slots,
  type Position, type Slot, type State,
} from './geometry';
import { colorName, pieceName, place, side, type Translate } from './explain';
import type { Plan } from './planner';

export type Prospect = { piece: number; show: number[]; tag: string; why: string; used: boolean; trial?: number; borrowed?: number };

/** Look only one turn ahead, independently of which route eventually wins.
 * A reachable connection is a clue to try, never a promise of a short finish. */
export function scan(pos: Position, p: Plan, pairs: boolean, t: Translate): Prospect[] {
  const s = pos.start;
  const single = MOVE_NAMES.map((_, m) => applyMove(s, m));
  const name = (id: number) => pieceName(pos, id, t);
  if (!pairs) return cross.map(edge => {
    const other = colorName(pos, faces(edge)[1], t);
    const bottom = colorName(pos, 'D', t);
    const at = place(s, edge, t);
    const make = (tag: string, why: string, trial?: number, show = [edge]) => ({ piece: edge, show, tag, why, used: true, trial });
    if (atHome(s, edge)) return make(t('已归位', 'Home'),
      t(`${bottom}朝下，${other}正对同色中心。先记住它。若要暂时移开，想好怎么把它带回来。`,
        `${bottom} faces down and ${other} matches its centre. If you move this edge, plan how to bring it back.`));
    const d = alignment(s, edge);
    if (d !== undefined) {
      const group = cross.filter(e => alignment(s, e) === d);
      if (group.length > 1) return make(t('同一偏移', 'Aligned'),
        t(`这 ${group.length} 条棱都只差 ${MOVE_NAMES[d]}。把它们当成一组，先试试能不能一起转回去。`,
          `These ${group.length} edges all need ${MOVE_NAMES[d]}. Keep their spacing so you can line them up together.`), d, group);
      return make(t('底色朝下', 'Down'),
        t(`${bottom}已经朝下。试想 ${MOVE_NAMES[d]} 让${other}对上中心时，其他底棱会不会错开？`,
          `${bottom} is down. Picture ${MOVE_NAMES[d]} to align ${other}. What happens to the other bottom edges?`), d);
    }
    const direct = single.findIndex(after => atHome(after, edge));
    if (direct >= 0) return make(t('差一转', 'One turn'),
      t(`${name(edge)}在${at}，${MOVE_NAMES[direct]} 就能到家。先看看这一面还会带动谁。`,
        `The ${name(edge)} at the ${at} needs only ${MOVE_NAMES[direct]}. Check what else moves on that face.`), direct);
    const [base, outside] = location(s, edge);
    if (base === 'U') return make(t('底色朝上', 'Up'),
      t(`${bottom}朝上。先把${other}送到同色中心上方，再转半圈落底。`,
        `${bottom} faces up. Put ${other} over its centre, then turn that face halfway.`),
      [0, 1, 2].find(m => location(single[m], edge)[1] === faces(edge)[1]));
    if (base === faces(edge)[1] && outside === 'D') return make(t('翻色', 'Flipped'),
      t(`${name(edge)}已经在正确位置，贴纸却反了。先把它带到中层，再从相邻的一面送回来。`,
        `The ${name(edge)} is home but flipped. Move it to the middle layer and use a neighbouring face to bring it back.`),
      MOVE_NAMES.findIndex(m => m === base));
    return make(t('先调位置', 'Set up'),
      t(`${name(edge)}在${at}。先让${bottom}转到能朝下的位置，再找${other}中心。`,
        `The ${name(edge)} is at the ${at}. Find a way to point ${bottom} down and locate the ${other} centre.`));
  });

  return slots.map(slot => {
    const { edge, corner } = slot;
    const used = p.targets.includes(slot);
    const firstBond = p.bonds.find(b => b.slot === slot);
    const make = (tag: string, why: string, link = edge, piece = link, trial?: number): Prospect =>
      ({ piece, show: [link, corner], tag, why, used, trial });
    if (filled(s, slot)) return make(t('完整槽', 'Solved'),
      t(`${side(slot.name, t)}的角和棱都在家。优先试能避开这个槽的十字路线。`,
        `Both pieces are home at ${side(slot.name, t)}. Look for cross moves that leave this slot alone.`));
    const key = p.keyholes.find(k => k.from === 0 && k.slot === slot);
    if (key) {
      const pick = make(t('可借位', 'Keyhole'),
        t(`${name(key.kept)}在家，只缺${name(key.added)}。试试只转底层，看看原来在这个槽里的角去了哪里。`,
          `The ${name(key.kept)} is home. Only the ${name(key.added)} is missing. Turn just the bottom. Where does the corner in this slot go?`), edge, key.kept, p.moves[0]);
      return { ...pick, borrowed: key.occupant, show: [...new Set([...pick.show, key.occupant])] };
    }
    function connection(link: number, m?: number) {
      const pair = link === edge;
      if (m === undefined) return make(pair ? t('现成一对', 'Paired') : t('已有柱块', 'Block'),
        t(`${name(link)}和${name(corner)}两面同色相连。试着把它们当成一块，转动时不要拆开。`,
          `The ${name(link)} and ${name(corner)} already match on two faces. Try moving them as a single unit.`), link);
      const still = coordinate(s, link) === coordinate(single[m], link) ? link : corner;
      const moving = still === link ? corner : link;
      return make(pair ? t('一步成对', 'Pair in 1') : t('一步成柱', 'Block in 1'),
        t(`${name(still)}不用动。想象 ${MOVE_NAMES[m]} 带着${name(moving)}靠过来，两面的颜色就能同时接上。`,
          `Leave the ${name(still)} still. Picture ${MOVE_NAMES[m]} bringing the ${name(moving)} alongside it. Both colours will match.`), link, moving, m);
    }
    if (firstBond && firstBond.from < 2) return connection(firstBond.edge, firstBond.from ? p.moves[0] : undefined);
    if (firstBond && firstBond.from <= 3 && firstBond.from <= p.crossAt) {
      const link = firstBond.edge;
      const brought = [corner, link].find(id => coordinate(s, id) !== coordinate(p.states[1], id));
      const turn = MOVE_NAMES[p.moves[firstBond.from - 1]];
      const lead = formatMoves(p.moves.slice(0, firstBond.from - 1));
      if (brought !== undefined) {
        const at = place(p.states[firstBond.from - 1], brought, t);
        return make(link === edge ? t('先铺路', 'Set up') : t('搭柱块', 'Block'),
          t(`看${name(brought)}。${lead} 把它带到${at}，接着 ${turn} 让${name(link)}和${name(corner)}连在一起。`,
            `Watch the ${name(brought)}. ${lead} takes it to the ${at}. Then ${turn} joins the ${name(link)} and the ${name(corner)}.`), link, brought);
      }
    }
    const links = [edge, ...slot.neighbours];
    const together = links.find(id => joined(s, slot, id));
    if (together !== undefined) return connection(together);
    for (const link of links) {
      const turn = single.findIndex(after => joined(after, slot, link));
      if (turn >= 0) return connection(link, turn);
    }
    if (atHome(s, edge) || atHome(s, corner)) {
      const kept = atHome(s, edge) ? edge : corner;
      return make(t('已有一块', 'Half full'),
        t(`${name(kept)}已到家。观察另一个空槽，看看能不能借它补上缺的那一块。`,
          `The ${name(kept)} is home. Is there room in another slot to insert the missing piece?`), edge, kept);
    }
    return make(t('再观察', 'Track'),
      t(`${name(edge)}在${place(s, edge, t)}，${name(corner)}在${place(s, corner, t)}。先追踪做十字时它们会去哪里。`,
        `The ${name(edge)} is at the ${place(s, edge, t)} and the ${name(corner)} at the ${place(s, corner, t)}. Track them through the cross.`));
  });
}

/** Check an isolated suggestion against *all* cross edges. The selected
 * quick win may disturb a different edge, even if it is a valid first move. */
export function trialResult(pos: Position, after: State, picked: Prospect, slot: Slot | undefined, t: Translate) {
  const { start } = pos;
  const name = (id: number) => pieceName(pos, id, t);
  const lost = cross.filter(id => atHome(start, id) && !atHome(after, id));
  const gained = cross.filter(id => !atHome(start, id) && atHome(after, id));
  const moved = cross.filter(id => coordinate(start, id) !== coordinate(after, id));
  const movedOther = moved.find(id => !picked.show.includes(id));
  const edge = picked.show[0];
  const link = slot && joined(after, slot, edge) && !joined(start, slot, edge);
  const gap = picked.borrowed;
  const main = gap !== undefined
    ? picked.piece === slot?.corner
      ? t(`${name(gap)}先停在${place(after, gap, t)}。借刚腾出来的位置插棱，再转回底层。`,
        `Park the ${name(gap)} at the ${place(after, gap, t)}. Insert the edge in the vacated slot, then restore the bottom. `)
      : t(`${name(edge)}没动。把缺的角送到${place(after, gap, t)}，再转回底层。`,
        `The ${name(edge)} stayed put. Insert the missing corner at the ${place(after, gap, t)}, then restore the bottom. `)
    : link
    ? edge === slot.edge ? t(`${name(edge)}和${name(slot.corner)}配成了一对。`, `The ${name(edge)} and ${name(slot.corner)} make a pair. `)
      : t(`${name(edge)}和${name(slot.corner)}搭成了柱块。`, `The ${name(edge)} and ${name(slot.corner)} form a block. `)
    : slot ? t('底层暂时错开了。记住这一转，插好缺的块就转回去。', 'The bottom is offset. Undo this turn once the missing piece is in. ')
    : atHome(after, edge) ? t(`${name(edge)}归位了。`, `The ${name(edge)} is home. `)
    : t(`${name(edge)}现在在${place(after, edge, t)}。`, `The ${name(edge)} is now at the ${place(after, edge, t)}. `);
  const extra = gained.filter(e => slot || e !== edge);
  const change = lost.length > 1
    ? t(`有 ${lost.length} 条原本对好的棱也移开了。`, `This also moves ${lost.length} solved edges away.`)
    : lost.length ? t(`留意${name(lost[0])}也离开了原位，稍后要带回来。`, `Remember to bring the displaced ${name(lost[0])} back later.`)
    : extra.length ? t(`${extra.map(name).join('、')}也到家了。`, `The ${extra.map(name).join(' and ')} also reached home.`)
    : movedOther !== undefined ? t(`${name(movedOther)}也跟到了${place(after, movedOther, t)}。`,
      `The ${name(movedOther)} moved to the ${place(after, movedOther, t)} too.`)
    : moved.length ? t('其余十字棱都没动。', 'The other cross edges stayed put.') : t('四条十字棱都没动。', 'All four cross edges stayed put.');
  return main + change;
}

export interface Landing {
  slot?: Slot;
  at: number;
  undo: number;
  show: number[];
  moved: number[];
  edges: number[];
}

/** Work back from the first permanent landing, not a temporary solved
 * state. This allows the last two slots of an XXCross to be studied separately. */
export function landings(p: Plan): Landing[] {
  const list: Landing[] = [];
  function add(slot?: Slot) {
    const goal = slot ? [slot.edge, slot.corner] : cross;
    let at = p.moves.length;
    while (at && goal.every(id => atHome(p.states[at - 1], id))) at--;
    if (!at) return;
    const before = p.states[at - 1], after = p.states[at];
    const edges = cross.filter(e => !atHome(before, e) && atHome(after, e));
    const moved = goal.filter(id => !atHome(before, id));
    const show = slot ? [...goal, ...edges] : [...cross];
    list.push({ slot, at, undo: INV_MOVE[p.moves[at - 1]], show, moved, edges });
  }
  p.targets.forEach(add);
  if (!list.length) add();
  return list.sort((a, b) => a.at - b.at);
}

export function backstory(pos: Position, p: Plan, drop: Landing, reverse: boolean, t: Translate) {
  const { at, undo, slot, edges, moved } = drop;
  const before = p.states[at - 1];
  const move = MOVE_NAMES[p.moves[at - 1]];
  const name = (id: number) => pieceName(pos, id, t);
  const group = slot && moved.length === 2;
  const subject = group ? t(`${side(slot.name, t)}这对`, `the ${side(slot.name, t)} pair`)
    : name(moved[0]);
  const edge = slot && edges.length === 1 ? name(edges[0]) : '';
  const also = edge ? t(`和${edge}`, ` and the ${edge}`) : '';
  if (!reverse) {
    if (!slot && moved.length > 1) return t(`这 ${moved.length} 条棱在同一步对齐。把 ${move} 倒过来拧，看看它们原先差了几格。`,
      `One turn aligns ${moved.length} edges. Undo ${move}. How far off were they?`);
    return t(`假设用 ${move} 让${subject}${also}到家。先摆出完成的样子，往回拧一步。它们刚才在哪儿？`,
      `Imagine ${move} bringing ${group ? subject : 'the ' + subject}${also} home. Start from the goal and undo one turn. Where should the pieces be?`);
  }
  if (!slot && moved.length > 1) return t(`转回 ${MOVE_NAMES[undo]} 后，棱的间距没变。做十字时先排好这个顺序，最后用 ${move} 一次对齐。`,
    `Undoing with ${MOVE_NAMES[undo]} preserves the spacing. Plan that order first, then use ${move} to align everything.`);
  const id = group ? slot.corner : moved[0];
  const to = place(before, id, t);
  if (edge) return t(`${edge}在${place(before, edges[0], t)}。只要把${subject}送到${to}，${move} 就能一起带回去。`,
    `The ${edge} is at the ${place(before, edges[0], t)}. Bring ${group ? subject : 'the ' + subject} to the ${to} and ${move} will take both home.`);
  return t(`看${name(id)}，${move} 之前它要在${to}。记住这个落点，再回到打乱去找路。`,
    `The ${name(id)} needs to be at the ${to} before ${move}. Remember this spot as you plan from the scramble.`);
}

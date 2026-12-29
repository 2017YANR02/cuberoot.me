import { FACE_NAMES, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { colorName, pieceName, place, type Translate } from './explain';
import { allPieces, atHome, coordinate, cross, faces, isCorner, joined, location, type Position } from './geometry';
import { commute, triggerAt } from './insertions';
import { contact } from './contacts';
import { joinHint, prepareJoin } from './contactText';
import { separateSetups, type Beat } from './decisions';
import type { Plan } from './planner';

/** In a side / top / side undo, one piece can come up and another
 * can enter in its place. A piece moving only on the two side turns
 * is carried out and back. Find these roles in the actual states. */
function exchange(p: Plan, group: Beat) {
  if (group.moves.length !== 3 || !triggerAt(p.moves, group.from) || group.shelter) return;
  const ids = [...group.focus, ...p.targets.flatMap(s => [s.edge, s.corner]), ...cross];
  const [a, b, c, d] = p.states.slice(group.from, group.to + 1);
  const roles = ids.map(id => {
    const points = [a, b, c, d].map(x => coordinate(x, id));
    const [open, top, close] = points.slice(1).map((x, i) => x !== points[i]);
    return { id, open, top, close };
  });
  return {
    lift: roles.find(m => m.open && m.top)?.id,
    load: roles.find(m => !m.open && m.top && m.close)?.id,
    back: roles.find(m => m.open && !m.top && m.close)?.id,
  };
}

/** Ask what would move if we tried the middle turn immediately.
 * Work from the current facelets. The first turn always isolates one
 * piece from the middle turn, but sometimes it was already off that
 * layer and just needs a better position for the join. */
export function layerPuzzle(p: Plan, group: Beat) {
  if (!separateSetups(p, group)) return;
  const [edge, corner] = group.focus;
  const [start, clear, across, goal] = p.states.slice(group.from, group.to + 1);
  const first = coordinate(start, edge) === coordinate(clear, edge) ? corner : edge;
  const second = first === edge ? corner : edge;
  const face = FACE_NAMES[Math.floor(group.moves[1] / 3)];
  const together = location(start, first).includes(face);
  const returns = coordinate(start, first) === coordinate(goal, first);
  const answer = together ? 'both' : second === edge ? 'edge' : 'corner';
  return { face, first, second, edge, corner, start, clear, across, answer, returns } as const;
}

/** A learner may want to solve a three-move idea one turn at a time.
 * Pick a piece that this turn actually moves. If possible it should also
 * be the piece used on the next face. Its intermediate location is the
 * inverse image of that next landing, including sticker orientation. */
export function oneTurn(p: Plan, group: Beat, offset: number, watched: number[]): Beat {
  const from = group.from + offset, to = from + 1;
  const moves = [p.moves[from]];
  const movedAt = (i: number, id: number) => coordinate(p.states[i], id) !== coordinate(p.states[i + 1], id);
  if (group.aim === 'split' && group.slot && to < group.to) {
    const pair = [group.slot.corner, group.slot.edge];
    if (joined(p.states[from], group.slot) && joined(p.states[to], group.slot)
        && pair.every(id => movedAt(from, id) && location(p.states[to], id).includes('U'))) {
      return { from, to, moves, aim: 'position', focus: pair };
    }
  }
  // The connecting piece is always the corner. On other turns, first
  // look for something that advances this particular question. A piece
  // on both successive faces can otherwise pull attention off the goal.
  const joining = p.bonds.find(b => b.from === to && group.focus.includes(b.slot.corner)
    && group.focus.includes(b.edge) && !group.shelter && group.aim !== 'split');
  if (joining) return { from, to, moves, aim: 'position', focus: [joining.slot.corner, joining.edge] };
  // An incidental cross edge can also move out and back. Keep the
  // camera on the pair that the learner has just been asked about.
  if (to < group.to && separateSetups(p, group)) {
    return { from, to, moves, aim: 'position', focus: group.focus.filter(id => movedAt(from, id)) };
  }
  const primary = group.focus.filter(id => movedAt(from, id));
  const ids = [...watched, ...cross, ...p.targets.flatMap(s => [s.edge, s.corner])];
  const moving = primary.length ? primary : ids.filter(id => movedAt(from, id));
  const transfer = to < group.to ? moving.find(id => movedAt(to, id)) : undefined;
  const rider = group.shelter ? (offset === 1 ? group.shelter.rider : group.shelter.changed[0])
    : group.aim === 'split' ? p.detour?.changed.find(id => moving.includes(id)) : undefined;
  const roles = exchange(p, group);
  const actor = roles && [roles.lift ?? roles.back, roles.load ?? roles.lift, roles.load ?? roles.back][offset];
  const focus = rider ?? actor ?? transfer ?? moving[0] ?? allPieces.find(id => movedAt(from, id))!;
  return { from, to, moves, aim: 'position', focus: [focus] };
}

const faceName = (m: number, t: Translate) => [
  t('顶层', 'top'), t('右面', 'right'), t('前面', 'front'),
  t('底层', 'bottom'), t('左面', 'left'), t('后面', 'back'),
][Math.floor(m / 3)];

export function oneTurnText(pos: Position, p: Plan, group: Beat, beat: Beat, t: Translate) {
  const { from, to } = beat;
  const id = beat.focus[0];
  const name = pieceName(pos, id, t);
  const now = p.states[from], next = p.states[to];
  const start = place(now, id, t), dest = place(next, id, t);
  const color = colorName(pos, faces(id)[0], t);
  const move = p.moves[from], face = faceName(move, t);
  const spot = faceName(FACE_NAMES.indexOf(location(next, id)[0]) * 3, t);
  const last = to === group.to;
  const opener = triggerAt(p.moves, group.from) && group.moves.length === 3;
  const joining = beat.focus.length === 2 && p.bonds.find(b => b.from === to
    && b.slot.corner === beat.focus[0] && b.edge === beat.focus[1]);
  if (joining) return { title: joining.edge === joining.slot.edge ? t('把角接到棱上', 'Connect the corner') : t('把角接到十字棱上', 'Build a block'),
    ask: joinHint(pos, now, joining, t),
    why: t(`${pieceName(pos, joining.edge, t)}没动，${name}转过来和它接上了。试着把两块一起带走。`,
      `The ${pieceName(pos, joining.edge, t)} stayed still. The ${name} joined it. Now carry them together.`) };
  const separate = layerPuzzle(p, group);
  const link = (group.moves.length === 2 || separate) && (group.aim === 'pair' || group.aim === 'block')
    ? p.bonds.find(b => b.from === group.to && b.edge === group.focus[0] && b.slot === group.slot) : undefined;
  if (link) {
    if (last) return { title: t('只转角所在的面', 'Move only the corner'), ask: joinHint(pos, now, link, t),
      why: t('棱没动，角上的两种颜色刚好接上了。', 'The edge stayed put. Both colours now line up.') };
    if (separate && from === group.from) {
      const { first, second, face: layer, answer, returns } = separate;
      const mover = pieceName(pos, first, t), other = pieceName(pos, second, t);
      const at = place(next, first, t);
      if (answer === 'both') return {
        title: isCorner(first) ? t('先让角躲开', 'Move the corner clear') : t('先让棱躲开', 'Move the edge clear'),
        ask: t(`直接转 ${layer} 会把两块一起带走。怎样把${mover}暂时藏到${at}，让${other}留下？`,
          `Both would move on ${layer}. How can you park the ${mover} at the ${at} and leave the ${other} behind?`),
        why: returns ? t(`现在转 ${layer}，只有${other}会走。等它到了，就把${mover}原路接回来。`,
          `Now only the ${other} rides ${layer}. Move it into place, then bring the ${mover} back the way it came.`)
          : t(`${mover}已经离开 ${layer} 面。现在可以单独移动${other}了。`,
            `The ${mover} is clear of ${layer}. Now move just the ${other}.`),
      };
      if (commute(group.moves.slice(0, 2)).length) {
        const side = MOVE_NAMES[move][0];
        return { title: t('两个面互不影响', 'These turns can trade places'),
          ask: t(`${layer} 面只带走${other}。${side} 和 ${layer} 是相对的两面，谁先动都行。试试先用 ${side} 面把${mover}带到${at}。`,
            `Only the ${other} rides ${layer}. Opposite faces ${side} and ${layer} work in either order. Try using ${side} to take the ${mover} to the ${at} first.`),
          why: t(`${mover}在${at}等着。现在轮到对面的${other}了。`,
            `The ${mover} waits at the ${at}. Now move the ${other} on the opposite face.`) };
      }
      return { title: t('给两块各走一步', 'One setup per piece'),
        ask: t(`${layer} 面只会带走${other}。先把${mover}带到${at}，让它在那里等。`,
          `Only the ${other} rides ${layer}. Take the ${mover} to the ${at} so it can wait there.`),
        why: t(`${mover}停在${at}。转 ${layer} 碰不到它，现在轮到${other}了。`,
          `The ${mover} can wait at the ${at}, clear of ${layer}. Now move the ${other}.`) };
    }
    const ask = prepareJoin(pos, now, next, link, t);
    if (ask) {
      const { extra, face: joinFace } = contact(next, link);
      return { title: contact(now, link).turn !== undefined
        ? t('换个落点来接', 'Try another meeting place') : t('先让角够得到棱', 'Bring the pieces within reach'), ask,
        why: t(`角上多出的${colorName(pos, extra, t)}色现在朝 ${joinFace}，棱没在这一层。下一转只让角去找棱。`,
          `The extra ${colorName(pos, extra, t)} now faces ${joinFace}. The edge is off that layer. Move just the corner to meet it.`) };
    }
  }
  const roles = exchange(p, group);
  if (roles && from === group.from) {
    const entering = roles.load !== undefined ? pieceName(pos, roles.load, t) : undefined;
    if (id === roles.lift) {
      return { title: t('先把一块带上来', 'Lift one piece out'),
        ask: t(`试着打开${face}，让${name}从${start}到顶层。哪边转能带它上来？`,
          `Open the ${face} to lift the ${name} from the ${start} to the top. Which way brings it up?`),
        why: entering ? t(`${name}到了${dest}。转顶层就能送走它，换${entering}过来。`,
          `The ${name} reached the ${dest}. Turn the top to move it away and bring the ${entering} across.`)
          : t(`${name}到了${dest}。趁这一面还开着，看看顶层能把它送到哪。`,
            `The ${name} reached the ${dest}. Where could the top take it before you close the side?`) };
    }
    if (id === roles.back && entering) {
      const goal = place(p.states[group.to], roles.load!, t);
      return { title: t('打开再关上', 'Open, then close'),
        ask: t(`要把${entering}从顶层带到${goal}，又想让${name}留在${start}。哪一转能先把${name}移到${dest}？`,
          `Bring the ${entering} down to the ${goal} while keeping the ${name} at the ${start}. Park the ${name} at the ${dest} first.`),
        why: t(`顶层碰不到${name}。送来${entering}，再把${face}转回去，${name}也会跟着回来。`,
          `The ${name} is clear of the top. Bring the ${entering} across, then close the ${face} to return the ${name}.`) };
    }
  }
  if (roles && from === group.from + 1 && roles.load === id && isCorner(id)) {
    const goal = place(p.states[group.to], id, t);
    return { title: t('角从哪里下去？', 'Where can the corner drop?'),
      ask: t(`等会儿要把打开的${faceName(group.moves[0], t)}转回去。${name}要去${goal}，先转顶层，把它送到哪个角位？`,
        `You will close the ${faceName(group.moves[0], t)} next. Which top corner should the ${name} occupy to reach the ${goal}?`),
      why: t(`从${dest}转回去，${name}正好到${goal}。`, `From the ${dest}, closing the side takes it to the ${goal}.`) };
  }
  const split = group.aim === 'split';
  const title = group.shelter
    ? [t('先挪开', 'Move aside'), t('送来另一块', 'Bring the partner'), t('原路接回', 'Bring it back')][from - group.from]
    : split
    ? [t('先转半程', 'Only halfway'), t('顶层送走', 'Use the top'), t('补完半圈', 'Finish the half turn')][from - group.from]
    : opener ? [t('先打开', 'Open the side'), t('顶层送入', 'Move across'), t('把侧面关上', 'Close the side')][from - group.from]
    : t(`只看${name}`, `Follow the ${name}`);
  if (split && from === group.from && location(next, id).includes('U')) {
    const ordinary = MOVE_NAMES[p.detour!.ordinary];
    return { title, ask: t(`先不把 ${ordinary} 转到底。往哪边转四分之一圈，能把${name}带到${dest}？`,
      `Pause halfway through ${ordinary}. Which quarter turn takes the ${name} to the ${dest}?`),
    why: t(`${name}到了${dest}。先别急着转完，顶层现在能带走它。`,
      `The ${name} reached the ${dest}. Wait before finishing the half turn. The top can carry it away now.`) };
  }
  if (split && from === group.from + 1 && beat.focus.length === 2
      && beat.focus.every(piece => coordinate(next, piece) === coordinate(p.states[group.to], piece))) {
    const finish = MOVE_NAMES[p.moves[to]];
    const opposite = move === 1;
    return {
      title: t('顶层转几格？', 'How far across the top?'),
      ask: t(`这一对已经在顶层。看${name}，要从${start}转到${dest}。两个位置相邻，还是在对角？`,
        `The pair is on top. Take the ${name} from the ${start} to the ${dest}. Are those corners neighbours or diagonally opposite?`),
      why: (opposite ? t('两个位置在对角，顶层要转半圈。', 'The corners are diagonally opposite, a half turn apart. ')
        : t('两个位置相邻，顶层只要转四分之一圈。', 'The corners are neighbours, a quarter turn apart. '))
        + t(`现在补上 ${finish}，两块都不会再被带走。`, `Finishing with ${finish} will leave both pieces there.`),
    };
  }
  if (last && (split || opener)) {
    const first = MOVE_NAMES[group.moves[0]];
    return { title, ask: split ? t(`开始时转了 ${first}，现在把半圈补完。${name}要到${dest}。`,
      `You started with ${first}. Finish the half turn to take the ${name} to the ${dest}.`)
      : t(`还记得用 ${first} 打开了哪一面吗？把它转回去，让${name}到${dest}。`,
        `Remember which face opened with ${first}? Close it to put the ${name} at the ${dest}.`),
    why: t(`${name}到了${dest}。`, `The ${name} reached the ${dest}.`) };
  }
  if (!last && coordinate(next, id) !== coordinate(p.states[to + 1], id)) {
    const lastFace = faceName(p.moves[to], t);
    const goal = place(p.states[to + 1], id, t);
    if (!isCorner(id)) {
      const a = MOVE_NAMES[move][0], b = MOVE_NAMES[p.moves[to]][0];
      return { title: t('找两面相接的棱位', 'Find the shared edge'),
        ask: t(`${name}要从 ${a} 面转到 ${b} 面，去${goal}。哪一个棱位同时挨着这两面的中心？先把它送过去。`,
          `The ${name} needs to go from ${a} to ${b} to reach the ${goal}. Move it to the edge that touches both centres.`),
        why: t(`${dest}是 ${a} 和 ${b} 共有的棱位。现在转 ${b} 面就能送到${goal}。`,
          `The ${dest} edge lies on both ${a} and ${b}. A ${b} turn can now take it to the ${goal}.`) };
    }
    return { title, ask: t(`下一转要用${lastFace}把${name}送到${goal}。现在只动${face}，让它在哪儿等？`,
      `The next ${lastFace} turn will take the ${name} to the ${goal}. Turn the ${face} now. Where should it wait?`),
    why: t(`从${goal}倒着想，先要到${dest}。现在只转${lastFace}就能接上。`,
      `Work back from the ${goal}. It needs to be at the ${dest} first. Now the ${lastFace} face can pick it up.`) };
  }
  if (!last && group.moves.length === 2 && group.aim === 'relative' && group.focus[0] !== id) {
    const edge = group.focus[0], other = pieceName(pos, edge, t);
    const drop = place(p.states[group.to], edge, t);
    return { title: t('先留出位置', 'Make room first'),
      ask: t(`下一转${other}要落在${drop}。先转${face}，把${name}挪到${dest}，让它们的侧色排对顺序。`,
        `The ${other} will land at the ${drop}. Turn the ${face} to park the ${name} at the ${dest} in the right order.`),
      why: t(`${name}到了${dest}。下一转它留在这里，等${other}下来。`,
        `The ${name} can wait at the ${dest}. It will stay there as the ${other} comes down.`) };
  }
  if (!last && group.moves.length === 2 && atHome(next, id) && atHome(p.states[group.to], id)) {
    return { title: t('先让一块到家', 'Place one piece first'),
      ask: t(`${name}离家只差一转。能把它从${start}送到${dest}，让${color}色朝${spot}吗？`,
        `The ${name} is one turn from home. Take it from the ${start} to the ${dest} with ${color} facing the ${spot}.`),
      why: t(`${name}已经对准中心，接下来动${faceName(p.moves[to], t)}碰不到它。`,
        `The ${name} matches the centres. The next ${faceName(p.moves[to], t)} turn will leave it there.`) };
  }
  const why = !last ? t(`${name}在${dest}，接着转${faceName(p.moves[to], t)}不会碰到它。`,
    `The ${name} is at the ${dest}. The next ${faceName(p.moves[to], t)} turn will leave it there.`)
    : t(`${name}到了${dest}。`, `The ${name} reached the ${dest}.`);
  return { title, ask: t(`${name}在${start}。只转${face}，把它送到${dest}，让${color}色贴纸对着${spot}。`,
    `The ${name} is at the ${start}. Turn the ${face} to reach the ${dest} with ${color} on the ${spot}.`), why };
}

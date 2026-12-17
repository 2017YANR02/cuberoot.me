import { FACE_NAMES, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { colorName, pieceName, place, type Translate } from './explain';
import { allPieces, coordinate, cross, faces, joined, location, type Position } from './geometry';
import { triggerAt } from './insertions';
import type { Beat } from './decisions';
import type { Plan } from './planner';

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
  const ids = [...watched, ...group.focus, ...cross, ...p.targets.flatMap(s => [s.edge, s.corner])];
  const moving = ids.filter(id => movedAt(from, id));
  const transfer = to < group.to ? moving.find(id => movedAt(to, id)) : undefined;
  const rider = group.shelter ? (offset === 1 ? group.shelter.rider : group.shelter.changed[0])
    : group.aim === 'split' ? p.detour?.changed.find(id => moving.includes(id)) : undefined;
  const focus = rider ?? transfer ?? moving[0] ?? allPieces.find(id => movedAt(from, id))!;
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
    return { title, ask: t(`下一转要用${lastFace}把${name}送到${goal}。现在只动${face}，让它在哪儿等？`,
      `The next ${lastFace} turn will take the ${name} to the ${goal}. Turn the ${face} now. Where should it wait?`),
    why: t(`从${goal}倒着想，先要到${dest}。现在只转${lastFace}就能接上。`,
      `Work back from the ${goal}. It needs to be at the ${dest} first. Now the ${lastFace} face can pick it up.`) };
  }
  const why = !last ? t(`${name}在${dest}，接着转${faceName(p.moves[to], t)}不会碰到它。`,
    `The ${name} is at the ${dest}. The next ${faceName(p.moves[to], t)} turn will leave it there.`)
    : t(`${name}到了${dest}。`, `The ${name} reached the ${dest}.`);
  return { title, ask: t(`${name}在${start}。只转${face}，把它送到${dest}，让${color}色贴纸对着${spot}。`,
    `The ${name} is at the ${start}. Turn the ${face} to reach the ${dest} with ${color} on the ${spot}.`), why };
}

import { MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { contact, type Contact, type Link } from './contacts';
import { colorName, direction, pieceName, place, type Translate } from './explain';
import { faces, location, type Position, type State } from './geometry';

export function faceName(face: string, t: Translate) {
  return t(`${direction(face, t)}面（${face}）`, `the ${direction(face, t)} face (${face})`);
}

export function contactText(pos: Position, c: Contact, t: Translate) {
  const colour = colorName(pos, c.extra, t), side = faceName(c.face, t);
  const lead = t(`角上多出的${colour}色贴纸朝${side}。`, `Only the corner has ${colour}. It faces ${side}. `);
  switch (c.reason) {
    case 'joined':
      return lead + t(`角的另外两面都带着棱一起走。只有 ${c.face} 面会单独带走角，拆开这两块。`,
        `The corner's other two faces carry both pieces. Only a ${c.face} turn takes the corner away on its own.`);
    case 'one':
      return lead + t(`转 ${c.face} 时，棱不动。试试让角转到棱旁边，两面颜色都要接上。`,
        `Turn that face. The corner travels, the edge stays put. Match both other colours.`);
    case 'both':
      return lead + t(`棱也在这一层，转 ${c.face} 会一起跑。先把其中一块移开。`,
        'The edge would ride along. Move one piece off that layer first.');
    case 'far':
      return lead + t('棱在对面，角绕一圈也够不到。先把两块带近一点。',
        'The edge is on the opposite side. The corner cannot reach it yet. Bring them closer first.');
    case 'flipped':
      return lead + t('角能转到棱旁边，可两种颜色会对调。先改变其中一块的朝向。',
        'The corner can reach the edge, but the colours would be swapped. Change how one piece faces first.');
  }
}

/** Select a specific shared sticker as a sight line for the final turn. */
export function joinHint(pos: Position, state: State, link: Link, t: Translate) {
  const info = contact(state, link);
  if (info.turn === undefined) return contactText(pos, info, t);
  const colour = faces(link.edge)[0];
  const from = location(state, link.slot.corner)[faces(link.slot.corner).indexOf(colour)];
  const to = location(state, link.edge)[0];
  return t(`角上多出的${colorName(pos, info.extra, t)}色朝 ${info.face}。怎么转这一面，能把角上的${colorName(pos, colour, t)}色从 ${from} 转到 ${to}，和棱上的同色贴纸接起来？`,
    `The extra ${colorName(pos, info.extra, t)} sticker faces ${info.face}. Turn that face to carry the corner's ${colorName(pos, colour, t)} from ${from} to ${to}, matching the edge.`);
}

/** With a setup, say why a direct turn fails and what has to change. */
export function prepareJoin(pos: Position, a: State, b: State, link: Link, t: Translate) {
  const now = contact(a, link), later = contact(b, link);
  if (later.turn === undefined || now.reason === 'joined') return;
  const edge = pieceName(pos, link.edge, t);
  const movedEdge = location(a, link.edge).join('') !== location(b, link.edge).join('');
  const extra = colorName(pos, later.extra, t);
  const reason = now.reason === 'one'
    ? t(`除了 ${MOVE_NAMES[now.turn!]}，还可以换个位置接。`, `${MOVE_NAMES[now.turn!]} also joins them. Try a different landing. `)
    : now.reason === 'both'
    ? t(`两块都在 ${now.face} 面，转这一面会一起跑。`, `Both pieces ride ${now.face}. They would just move together. `)
    : now.reason === 'far'
    ? t(`${edge}在 ${now.face} 的对面，角还够不到。`, `The ${edge} is opposite ${now.face}, out of reach. `)
    : t(`现在转 ${now.face}，两色会接反。`, `Turning ${now.face} now would swap the two colours. `);
  return reason + (movedEdge
    ? t(`先把棱移到${place(b, link.edge, t)}，再看角上多出的${extra}色。`,
      `Take the edge to the ${place(b, link.edge, t)} first. Now look at the extra ${extra} sticker.`)
    : t(`先让角上多出的${extra}色朝 ${later.face}，棱就能留在原处等它了。`,
      `Point the corner's extra ${extra} sticker at ${later.face} first. The edge can then wait in place.`));
}

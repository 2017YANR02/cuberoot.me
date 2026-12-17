import { alignment, cross, type Position, type State } from './geometry';
import { pieceName, side, type Translate } from './explain';
import type { Plan } from './planner';

export type Milestone = { at: number; ids: number[]; kind: string; caption: string };

function together(state: State, a: number, b: number) {
  const d = alignment(state, a);
  return d !== undefined && d === alignment(state, b);
}

/** Compare on the same observable criterion for both routes. A contact
 * that disappears on a later turn cannot yet be treated as one unit. */
export function milestone(pos: Position, p: Plan, t: Translate): Milestone {
  const when = (at: number) => at ? t(`第 ${at} 步后`, `After move ${at}`) : t('一开始', 'From the start');
  const name = (id: number) => pieceName(pos, id, t);
  if (!p.targets.length) {
    let at = p.moves.length;
    let ids = cross.slice(0, 2);
    for (const [i, a] of cross.entries()) for (const b of cross.slice(i + 1)) {
      let start = p.moves.length;
      while (start && together(p.states[start - 1], a, b)) start--;
      if (start < at) { at = start; ids = [a, b]; }
    }
    const [a, b] = ids.map(name);
    return { at, ids, kind: t('排好两棱', 'Two edges'),
      caption: t(`${when(at)}，${a}和${b}都已底色朝下。之后它们一直保持这个间距。`,
        `${when(at)}, the ${a} and ${b} have the bottom colour down. Their spacing stays correct from here.`) };
  }
  // bonds are sorted by the first frame at which contact is permanent.
  const links = p.targets.map(slot => p.bonds.find(link => link.slot === slot)!).sort((a, b) => a.from - b.from);
  const { slot, edge, from: at } = links.at(-1)!;
  const ids = [...new Set(links.slice().reverse().flatMap(b => [b.slot.corner, b.edge]))];
  if (links.length === 2) {
    const first = links[0];
    const a = side(first.slot.name, t), b = side(slot.name, t);
    const description = first.from === at ? t(`${when(at)}，${a}和${b}两处同时连上。`,
      `${when(at)}, the ${a} and ${b} connections form together. `)
      : t(`${a}槽的角先接上${name(first.edge)}，${when(at)}，${b}槽的角也接上了${name(edge)}。`,
        `The ${a} corner connects to the ${name(first.edge)} first. ${when(at)}, the ${b} corner joins the ${name(edge)} too. `);
    return { at, ids, kind: t('两处相连', 'Two bonds'), caption: description + t('两处都能保留到最后。', 'Both connections last until the end.') };
  }
  const pair = edge === slot.edge;
  const pairedAt = p.bonds.find(b => b.slot === slot && b.edge === slot.edge)!.from;
  const caption = pair
    ? t(`${when(at)}，${name(edge)}和${name(slot.corner)}已经配好。之后再没分开，可以当一块追。`,
      `${when(at)}, the ${name(edge)} pairs with the ${name(slot.corner)}. They stay together. Track them as one.`)
    : t(`${when(at)}，${name(edge)}和${name(slot.corner)}连成柱块。从第 ${pairedAt} 步起，${name(slot.edge)}也一直连着这个角。`,
      `${when(at)}, the ${name(edge)} and ${name(slot.corner)} form a lasting block. From move ${pairedAt}, the ${name(slot.edge)} also stays with that corner.`);
  return { at, ids, kind: pair ? t('配成一对', 'Pair') : t('搭成柱块', 'Block'), caption };
}

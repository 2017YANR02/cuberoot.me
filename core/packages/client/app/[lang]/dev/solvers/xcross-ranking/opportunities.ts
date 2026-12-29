import { applyMove, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { atHome, complete, coordinate, cross, crossHome, joined, location, relative, slots, type Position, type Slot, type Stage, type State } from './geometry';
import { colorName, direction, pieceName, place, type Translate } from './explain';
import { contact } from './contacts';
import { contactText, joinHint } from './contactText';
import type { Bond, Plan } from './planner';

type Aim = 'edge' | 'pair' | 'pillar';
export type Pick = {
  piece: number;
  slot?: Slot;
  partners: number[];
  // A corner can pick up either adjacent cross edge. Keep every move,
  // including ones absent from the lesson, and its actual partner.
  moves: { turn: number; partner?: number }[];
  breaksGuard: boolean;
};
export type Opportunity = { at: number; aim: Aim; guard?: Bond; picks: Pick[] };

function choices(s: State, after: State[], aim: Aim, guard?: Bond): Pick[] {
  if (aim === 'edge') return cross.map(piece => ({
    piece, partners: [], breaksGuard: false,
    moves: atHome(s, piece) ? [] : after.flatMap((state, turn) => atHome(state, piece) ? [{ turn }] : []),
  }));
  return slots.filter(slot => slot !== guard?.slot).map(slot => {
    const partners = (aim === 'pair' ? [slot.edge] : slot.neighbours).filter(e => !joined(s, slot, e));
    const moves: Pick['moves'] = [];
    let breaksGuard = false;
    after.forEach((state, turn) => {
      const partner = partners.find(e => joined(state, slot, e));
      if (partner === undefined) return;
      if (guard && !joined(state, guard.slot, guard.edge)) breaksGuard = true;
      else moves.push({ turn, partner });
    });
    return { piece: slot.corner, slot, moves, partners, breaksGuard };
  });
}

/** Standalone eye training starts at an unrelated scramble, before a
 * lesson plan exists. Accept every partner that can be reached in one. */
export function spotFrom(s: State, aim: Aim): Opportunity {
  const after = MOVE_NAMES.map((_, m) => applyMove(s, m));
  return { at: 0, aim, picks: choices(s, after, aim) };
}

const fingerprint = (q: Opportunity) => q.aim + '/' + q.picks.filter(p => p.moves.length)
  .map(p => p.piece + '=' + p.moves.map(m => m.turn)).join('/');

/** The route supplies real positions, never the answer key. Start as early
 * as possible, mix ideas, and prefer a second connection that leaves the
 * first intact. Do not ask several questions about the same position. */
export function opportunities(plan: Plan): Opportunity[] {
  const kinds: Aim[] = plan.targets.length ? ['pair', 'pillar'] : ['edge'];
  const possible: Opportunity[] = [];
  for (let at = 0; at < plan.moves.length; at++) {
    const s = plan.states[at];
    const after = MOVE_NAMES.map((_, m) => applyMove(s, m));
    const protect = plan.targets.length === 2 ? plan.bonds.filter(b => b.from <= at) : [];
    for (const aim of kinds) {
      for (const guard of [...protect, undefined]) {
        const picks = choices(s, after, aim, guard);
        const q = { at, aim, guard, picks };
        if (!picks.some(p => p.moves.length)) continue;
        possible.push(q);
        break;
      }
    }
  }
  // A route can simply preserve a slot that was solved from the start.
  if (!possible.length) return plan.targets.length ? opportunities({ ...plan, targets: [] }) : [];
  const inPlan = (q: Opportunity) => q.picks.some(p => p.moves.some(m => m.turn === plan.moves[q.at]));
  const first = possible.filter(q => q.at === possible[0].at);
  const rounds = [first.find(inPlan) ?? first[0]];
  while (rounds.length < 3) {
    const left = possible.filter(q => !rounds.some(r => r.at === q.at || fingerprint(r) === fingerprint(q)));
    if (!left.length) break;
    const protect = !rounds.some(q => q.guard) && left.some(q => q.guard);
    const useful = protect ? left.filter(q => q.guard) : left;
    const different = useful.filter(q => !rounds.some(r => r.aim === q.aim));
    const candidates = different.length ? different : useful;
    rounds.push(candidates.find(inPlan) ?? candidates[0]);
  }
  return rounds.sort((a, b) => a.at - b.at);
}

/** Contrast two valid observations. Prefer the same corner with a
 * different partner, so the effect on the cross is easy to isolate. */
export function compareTurns(s: State, q: Opportunity, picked: Pick, move: number) {
  const point = (pick: Pick, turn: number) => {
    const state = applyMove(s, turn);
    return { pick, turn, state, home: crossHome(state).length };
  };
  if (!picked.moves.some(m => m.turn === move)) return;
  const first = point(picked, move);
  const options = q.picks.flatMap(p => p.moves.map(m => point(p, m.turn)))
    .filter(p => p.home !== first.home);
  const second = options.find(o => o.pick === picked) ?? options.find(o => o.turn !== move);
  if (second) return [first, second];
}

export function compareClue(plan: Plan | undefined, q: Opportunity, state: State, fixed: Slot[] | undefined, t: Translate) {
  const stage = plan?.targets.length as Stage | undefined;
  const next = plan?.moves[q.at + 1];
  const group = relative(state);
  if (stage !== undefined && complete(state, stage, fixed)) return t('这一转已经完成整题。点小图比较另一种。', 'This turn solves the whole exercise. Tap to compare.');
  if (plan && stage !== undefined && next !== undefined && q.at + 2 === plan.moves.length && complete(applyMove(state, next), stage, fixed)) {
    return t(`再转 ${MOVE_NAMES[next]} 就能完成整题。点另一张图比较。`,
      `One more ${MOVE_NAMES[next]} finishes the exercise. Tap the other diagram to compare.`);
  }
  if (group.turn >= 0 && group.edges.length > 1) {
    return t(`还有 ${group.edges.length} 条棱排好了间距，都只差 ${MOVE_NAMES[group.turn]}。点小图比较。`,
      `${group.edges.length} edges have the right spacing. They all need ${MOVE_NAMES[group.turn]}. Tap to compare.`);
  }
  return t('两种转法都可以。点小图，看看哪一种能顺便做好更多十字棱。', 'Both work. Tap the diagrams to see which one also solves more cross edges.');
}

export function wrongPick(pos: Position, start: State, pick: Pick, t: Translate) {
  const name = pieceName(pos, pick.piece, t);
  if (pick.breaksGuard) return t('能接上，可是会拆掉描边的那组。找一个能让它们继续相连的角。',
    'You can make that connection, but it breaks the outlined one. Find a corner that can keep it together.');
  if (pick.slot) {
    if (!pick.partners.length) return t('这组已经连好了。找一组还差一转的。', 'Already connected. Find a new connection one turn away.');
    const edge = pick.partners[0];
    return t(`试着配${pieceName(pos, edge, t)}。`, `For the ${pieceName(pos, edge, t)}, check the corner. `)
      + contactText(pos, contact(start, { slot: pick.slot, edge }), t);
  }
  if (atHome(start, pick.piece)) return t(`${name}已经到家了。找一条还差一转的。`,
    `The ${name} is already home. Look for one that still needs a turn.`);
  const bottom = colorName(pos, 'D', t);
  return t(`${name}在${place(start, pick.piece, t)}，${bottom}色朝${direction(location(start, pick.piece)[0], t)}。只转一面还不能让两色都对上中心。`,
    `The ${name} is at the ${place(start, pick.piece, t)} with ${bottom} facing the ${direction(location(start, pick.piece)[0], t)}. One turn cannot match both centres.`);
}

export function turningHint(pos: Position, s: State, pick: Pick, t: Translate) {
  const { turn, partner } = pick.moves[0];
  const face = direction(MOVE_NAMES[turn][0], t);
  const name = pieceName(pos, pick.piece, t);
  if (partner === undefined) return t(`只转${face}面。让${name}的${colorName(pos, 'D', t)}色朝下，另一面也要对准中心。`,
    `Turn the ${face} face. Point the ${colorName(pos, 'D', t)} sticker of the ${name} down and match the side centre.`);
  return joinHint(pos, s, { slot: pick.slot!, edge: partner }, t);
}

export function afterTurn(pos: Position, q: Opportunity, pick: Pick, turn: number, before: State, after: State, t: Translate) {
  const hit = pick.moves.find(m => m.turn === turn);
  const name = (id: number) => pieceName(pos, id, t);
  const moved = (id: number) => coordinate(before, id) !== coordinate(after, id);
  const id = pick.piece;
  const guard = q.guard;
  if (hit) {
    const lost = cross.filter(e => atHome(before, e) && !atHome(after, e));
    const other = hit.partner;
    const first = other === undefined
      ? t(`${name(id)}两面都对准了中心。`, `The ${name(id)} matches both centres. `)
      : t(`${name(moved(id) ? other : id)}没有动，${name(moved(id) ? id : other)}转过来和它接上了。`,
        `The ${name(moved(id) ? other : id)} stayed still. The ${name(moved(id) ? id : other)} came to meet it. `);
    if (guard) return first + t('原来那组也一直连着。', 'The first connection stayed intact.');
    if (lost.length) return first + t(`留意${name(lost[0])}离开了原位，接下来记得把它带回去。`,
      `The ${name(lost[0])} moved away from home. Remember to bring it back.`);
    const others = cross.filter(e => e !== id && e !== other && !atHome(before, e) && atHome(after, e));
    return others.length ? first + t(`还顺便做好了${name(others[0])}。`, `The ${name(others[0])} also reached home.`) : first;
  }
  if (guard && !joined(after, guard.slot, guard.edge)) return t(`${name(guard.slot.corner)}和${name(guard.edge)}分开了。试试不拆开它们的那一面。`,
    `That splits the ${name(guard.slot.corner)} and ${name(guard.edge)}. Try a face that keeps them together.`);
  if (!pick.slot) return !moved(id)
    ? t('这次没有碰到选中的棱。找一下它在哪两个面上。', 'That did not move your edge. Which two faces is it on?')
    : t(`${name(id)}到了${place(after, id, t)}。看看底色朝向，再对照侧面中心。`,
      `The ${name(id)} went to the ${place(after, id, t)}. Check the bottom sticker and the side centre.`);
  if (pick.partners.every(e => moved(e) === moved(id))) {
    return moved(id)
      ? t('角和棱一起转了，它们的相对位置没变。试着只带走角。', 'Both pieces moved together. Their spacing stayed the same. Try moving only the corner.')
      : t('角和棱都没有动。转角上多出的那种颜色朝着的面。', 'Neither piece moved. Turn the face of the extra sticker on the corner.');
  }
  if (!moved(id)) return t('棱转走了，角还在原地。回去试试让棱等着，转角过来。', 'The edge moved and the corner stayed still. Retry with the edge waiting for the corner.');
  if (pick.partners.some(e => location(after, e).every(f => location(after, id).includes(f)))) {
    return t('两块挨得很近。还要让两个面上的颜色同时接上。', 'The pieces are touching. Their colours still need to match on both faces.');
  }
  return t('这次还没碰到一起。看看要转四分之一圈，还是半圈。', 'The pieces are still apart. Try a quarter turn or a half turn.');
}

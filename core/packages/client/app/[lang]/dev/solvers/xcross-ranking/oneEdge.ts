import { applyMove, applySequence, FACE_NAMES, INV_MOVE, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { colorName, direction, pieceName, place, type Translate } from './explain';
import { atHome, coordinate, crossHome, faces, location, trace, type Position, type State } from './geometry';
import { fold } from './insertions';

/** A constructive beginner route, independent of the multi-piece search.
 * Lift to the top with the bottom colour facing up, or feed a sideways
 * sticker through the middle. A borrowed side has to be paid back. */
const top = [[], [0], [1], [2]];
const turns = MOVE_NAMES.map((_, i) => i);
const quarters = (face: string) => turns.filter(m => MOVE_NAMES[m][0] === face && m % 3 !== 1);

export type Leg = { edge: number; moves: number[]; states: State[] };

export function placeEdge(s: State, edge: number): Leg {
  if (atHome(s, edge)) return { edge, moves: [], states: [s] };
  const keep = crossHome(s);
  const dest = faces(edge)[1];
  const [down, side] = location(s, edge);
  let best = Infinity;
  let result: Leg | undefined;

  function offer(moves: number[]) {
    if (moves.length > best) return;
    const states = trace(s, moves);
    const end = states.at(-1)!;
    if (!atHome(end, edge) || keep.some(id => !atHome(end, id))) return;
    if (states.slice(0, -1).some(st => atHome(st, edge) && keep.every(id => atHome(st, id)))) return;
    // Prefer keeping the solved edges in sight. Only count gains at the
    // checkpoint, once any borrowed piece is back.
    const loan = keep.some(id => states.some(st => !atHome(st, id)));
    const cost = moves.length + Number(loan) * .7 + moves.filter(m => m >= 15).length * .1
      + (4 - crossHome(end).length) * .2;
    if (cost < best) { best = cost; result = { edge, moves, states }; }
  }

  // Direct drops, simultaneous D alignment, or a single setup and drop.
  // Both turns must carry the chosen edge in this family.
  for (const m of turns) {
    const next = applyMove(s, m);
    if (coordinate(s, edge) === coordinate(next, edge)) continue;
    if (atHome(next, edge)) offer([m]);
    else for (const n of turns) {
      if (Math.floor(m / 3) !== Math.floor(n / 3) && atHome(applyMove(next, n), edge)) offer([m, n]);
    }
  }

  const payBack = (m: number) => keep.some(id => faces(id)[1] === MOVE_NAMES[m][0]) ? [INV_MOVE[m]] : [];
  function fromTop(prefix: number[], undo: number[] = []) {
    const up = applySequence(s, prefix);
    for (const u of top) {
      const here = applySequence(up, u);
      const [base, other] = location(here, edge);
      if (base === 'U') {
        if (other === dest) offer([...prefix, ...u, ...undo, FACE_NAMES.indexOf(dest) * 3 + 1]);
      } else if (other === 'U') {
        // Move the top to the side of the target, put the side colour
        // against its own centre, then drop and restore the working face.
        for (const m of quarters(base)) {
          if (location(applyMove(here, m), edge)[1] !== dest) continue;
          for (const n of quarters(dest)) offer([...prefix, ...u, m, n, ...payBack(m)]);
        }
      }
    }
  }
  function fromMiddle(prefix: number[]) {
    const middle = applySequence(s, prefix);
    for (const m of quarters(location(middle, edge)[1])) {
      const lifted = applyMove(middle, m);
      if (location(lifted, edge)[0] === 'U') fromTop([...prefix, m], payBack(m));
    }
  }
  if (down === 'U' || side === 'U') fromTop([]);
  else if (down === 'D') fromTop([FACE_NAMES.indexOf(side) * 3 + 1]);
  else if (side === 'D') for (const m of quarters(down)) fromMiddle([m]);
  else fromMiddle([]);
  if (!result) throw new Error('Cross edge has no guarded route');
  return result;
}

export function edgeCue(pos: Position, leg: Leg, i: number, t: Translate) {
  const { moves, states, edge } = leg;
  const move = moves[i], a = states[i], b = states[i + 1];
  const angle = MOVE_NAMES[move][0];
  const face = direction(angle, t);
  const id = coordinate(a, edge) !== coordinate(b, edge) ? edge
    : crossHome(states[0]).find(e => !atHome(a, e) && atHome(b, e))!;
  const name = pieceName(pos, id, t), start = place(a, id, t), end = place(b, id, t);
  const bottom = colorName(pos, 'D', t), side = colorName(pos, faces(id)[1], t);
  const [before, other] = location(a, id);
  const [base, outside] = location(b, id);
  const borrowed = crossHome(states[0]).find(e => atHome(a, e) && !atHome(b, e));
  const loan = borrowed !== undefined ? pieceName(pos, borrowed, t) : '';
  const back = crossHome(states[0]).find(e => !atHome(b, e));
  const cue = (title: string, ask: string, why: string) => ({ id, borrowed, move, title, ask, why: why + (loan
    ? t(`记住 ${MOVE_NAMES[move]}，它也带走了${loan}，稍后要反着拧回来。`,
      ` Remember ${MOVE_NAMES[move]}. It moves the ${loan} too, so we will undo it later.`) : '') });

  if (id !== edge) {
    const taken = states.findIndex(s => !atHome(s, id));
    const original = MOVE_NAMES[moves[taken - 1]];
    return cue(t(`接回${name}`, `Restore the ${name}`),
      t(`刚才用 ${original} 借了位置。现在${name}在${start}，怎样把那一转倒回去？`,
        `We borrowed space with ${original}. The ${name} is at the ${start}. Which turn undoes ${original}?`),
      t(`${name}回到${end}。刚才选的${pieceName(pos, edge, t)}也留在原位。`,
        `The ${name} is back at the ${end}. The ${pieceName(pos, edge, t)} you chose stayed put.`));
  }
  if (atHome(b, id)) {
    const ask = angle === 'D'
      ? t(`${bottom}色已经朝下。只转底层，让${side}色对上${side}色中心。`,
        `${bottom} faces down. Turn just the bottom to line up ${side} with its centre.`)
      : before === 'U'
      ? t(`${side}色已经对着中心。只转${face}面，怎样让上面的${bottom}色落到底下？`,
        `${side} already matches its centre. Turn the ${face} face to bring ${bottom} from the top to the bottom.`)
      : t(`${side}色挨着同色中心。只转${face}面，让${bottom}色朝下。`,
        `${side} is next to its centre. Turn just the ${face} face until ${bottom} points down.`);
    return cue(t(`送${name}回家`, `Bring the ${name} home`), ask, back !== undefined
      ? t(`${name}已经对好。还有借走的${pieceName(pos, back, t)}要接回来。`,
        `The ${name} is home. One job left. Bring back the displaced ${pieceName(pos, back, t)}.`)
      : t(`${bottom}色在底下，${side}色也对着中心。两面都对才算好。`,
        `${bottom} faces down and ${side} matches its centre. Check both colours every time.`));
  }
  if (base === 'U' && before === 'U') return cue(t('先对侧色', 'Match the side colour'),
    t(`${bottom}色在顶上。转动顶层，让${side}色来到同色中心的正上方。`,
      `${bottom} is on top. Turn the top until ${side} is directly above its centre.`),
    t(`${side}色对齐了。等会儿转半圈，${bottom}色就会朝下。`, `${side} lines up. A half turn will point ${bottom} down.`));
  if (base === 'U') return cue(t(`让${bottom}色朝上`, `Point ${bottom} up`),
    before === 'D'
      ? t(`${name}在底下，但侧色不对。转底层会挪走做好的棱。只转${face}面，把它送到顶层。`,
        `The ${name} is down with the wrong side colour. A bottom turn would move solved edges. Use the ${face} face to lift it.`)
      : t(`${name}在${start}。只转${face}面，把${bottom}色送到顶上，给它找中心。`,
        `The ${name} is at the ${start}. Turn the ${face} face to send ${bottom} to the top and find its centre.`),
    t(`到了顶层就能横着走，不会碰到底层的棱。`, 'Now the edge can travel along the top without touching the bottom edges.'));
  if (other === 'U' && outside === 'U') return cue(t('从旁边进', 'Come in from the side'),
    t(`${bottom}色朝侧面，直接转半圈还会朝侧面。转顶层，把${name}送到${end}。`,
      `A half turn would leave ${bottom} facing sideways. Turn the top to move the ${name} to the ${end}.`),
    t(`现在它在${side}色中心旁边那一面。下一转可以让${side}色贴近中心。`,
      `It is on a face beside the ${side} centre. The next turn can bring ${side} next to that centre.`));
  if (outside === faces(id)[1] && base !== 'D') return cue(t('先送到中层', 'Use the middle layer'),
    t(`转${face}面，让${name}落在${end}，${side}色和中心挨到一起。`,
      `Turn the ${face} face to move the ${name} to the ${end}, with ${side} beside its centre.`),
    t(`${side}色对了。接下来只要让${bottom}色朝下。`, `${side} lines up. Now point ${bottom} down.`));
  if (base === 'D') return cue(t('先落底', 'Face down first'),
    t(`先别管侧色。转${face}面，把${name}送到${end}，让${bottom}色朝下。`,
      `Leave the side colour for now. Turn the ${face} face to take the ${name} to the ${end}, ${bottom} down.`),
    t(`${bottom}色朝下，下一转再对侧色。`, `${bottom} faces down. Match the side colour next.`));
  return cue(t('把翻过来的棱带出底层', 'Lift the flipped edge'),
    t(`${name}的${bottom}色朝侧面。转${face}面，把它带到${end}，借旁边那一面翻过来。`,
      `${bottom} faces sideways on the ${name}. Turn the ${face} face to move it to the ${end} so a neighbouring face can flip it.`),
    t(`${name}到了中层。换一面转，就能把${bottom}色送到上面。`,
      `The ${name} is in the middle. Use the other face to point ${bottom} up.`));
}

const length = (path: Leg[]) => fold(path.flatMap(l => l.moves)).length;

export type Swap = {
  from: number; route: Leg[]; saved: number; easier: Leg; needed: number; spot: State;
};

/** Test just one adjacent change of priority. Rebuild the whole suffix
 * rather than adding the costs of two independent edges. A third edge may
 * be the one that benefits, or a free edge may need attention this time. */
export function simplerOrder(path: Leg[]): Swap | undefined {
  let best: Swap | undefined;
  for (let i = 0; i + 1 < path.length; i++) {
    const start = path[i].states[0];
    const rest = path.slice(i).map(l => l.edge);
    [rest[0], rest[1]] = [rest[1], rest[0]];
    const other = path.slice(0, i);
    let s = start;
    for (const id of [...rest, ...crossHome(path.at(-1)!.states.at(-1)!)]) {
      if (atHome(s, id)) continue;
      const leg = placeEdge(s, id);
      other.push(leg);
      s = leg.states.at(-1)!;
    }
    const saved = length(path) - length(other);
    if (saved <= (best?.saved ?? 0) || crossHome(s).length !== 4) continue;
    const route = other.slice(i);
    const reduction = (l: Leg) => l.moves.length - (route.find(r => r.edge === l.edge)?.moves.length ?? 0);
    const prior = path.slice(i).sort((a, b) => reduction(b) - reduction(a))[0];
    if (reduction(prior) < 1) continue; // Only show changes with a concrete, visible reason.
    const cheaper = route.find(l => l.edge === prior.edge);
    const spot = cheaper?.states[0] ?? route.find(l => atHome(l.states.at(-1)!, prior.edge))!.states.at(-1)!;
    best = { from: i, route, saved, easier: prior, needed: cheaper?.moves.length ?? 0, spot };
  }
  return best;
}

export function swapClue(pos: Position, change: Swap, t: Translate) {
  const { route, easier, needed, spot } = change;
  const first = pieceName(pos, route[0].edge, t);
  const easierName = pieceName(pos, easier.edge, t);
  const where = place(spot, easier.edge, t);
  const old = easier.moves.length;
  const start = change.from
    ? t(`保留前面的走法，从第 ${change.from + 1} 条起先做${first}。`,
      `Keep the opening. For edge ${change.from + 1}, try the ${first}. `)
    : t(`试试先做${first}。`, `Try the ${first} first. `);
  if (!needed) return start + t(`这样${easierName}会顺路归位，原来单独做它用了 ${old} 步。`,
    `The ${easierName} will come home along the way. It had its own ${old}-move step before.`);
  if (route[0].edge === easier.edge) return start + t(`趁它还在${where}，只用 ${needed} 步。刚才留到后面用了 ${old} 步。`,
    `It needs ${needed} ${needed === 1 ? 'turn' : 'turns'} while it is at the ${where}. Later it needed ${old}.`);
  return start + t(`轮到${easierName}时，它会在${where}，从原来的 ${old} 步变成 ${needed} 步。`,
    `The ${easierName} will be at the ${where} when its turn comes. It needs ${needed} ${needed === 1 ? 'turn' : 'turns'} there instead of ${old}.`);
}

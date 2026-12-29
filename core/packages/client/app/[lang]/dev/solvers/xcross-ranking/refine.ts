import { formatMoves, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { finishBlock } from './bricks';
import { safeDrops } from './coach';
import { contact, nearbyJoins, type Link } from './contacts';
import { decisions } from './decisions';
import { colorName, pieceName, place, type Translate } from './explain';
import type { Milestone } from './milestones';
import { alignment, atHome, complete, cross, filled, inOrder, joined, slotsHome, type Position, type Slot } from './geometry';
import { hasIdleTurn, inspect, type Plan } from './planner';

export function commonTurns(a: Plan, b: Plan) {
  let n = 0;
  while (n < a.moves.length && a.moves[n] === b.moves[n]) n++;
  return n;
}

/** Can we improve this child's idea? Stay on the SAME corner, edge and
 * slot. Prefer keeping every move up to the join. Only if no shorter
 * finish fits do we look at a different way to meet, within three turns.
 * A different colour, slot or an unrelated optimum is not a revision. */
export function refineOpening(own: Plan, minimum: number, fixed?: Slot[]): Plan | undefined {
  const n = own.moves.length, link = own.bonds[0];
  if (own.targets.length !== 1 || n <= minimum || own.crossAt !== n || n > 60 ||
      !link || link.from > 3 || link.from >= n - 1) return;
  const start = own.states[0];
  const alsoSolved = slotsHome(own.states[n]);
  const seen = new Set<string>();
  let best: Plan | undefined;
  let score = Infinity;
  function accept(moves: number[]) {
    if (moves.length < minimum || moves.length >= n) return;
    const key = formatMoves(moves);
    if (seen.has(key)) return;
    seen.add(key);
    const p = inspect(start, moves, own.targets);
    if (!p || hasIdleTurn(p) || p.crossAt !== moves.length ||
        p.states.slice(0, -1).some(s => complete(s, 1, fixed)) ||
        !alsoSolved.every(s => filled(p.states.at(-1)!, s))) return;
    const common = commonTurns(own, p);
    // Keep every connection the learner had already made at the fork,
    // and the chosen block even if it meets in a different spot.
    if (own.bonds.some(b => (b === link || b.from <= common) &&
        !p.states.slice(b.from).every(s => joined(s, b.slot, b.edge)))) return;
    const setup = decisions(p).filter(b => b.aim === 'position').length;
    const cost = moves.length * 2 + 0.35 * p.score + setup - Math.min(common, 6)
      - (common && common < link.from ? 1 : 0);
    if (cost < score) { best = p; score = cost; }
  }
  // Test the exact join and a few later checkpoints. The final
  // checkpoints can often eliminate a small detour with no new setup.
  for (let at = link.from; at < n - 1; at++) {
    if (at !== link.from && at < n - 8) continue;
    finishBlock(start, link, own.moves.slice(0, at), n - 1, accept);
  }
  if (best || link.from < 2) return best;
  for (const path of nearbyJoins(start, link).slice(0, 16)) {
    if (path.length > link.from || path.every((m, i) => m === own.moves[i])) continue;
    finishBlock(start, link, path, n - 1, accept);
  }
  return best;
}

/** Compare the same two cross edges on both boards. Stop at the
 * earliest lasting spacing advantage within one small chunk. */
function earlierSpacing(own: Plan, revised: Plan, start: number, end: number) {
  for (let at = start; at <= end; at++) {
    for (const [i, a] of cross.entries()) for (const b of cross.slice(i + 1)) {
      if (inOrder(own.states[at], a, b)) continue;
      if (revised.states.slice(at).every(s => inOrder(s, a, b))) return { at, ids: [a, b] };
    }
  }
}

/** A different landing can leave more useful turns available. Only
 * compare drops which protect the block AND the work already done. */
function nextDrop(own: Plan, revised: Plan, link: Link, at: number) {
  const options = (p: Plan) => safeDrops(p.states[at], link)?.picks.filter(x => x.landing?.safe) ?? [];
  const before = options(own);
  return options(revised).find(x => x.landing?.turn === revised.moves[at]
    && !atHome(own.states[at], x.id) && !before.some(y => y.id === x.id));
}

/** Both routes are in the viewer's current grip. Find the first
 * permanent connection they share, even after a change of front. */
export function compareRevision(pos: Position, own: Plan, revised: Plan, t: Translate) {
  const common = commonTurns(own, revised);
  const link = own.bonds.find(a => revised.bonds.some(b => b.edge === a.edge && b.from <= a.from))!;
  const ids = [link.slot.corner, link.edge];
  const name = (id: number) => pieceName(pos, id, t);
  const [corner, edge] = ids.map(name);
  const saved = own.moves.length - revised.moves.length;
  const lead = common ? t(`保留你的前 ${common} 步。`,
    `Keep your first ${common === 1 ? 'move' : common + ' moves'}. `) : '';
  const join = link.from > common;
  const intro = lead + (join
    ? t(`还是用${corner}和${edge}。换个接法，整把能省 ${saved} 步。`,
      `Join the same ${corner} and ${edge} in a different way to save ${saved} ${saved === 1 ? 'move' : 'moves'}.`)
    : t(`让${corner}和${edge}继续连着。换个收尾，整把能省 ${saved} 步。`,
      `Keep the ${corner} and ${edge} together. A new finish saves ${saved} ${saved === 1 ? 'move' : 'moves'}.`));
  const first = Math.min(Math.max(common + 1, link.from), revised.moves.length);
  const drop = nextDrop(own, revised, link, first);
  const group = earlierSpacing(own, revised, first, drop ? first : Math.min(common + 3, revised.moves.length));
  const at = group?.at ?? first;
  function point(p: Plan): Milestone {
    const kind = formatMoves(p.moves.slice(common, at));
    const state = p.states[at];
    if (group) {
      const [a, b] = group.ids;
      const d = alignment(state, a);
      const caption = p === own
        ? t(`${kind} 后，${name(a)}在${place(state, a, t)}，${name(b)}在${place(state, b, t)}。能不能先把它们排好，再一起对齐？`,
          `After ${kind}, the ${name(a)} is at the ${place(state, a, t)} and the ${name(b)} at the ${place(state, b, t)}. Can you line them up together?`)
        : d === -1
        ? t(`${kind} 后，${name(a)}和${name(b)}都到家了。接下来留意这两条的间距。`,
          `After ${kind}, the ${name(a)} and ${name(b)} are home. Watch their spacing from here.`)
        : t(`${kind} 让${name(a)}和${name(b)}排好了。想象转一次 ${MOVE_NAMES[d!]}，两条就能一起对上中心。`,
          `${kind} puts the ${name(a)} and ${name(b)} in order. Picture a single ${MOVE_NAMES[d!]} lining both up with their centres.`);
      return { at, kind, ids: group.ids, caption };
    }
    if (drop) {
      const target = name(drop.id), where = place(state, drop.id, t);
      const caption = p === own
        ? t(`${target}在${where}。要保住刚才做好的块，一步还送不回去。换个接法试试。`,
          `The ${target} is at the ${where}. No single move gets it home while protecting your work. Try the other route.`)
        : t(`${target}到了${where}。哪一转能把它送回家，又不拆开${corner}和${edge}？`,
          `The ${target} is at the ${where}. What gets it home in one move without splitting the ${corner} and ${edge}?`);
      return { at, kind, ids: [drop.id, ...ids], caption };
    }
    const c = contact(state, link);
    const caption = t(`${kind} 后，${corner}在${place(state, link.slot.corner, t)}。多出来的${colorName(pos, c.extra, t)}色朝 ${c.face}，接下来避开这一面。`,
      `After ${kind}, the ${corner} is at the ${place(state, link.slot.corner, t)}. Its extra ${colorName(pos, c.extra, t)} sticker faces ${c.face}. Avoid that face next.`);
    return { at, kind, ids, caption };
  }
  const points = [
    { key: 'mine', plan: own, point: point(own), name: t('原来', 'Mine') },
    { key: 'revised', plan: revised, point: point(revised), name: t('改后', 'New') },
  ];
  return { common, intro, points, saved };
}

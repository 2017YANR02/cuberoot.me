import { applyMove, formatMoves, MOVE_NAMES, parseMoves } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { elbowAt } from './elbow';
import { finishBlock } from './bricks';
import { contact, links, liveLinks, type Link } from './contacts';
import { joinHint } from './contactText';
import { decisions, type Beat } from './decisions';
import { caption, colorName, landingLabel, pieceName, place, side, type Translate } from './explain';
import { allPieces, atHome, brokenSpacing, complete, coordinate, cross, crossHome, filled, joined, relative, slots, slotsHome, trace, type Position, type State } from './geometry';
import { fold } from './insertions';
import { connectionGoal, watch } from './observe';
import { oneTurn, oneTurnText } from './oneTurn';
import { hasIdleTurn, inspect, type Lesson, type Plan } from './planner';
import { bringOneMore } from './spacing';

/** Describe a consequence, not conformity with a solution. A move that
 * splits one block may create another, or complete a whole slot. */
export function notice(lesson: Lesson, before: State, now: State, turn: number, t: Translate,
  asked?: Continuation, pin?: Link) {
  const { pos, stage, fixed } = lesson;
  const name = (id: number) => pieceName(pos, id, t);
  const allowed = fixed ?? slots;
  const active = stage ? liveLinks(now, allowed) : [];
  const made = active.filter(b => !joined(before, b.slot, b.edge))
    .sort((a, b) => Number(a.edge !== a.slot.edge) - Number(b.edge !== b.slot.edge));
  const finished = stage && allowed.find(s => !filled(before, s) && filled(now, s));
  const split = pin && joined(before, pin.slot, pin.edge) && !joined(now, pin.slot, pin.edge);
  const lost = split ? pin : stage && liveLinks(before, allowed).find(b => !joined(now, b.slot, b.edge));
  const landed = crossHome(now).filter(id => !atHome(before, id));
  const carried = active.find(b => coordinate(before, b.edge) !== coordinate(now, b.edge));
  const block = made[0] ?? carried;
  const subject = (b: Link) => t(`${name(b.slot.corner)}和${name(b.edge)}`, `The ${name(b.slot.corner)} and ${name(b.edge)}`);
  // If the chosen block broke, explain that first, even if a different
  // pair formed by accident. A requested setup also outranks incidental
  // movement of other pieces.
  if (asked && !split && asked.plan.moves[asked.at] === turn) {
    const clue = nextQuestion(pos, asked, t);
    const useful = made.some(b => clue.ids.includes(b.slot.corner) || clue.ids.includes(b.edge))
      || (finished && clue.ids.includes(finished.corner));
    if (!useful) return {
      headline: t(`转完 ${MOVE_NAMES[turn]}，再看一眼`, `Look again after ${MOVE_NAMES[turn]}`),
      text: clue.why, ids: clue.ids,
    };
  }
  if (finished && !split) {
    const where = side(finished.name, t);
    return {
      headline: t(`${where}槽做好了`, `${where} slot complete`),
      text: t(`${name(finished.corner)}和${name(finished.edge)}都对准了中心。`,
        `The ${name(finished.corner)} and ${name(finished.edge)} match their centres.`),
      ids: [finished.corner, finished.edge],
    };
  }
  if (block && !split) {
    const elbow = made.length ? elbowAt(now, block.slot) : undefined;
    if (elbow && !elbow.solved) {
      const [left, right] = elbow.edges;
      return {
        headline: t('三块连成直角了', 'Three pieces make an L'),
        text: t(`${name(block.slot.corner)}同时接住了${name(left)}和${name(right)}。想让三块一起动，先找它们共有的颜色。`,
          `The ${name(block.slot.corner)} holds both the ${name(left)} and the ${name(right)}. Find their shared colour to move all three together.`),
        ids: elbow.ids, link: block,
      };
    }
    const c = contact(now, block);
    const colour = colorName(pos, c.extra, t);
    const headline = made.length ? block.edge === block.slot.edge ? t('拼好了一对', 'You made a pair') : t('搭起了柱块', 'You built a block')
      : t('两块一起走了', 'They moved together');
    const changed = lost && made.length && lost.slot === block.slot;
    const lead = changed
      ? t(`角离开了${name(lost.edge)}，接上了${name(block.edge)}。`,
        `The corner left the ${name(lost.edge)} and joined the ${name(block.edge)}. `)
      : t(`${subject(block)}两面同色相接。`, `${subject(block)} match on both sides. `);
    const home = !made.length && landed.length > 1
      ? t(`${landed.length} 条棱一起到家了，两块还连着。`, `${landed.length} edges came home and the block stayed intact. `)
      : landed.length && !made.length ? t(`${name(landed[0])}到家了，两块还连着。`, `The ${name(landed[0])} is home and the block is intact. `) : undefined;
    return {
      headline: home ? t('一转做成两件事', 'Two gains in one turn') : headline,
      link: block, ids: [...new Set([block.slot.corner, block.edge, ...landed])],
      text: (home ?? lead) + t(`角上多出的${colour}色现在朝 ${c.face}。想让它们一直连着，就避开 ${c.face}。`,
        `The extra ${colour} faces ${c.face} now. Avoid that face to keep the block intact.`),
    };
  }
  if (lost) {
    const c = contact(before, lost);
    return {
      headline: t('刚才的两块分开了', 'The pieces came apart'),
      text: t(`角上多出的${colorName(pos, c.extra, t)}色朝 ${c.face}。${MOVE_NAMES[turn]} 带走了${name(lost.slot.corner)}，${name(lost.edge)}留在原地。可以撤销，也可以找新搭档。`,
        `The extra ${colorName(pos, c.extra, t)} faced ${c.face}. ${MOVE_NAMES[turn]} moved the ${name(lost.slot.corner)} away from the ${name(lost.edge)}. Undo or look for another partner.`),
      ids: [lost.slot.corner, lost.edge],
    };
  }
  if (landed.length > 1) {
    const names = landed.map(name).join(t('、', ', '));
    return {
      headline: t(`一次送回了 ${landed.length} 条`, `${landed.length} edges home at once`),
      text: t(`${names}都对上中心了。刚才它们在底层已经排好了顺序。`,
        `${names} now match their centres. Their spacing was already right before the turn.`),
      ids: landed,
    };
  }
  if (landed.length) return {
    headline: t(`${name(landed[0])}到家了`, `The ${name(landed[0])} is home`),
    text: t('两种颜色都对上中心了。观察下一条棱时，留意这条会不会被带走。',
      'Both stickers match their centres. Check if your next turn will move this edge too.'),
    ids: landed,
  };
  const group = relative(now);
  if (group.turn !== -1 && group.edges.length >= 2 && group.edges.length > relative(before).edges.length) return {
    headline: t(`${group.edges.length} 条棱排好了`, `${group.edges.length} edges in order`),
    text: t('它们的底色都朝下，只差同一次底层转动就能对上中心。可以等其他棱跟上。',
      'The bottom stickers face down. One bottom turn can line them all up. Let the other edges catch up first.'),
    ids: group.edges,
  };
  if (stage && (!pin || !joined(now, pin.slot, pin.edge))) {
    const chance = newConnection(lesson, before, now);
    if (chance) return {
      headline: asked ? t('换条路，也只差一转', 'Another join is one turn away')
        : chance.edge === chance.slot.edge ? t('再转一下就能配对', 'One turn from a pair')
        : t('再转一下就能搭柱块', 'One turn from a block'),
      text: t(`看${name(chance.slot.corner)}和${name(chance.edge)}。角上多了哪种颜色？试试只转那张贴纸朝着的面。`,
        `Look at the ${name(chance.slot.corner)} and the ${name(chance.edge)}. Which colour is on the corner alone? Try turning the face it points to.`),
      ids: [chance.slot.corner, chance.edge], chance,
    };
  }
  if (asked) {
    const { ids } = nextQuestion(pos, asked, t);
    const intended = asked.plan.states[asked.at + 1];
    const id = ids.find(i => coordinate(intended, i) !== coordinate(now, i));
    if (id === undefined) return;
    const here = landingLabel(pos, now, intended, id, t);
    const there = landingLabel(pos, intended, now, id, t);
    const orientation = place(now, id, t) === place(intended, id, t);
    return {
      headline: t(`再看${name(id)}`, `Check the ${name(id)}`), ids: [id],
      text: (orientation
        ? t(`位置对了，现在${here}。刚才的目标是${there}。`, `Right place, with ${here}. The clue aimed for ${there}. `)
        : t(`它现在在${here}，刚才想去的是${there}。`, `It is at the ${here}. The clue aimed for the ${there}. `))
        + t('可以接着试，或从这里再要一条线索。', 'Keep exploring or ask for a new clue from here.'),
    };
  }
}

/** Only interrupt free play for an opportunity created by the last
 * turn. Joining it must leave existing work, including a second block,
 * intact. An off-route move can be a discovery too. */
function newConnection(lesson: Lesson, before: State, now: State) {
  const active = liveLinks(now), solved = slotsHome(now), edges = crossHome(now);
  for (const link of links) {
    if (lesson.fixed && !lesson.fixed.includes(link.slot)) continue;
    const c = contact(now, link);
    if (c.turn === undefined || contact(before, link).turn !== undefined) continue;
    const s = applyMove(now, c.turn);
    if (active.every(b => joined(s, b.slot, b.edge)) && edges.every(e => atHome(s, e))
      && solved.every(slot => filled(s, slot)) && brokenSpacing(now, s) === undefined) return c;
  }
}

/** A local question, deliberately independent of the preferred route.
 * Any landing that keeps the chosen connection and the completed work
 * counts. Show a reason even for an edge that fails the question. */
export function safeDrops(s: State, link: Link) {
  if (!joined(s, link.slot, link.edge)) return;
  const edges = crossHome(s), done = slots.filter(x => filled(s, x));
  const trials = MOVE_NAMES.map((_, turn) => {
    const after = applyMove(s, turn);
    const split = !joined(after, link.slot, link.edge);
    const lost = edges.find(e => !atHome(after, e));
    const slot = done.find(x => !filled(after, x));
    // Protect every group that needs a common D turn, not just edges
    // already home. Otherwise a local drop can undo a deliberate offset.
    const broken = brokenSpacing(s, after);
    return { turn, after, split, lost, slot, broken, safe: !split && lost === undefined && !slot && broken === undefined };
  });
  const picks = cross.filter(e => !edges.includes(e)).map(id => {
    const ways = trials.filter(x => atHome(x.after, id));
    return { id, landing: ways.find(x => x.safe) ?? ways[0] };
  });
  if (picks.some(p => p.landing?.safe)) return { info: contact(s, link), picks, aligned: relative(s).edges.length > 1 };
}

type DropPuzzle = NonNullable<ReturnType<typeof safeDrops>>;

/** One turn from home need not mean "do it now". Before recommending
 * a local drop, check short finishes with the learner's own block. This
 * is an opt-in clue, never a reason to reject a valid manual choice. */
export function planDrops(lesson: Pick<Lesson, 'stage' | 'fixed'>, s: State, puzzle: DropPuzzle, last?: number): Continuation | undefined {
  const { info, picks } = puzzle;
  if (lesson.stage !== 1 || (lesson.fixed && !lesson.fixed.includes(info.slot))) return;
  const built = slotsHome(s);
  let best: Continuation | undefined;
  let score = Infinity;
  finishBlock(s, info, [], 7, moves => {
    if (!moves.length || (last !== undefined && Math.floor(moves[0] / 3) === Math.floor(last / 3))) return;
    const p = inspect(s, moves, [info.slot]);
    if (!p || hasIdleTurn(p) || p.crossAt !== moves.length || !preserves(p, info) ||
      p.states.slice(0, -1).some(st => complete(st, 1, lesson.fixed)) ||
      !built.every(slot => p.states.every(st => filled(st, slot)))) return;
    const ready = picks.some(q => q.landing?.safe && q.landing.turn === moves[0]);
    const together = moves.length > 1 && bringOneMore(s, moves[1], [info], moves[0]);
    const setups = decisions(p).filter(b => b.aim === 'position').length;
    const cost = moves.length * 2 + 0.48 * p.score + 0.85 * setups - (ready ? 0.85 : 0) - (together ? 1 : 0);
    if (cost < score) { score = cost; best = { plan: p, at: 0 }; }
  });
  return best;
}

export function preserves(plan: Plan, keep: Link, at = 0) {
  return plan.states.slice(at).every(s => joined(s, keep.slot, keep.edge));
}

export function continuationStart(frame: Position, moves: number[]) {
  const setup = formatMoves(fold([...parseMoves(frame.setup), ...moves]));
  const states = trace(frame.start, moves);
  return { setup, start: states.at(-1)!, previous: states.at(-2) };
}

/** Backward chaining. Each round starts at a real lesson checkpoint.
 * Only the last round starts at the scramble and can earn a solo star. */
export function rehearsalStarts(lesson: Lesson, beats: Beat[]) {
  const { guide, stage, fixed } = lesson;
  const starts = beats.map(b => b.from).filter(i => !complete(guide.states[i], stage, fixed));
  if (starts.length < 2) return [];
  const last = starts.pop()!;
  const middle = starts.filter(i => i > 0)
    .sort((a, b) => Math.abs(a - last / 2) - Math.abs(b - last / 2))[0];
  return middle === undefined ? [last, 0] : [last, middle, 0];
}

export interface Continuation { plan: Plan; at: number }

/** A choice can lead back to a known position by a different move order.
 * Match the whole state so even the occupant of a keyhole is correct. */
export function resumeAt(lesson: Lesson, s: State, recent?: Plan, keep?: Link): Continuation | undefined {
  const options = [recent, lesson.guide, ...(lesson.openings ?? []).filter(p => p.moves.length <= lesson.min + 3), lesson.alternative, lesson.shortest];
  for (const plan of new Set(options)) {
    if (!plan) continue;
    const at = plan.states.findIndex(a => a === s || allPieces.every(id => coordinate(a, id) === coordinate(s, id)));
    if (at < 0 || at >= plan.moves.length) continue;
    if (keep && (!plan.targets.includes(keep.slot) || !preserves(plan, keep, at))) continue;
    return { plan, at };
  }
}

/** Prefer a continuation that keeps what the learner has made. Respect
 * the chosen slot and prefer useful moves to undoing their last turn. */
export function keepProgress(lesson: Lesson, plans: Plan[], previous?: State, last?: number, keep?: Link,
  remaining = Infinity) {
  const current = lesson.pos.start;
  const relevant = lesson.fixed ?? slots;
  const links = lesson.stage ? liveLinks(current, relevant) : [];
  const built = links.filter(b => previous && !joined(previous, b.slot, b.edge));
  const solved = lesson.stage ? relevant.filter(s => filled(current, s)) : [];
  const simple = keep ? safeDrops(current, keep)?.picks.filter(q => q.landing?.safe) : undefined;
  const cost = (plan: Plan) => {
    const breaks = (link: Link) => !plan.bonds.some(b => !b.from && b.slot === link.slot && b.edge === link.edge);
    const bonus = simple?.some(q => q.landing?.turn === plan.moves[0]) ? 0.9 : 0;
    return plan.score - bonus + (keep ? 0.65 * plan.moves.length : 0)
      + (plan.crossAt < plan.moves.length && plan.crossAt > 0 ? 4 : 0)
      + (built.length && built.every(breaks) ? 5 : 0)
      + solved.filter(slot => !plan.targets.includes(slot) || !plan.states.every(s => filled(s, slot))).length * 3;
  };
  const matching = keep && plans.filter(p => p.targets.includes(keep.slot) && preserves(p, keep));
  // Count the student's prefix only once. Replanning must not grant a
  // fresh set of extra turns each time the student asks for a clue.
  // Protect their connection before spending the remaining allowance.
  let pool = matching?.length ? matching : plans;
  if (!pool.length) return lesson.guide;
  if (last !== undefined) {
    const onward = pool.filter(p => Math.floor(last / 3) !== Math.floor(p.moves[0] / 3));
    if (onward.length) pool = onward;
  }
  const integrated = pool.filter(p => p.crossAt === p.moves.length);
  if (integrated.length) pool = integrated;
  const intact = pool.filter(p => solved.every(slot => p.states.every(s => filled(s, slot))));
  if (intact.length) pool = intact;
  const limit = Math.max(remaining, pool.reduce((n, p) => Math.min(n, p.moves.length), Infinity));
  return pool.filter(p => p.moves.length <= limit).reduce((best, plan) => cost(best) <= cost(plan) ? best : plan);
}

/** Reveal one question and its actual moving piece. Direction is a
 * separate opt-in hint. Reuse the same checkpoints as guided practice. */
export function nextQuestion(pos: Position, { plan, at }: Continuation, t: Translate) {
  const part = decisions(plan).find(b => b.from <= at && b.to > at)!;
  const now = plan.states[at];
  const join = plan.bonds.find(b => b.from === at + 1 && part.focus.includes(b.slot.corner) && part.focus.includes(b.edge));
  const intent = at === part.from ? connectionGoal(pos, plan, part, t)?.text ?? '' : '';
  const ids = watch(plan, part);
  const turn = plan.moves[at];
  const beat = part.moves.length === 1 ? undefined : oneTurn(plan, part, at - part.from, ids);
  const { ask, why } = beat ? oneTurnText(pos, plan, part, beat, t) : caption(pos, plan, part, t);
  if (join && (part.aim === 'pair' || part.aim === 'block')) {
    return { turn, ids: [join.slot.corner, join.edge], text: intent + joinHint(pos, now, join, t), why };
  }
  if (!beat) return { turn, ids, text: ask, why };
  return { turn, ids: intent ? [...new Set([...beat.focus, ...part.focus])] : beat.focus, text: intent + ask, why };
}

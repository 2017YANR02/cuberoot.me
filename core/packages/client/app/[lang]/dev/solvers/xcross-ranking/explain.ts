import { applyMove, MOVE_NAMES } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CUBE_COLOR_LETTER_FOR_FACE, CUBE_COLOR_NAMES, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { alignment, atHome, coordinate, cross, crossHome, faces, filled, isCorner, joined, location, relative, slots, type Position, type State } from './geometry';
import { contact } from './contacts';
import { skipping, type Consequence, type Shortcut } from './consequence';
import type { Method, Plan } from './planner';
import type { Beat, Choice } from './decisions';

export type Translate = (zh: string, en: string) => string;
export function label(t: Translate, method: Method) {
  const titles: Record<Method, string> = {
    direct: t('看准再落底', 'Place the edges'), relative: t('先排相对位置', 'Use relative positions'),
    ready: t('带走现成的一对', 'Carry a free pair'), pair: t('先拼出一对', 'Make a pair'),
    keyhole: t('钥匙孔借位', 'Use a keyhole'), block: t('先搭柱块', 'Build a block'),
    insert: t('借一次顶层转动', 'Use a top turn'), split: t('拆开半圈', 'Split a half turn'),
    preserve: t('保护已好的槽', 'Protect a solved slot'), crossFirst: t('先十字，再接一对', 'Cross, then a pair'),
    together: t('边做十字边配对', 'Build along the way'),
  };
  return titles[method];
}

export function colorName(pos: Position, face: CubeFace, t: Translate) {
  const { zh, en } = CUBE_COLOR_NAMES[pos.colors[face]];
  return t(zh, en);
}
// Name a bottom corner using the same two side colours, in the same order,
// as its matching edge. A quarter yaw exchanges the two side axes.
// Preserve the original colour name as the child changes front.
export function readingOrder(id: number, yaw: number): CubeFace[] {
  const slot = slots.find(s => s.corner === id || s.edge === id);
  if (!slot) return faces(id);
  const pair = faces(slot.edge);
  if (yaw % 2) pair.reverse();
  return id === slot.corner ? ['D', ...pair] : pair;
}
export function pieceColors(pos: Position, id: number) {
  return readingOrder(id, pos.yaw).map(f => CUBE_COLOR_LETTER_FOR_FACE[pos.colors[f]]).join('');
}
export function pieceName(pos: Position, id: number, t: Translate) {
  const names = readingOrder(id, pos.yaw).map(face => colorName(pos, face, t));
  return t(names.join('') + (isCorner(id) ? '角' : '棱'), names.join('-') + (isCorner(id) ? ' corner' : ' edge'));
}
export function direction(f: string, t: Translate) {
  const names: Record<string, string> = {
    U: t('上', 'top'), D: t('下', 'bottom'), L: t('左', 'left'), R: t('右', 'right'), F: t('前', 'front'), B: t('后', 'back'),
  };
  return names[f];
}
export function place(s: State, id: number, t: Translate) {
  const at = location(s, id);
  return t([...'LRFBUD'].filter(f => at.includes(f as CubeFace)).map(f => direction(f, t)).join('') + '方',
    [...'UDFBLR'].filter(f => at.includes(f as CubeFace)).map(f => direction(f, t)).join(' '));
}
/** Two identical location labels would hide a flipped edge or twisted corner.
 * The first sticker distinguishes all orientations of either kind of piece. */
export function landingLabel(pos: Position, state: State, other: State, id: number, t: Translate) {
  const where = place(state, id, t);
  if (where !== place(other, id, t) || coordinate(state, id) === coordinate(other, id)) return where;
  const color = colorName(pos, faces(id)[0], t);
  const face = direction(location(state, id)[0], t);
  return t(`${color}色朝${face}`, `${color} facing the ${face}`);
}
export const side = (name: string, t: Translate) => t(direction(name[1], t) + direction(name[0], t), direction(name[0], t) + ' ' + direction(name[1], t));

export function methodTitle(p: Plan, t: Translate) {
  if (p.method === 'insert' && !p.detour) return t('穿插配对动作', 'Fit in a pair');
  if (p.method !== 'crossFirst') return label(t, p.method);
  if (!p.crossAt) return t('从已有十字接着做', 'Build on the cross');
  if (p.targets.length < 2) return label(t, p.method);
  return p.targets.some(slot => filled(p.states[p.crossAt], slot))
    ? t('先做 XCross，再接一对', 'XCross, then a pair')
    : t('十字后接两对', 'Cross, then two pairs');
}

export function outcome(p: Plan, t: Translate) {
  if (!p.targets.length) return t('十字', 'Cross');
  if (!p.crossAt) return t('已有十字', 'Cross in place');
  const made = p.targets.filter(s => filled(p.states[p.crossAt], s)).length;
  const start = ['Cross', 'XCross', 'XXCross'][made];
  return made === p.targets.length ? start : start + '+' + (p.targets.length - made);
}

export function describeMove(index: number, t: Translate) {
  const move = MOVE_NAMES[index];
  const name = direction(move[0], t);
  return t(`正对${name}面看，${['顺时针转 90°', '转半圈', '逆时针转 90°'][index % 3]}`,
    `Facing the ${name} face, turn ${['90° clockwise', 'halfway around', '90° counterclockwise'][index % 3]}`);
}

export function findFirst(plan: Plan, beats: Beat[]) {
  const early = plan.bonds.find(b => b.from <= 1 && !plan.states.every(s => filled(s, b.slot)));
  if (plan.keyholes[0]?.from === 0) return plan.keyholes[0].kept;
  return early?.edge ?? beats[0]?.focus[0] ?? cross[0];
}

export function introduction(pos: Position, plan: Plan, id: number, t: Translate) {
  const name = pieceName(pos, id, t);
  const key = plan.keyholes.find(k => !k.from && k.kept === id);
  if (key) return t(`点一下已经归位的${name}。同一个槽还缺${pieceName(pos, key.added, t)}。先想想怎样只补缺的那一块。`,
    `Tap the solved ${name}. Its slot still needs the ${pieceName(pos, key.added, t)}. How could you add just that piece?`);
  const anchor = plan.bonds.find(b => b.edge === id && b.from <= 1);
  if (anchor) {
    const corner = pieceName(pos, anchor.slot.corner, t);
    if (anchor.from === 0) return t(`点一下${name}。它已经和${corner}接好了，两面的颜色都能对上。`,
      `Tap the ${name}. It already matches the ${corner} on both faces.`);
    return t(`先点${name}。再看${corner}，只转一面就能让它们两面同色相接。`,
      `Tap the ${name}. Look for the ${corner}. One turn can match both colours.`);
  }
  if (plan.method === 'crossFirst') return t(`先点${name}。这次把十字和后面的配对分开想，看看最后一条棱会带动谁。`,
    `Tap the ${name}. Plan the cross separately and watch which pieces the last edge moves.`);
  if (plan.method === 'preserve') return t(`先点${name}。已经有完整的槽，尽量避开它做十字。`,
    `Tap the ${name}. There is a solved slot to protect while building the cross.`);
  const earlyHalf = plan.targets.find(s => (id === s.edge || id === s.corner)
    && !atHome(pos.start, id) && plan.states.slice(1, 4).some(state => atHome(state, id)));
  if (earlyHalf && plan.bonds[0]?.from > 3) {
    const other = pieceName(pos, id === earlyHalf.edge ? earlyHalf.corner : earlyHalf.edge, t);
    return t(`先点${name}。它可以先回${side(earlyHalf.name, t)}槽。另一块${other}稍后跟着十字一起回来。`,
      `Tap the ${name}. It can go home to the ${side(earlyHalf.name, t)} slot first. Bring the ${other} back as you build the cross.`);
  }
  const coming = plan.bonds.find(b => b.from <= 3 && (b.edge === id || b.slot.corner === id));
  if (coming) {
    const other = pieceName(pos, id === coming.edge ? coming.slot.corner : coming.edge, t);
    return t(`先点${name}。再找${other}，它在${place(pos.start, id === coming.edge ? coming.slot.corner : coming.edge, t)}。看能不能让它们在同一面碰头。`,
      `Tap the ${name}. Look for the ${other}. Can you make the two pieces meet on the same face?`);
  }
  if (relative(pos.start).edges.length > 1 && relative(pos.start).turn >= 0) {
    return t(`点一下${name}。底下已有几条棱的相对位置是对的，可以留到最后一起对齐。`,
      `Tap the ${name}. Several bottom edges already have the right spacing. They can line up together later.`);
  }
  const colour = colorName(pos, faces(id)[0], t);
  const face = location(pos.start, id)[0];
  if (cross.includes(id)) return t(`在${place(pos.start, id, t)}找到${name}。它的${colour}色现在朝 ${face}。想让它朝下，另一面要对着哪个中心？`,
    `Find the ${name} at the ${place(pos.start, id, t)}. Its ${colour} sticker faces ${face}. When it faces down, which centre should the other sticker match?`);
  return t(`点一下${name}。它的${colour}色朝 ${face}，转哪一面会带走它？`,
    `Tap the ${name}. Its ${colour} sticker faces ${face}. Which turn will take it along?`);
}

export function difference(pos: Position, proof: Consequence, t: Translate) {
  const [id, second] = proof.ids;
  const a = pieceName(pos, id, t), b = second !== undefined && pieceName(pos, second, t);
  const suffix = proof.suffix.map(m => MOVE_NAMES[m]).join(' ');
  switch (proof.effect) {
    case 'keep':
      return t(`直接转 ${suffix} 会拆开${a}和${b}。先挪一下，两块就能一起留下。`,
        `Starting with ${suffix} would split the ${a} and ${b}. The setup keeps them together.`);
    case 'connect':
      return t(`接下来都转 ${suffix}。省掉这一步，${a}就接不上${b}了。`,
        `Both paths continue with ${suffix}. Skip the setup and the ${a} misses the ${b}.`);
    case 'home':
      return t(`后面同样转 ${suffix}，只有先挪这一步，${a}才能到家。`,
        `With ${suffix} next, only the path with the setup brings the ${a} home.`);
    case 'line':
      return t(`同样转 ${suffix}，先挪一步才能让${a}和${b}排好顺序。`,
        `After ${suffix}, only the path with the setup lines up the ${a} and ${b}.`);
    case 'dodge':
      return t(`省掉这一步，${suffix} 会带走${a}。先挪开，它就安全了。`,
        `Without the setup, ${suffix} takes the ${a} away. Park it clear of the turn first.`);
    case 'reach':
      return t(`原来转 ${suffix} 碰不到${a}。先把它送过去，这一转就能带上它。`,
        `On its own, ${suffix} misses the ${a}. The setup puts it on the turning face.`);
  }
}

export function explainShortcut(pos: Position, shortcut: Shortcut, t: Translate) {
  const { turn, dropped, gained, missed } = shortcut;
  const lead = t(`直接转 ${MOVE_NAMES[turn]} 也能接上。`, `${MOVE_NAMES[turn]} would join them too. `);
  if (dropped) return lead + t(`可这样会拆开${pieceName(pos, dropped.slot.corner, t)}和${pieceName(pos, dropped.edge, t)}，多绕一下就能都留住。`,
    `But it splits the ${pieceName(pos, dropped.slot.corner, t)} and ${pieceName(pos, dropped.edge, t)}. The longer start keeps both connections.`);
  const before = crossHome(shortcut.plain).length, after = crossHome(shortcut.stop).length;
  if (after - before > 1) return lead + t(`看看底层。走课堂这条路，十字棱能多放好 ${after - before} 条。`,
    `Check the bottom. The longer start solves ${after - before} more cross edges.`);
  if (after > before && gained.length) return lead + t(`这条路能多放好一条十字棱。留意${pieceName(pos, gained[0], t)}的位置。`,
    `The longer route solves one more cross edge. Watch the ${pieceName(pos, gained[0], t)}.`);
  if (missed !== undefined) return lead + t(`落点变了，照原路走到底，${pieceName(pos, missed, t)}就回不了家。也可以从这里另找一条路。`,
    `Following the same remaining moves would miss the ${pieceName(pos, missed, t)}. You can explore another finish.`);
  return lead + t('这是一条更短的路。试试从这里接着拧。', 'That gives a shorter route. Try continuing from there.');
}

/** Face the reference sticker while keeping the bottom down. The side
 * centres in that frame are F, R, B, L in rightward order. */
export function spacing(pos: Position, id: number, reference: number, t: Translate) {
  const target = faces(id)[1], origin = faces(reference)[1];
  const ring = 'FRBL';
  const delta = (ring.indexOf(target) - ring.indexOf(origin) + 4) % 4;
  const a = colorName(pos, target, t), b = colorName(pos, origin, t);
  const ref = pieceName(pos, reference, t);
  if (delta === 2) return t(`${a}、${b}两个中心相对。${pieceName(pos, id, t)}也要放在${ref}的对面。`,
    `The ${a} and ${b} centres are opposite. Place the ${pieceName(pos, id, t)} opposite the ${ref} too.`);
  const way = delta === 1 ? t('右', 'right') : t('左', 'left');
  return t(`正对${b}中心时，${a}中心在${way}边。把${ref}当作前面，${pieceName(pos, id, t)}也要放在它${way}边。`,
    `Facing the ${b} centre, ${a} is on the ${way}. Face the ${ref} and place the ${pieceName(pos, id, t)} on its ${way} too.`);
}

/** A cross turn may make a one-turn connection possible somewhere
 * else. Check the last move in isolation before telling the learner
 * which other piece it brought into reach. */
export function joinAfterEdge(plan: Plan, beat: Beat) {
  const { to, aim, focus } = beat;
  if ((aim !== 'edge' && aim !== 'bottom') || focus.length !== 1 || to >= plan.moves.length) return;
  const before = plan.states[to - 1], after = plan.states[to];
  for (const b of plan.bonds) {
    if (b.from !== to + 1 || contact(before, b).turn !== undefined
      || joined(before, b.slot, b.edge) || contact(after, b).turn !== plan.moves[to]) continue;
    const ids = [b.edge, b.slot.corner];
    const moved = ids.filter(id => coordinate(before, id) !== coordinate(after, id));
    if (moved.length === 1 && !focus.includes(moved[0])) {
      return { moved: moved[0], other: ids.find(id => id !== moved[0])!, turn: plan.moves[to - 1] };
    }
  }
}

export function caption(pos: Position, plan: Plan, beat: Beat, t: Translate) {
  const { from, to, aim, focus, slot } = beat;
  const a = plan.states[from], b = plan.states[to];
  const name = (id: number) => pieceName(pos, id, t);
  const e = focus[0], who = name(e), there = place(b, e, t);
  const where = slot ? side(slot.name, t) : '';
  const first = MOVE_NAMES[beat.moves[0]];
  const target = slot ? name(slot.edge) : '';
  const joinedNow = slot && joined(a, slot);
  const decision = (ask: string, why: string) => {
    const next = joinAfterEdge(plan, beat);
    if (!next) return { ask, why };
    const home = atHome(b, e) ? t(`${who}到家了。`, `The ${who} is home. `)
      : t(`${who}落到底层了。`, `The ${who} reached the bottom. `);
    const turn = MOVE_NAMES[next.turn], moved = name(next.moved), other = name(next.other);
    const where = place(b, next.moved, t);
    return { ask, why: home + t(`刚才的 ${turn} 还把${moved}带到${where}。再看${other}，它们现在只差一转就能接上。`,
      `${turn} also brought the ${moved} to the ${where}. Look at the ${other}. Now they are one turn from a match.`) };
  };
  switch (aim) {
    case 'shelter': {
      const { ordinary, changed: [parked] } = beat.shelter!;
      const turn = MOVE_NAMES[ordinary];
      return decision(t(`${turn} 能把${who}送到${there}，也会把${name(parked)}带走。怎样先让它躲开？`,
        `${turn} sends the ${who} to the ${there} but takes the ${name(parked)} with it. How could you move it clear?`),
      t(`${first} 让${name(parked)}在${place(plan.states[from + 1], parked, t)}等一下。${turn} 送来${who}，再用 ${MOVE_NAMES[beat.moves[2]]} 把它们接成一对。`,
        `${first} parks the ${name(parked)} at the ${place(plan.states[from + 1], parked, t)}. ${turn} brings the ${who} across. ${MOVE_NAMES[beat.moves[2]]} joins them.`));
    }
    case 'park': {
      const k = beat.key!;
      const dest = place(b, k.occupant, t);
      const old = place(a, k.occupant, t);
      return decision(k.kept === k.slot.corner
        ? t(`${who}已经到家。怎样把它暂时停到${dest}，让出${where}槽？`, `The ${who} is home. Park it at ${dest} to free up the ${where} slot.`)
        : t(`${who}已经到家。只转底层，把它下面的角位从${old}移到${dest}。`, `Leave the solved ${who} in place. Move its corner gap from ${old} to ${dest}.`),
      t(`这个空位可以借来放${name(k.added)}。记住${first}，最后要反着转回来。`, `Use the borrowed space for the ${name(k.added)}. Remember to undo ${first} at the end.`));
    }
    case 'insert':
      return decision(t(`让${name(focus[1])}留在原地，把${who}送到${there}。`, `Leave the ${name(focus[1])} still. Bring the ${who} to the ${there}.`),
        t(`打开、送入、关上。${name(focus[1])}没有动，接下来只需把底层转回。`, `Open, feed in, close. The ${name(focus[1])} never moved. Restore the bottom next.`));
    case 'restore':
      return decision(t(`怎么撤销刚才的借位，让${where}槽的角和棱相接？`, `Undo the offset to reunite the corner and edge at ${where}.`),
        t('角从下面回来，正好接住中层的棱。底层也回到了借位前的方向。', 'The corner meets its edge from below and the bottom returns to its earlier alignment.'));
    case 'split': {
      const half = MOVE_NAMES[plan.detour!.ordinary];
      const middle = plan.states[from + 2];
      const goal = place(middle, e, t);
      return decision(t(`原来只要转 ${half}。怎样在中途借一步，把${who}带到${goal}？`, `A plain ${half} would work for the cross. How could you take the ${who} to the ${goal} midway?`),
        t(`第一下过后，${who}在${place(plan.states[from + 1], e, t)}。趁它在顶层，用 ${MOVE_NAMES[beat.moves[1]]} 送到${goal}，再补完半圈。十字棱的落点没变。`,
          `After the first turn, find the ${who} at the ${place(plan.states[from + 1], e, t)}. Use ${MOVE_NAMES[beat.moves[1]]} to send it to the ${goal}, then finish the half turn. The cross edges land exactly as before.`));
    }
    case 'setup': {
      const middle = MOVE_NAMES[beat.moves[1]];
      const lifted = location(a, e).includes('U');
      const spot = place(plan.states[from + (lifted ? 1 : 2)], e, t);
      if (coordinate(a, e) === coordinate(b, e)) {
        return decision(t(`直接转 ${middle} 会带走${who}。能不能让它先躲开一下，最后还停在${there}？`,
          `A plain ${middle} would move the ${who}. Can it dodge that turn and come back to the ${there}?`),
        t(`${first} 先把${who}移到${spot}。${middle} 碰不到它，最后转回顶层，位置和朝向都没变。`,
          `${first} parks the ${who} at the ${spot} where ${middle} cannot reach it. Undo the top turn to restore its exact position and orientation.`));
      }
      return decision(t(`原来的十字路线要转 ${middle}。怎样借顶层把${who}带到${there}，让十字棱照常走？`,
        `The cross needs ${middle}. Can the top help you take the ${who} to the ${there} without changing where the cross edges land?`),
      lifted ? t(`${first} 把${who}送到${spot}，正好赶上 ${middle}。再把顶层转回，剩下的十字照原计划做。`,
        `${first} puts the ${who} at the ${spot}, ready for ${middle}. Undo the top turn and continue the original cross plan.`)
        : t(`先转开顶层，${middle} 把${who}带到${spot}，顶层回来的时候再把它带走。`,
          `Turn the top out of the way. ${middle} lifts the ${who} to the ${spot}. Pick it up when you turn the top back.`));
    }
    case 'slot': {
      const landed = crossHome(b).filter(id => !atHome(a, id));
      const both = plan.targets.length === 2 && plan.targets.every(s => !filled(a, s) && filled(b, s));
      if (both) {
        const [one, two] = plan.targets.map(s => side(s.name, t));
        return decision(t(`这一下要同时补上${one}和${two}两个槽。观察两个角应该去哪儿。`,
          `Can you finish the ${one} and ${two} slots together? Check where both corners need to go.`),
        t(`两对都到家了。分别核对${one}和${two}两条棱，它们的侧色都对着中心。`,
          `Both pairs are home. Compare the ${one} and ${two} edges with the side centres.`));
      }
      if (landed.length > 1 && beat.moves.length === 1 && first[0] === 'D') {
        return decision(t(`底下 ${landed.length} 条棱只差同一个转动。怎样让${name(slot!.corner)}同时接住${target}？`,
          `All ${landed.length} edges need the same bottom turn. How can the ${name(slot!.corner)} meet the ${target} at the same time?`),
        t(`棱的顺序已经排好了。一次底层转动让它们对准中心，还让${where}槽的角回到了棱的下方。`,
          `The edges were already in order. One bottom turn lines them up and brings the corner under its edge at ${where}.`));
      }
      const joint = landed.length > 0;
      return decision(joint
        ? t(`让${where}槽的两块归位，同时把${name(landed[0])}送到底。`, `Finish the ${where} slot and bring the ${name(landed[0])} home with it.`)
        : t(`${joinedNow ? '这对已接好。' : ''}怎样让${target}和它的角一起回到${where}槽？`,
          `${joinedNow ? 'The pair is ready. ' : ''}Put the ${target} and its corner into the ${where} slot.`),
      joint ? t(`这一段同时做好了${where}槽和 ${landed.length} 条十字棱。看一下两面的颜色是否都对上中心。`,
        `That completes the ${where} slot and ${landed.length} cross ${landed.length === 1 ? 'edge' : 'edges'}. Check both sides against their centres.`)
        : t(`${where}槽填满了。看角块下方的底色和两侧的颜色，三面都对才算完成。`, `The ${where} slot is filled. Check the bottom colour on the corner and both side colours.`));
    }
    case 'pair':
    case 'block': {
      const corner = name(slot!.corner);
      const other = slot!.neighbours.find(id => id !== e && joined(b, slot!, id));
      const attached = other !== undefined && joined(a, slot!, other);
      const gain = crossHome(b).find(id => !atHome(a, id));
      const nextSide = plan.bonds.find(link => link.slot === slot && link.from > to);
      const another = nextSide && nextSide.edge !== slot!.edge ? name(nextSide.edge) : undefined;
      const second = other !== undefined && aim === 'block' && (attached || !joined(b, slot!));
      const held = attached && second
        ? t(`${corner}还连着${name(other)}。`, `Keep the ${corner} with the ${name(other)}. `) : '';
      return decision(held + t(`${who}在${place(a, e, t)}，${corner}在${place(a, slot!.corner, t)}。怎样让它们两面都同色？`,
        `The ${who} is at the ${place(a, e, t)}, its ${corner} at the ${place(a, slot!.corner, t)}. Join them with both colours matching.`),
      second ? t(`${corner}两边分别接住${who}和${name(other)}。三块连成一个直角。`,
        `The ${corner} connects the ${who} and the ${name(other)}. These three now form an L.`)
        : gain !== undefined && aim === 'pair' ? t(`两面同色，配好了一对。刚才还顺手放好了${name(gain)}。`,
          `Both colours line up. That made a pair and brought the ${name(gain)} home too.`)
        : aim === 'pair' ? t('两面的颜色都连续，已经配好一对。接下来可以把它们当一块追踪。', 'Both colours line up. Follow these two pieces as a single pair now.')
        : joined(b, slot!) ? t(`柱块接上了，${target}也和角连在一起。接下来把它们当一块。`,
          `The block is joined and the ${target} is already attached. Track them as one.`)
        : another ? t(`柱块搭好了。记住角的另一边，等它接上${another}就成了直角。`,
          `You built a block. When the other side of this corner meets the ${another}, it will form an L.`)
        : atHome(b, slot!.edge) ? t(`柱块搭好了。${target}已经在${where}槽，想想稍后怎样让角去接它。`,
          `The block is ready. The ${target} is already home at the ${where}. Bring the corner to it.`)
        : t(`把角和十字棱连成柱块。现在去找${target}，它在${place(b, slot!.edge, t)}。`,
          `The corner now forms a block with a cross edge. Look for the ${target} at the ${place(b, slot!.edge, t)}.`));
    }
    case 'align': {
      const colour = colorName(pos, faces(e)[1], t);
      return decision(t(`${focus.length} 条棱都差同一个底层转动。让${colour}色对上中心。`, `All ${focus.length} edges need the same bottom turn. Line up ${colour} with its centre.`),
        t('顺序早就排好了。只转底层，它们之间的距离不会变。', 'Their spacing was already correct. Turning the bottom preserves it.'));
    }
    case 'bottom': {
      const colour = colorName(pos, 'D', t);
      if (crossHome(a).length) return decision(t(`怎样把${who}放到底层，先让${colour}色朝下？`,
        `Bring the ${who} to the bottom with ${colour} facing down.`),
        t(`${who}的底色已经朝下。再看看它和别的底棱之间隔了几格。`,
          `The bottom sticker is facing down. Check how far this edge is from the other bottom edges.`));
      return decision(t(`先给十字定个起点。怎样让${who}落到底层，${colour}色朝下？`,
        `Start the cross with the ${who}. Can you bring it down with ${colour} facing down?`),
      t(`看${who}的侧色。先让其他棱按它的顺序排好，最后再对中心。`,
        `Follow the side sticker on the ${who}. Space the other edges around it before matching the centres.`));
    }
    case 'half':
      return decision(t(`先把${who}放进${where}槽，它的颜色要对着哪几个中心？`,
        `Focus on just the ${who} in the ${where} slot. Which centres match its stickers?`),
      t(`${who}已经归位。接下来只需要盯住${name(focus[1])}，想办法让它来找${who}。`,
        `The ${who} is home. Now track the ${name(focus[1])} and bring it to its partner.`));
    case 'relative': {
      const d = alignment(b, e)!;
      const reference = focus[1];
      const shifted = coordinate(a, reference) !== coordinate(b, reference);
      const colour = colorName(pos, 'D', t);
      if (shifted) {
        return decision(t(`想把${who}放到${there}。${name(reference)}也要跟它排好，只差同一转就能对准中心。`,
          `Take the ${who} to the ${there}. Space it with the ${name(reference)} so the same bottom turn lines up both.`),
        t(`看两条棱的侧色。${colour}色都朝下了，转 ${MOVE_NAMES[d]} 就能一起对准中心。`,
          `Both edges have ${colour} down. Check the side stickers. A single ${MOVE_NAMES[d]} would line them up.`));
      }
      return decision(spacing(pos, e, reference, t) + t(`${colour}色朝下。`, ` Keep ${colour} down.`),
      t(`${focus.length} 条棱排好了，都只差 ${MOVE_NAMES[d]}。先记住这个转动，等其他棱跟上。`,
        `These ${focus.length} edges all need ${MOVE_NAMES[d]}. Save that turn until the others catch up.`));
    }
    case 'edge': {
      const more = focus.length > 1;
      const end = crossHome(b).length === 4;
      return decision(more
        ? t(`怎么同时放好${who}和${name(focus[1])}？`, `How can you place the ${who} and the ${name(focus[1])} together?`)
        : t(`把${place(a, e, t)}的${who}送到${there}，侧色对上中心。`, `Bring the ${who} from the ${place(a, e, t)} to the ${there}, matching its side centre.`),
      end && to < plan.moves.length
        ? t('十字已经完成。先停一下，找一找接下来要做的角和棱。', 'The cross is complete. Pause to spot the next corner and edge.')
        : t(`${name(e)}的${colorName(pos, 'D', t)}色朝下，${colorName(pos, faces(e)[1], t)}色对着中心。现在有 ${crossHome(b).length} 条棱归位。`,
          `${colorName(pos, 'D', t)} faces down and ${colorName(pos, faces(e)[1], t)} matches its centre. You have ${crossHome(b).length} of 4 cross edges in place.`));
    }
    case 'position': {
      const f = location(b, e)[0];
      const nextMove = plan.moves[to];
      if (slot) {
        const corner = name(slot.corner);
        const dest = place(b, slot.corner, t);
        return decision(t(`想让${who}和${corner}下一转就接上。先把棱带到${there}，把角带到${dest}。`,
          `Set up the ${who} and ${corner} to meet in one turn. Bring the edge to the ${there} and the corner to the ${dest}.`),
        t('还差一转。角上多出的颜色朝哪面？转那一面，让角来接棱。', 'One turn away. Turn the face of the extra sticker so the corner meets the edge.'));
      }
      const direct = nextMove !== undefined && atHome(plan.states[to + 1], e) && !atHome(b, e);
      const skipped = nextMove !== undefined && applyMove(a, nextMove);
      if (skipped && coordinate(a, e) !== coordinate(skipped, e) && coordinate(b, e) === coordinate(plan.states[to + 1], e)) {
        const side = direction(MOVE_NAMES[nextMove][0], t);
        const link = plan.bonds.find(l => l.from <= from && (l.edge === e || l.slot.corner === e) && !joined(skipped, l.slot, l.edge));
        if (link) {
          const other = name(e === link.edge ? link.slot.corner : link.edge);
          const later = plan.bonds.find(l => l.from > to + 1 && (l.edge === e || l.slot.corner === e)
            && !joined(b, l.slot, l.edge) && plan.states.slice(to + 1, l.from).every(s => coordinate(s, e) === coordinate(b, e))
            && coordinate(plan.states[l.from], e) !== coordinate(b, e));
          const face = later && direction(MOVE_NAMES[plan.moves[later.from - 1]][0], t);
          const mate = later && name(e === later.edge ? later.slot.corner : later.edge);
          return decision(t(`直接转${side}面会拆开${who}和${other}。怎样一起移开，让${who}停在${there}？`,
            `Turning the ${side} face now would separate the ${who} and the ${other}. Move them together so the ${who} reaches the ${there}.`),
          later ? t(`${who}在${there}避开了${side}面。等会儿转${face}面时，还能接上${mate}。`,
            `The ${who} is clear of the ${side} face at the ${there}. A later ${face} turn will connect it to the ${mate}.`)
            : t(`${who}到了${there}，还和${other}连着。现在就能放心转${side}面了。`,
              `The ${who} reached the ${there} with the ${other} still attached. The ${side} face is free to turn now.`));
        }
        return decision(t(`接下来要动${side}面，现在转会带走${who}。怎样先把它送到${there}？`,
          `Turning the ${side} face now would take the ${who} with it. How can you park it at the ${there} first?`),
        t(`${who}已离开要转的那一面。现在转${side}面，它会留在${there}。`,
          `The ${who} is out of the way. It will stay at the ${there} when the ${side} face turns.`));
      }
      const proof = skipping(plan, from, to);
      if (proof && proof.ids[0] === e) {
        const outcome = proof.effect === 'connect'
          ? t(`想让${who}接上${name(proof.ids[1])}。`, `You want the ${who} to meet the ${name(proof.ids[1])}. `)
          : proof.effect === 'line' ? t(`想让${who}跟${name(proof.ids[1])}排好顺序。`, `Line up the ${who} with the ${name(proof.ids[1])}. `)
          : proof.effect === 'keep' ? t(`${who}和${name(proof.ids[1])}要一起走。`, `Keep the ${who} with the ${name(proof.ids[1])}. `)
          : proof.effect === 'home' ? t(`先给${who}找一条回家的路。`, `Make a path home for the ${who}. `)
          : t(`下一转还要用到${who}。`, `You will need the ${who} on the next face. `);
        return decision(outcome + t(`怎样先把${proof.ids.length > 1 ? who : '它'}送到${there}，让${colorName(pos, faces(e)[0], t)}色朝${direction(f, t)}？`,
          `How can you move the ${who} to the ${there}, with ${colorName(pos, faces(e)[0], t)} facing the ${direction(f, t)}?`),
          difference(pos, proof, t));
      }
      const future = plan.bonds.find(link => link.from > to && (link.slot.corner === e || link.edge === e));
      const mate = future && name(future.edge === e ? future.slot.corner : future.edge);
      const stay = place(a, e, t) === there;
      return decision(stay ? t(`${who}最后还要在${there}。怎样让${colorName(pos, faces(e)[0], t)}色朝${direction(f, t)}？`,
        `Keep the ${who} at the ${there}. How can you make ${colorName(pos, faces(e)[0], t)} face the ${direction(f, t)}?`)
        : t(`把${who}从${place(a, e, t)}带到${there}，让${colorName(pos, faces(e)[0], t)}色朝${direction(f, t)}。`,
        `Move the ${who} from the ${place(a, e, t)} to the ${there} with ${colorName(pos, faces(e)[0], t)} facing the ${direction(f, t)}.`),
      direct ? t('现在这块和目标在同一面，下一转就能归位。', 'The piece and its destination now share a face. One more turn brings it home.')
        : mate ? t(`先让它走到这里，接下来要把它和${mate}连在一起。`, `From here you can work towards joining it with the ${mate}.`)
        : relative(b).edges.length >= 2
          ? t(`记住它在${there}。现在有 ${relative(b).edges.length} 条底棱的相对位置正确。`, `Remember its new position at the ${there}. Now ${relative(b).edges.length} bottom edges have the right spacing.`)
          : t(`记住它在${there}，下一段只追踪它的${colorName(pos, faces(e)[0], t)}色贴纸。`, `Remember its new position at the ${there}. Track its ${colorName(pos, faces(e)[0], t)} sticker through the next part.`));
    }
  }
}

/** Counterfactual feedback always refers to the cube the learner now sees. */
export function feedback(pos: Position, plan: Plan, beat: Beat, choice: Choice, t: Translate) {
  const { after } = choice;
  const wanted = plan.states[beat.to];
  const start = plan.states[beat.from];
  const name = (id: number) => pieceName(pos, id, t);
  const e = [...beat.focus, ...cross].find(id => coordinate(after, id) !== coordinate(wanted, id));
  if (beat.shelter && choice.moves.length === 1 && choice.moves[0] === beat.shelter.ordinary) {
    const { rider, changed: [parked] } = beat.shelter;
    const side = direction(choice.label[0], t);
    return t(`${name(rider)}到了${place(after, rider, t)}，这部分对了。可${name(parked)}也跟到了${place(after, parked, t)}。先把它挪出${side}面，转完再接回来。`,
      `The ${name(rider)} reached the ${place(after, rider, t)}, just as planned. But the ${name(parked)} went to the ${place(after, parked, t)}. Move it off the ${side} face first, then bring it back.`);
  }
  if (e !== undefined && place(after, e, t) === place(wanted, e, t)) {
    const actual = landingLabel(pos, after, wanted, e, t);
    const aim = landingLabel(pos, wanted, after, e, t);
    return t(`${name(e)}的位置对了。现在${actual}，这一步要让${aim}。`,
      `The ${name(e)} is in the right spot with ${actual}. Aim for ${aim} instead.`);
  }
  if ((beat.aim === 'split' || beat.aim === 'setup') && choice.moves.length === 1 && choice.moves[0] === plan.detour?.ordinary) {
    const e = plan.detour.changed[0];
    if (beat.aim === 'setup') return t(`${choice.label} 能保住十字路线，但${name(e)}在${place(after, e, t)}。如果先转一下顶层，能让它去${place(wanted, e, t)}吗？`,
      `${choice.label} keeps the cross on track but leaves the ${name(e)} at the ${place(after, e, t)}. Could a top setup take it to the ${place(wanted, e, t)}?`);
    return t(`${choice.label} 可以完成原来的十字路线，但${name(e)}去了${place(after, e, t)}，后面就接不上目标槽了。试试转到一半时动一下顶层。`,
      `${choice.label} works for the basic cross, but the ${name(e)} ends up at the ${place(after, e, t)} and will miss its slot. Try a top turn halfway through.`);
  }
  for (const slot of plan.targets) {
    if (joined(start, slot) && joined(wanted, slot) && !joined(after, slot)) {
      return t(`${name(slot.edge)}和角分开了。看看能不能让两块一起走。`, `That separates the ${name(slot.edge)} from its corner. Can you keep them together?`);
    }
    if (filled(start, slot) && filled(wanted, slot) && !filled(after, slot)) {
      const where = side(slot.name, t);
      return t(`原来做好的${where}槽被拆开了。换个方向，让它留在原地。`, `The solved ${where} slot was disturbed. Try leaving it in place.`);
    }
  }
  const lost = cross.find(e => atHome(start, e) && atHome(wanted, e) && !atHome(after, e));
  if (lost !== undefined) return t(`${name(lost)}离开了原位，跑到${place(after, lost, t)}。试试保住它。`,
    `The ${name(lost)} left its home for the ${place(after, lost, t)}. Try protecting it.`);
  if (e !== undefined) {
    const actual = place(after, e, t), destination = place(wanted, e, t);
    return t(`这样转，${name(e)}在${actual}。要走这条路线，它需要在${destination}。`,
      `That puts the ${name(e)} at the ${actual}. For this plan it needs to be at the ${destination}.`);
  }
  return t('换个方向，看看哪一步能保住已有的连接。', 'Try another direction that keeps the existing connections.');
}

export function takeaway(pos: Position, p: Plan, t: Translate) {
  const anchor = p.bonds.find(link => link.from <= 1);
  if (p.keyholes.length) return t('先看看槽里已经有角还是棱。借一个空位补上另一块，再把底层还回去。', 'See which half of the slot is solved. Borrow space for the other half and restore the bottom.');
  if (p.detour?.kind === 'setup') {
    const { from, changed: [id], ordinary } = p.detour;
    if (coordinate(p.states[from], id) === coordinate(p.states[from + 3], id)) {
      return t(`转 ${MOVE_NAMES[ordinary]} 之前，把${pieceName(pos, id, t)}挪到旁边，转完再接回来。十字照样完成，还保护了要用的块。`,
        `Move the ${pieceName(pos, id, t)} aside before ${MOVE_NAMES[ordinary]}, then bring it back. You can keep the cross plan and protect the piece you need.`);
    }
  }
  if (p.detour?.kind === 'setup') return t(`在原来的 ${MOVE_NAMES[p.detour.ordinary]} 前后借一次顶层转动。十字棱的落点都不变，却能带上${pieceName(pos, p.detour.changed[0], t)}。`,
    `Wrap ${MOVE_NAMES[p.detour.ordinary]} in a top turn and its inverse to pick up the ${pieceName(pos, p.detour.changed[0], t)}. The cross edges land as before.`);
  if (p.detour) return t(`在原来 ${MOVE_NAMES[p.detour.ordinary]} 的中间借一次顶层转动，十字路线照样走完，配对也跟上了。`,
    `A top turn halfway through ${MOVE_NAMES[p.detour.ordinary]} keeps the cross route working and brings the pair along.`);
  if (p.method === 'crossFirst') {
    if (!p.crossAt) return t('十字已经完成。先找能直接入槽的一对，观察哪条十字棱可以暂时抬起再放回。', 'The cross is solved. Find a pair and decide which cross edge you can lift and put back.');
    const extra = p.targets.find(s => !filled(p.states[p.crossAt], s));
    if (extra) {
      const e = pieceName(pos, extra.edge, t);
      return t(`第 ${p.crossAt} 步十字完成时，${e}会在${place(p.states[p.crossAt], extra.edge, t)}。先试着在脑中追它，再接下一段。`,
        `When the cross finishes at move ${p.crossAt}, find the ${e} at the ${place(p.states[p.crossAt], extra.edge, t)}. Try tracking it in advance.`);
    }
  }
  if (anchor) return t(`${pieceName(pos, anchor.edge, t)}和${pieceName(pos, anchor.slot.corner, t)}从${anchor.from ? '第一步后' : '一开始'}就再也没分开。像这样把两块当一块看。`,
    `The ${pieceName(pos, anchor.edge, t)} and ${pieceName(pos, anchor.slot.corner, t)} stayed together ${anchor.from ? 'after the first move' : 'from the start'}. Follow them as one.`);
  if (p.insertion) return t(`先计划 ${parseLength(p.insertion.base)} 步的路线，再找一个能插入配对动作的位置。`, `Plan the shorter ${parseLength(p.insertion.base)}-move route first, then find room to insert a pair.`);
  return p.targets.length
    ? t('试着提前一段找到要配对的角和棱。看不清时，先做十字也可以。', 'Try spotting the corner and edge one section earlier. If they are hard to track, start with the cross.')
    : t('先看哪些棱能一起对齐，再看落下一条时会把另一条带到哪儿。', 'Look for edges that can line up together. Check where placing one edge sends the next.');
}
const parseLength = (alg: string) => alg.split(' ').filter(Boolean).length;

export function pieceTip(pos: Position, state: State, id: number, t: Translate) {
  const at = place(state, id, t);
  const f = location(state, id)[0];
  return t(`在${at}，${colorName(pos, faces(id)[0], t)}色贴纸朝${direction(f, t)}。`,
    `Look at the ${at}. The ${colorName(pos, faces(id)[0], t)} sticker faces the ${direction(f, t)}.`);
}

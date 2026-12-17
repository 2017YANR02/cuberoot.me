import { parseScramble } from '@cuberoot/puzzle-solvers/cube-moves';
import { applyMoves, applyScramble, toFaceletString, type CubeFaces } from '../timer/reconstruct/state';
import { faceletToCubie } from '../cube_facelet';
import { stageProgress } from './cross-progress';
import { copy as t, solution, type Copy, type Question, type SlotName } from './question';

export const MAX_MOVES = 60;
export function canTurn(q: Question, move: string) {
  return /^[URFDLB]2?'?$/.test(move) || (q.goal === 'oll' && /^r2?'?$/.test(move));
}

const side = {
  FR: t('右前', 'front right'), FL: t('左前', 'front left'),
  BR: t('右后', 'back right'), BL: t('左后', 'back left'),
};
const required = { cross: 0, half: 0.5, pair: 1, double: 2, triple: 3, f2l: 4, oll: 4 };

type Result = { correct: boolean; detail: Copy; missingSlot?: SlotName; checkBase?: boolean };

/** Evaluate the student's actual cube. Only reconstruction checkpoints require
 * matching a particular state. Any path satisfying a normal stage is accepted. */
export function checkTurns(q: Question, moves: string) {
  const start = applyScramble(3, q.setup);
  return evaluate(q, start, applyMoves(start, 3, parseScramble(moves)));
}

/** Only needed for hands-on feedback. Preserve the actual input boundaries so two
 * quarter turns remain two taps, even though they score as a single HTM move. */
export function earlierFinish(q: Question, moves: string) {
  const turns = parseScramble(moves);
  if (turns.length < 2 || turns.length > MAX_MOVES) return null;
  const start = applyScramble(3, q.setup);
  let state = start;
  for (let i = 0; i < turns.length - 1; i++) {
    state = applyMoves(state, 3, [turns[i]]);
    if (evaluate(q, start, state).correct) return i + 1;
  }
  return null;
}

function evaluate(q: Question, start: CubeFaces, faces: CubeFaces): Result {
  const facelets = toFaceletString(faces);
  if (q.goal === 'checkpoint') {
    const goal = toFaceletString(applyScramble(3, q.setup + ' ' + solution(q)));
    return {
      correct: facelets === goal,
      detail: facelets === goal
        ? t('和示范的最后一帧完全一样。', 'You reached the exact checkpoint.')
        : t('还没到这段的结束状态。对照示范，找出从哪一步开始不同。', 'The checkpoint is different. Compare your moves with the demo to find the first difference.'),
    };
  }
  const { crossEdges, complete, level, slots } = stageProgress(faceletToCubie(facelets), 3);
  const bottom = start.D[4];
  if (faces.D[4] !== bottom) {
    return { correct: false, checkBase: true, detail: t('底色变了。检查双层转动有没有还原。', 'The bottom centre changed. Check that you restored the wide turn.') };
  }
  const down = [1, 3, 5, 7].filter(index => faces.D[index] === bottom).length;
  if (crossEdges < 4) {
    return { correct: false, checkBase: true, detail: down === 4
      ? t('底色全朝下了。再看侧面，检查每条棱和中心的颜色。', 'All four face down. Check that each side sticker matches its centre.')
      : t(`已有 ${crossEdges} 条底棱对齐。找找还没回家的棱。`, `${crossEdges} of 4 cross edges match. Find the missing edges.`) };
  }
  const names = q.slots ?? (q.goal === 'f2l' || q.goal === 'oll' ? Object.keys(side) as SlotName[] : []);
  for (const name of names) {
    const slot = slots.find(s => s.name === name)!;
    if (slot.edge && (q.goal === 'half' || slot.corner)) continue;
    const missing = !slot.edge && !slot.corner && q.goal !== 'half' ? t('棱和角', 'both pieces')
      : !slot.edge ? t('棱', 'the edge') : t('角', 'the corner');
    const place = side[name];
    return { correct: false, missingSlot: name, detail: t(
      `十字好了。${place.zh}槽的${missing.zh}还没对齐，看看最后几步有没有碰到它。`,
      `Cross complete. Check ${missing.en} at the ${place.en}. Did one of your last turns move it?`) };
  }
  if (level < required[q.goal]) {
    return { correct: false, detail: t(`十字好了，已有 ${complete} 对。看一看还没配好的槽。`, `Cross complete with ${complete} pairs. Look for the unfinished slots.`) };
  }
  if (q.goal === 'oll' && !faces.U.every(sticker => sticker === faces.U[4])) {
    return { correct: false, detail: t('前两层保住了。再看看顶层有哪些黄色还朝着侧面。', 'Both layers are safe. Find the yellow stickers still facing sideways.') };
  }
  if (q.goal === 'cross') return { correct: true, detail: t(
    '十字做好了，四条底棱的侧色也都对准了中心。',
    'Cross complete. All four edges line up with their centres.',
  ) };
  if (q.goal === 'half') return { correct: true, detail: t(
    '黄十字做好了，左后的红蓝棱也保住了。',
    'The yellow cross is complete and the back-left red–blue edge is safe.',
  ) };
  return { correct: true, detail: q.goal === 'oll'
    ? t('黄色全部朝上，前两层也保住了。', 'All yellow stickers face up and the first two layers are intact.')
    : t(`四条底棱都对齐了，完成 ${complete} 对。`, `All four cross edges match, with ${complete} pairs complete.`) };
}

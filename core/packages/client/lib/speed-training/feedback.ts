import { EDGE_FACELET } from '@cuberoot/shared/cube-facelet';
import { applyScramble, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { checkTurns, copy, earlierFinish, type Question } from '@cuberoot/shared/speed-training';
import { CUBE_COLOR_NAMES, type CubeFace } from '@/lib/cube-colors';

const directions = {
  U: copy('顶面', 'top'), R: copy('右面', 'right face'), F: copy('前面', 'front face'),
  D: copy('底面', 'bottom'), L: copy('左面', 'left face'), B: copy('后面', 'back face'),
};
const faceAt = (i: number) => 'URFDLB'[Math.floor(i / 9)] as CubeFace;

/** Locate just one missing cross edge in the student's ending position. Work
 * in the current grip, so the yellow competition example also reads correctly. */
export function edgeToCheck(q: Question, moves: string) {
  if (q.goal === 'checkpoint') return null;
  const state = applyScramble(3, q.setup + ' ' + moves);
  const stickers = toFaceletString(state);
  const down = state.D[4];
  if (q.goal === 'oll' && down !== 'U') return null;
  for (const [i, j] of EDGE_FACELET) {
    if (faceAt(i) !== 'D' && faceAt(j) !== 'D') continue;
    const [bottom, other] = faceAt(i) === 'D' ? [i, j] : [j, i];
    const home = faceAt(other);
    if (home === 'U' || home === 'D') continue;
    const colour = state[home][4];
    if (stickers[bottom] === down && stickers[other] === colour) continue;
    const slot = EDGE_FACELET.find(([a, b]) => (stickers[a] === down && stickers[b] === colour)
      || (stickers[a] === colour && stickers[b] === down));
    if (!slot) continue;
    const [a, b] = stickers[slot[0]] === down ? slot : [slot[1], slot[0]];
    const block = CUBE_COLOR_NAMES[down];
    const side = CUBE_COLOR_NAMES[colour];
    const where = directions[faceAt(a)];
    const current = CUBE_COLOR_NAMES[state[faceAt(b)][4]];
    const description = faceAt(a) === 'D' ? copy(
      `${block.zh}${side.zh}棱已经朝下，却在${current.zh}心下方。看看底层要怎样转，才能对上${side.zh}心。`,
      `The ${block.en}–${side.en} edge faces down under the ${current.en} centre. Which bottom turn would line it up with ${side.en}?`,
    ) : copy(
      `先找${block.zh}${side.zh}棱。${block.zh}色在${where.zh}，把它送到${side.zh}心下方，${block.zh}色朝下。`,
      `Find the ${block.en}–${side.en} edge. Its ${block.en} sticker is on the ${where.en}. Bring it below the ${side.en} centre with ${block.en} facing down.`,
    );
    return { home, description };
  }
  return null;
}

export function turnFeedback(q: Question, moves: string) {
  const result = checkTurns(q, moves);
  const detail = result.correct ? result.detail : edgeToCheck(q, moves)?.description ?? result.detail;
  const stop = earlierFinish(q, moves);
  if (!stop) return detail;
  const turns = moves.split(' ');
  const last = turns[stop - 1];
  const saved = turns.length - stop;
  return result.correct ? copy(
    `第 ${stop} 步 ${last} 做完就达到目标了。下次在这里停，可以省下后面的 ${saved} 步。`,
    `You reached the goal at move ${stop} (${last}). Stop there next time to save ${saved} ${saved === 1 ? 'move' : 'moves'}.`,
  ) : copy(
    `第 ${stop} 步 ${last} 做完就已经对了，后面又碰乱了。下次在这里停。${detail.zh}`,
    `You had it at move ${stop} (${last}). Stop there next time. The remaining moves undid your work. ${detail.en}`,
  );
}

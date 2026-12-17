import { OLL_NAME_BY_NUMBER } from '../recon/oll_names';
import { OLL_CASES } from '../timer/trainer-scramble';
import { copy as t, type Copy, choice as a, fromFinish, turn, type Question } from './question';

// Describe the actual inverse of the site's chosen algorithm, including its grip.
// A headlight pair means two yellow CORNER stickers on the same side.
const headlights = t('同一个侧面的两端都有黄角，就像两盏车灯。拖动魔方看看背面。', 'Two yellow corner stickers on the same side make headlights. Drag to check the back.');
const findCorners = t('先数顶面黄色的角，再看还缺的角是相邻还是斜对。', 'Count the yellow corners on top. Are the missing corners adjacent or diagonal?');
const fish = t('把画面转回初始视角，检查正面哪一端有黄角。', 'Reset the view. Which end of the front face has a yellow corner?');
const tee = t('顶面的图一样。看侧面，找成对的黄角，或两格挨着的黄色。', 'The top patterns match. Look on the sides for headlights or two yellow stickers touching.');

type Pattern = { title: Copy; hint: Copy; cue: Copy; others: [number, number] };
const patterns: Record<number, Pattern> = {
  21: {
    title: t('数一数车灯', 'Count the headlights'), hint: headlights, others: [22, 23],
    cue: t('顶面没有黄角。前后各有一对黄灯，一共两对。', 'No yellow corners on top. Front and back each have a set of headlights.'),
  },
  22: {
    title: t('别漏看另一面', 'Look on the other side'), hint: headlights, others: [21, 24],
    cue: t("顶面没有黄角，只有左面一对黄灯。两次 U2 之间，三个 R2 用两个 U' 隔开。", "No yellow corners on top and just one set of headlights, on the left. Between the U2 turns, two U' moves separate three R2 turns."),
  },
  23: {
    title: t('两个角挨在一起', 'Two neighbouring corners'), hint: headlights, others: [24, 25],
    cue: t('顶面两个黄角相邻，缺的两个黄角一起朝前，是一对车灯。', 'Two yellow corners are adjacent on top. Both missing yellow stickers face forward and form headlights.'),
  },
  24: {
    title: t('车灯分开了', 'The lights are apart'), hint: findCorners, others: [23, 25],
    cue: t('顶面两个黄角相邻，另外两格黄分别朝前和朝后。小写 r 要带着右边两层一起转。', 'Two yellow corners are adjacent on top. The other two face front and back. A small r turns the two right layers together.'),
  },
  25: {
    title: t('隔着一条对角线', 'Across a diagonal'), hint: findCorners, others: [23, 24],
    cue: t('顶面两个黄角斜对着。这组只看两角的位置就能认出来。', 'The two yellow corners on top are diagonally opposite. That alone identifies this case in the group.'),
  },
  26: {
    title: t('小鱼朝哪边', 'Which way is the fish?'), hint: fish, others: [27, 25],
    cue: t('顶面只有一个黄角。按图里的方向，黄角在右后，正面左端有黄色。', 'Only one corner is yellow on top. In this view it is at back right, with a yellow sticker at the left end of the front.'),
  },
  27: {
    title: t('再认一次小鱼', 'Spot the other fish'), hint: fish, others: [26, 23],
    cue: t('顶面只有一个黄角，在左前。正面右端还有一格黄色。', 'Only the front-left corner is yellow on top. Another yellow sticker is at the right end of the front.'),
  },
  45: {
    title: t('同样的 T，看看侧面', 'Same T, different sides'), hint: tee, others: [33, 24],
    cue: t('顶面没有完整黄十字。左面有一对黄灯，正面只有中间一格黄。', 'The yellow cross is incomplete. There are headlights on the left and a single yellow sticker in the middle at the front.'),
  },
  33: {
    title: t('两格黄挨着', 'Two yellows together'), hint: tee, others: [45, 24],
    cue: t('顶面没有完整黄十字。正面有两格黄挨在一起，左面没有一对黄灯。', 'The yellow cross is incomplete. Two yellow stickers touch at the front. There are no headlights on the left.'),
  },
};

export const CLASS_OLL = [21, 22, 23, 24, 25, 27, 26, 45, 33] as const;
const name = (n: number) => OLL_NAME_BY_NUMBER[n] + ' (' + n + ')';
export const OLL_QUESTIONS = CLASS_OLL.map((n): Question => {
  const { title, hint, cue, others } = patterns[n];
  const wrong = (num: number) => a(name(num), t(
    name(num) + ' 的特征是这样的。' + patterns[num].cue.zh,
    'Look for these clues in ' + name(num) + '. ' + patterns[num].cue.en,
  ));
  // Start in the trainer's post-inspection grip for 25. Half-turn finger direction
  // is optional for the classroom's nine-move Pi drill.
  const moves = OLL_CASES.find(item => item.id === 'OLL ' + n)!.solutionAlg.replace(/^y /, '').replaceAll("2'", '2');
  return {
    id: 'oll-' + n, title, teacherTitle: t(name(n), name(n)), setup: fromFinish(moves), goal: 'oll',
    ask: t('转动视角看黄格。你认出哪一种 OLL？', 'Drag to inspect the yellow stickers. Which OLL do you see?'),
    hint, answers: [a(name(n), cue), wrong(others[0]), wrong(others[1])],
    steps: n === 22
      ? [turn('R U2', '开头', 'Start'), turn("R2 U' R2 U' R2", '三个半圈，中间各推一下', 'Three half turns with top turns between'), turn('U2 R', '收尾，合计九步', 'Finish in nine moves total')]
      : [turn(moves, '让黄色全部朝上', 'Orient the top layer')],
  };
});

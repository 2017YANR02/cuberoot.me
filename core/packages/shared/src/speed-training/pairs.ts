import { conjugateSequence, facePermFor } from '../timer/reconstruct/orient';
import { copy as t, choice as a, fromFinish, turn, type Question } from './question';
import { BASIC_F2L } from './f2l-basics';

const pair = { wings: ['w', 'og'], corners: ['wog'] };
const angles = [
  { rot: '', slot: t('右前', 'front right') },
  { rot: 'y2', slot: t('左后', 'back left') },
  { rot: 'y', slot: t('左前', 'front left') },
  { rot: "y'", slot: t('右后', 'back right') },
];

const insertions = angles.flatMap(({ rot, slot }, view) => Object.values(BASIC_F2L).map((basic, index): Question => {
  const moves = basic.alg.replace(/[()]/g, '');
  const paired = basic.name.startsWith('A');
  const adjust = view < 2 ? '' : ['U', "U'", 'U2'][(index + view) % 3];
  const setup = [fromFinish([adjust, moves].filter(Boolean).join(' ')), rot].filter(Boolean).join(' ');
  const perm = facePermFor(rot);
  const [open, top, close] = conjugateSequence(moves, perm)!.split(' ');
  const reverse = top === 'U' ? "U'" : 'U';
  const route = (middle: string) => [adjust, open, middle, close].filter(Boolean).join(' ');
  const wrongSlot = conjugateSequence(moves, facePermFor(rot + ' y2'))!;
  const contrast = [adjust, wrongSlot].filter(Boolean).join(' ');
  const cue = paired
    ? t('角和棱已经贴在一起，朝上的两格同色。让它们一起进门。', 'Corner and edge are together, with matching stickers on top. Bring them in together.')
    : t('角和棱还分开着。打开槽位时先把它们合起来，再一起放回。', 'The pieces are apart. Opening the slot joins them, then they can go in together.');
  const intro = rot === 'y2'
    ? t('整颗魔方水平转了半圈，左右互换，前后互换，顶层转向保持不变。', 'A half rotation swaps left with right and front with back. The U direction stays the same.')
    : cue;
  const steps = [
    ...(adjust ? [turn(adjust, '先把角和棱移到合适的位置', 'Set up the corner and edge')] : []),
    turn(open, '抬起' + slot.zh + '槽', 'Lift the ' + slot.en + ' slot'),
    turn(top, '让角和棱一起进门', 'Bring the pieces in together'),
    turn(close, '把家放回去', 'Close the slot'),
  ];
  return {
    id: 'pair-' + basic.id + '-' + view,
    teacherTitle: t(basic.name + ' ' + slot.zh + (adjust ? ' 调顶' : ''), basic.name + ' ' + slot.en + (adjust ? ' with AUF' : '')),
    turnPrompt: t('把白橙绿角和橙绿棱送进' + slot.zh + '，别打散别的槽。', 'Insert the orange–green pair at ' + slot.en + '. Keep the other slots solved.'),
    title: view === 0 ? t('三步回家', 'Home in three moves')
      : view === 1 ? t('换个方向，还是同一对', 'Same pair from the back') : t('先调顶，再入槽', 'Adjust the top, then insert'),
    ask: t('把白橙绿角和橙绿棱送到' + slot.zh + '。怎么走？', 'Put white–orange–green and orange–green into the ' + slot.en + ' slot. Which route works?'),
    setup, goal: 'f2l', focus: pair, angle: view === 1 || view === 2 ? 'left' : undefined,
    hint: adjust ? t('先做 ' + adjust + '。找橙心和绿心相遇的地方，再决定开哪一面。', 'Start with ' + adjust + '. Find where orange and green meet before opening a face.') : intro,
    answers: [
      a(route(top), t(basic.name + ' 的家在' + slot.zh + '。' + intro.zh, basic.name + ' goes at ' + slot.en + '. ' + intro.en)),
      a(route(reverse), t('门开对了，顶层却把目标送走了。中间一步换成 ' + top + '。', 'You opened the right slot, but the top went the wrong way. Use ' + top + ' in the middle.'), route(reverse)),
      a(contrast, t('打开了对角的槽。先沿着橙心和绿心往下找，目标在' + slot.zh + '。', 'This opens the diagonally opposite slot. Follow orange and green down to the ' + slot.en + '.'), contrast),
    ],
    steps,
  };
}));

const adjacent: Question = {
  id: 'adjacent', title: t('下一对看哪里', 'Where to look next'),
  setup: fromFinish("R U R' L' U L R' U R"), goal: 'f2l', focus: { wings: ['w', 'br', 'rg', 'ob', 'og'], corners: ['w'] },
  ask: t('红蓝槽在左后。下面哪一组都是它的邻居？', 'Red–blue is at back left. Which two slots both touch it?'),
  hint: t('邻居共用一个侧面中心色。红蓝的邻居要么带红，要么带蓝。', 'Neighbours share a side colour. Look for red or blue.'),
  answers: [
    a(t('红绿和橙蓝', 'Red–green and orange–blue'), t('左前共用红心，右后共用蓝心。几对都一样顺时，可以先看邻居。已有顺手的对就先做它。', 'Front left shares red and back right shares blue. If choices feel equally easy, look next door first. Use a ready pair when you see one.')),
    a(t('红绿和橙绿', 'Red–green and orange–green'), t('橙绿在右前，和左后隔着一条对角线。', 'Orange–green is at front right, diagonally opposite back left.')),
    a(t('橙绿和橙蓝', 'Orange–green and orange–blue'), t('只有橙蓝共用蓝心。橙绿既没有红也没有蓝。', 'Only orange–blue shares blue. Orange–green has neither red nor blue.')),
  ],
  steps: [turn("R U R'", '先做眼前顺手的一对', 'Take the ready pair first'), turn("L' U L", '接左前', 'Continue at front left'), turn("R' U R", '最后补右后', 'Finish at back right')],
};

const extended: Question[] = [
  {
    id: 'hide', title: t('藏起来，再移回来', 'Hide, move, return'), teacherTitle: t('R+ 藏棱移角', 'R+ hide and move'),
    setup: fromFinish("R U' R' U' R U R'"), goal: 'f2l', focus: pair,
    ask: t("先做 R U' R' U'。接哪三步可以把这一对放进右前？", "Start with R U' R' U'. Which three moves finish the front-right pair?"),
    hint: t('看看准备动作后角和棱是不是分开的。试着用 R 抬起它们的家。', 'After the setup, check whether the pieces are apart. Try R to lift their home.'),
    answers: [
      a("R U R'", t("R 把橙绿棱藏到右后，U' 让白橙绿角来到左前，R' 再把棱带回来。用 U' 调到 B+，接三步入槽。", "R hides orange–green at the back right. U' brings the corner to the front left. R' returns the edge. Use U' to set up B+, then insert.")),
      a("R U' R'", t('同样从右面开门，顶层转反了。观察合好的两块有没有一起进门。', 'The opening is right but the top goes the wrong way. See if both pieces enter together.'), "R U' R' U' R U' R'"),
      a("L U L'", t('左后已经好了。要开的是右前槽。', 'The back left is done. Open the front right.'), "R U' R' U' L U L'"),
    ],
    steps: [turn('R', '藏棱到右后', 'Hide the edge at back right'), turn("U'", '把角移到左前', 'Bring the corner to front left'), turn("R'", '把棱带回顶层', 'Return the edge to the top'), turn("U'", '调成 B+', 'Set up B+'), turn("R U R'", '送回右前', 'Insert at front right')],
  },
  {
    id: 'far', angle: 'left', title: t('左后也能直接做', 'Reach the back left'),
    setup: fromFinish("L U L' U' L U2 L'"), goal: 'f2l', focus: { wings: ['w', 'rb'], corners: ['wrb'] },
    ask: t("先做 L U L' U'。最后怎样让红蓝这对进入左后？", "Start with L U L' U'. Which ending inserts red–blue at back left?"),
    hint: t('开门用 L，中间要让顶层走半圈。', 'Open with L. The top needs to travel halfway.'),
    answers: [
      a("L U2 L'", t('直接从左后开门，顶层半圈送入。先慢慢做对，熟了再试着闭眼连起来。', 'Open at the back left and bring the pair in with a half turn. Get it right slowly before joining the moves blind.')),
      a("L U L'", t('只走了四分之一圈，还没有到门口。', 'A quarter turn falls short of the door.'), "L U L' U' L U L'"),
      a("L' U2 L", t("L' 打开的是左前。这个家在左后，先用 L。", "L' opens front left. Use L for the back left."), "L U L' U' L' U2 L"),
    ],
    steps: [turn("L U L'", '从左后准备', 'Set up at back left'), turn("U'", '移到另一边', 'Move across'), turn("L U2 L'", '半圈带回左后', 'Use a half turn to insert')],
  },
];

export const PAIR_QUESTIONS = [...insertions, adjacent, ...extended];

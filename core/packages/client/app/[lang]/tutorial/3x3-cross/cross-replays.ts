import type { PieceFocus, Supplement, Text } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo } from '../components/course-template/studio/studio-model';
import { singlePhaseDemo } from '../components/course-template/studio/gallery-demo';
import { observe as point } from './cross-gallery';

const white = { centers: 'all', wings: ['w'] } satisfies PieceFocus;
const yellow = { centers: 'all', wings: ['y'] } satisfies PieceFocus;
const blue = { centers: 'all', wings: ['b'] } satisfies PieceFocus;

const feliks = t('Feliks Zemdegs（Odd Day in Sydney 2019）', 'Feliks Zemdegs (Odd Day in Sydney 2019)');
const yiheng = t('王艺衡（2025 WCA 世界魔方锦标赛）', "Yiheng Wang (Rubik's WCA World Championship 2025)");

// SloMo Cubing: https://www.speedsolving.com/threads/the-reconstruction-thread.29123/page-71
const yellowScramble = "R2 F' U2 L D' L' D' R D2 U2 F2 L' D2 L' D' B' U'";
const fiveTurnSetup = yellowScramble + ' y';
const blueScramble = "D' L D' U2 R2 U' B L U2 B2 R U R2 F2 D' U2 B'";
const blueSetup = blueScramble + ' x y2';
// Gordon Leung: https://reco.nz/solve/12008
const whiteScramble = "D2 B L U B2 U' F2 D F2 D B2 D' L2 F L2 D' L U' F' L'";
const whiteSetup = whiteScramble + " x2 y'";

const phase = (moves: string, label: Text, note: Text, guide: Pick<Supplement, 'beforeTurnCallouts' | 'pause'> = {}): Supplement =>
  ({ moves, label, note, ...guide });

function stop(afterMove: number, sticker: string, zh: string, en: string) {
  return { afterMove, durationMs: 3300, ...point([sticker], zh, en) };
}

function demonstration(id: string, title: Text, intro: Text, setup: string, focus: PieceFocus, turns: Supplement[]) {
  const phases = turns.map(turn => singlePhaseDemo({ setup, focus }, turn, 0).phases[0]);
  return sectionFromDemo(id, { title, intro, setup, focus, phases }, { captionMode: 'steps', showPhaseMarkers: true });
}

function observe(id: string, title: Text, note: Text, setup: string, focus: PieceFocus, scramble: string) {
  const intro = t(`白上绿前打乱\n${scramble}\n${note.zh}`, `White up, green in front\n${scramble}\n${note.en}`);
  return sectionFromDemo(id, { title, intro, setup, focus, phases: [] }, { kind: 'observation' });
}

const feliksTurns = [
  phase('R2', t('先放黄红', 'Insert yellow–red'),
    t('黄蓝已经朝下。转动右面，放下黄红，同时让黄绿从右后移到右前。',
      'Yellow–blue already faces down. Insert yellow–red and bring yellow–green from back right to front right.'),
    { beforeTurnCallouts: [
      point([], '黄底朝下，从上往下看，红绿橙蓝按顺时针排列', 'With yellow down, red, green, orange and blue run clockwise from above'),
      point(['D1'], '盯住右后方的黄绿，转半圈后它还在中层吗？', 'Watch yellow–green at the back right. Will it stay in the middle?'),
    ] }),
  phase('F', t('再放黄绿', 'Insert yellow–green'),
    t('放下黄绿时，顶面的黄橙会接替它来到右前方。', 'As yellow–green goes down, yellow–orange takes its place at the front right.'),
    { beforeTurnCallouts: [point(['D1'], '黄绿换了位置，仍是好块，这就是迁移', 'Yellow–green moved but stayed good. That is relocation')] }),
  phase('D F', t('让出空位', 'Make room'),
    t('黄橙从顶面来到中层，也还是好块。转动底层，给它腾出位置。',
      'Yellow–orange moved from the top to the middle and stayed good too. Turn the bottom to make room for it.'),
    { pause: stop(1, 'D3', '黄绿让开了，黄橙正好放到黄红对面', 'Yellow–green is clear. Place yellow–orange opposite yellow–red') }),
  phase('D2', t('统一对齐', 'Align the cross'),
    t('四条黄棱的顺序已经正确，底层再转半圈就能对齐中心。', 'The four edges are in order. One half turn aligns them with the centers.')),
];

const yihengOpening = [
  phase("R' F R", t('藏移回', 'Hide, move and undo'),
    t('白红已经朝下。先把它移开，放下白蓝后再把它带回来。',
      'White–red already faces down. Move it aside, insert white–blue, then bring white–red back.'),
    { pause: stop(1, 'U1', '白红藏到了右后，白蓝同时变成了好块', 'White–red is out of the way at the back right. White–blue is now good') }),
  phase('D2', t('给剩下两棱留位置', 'Make room for the last two edges'),
    t('底层转半圈，白蓝和白红的相对位置不变。', 'A half turn of the bottom keeps white–blue and white–red in order.'),
    { beforeTurnCallouts: [point([], '把两个空位转到前面和右面', 'Bring the two empty slots to the front and right')] }),
];

const yihengTurns = [
  ...yihengOpening,
  phase("y' R D' R", t('转体后收尾', 'Finish with a rotation'),
    t("用 y' 把前面转到右边，最后三步只转右面和底层。共 7 步，转体单独记。",
      "Rotate y' to bring the front to the right. Finish with right and bottom turns. That makes seven moves plus the rotation."),
    { pause: stop(2, 'U3', '白绿已朝下，转底层让白橙也能从右边放下', 'White–green is down. Clear the right slot for white–orange') }),
];

export const yellowReplay = {
  ...demonstration('feliks-replay', t('实战中的迁移', 'Relocation in a solve'),
    t('Feliks Zemdegs 在 Odd Day in Sydney 2019 的 7.16 秒复盘。白上绿前打乱，做 y 转体。\n' + yellowScramble + '\n黄蓝已朝下。R2 会把右后方的黄绿送到哪里？哪一步还会带动黄橙？',
      'Feliks Zemdegs solved this in 7.16 seconds at Odd Day in Sydney 2019. Scramble with white up and green in front, then rotate y.\n' + yellowScramble + '\nYellow–blue faces down. Where will R2 take yellow–green from the back right? Which turn also moves yellow–orange?'),
    fiveTurnSetup, yellow, feliksTurns),
  dialogParentId: 'relocate',
};

export const whiteReplay = [
  observe('untimed', t('七步白十字', 'A seven-move white cross'),
    t("做 x2 y' 转体。不限时，依次练习 2+2、3+1 和四棱盲拧。先想好怎样保住白红，再比较两种收尾。",
      "Rotate x2 y'. Try 2+2, 3+1, then all four blind. Compare both finishes."),
    whiteSetup, white, whiteScramble),
  { ...demonstration('competition', t('王艺衡的原解', "Yiheng's solve"), yiheng, whiteSetup, white, yihengTurns),
    dialogParentId: 'untimed' },
  { ...demonstration('no-rotation', t('同题不转体', 'No rotation'),
    t('这是同一打乱的教学对照。两条解都做几遍，比较转体、前层指法和收尾是否顺畅。',
      'This is a teaching variation on the same scramble. Try both and compare the rotation, front-face finger tricks, and smoothness of the finish.'), whiteSetup, white, [
      ...yihengOpening,
      phase("F D' F", t('用原来朝向的前面收尾', 'Finish on the original front face'),
        t('把比赛解里转体后的 R 换回原来朝向的 F。两条都是 7 个面转动。选你能连贯做完的一条。', 'The R turns after the rotation are F turns in the original grip. Both versions take seven moves. Choose the smoother finish.'),
        { pause: stop(1, 'U3', '白绿从前面放下，腾出前下方就能再放白橙', 'White–green went in at the front. Clear that slot for white–orange') }),
    ]), dialogParentId: 'untimed' },
];

export const blueReplay = [
  observe('timed', t('15 秒观察', '15 seconds to plan'),
    t('做 x y2 转体。用 15 秒找齐四条蓝棱，想好起手和最后的底层调整。放下魔方，拿起后一次做完。',
      'Rotate x y2. Plan all five turns for blue. Set the cube down, then solve in one go.'),
    blueSetup, blue, blueScramble),
  { ...demonstration('review', t('核对五步蓝十字', 'Five-move blue cross'), feliks, blueSetup, blue, [
    phase("U' R2", t('插入蓝白，带动蓝红', 'Insert blue–white and move blue–red'),
      t('先把蓝白送到右上。R2 把蓝白送到底面，同时把右后的蓝红送到右前，准备下一次插入。', 'Bring blue–white to the upper right. R2 drops it to the bottom while moving blue–red from back right to front right.'),
      { pause: stop(1, 'B3', '右后方的蓝红也会跟着转半圈', 'Blue–red at the back right will follow the half turn') }),
    phase("D R'", t('借底层腾出下一个插入口', 'Use a bottom turn to open the next slot'),
      t('跟踪蓝白与蓝橙在底层的位置变化，再用 R\' 将蓝红放进右下。', 'Track blue–white and blue–orange on the bottom, then insert blue–red at the lower right with R\'.'),
      { beforeTurnCallouts: [point(['B3'], '蓝红到了右前，先把右下的蓝白移开', 'Blue–red is at the front right. Move blue–white out of its way')] }),
    phase('D2', t('一次对齐四条棱', 'Align all four edges together'),
      t('这是 Feliks 的 5.04 秒比赛复盘。底色是蓝，共 5 步。第一次在哪一步跟丢了棱？重播时先盯住它。', 'Feliks used five moves for the blue cross in his 5.04-second solve. Which edge did you lose track of first? Follow it on the replay.')),
  ]), dialogParentId: 'timed' },
];

export const alignSeesaw = {
  ...demonstration('align-seesaw', t('两条对色棱一起对齐', 'Align both opposite edges'), t('找前上和后上的两条白棱。分别转下去之后，侧色在哪两个方位？', 'Find the white edges at upper front and upper back. Where will their side colors land?'),
    "x2 D' F2 B2", white, [
      phase('F2 B2', t('把两条对色棱放到相对的位置', 'Put the two opposite colors across from each other'),
        t('前后两个半转互不干扰。两条棱可以先作为一对放好。', 'The front and back half turns do not interfere. Place these two edges as a pair.')),
      phase('D', t('检查两棱能否一起对齐', 'Check that the two edges align together'),
        t('它们和中心错开的量相同，一次底层转动就能一起对齐。', 'Both edges are offset by the same amount, so a single bottom turn aligns them together.')),
    ]),
  dialogParentId: 'seesaw',
};

export const alignV = {
  ...demonstration('align-v', t('把 V 作为一组对齐', 'Align the V as a pair'), t('把前上和右上的白棱当成一对。预测哪条棱会在另一条的右边。', 'Treat the white edges at upper front and upper right as a pair. Predict which edge will end up to the right of the other.'),
    "x2 D' R2 F2", white, [
      phase('F2 R2', t('按中心的顺序摆出 V', 'Build the V in center order'),
        t('前、右各放一条。判断这两条侧色是不是和对应中心保持同样的左右顺序。', 'Place one in front and one on the right. Compare the order of the edge colors with that of their centers.')),
      phase('D', t('把 V 作为一组对齐', 'Align the V as a pair'),
        t('两条棱一起对齐，说明相邻关系和顺序都正确。', 'Both edges line up together because their adjacency and order are correct.')),
    ]),
  dialogParentId: 'v-shape',
};

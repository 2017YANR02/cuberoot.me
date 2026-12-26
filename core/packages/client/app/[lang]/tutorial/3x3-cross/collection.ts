import type { PieceFocus, Text } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo, type OverviewCard, type StudioChapter, type StudioDocument } from '../components/course-template/studio/studio-model';
import { crossDocument } from './course-document';

// Keep the original collection independent of the revised examples in lessons 1–8.

const white = { centers: 'all', wings: ['w'] } satisfies PieceFocus;
const yellow = { centers: 'all', wings: ['y'] } satisfies PieceFocus;
const blue = { centers: 'all', wings: ['b'] } satisfies PieceFocus;

const relative = t('相对位置', 'Relative positions');
const techniques = t('十字技巧', 'Cross techniques');
const execution = t('顺手的解法', 'Smooth execution');
const inspection = t('15 秒观察', '15-second inspection');

const feliks = t('Feliks Zemdegs（Odd Day in Sydney 2019）', 'Feliks Zemdegs (Odd Day in Sydney 2019)');
const yiheng = t('王艺衡（2025 WCA 世界魔方锦标赛）', 'Yiheng Wang (Rubik’s WCA World Championship 2025)');

// SloMo Cubing: https://www.speedsolving.com/threads/the-reconstruction-thread.29123/page-71
const yellowScramble = "R2 F' U2 L D' L' D' R D2 U2 F2 L' D2 L' D' B' U'";
const fiveTurnSetup = yellowScramble + ' y';
const blueScramble = "D' L D' U2 R2 U' B L U2 B2 R U R2 F2 D' U2 B'";
const blueSetup = blueScramble + ' x y2';
// Gordon Leung: https://reco.nz/solve/12008
const whiteScramble = "D2 B L U B2 U' F2 D F2 D B2 D' L2 F L2 D' L U' F' L'";
const whiteSetup = whiteScramble + " x2 y'";

const phase = (moves: string, title: Text, note: Text) => ({ moves, title, note, showAlg: true });
type Turn = ReturnType<typeof phase>;

function demonstration(id: string, title: Text, intro: Text, setup: string, focus: PieceFocus, phases: Turn[]) {
  return sectionFromDemo(id, { title, intro, setup, focus, phases }, { captionMode: 'steps', showPhaseMarkers: true });
}

function observe(id: string, title: Text, note: Text, setup: string, focus: PieceFocus, scramble: string) {
  const intro = t(`打乱　${scramble}。 ${note.zh}`, `Scramble: ${scramble}. ${note.en}`);
  return sectionFromDemo(id, { title, intro, setup, focus, phases: [] }, { kind: 'observation' });
}

const feliksTurns = [
  phase('R2', t('先放黄红棱', 'Place yellow–red first'),
    t('黄蓝已经对齐。把黄红从右上转到右下，黄蓝留在原位。跟踪一下右后方的黄绿棱。',
      'Yellow–blue is already aligned. Bring yellow–red from upper right to lower right without moving yellow–blue. Track yellow–green at the back right.')),
  phase('F', t('让前层同时处理两棱', 'Use the front turn on two edges'),
    t('黄绿落到底面，黄橙同时从前上到右前。先记住黄橙现在占着前右棱位。',
      'Yellow–green drops to the bottom as yellow–orange moves from upper front to front right. Remember where yellow–orange is now.')),
  phase('D F', t('转出空位，插入黄橙', 'Open a slot and insert yellow–orange'),
    t('用 D 把刚放进去的黄绿移开，再用 F 把黄橙放到底面。四条棱的相对位置已经正确。',
      'Use D to clear yellow–green out of the front slot, then F to insert yellow–orange. All four edges are now in order.')),
  phase('D2', t('最后统一对齐', 'Align the whole cross'),
    t('四条棱一起转半圈。检查侧色是否都对齐中心。实战解共 5 步，R2 和 D2 各计一步。',
      'Turn the whole cross half a turn. Check each side against its center. The competition solution uses 5 moves, with each half turn counted once.')),
];

const yihengOpening = [
  phase("R' F R", t('暂时让开，再放回', 'Move it away and bring it back'),
    t("白红已经归位。R' 暂时将它转到右后，同时把白蓝移到右前。F 放入白蓝，R 将白红送回右下。",
      'White–red starts solved. R\' takes it to back right while moving white–blue to front right. F inserts white–blue, then R restores white–red.')),
  phase('D2', t('给剩下两棱留位置', 'Make room for the last two edges'),
    t('底层整体转半圈。白蓝和白红的相对关系保留。先判断白绿与白橙接下来分别会进哪个底层棱位。',
      'Turn the bottom a half turn. White–blue and white–red keep their relative positions. Predict the slots where white–green and white–orange will go.')),
];

const yihengTurns = [
  ...yihengOpening,
  phase("y' R D' R", t('转体后，用右面和底面收尾', 'Rotate, then finish with R and D'),
    t('转体把原来的前面移到右边。第一次 R 放入白绿，D\' 给白橙腾出位置，最后一次 R 放入白橙。共 7 步，转体单独记。',
      'The rotation brings the old front face to the right. The first R inserts white–green, D\' opens a slot, and the final R inserts white–orange. That is 7 face turns plus a rotation.')),
];

const cards: OverviewCard[] = [
  { id: 'practice', chapterId: 'collection', sectionId: 'feliks-observe', title: t('跟做一条比赛解法', 'Follow a competition solve'), setup: fiveTurnSetup, focus: yellow,
    note: t('用 Feliks 的五步十字，看清每一步对四条棱的影响。', 'Track what each of Feliks’s five moves does to the four cross edges.') },
  { id: 'positions', chapterId: 'collection', sectionId: 'overview', title: relative, setup: "x2 D'", focus: white,
    note: t('先排好侧色顺序，最后一次转动让四条棱对齐。', 'Put the edges in order, then line up all four with one turn.') },
  { id: 'tools', chapterId: 'collection', sectionId: 'protect', title: techniques, setup: whiteSetup, focus: white,
    note: t('练习选起手、保护已做棱，以及一步带动两条棱。', 'Choose an opening, protect solved edges, and make one turn work on two edges.') },
  { id: 'grip', chapterId: 'collection', sectionId: 'competition', title: execution, setup: whiteSetup, focus: white,
    note: t('同一个打乱，用两种收尾分别试手。', 'Try two ways to execute the same finish.') },
  { id: 'planning', chapterId: 'collection', sectionId: 'untimed', title: inspection, setup: blueSetup, focus: blue,
    note: t('先闭眼验证解法，再把完整规划压进 15 秒。', 'Verify your plan with your eyes closed, then bring inspection down to 15 seconds.') },
];

const collection: StudioChapter = { id: 'collection', title: t('新版内容合集', 'Collected lessons'), sections: [
  sectionFromDemo('intro', {
    title: t('进阶底十字', 'Advanced Bottom Cross'),
    intro: t('已经会做底十字？接下来练习少转几步、少停几次，在观察时想完整条解法。比赛例题请用白上绿前执行打乱，再按题目提示转体。',
      'Already know how to solve a bottom cross? Learn to use fewer turns, pause less, and plan the whole solution in inspection. Apply the competition scrambles with white on top and green in front, then follow each grip instruction.'),
    setup: '', focus: white, phases: [],
  }, { kind: 'cards', cards }),
  observe('feliks-observe', t('动手前，先盯住两条棱', 'Before turning, pick two edges to track'),
    t('Feliks Zemdegs 的 7.16 秒复盘。打乱后先做 y，黄心朝下。找到黄红和黄蓝，再想 R2 会把黄绿带到哪里。想好后翻到下一节。',
      'Feliks Zemdegs’s 7.16-second solve. After scrambling, do y with yellow now on the bottom. Find yellow–red and yellow–blue, then predict where R2 takes yellow–green. Move on once you have an answer.'),
    fiveTurnSetup, yellow, yellowScramble),
  demonstration('feliks-replay', t('Feliks 的五步黄十字', 'Feliks’s five-move yellow cross'), feliks, fiveTurnSetup, yellow, feliksTurns),
  sectionFromDemo('overview', {
    title: t('四条棱先排对，再对齐中心', 'Get the order right, then align the centers'),
    intro: t('看白棱的侧色。对色应在对面，邻色要按中心的顺序相邻。左图四棱的顺序已对，只差一次 D。',
      'Read the side color of each white edge. Opposite colors go across from each other. Adjacent colors must follow the center order. The first state needs just a D turn.'),
    setup: "x2 D'", focus: white, phases: [],
  }, { kind: 'comparison', navTitle: relative, after: { setup: 'x2', focus: white } }),
  sectionFromDemo('red-reference', {
    title: t('以白红棱为参考块', 'Use the white–red edge as a reference'),
    intro: t('白红棱的白格已经朝下。先看另外三条白棱该放在它的哪一边，最后再看中心。',
      'White–red already has white facing down. Place the other three edges relative to it, then check the centers.'),
    setup: "x2 y D' R D L' u R",
    sceneRot: { x: Math.PI / 5, y: -Math.PI / 7, z: 0 },
    focus: { centers: ['w'], wings: ['w'] },
    phases: [
      phase("R'", t('白绿放在白红右边', 'Place green to the right of red'),
        t('白红在前下。把右前方的白绿棱转到底面，让两条棱的白格都朝下。',
          'White–red is at the bottom front. Turn white–green down from the front right so both white stickers face down.')),
      phase("u' L", t('白蓝放在白绿对面', 'Place blue opposite green'),
        t('保持底层不动。上两层一起转，把白蓝从左后带到左前，再转左面放下去。',
          'Keep the bottom layer still. Turn the top two layers together to bring white–blue from back left to front left, then turn it down.')),
      phase("D' R'", t('白橙放在白红对面', 'Place orange opposite red'),
        t('底层转动时，白红从前面移到左边。右边空出来，正好放入白橙。',
          'The bottom turn moves white–red from the front to the left. Drop white–orange into the open slot on the right.')),
      { ...phase('D', t('一起对齐中心', 'Align all four edges'),
        t('找到红中心。把白红棱从左边转回前面，另外三条棱也一起对齐。',
          'Find the red center. Turn white–red from the left to the front and the other three edges line up too.')), focus: white },
    ],
  }, { captionMode: 'steps', showPhaseMarkers: true }),
  demonstration('seesaw', t('跷跷板', 'Opposite edges'), t('找前上和后上的两条白棱。分别转下去之后，侧色在哪两个方位？', 'Find the white edges at upper front and upper back. Where will their side colors land?'),
    "x2 D' F2 B2", white, [
      phase('F2 B2', t('把两条对色棱放到相对的位置', 'Put the two opposite colors across from each other'),
        t('前后两个半转互不干扰。两条棱可以先作为一对放好。', 'The front and back half turns do not interfere. Place these two edges as a pair.')),
      phase('D', t('检查两棱能否一起对齐', 'Check that the two edges align together'),
        t('它们和中心错开的量相同，一次底层转动就能一起对齐。', 'Both edges are offset by the same amount, so a single bottom turn aligns them together.')),
    ]),
  demonstration('v-shape', t('V 形', 'Adjacent edges'), t('把前上和右上的白棱当成一对。预测哪条棱会在另一条的右边。', 'Treat the white edges at upper front and upper right as a pair. Predict which edge will end up to the right of the other.'),
    "x2 D' R2 F2", white, [
      phase('F2 R2', t('按中心的顺序摆出 V', 'Build the V in center order'),
        t('前、右各放一条。判断这两条侧色是不是和对应中心保持同样的左右顺序。', 'Place one in front and one on the right. Compare the order of the edge colors with that of their centers.')),
      phase('D', t('把 V 作为一组对齐', 'Align the V as a pair'),
        t('两条棱一起对齐，说明相邻关系和顺序都正确。', 'Both edges line up together because their adjacency and order are correct.')),
    ]),
  demonstration('protect', t('藏移回', 'Move, insert, restore'), yiheng, whiteSetup, white, [
    phase("R'", t('先让白红离开底面', 'Move white–red out of the bottom'),
      t('白红到右后，白蓝到右前。记住反向转右层能把白红送回。', 'White–red moves to back right and white–blue to front right. The reverse right turn can bring white–red back.')),
    phase('F', t('趁空位插入白蓝', 'Insert white–blue while the slot is open'),
      t('白蓝从右前落到底面前方。想一下接下来的 R 会不会碰到它。', 'White–blue drops from front right to bottom front. Will the next R touch it?')),
    phase('R', t('白红回原位', 'Restore white–red'),
      t('R 把白红放回右下，底面前方的白蓝留在原位。', 'R restores white–red at lower right and leaves white–blue at lower front.')),
  ]),
  demonstration('link', t('连带', 'Linked moves'), feliks, fiveTurnSetup + ' R2', yellow, [
    phase('F', t('做黄绿时顺带移动黄橙', 'Move yellow–orange while solving yellow–green'),
      t('把黄绿插到底面时，黄橙也到了右前。下一次 F 就能把黄橙放到底面。', 'As yellow–green drops in, yellow–orange moves to front right. Another F can put it on the bottom.')),
    phase('D F', t('先腾位，再接上第二条棱', 'Clear the slot, then insert the next edge'),
      t('D 先移走黄绿，第二次 F 再插入黄橙。最后记得对齐中心。', 'D clears yellow–green from the slot and the second F inserts yellow–orange. Remember the final alignment.')),
    feliksTurns[3],
  ]),
  demonstration('relocate', t('迁移下一条棱', 'Reposition the next edge'), feliks, blueSetup, blue, [
    phase("U' R2", t('插入蓝白，带动蓝红', 'Insert blue–white and move blue–red'),
      t('先把蓝白送到右上。R2 把蓝白送到底面，同时把右后的蓝红送到右前，准备下一次插入。', 'Bring blue–white to upper right. R2 drops it to the bottom while moving blue–red from back right to front right, ready for its insertion.')),
    phase("D R'", t('借底层腾出下一个插入口', 'Use a bottom turn to open the next slot'),
      t('跟踪蓝白与蓝橙在底层的位置变化，再用 R\' 将蓝红放进右下。', 'Track blue–white and blue–orange on the bottom, then insert blue–red at lower right with R\'.')),
    phase('D2', t('一次对齐四条棱', 'Align all four edges together'),
      t('这是 Feliks 的 5.04 秒比赛复盘。底色是蓝，共 5 步。重播时预判第一段和第二段之间的状态。', 'This is Feliks’s 5.04-second competition solve. It is a five-move blue cross. Replay it and predict the state between the first two stages.')),
  ]),
  demonstration('competition', t('王艺衡的原解', 'Yiheng’s competition solution'), yiheng, whiteSetup, white, yihengTurns),
  demonstration('no-rotation', t('同题，保持起手朝向', 'Same scramble, same starting orientation'),
    t('这是同一打乱的教学对照。两条解都做几遍，比较转体、前层指法和收尾是否顺畅。',
      'This is a teaching variation on the same scramble. Try both and compare the rotation, front-face finger tricks, and smoothness of the finish.'), whiteSetup, white, [
      ...yihengOpening,
      phase("F D' F", t('用原来朝向的前面收尾', 'Finish on the original front face'),
        t('把比赛解里转体后的 R 换回原来朝向的 F。两条都是 7 个面转动。选你能连贯做完的一条。', 'Those R turns after the rotation are F turns in the original orientation. Both versions use 7 face turns. Choose the one you can execute continuously.')),
    ]),
  observe('untimed', t('先 2+2，再 3+1', 'Start with 2+2, then 3+1'),
    t('白上绿前打乱，再做 x2 y\'。不限时先想好两棱，闭眼做完这一段，再睁眼规划剩下两棱。重摆同题，改成先想三棱。最后一次想完四棱，包括最后的底层对齐。',
      'Scramble with white on top and green in front, then do x2 y\'. Take your time to plan two edges, close your eyes to execute that part, then open them to plan the remaining two. Reset and try three plus one, then plan all four including final alignment.'),
    whiteSetup, white, whiteScramble),
  observe('timed', t('15 秒内想好五步蓝十字', 'Plan a five-move blue cross in 15 seconds'),
    t('用白上绿前打乱，再做 x y2。找齐四条蓝棱，确认起手和最后一次底层转动，再放下魔方。用实体魔方和计时器练习，起拧后一次做完。',
      'Scramble with white on top and green in front, then do x y2. Locate all four blue edges, check the starting grip and final bottom turn, then put the cube down. Use a real cube and timer, and execute in one go.'),
    blueSetup, blue, blueScramble),
  demonstration('review', t('核对规划', 'Check your plan'), feliks, blueSetup, blue, [
    phase("U' R2 D R' D2", t('五步，最后一次对齐', 'Five moves with a final alignment'),
      t('检查三件事：四条棱都对齐了吗？中途停了几次？第一次跟丢哪条棱？下次在观察时先跟踪它。', 'Check three things. Are all four edges aligned? How often did you pause? Which edge did you lose track of first? Follow that edge in your next inspection.')),
  ]),
] };

const withCollection: StudioDocument = { ...crossDocument, chapters: [...crossDocument.chapters, collection] };

// Only the direct lesson URL includes the collection in the player and editor.
export function crossDocumentForStep(step: string | null) {
  return step === 'lesson-9' ? withCollection : crossDocument;
}

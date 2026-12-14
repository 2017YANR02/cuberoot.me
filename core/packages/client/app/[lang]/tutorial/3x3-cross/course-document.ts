import { edgePairs } from './edge-pairs';
import { edgePositionGallery } from './edge-position-gallery';
import { PAGE_META } from '@/lib/page-meta';
import type { Phase, PieceFocus, Text } from '../components/course-template/lesson';
import {
  bilingual as t, sectionFromDemo, type OverviewCard, type StudioDocument,
} from '../components/course-template/studio/studio-model';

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
    t('白红已经归位。R′ 暂时将它转到右后，同时把白蓝移到右前。F 放入白蓝，R 将白红送回右下。',
      'White–red starts solved. R′ takes it to back right while moving white–blue to front right. F inserts white–blue, then R restores white–red.')),
  phase('D2', t('给剩下两棱留位置', 'Make room for the last two edges'),
    t('底层整体转半圈。白蓝和白红的相对关系保留。先判断白绿与白橙接下来分别会进哪个底层棱位。',
      'Turn the bottom a half turn. White–blue and white–red keep their relative positions. Predict the slots where white–green and white–orange will go.')),
];

const yihengTurns = [
  ...yihengOpening,
  phase("y' R D' R", t('转体后，用右面和底面收尾', 'Rotate, then finish with R and D'),
    t('转体把原来的前面移到右边。第一次 R 放入白绿，D′ 给白橙腾出位置，最后一次 R 放入白橙。共 7 步，转体单独记。',
      'The rotation brings the old front face to the right. The first R inserts white–green, D′ opens a slot, and the final R inserts white–orange. That is 7 face turns plus a rotation.')),
];

function outline(id: string, zh: string, en: string) {
  return sectionFromDemo(id, {
    title: t(zh, en), intro: t('', ''), setup: '', focus: white, phases: [],
  }, { kind: 'reading' });
}

// White down, red in front. Track the same white–red edge (home stickers U5/R1).
const whiteRed = { centers: ['w'], wings: ['wr'] } satisfies PieceFocus;
const frontBottom = 'x2 y';
const frontRight = frontBottom + ' D R';

function edgeStage(title: Text, moves: string, setup?: string): Phase {
  return { title, note: t('', ''), moves, setup, showAlg: true, stageTitle: { label: title } };
}

function badEdgeStage(title: Text, first: 'F' | "F'"): Phase {
  const start = frontRight + (first === 'F' ? " F'" : ' F');
  return {
    ...edgeStage(title, first + " R'", start),
    observationPauses: [{ beforeMove: 1, durationMs: 2600 }],
    teachingCues: [{
      id: first === 'F' ? 'upper-to-middle' : 'lower-to-middle', kind: 'callout', start: 1, end: 2, targetStickers: ['U5'],
      message: t('白格到了中层，变成了好块。', 'White is in the middle layer now. This is a good edge.'),
    }],
  };
}

const edgeTurns = sectionFromDemo('edge-turns', {
  title: t('好块一步，坏块两步', 'Good edges in one move, bad edges in two'),
  intro: t('盯住白红棱的白格，看它几步能朝下。', 'Watch how many moves it takes to turn the white sticker on the white–red edge down.'),
  setup: frontBottom + ' F2', focus: whiteRed,
  sceneRot: { x: Math.PI / 5, y: -Math.PI / 5, z: 0 },
  phases: [
    edgeStage(t('顶面好块（1 步）', 'Good edge on top (1 move)'), 'F2'),
    edgeStage(t('中层好块（1 步）', 'Good edge in the middle (1 move)'), "R'", frontRight),
    badEdgeStage(t('上层坏块（2 步）', 'Bad edge in the top layer (2 moves)'), 'F'),
    badEdgeStage(t('下层坏块（2 步）', 'Bad edge in the bottom layer (2 moves)'), "F'"),
  ],
}, { captionMode: 'narration', independentStages: true });

// Both timelines reach the solved cross at step 6, including the pause after B'.
const referenceEdges = sectionFromDemo('reference-edges', {
  title: t('参考块', 'Reference edges'),
  intro: t('参考块是用来确定另外三条白棱相对位置的底面块。',
    'A reference edge is a white edge facing down that you use to determine where the other three white edges belong.'),
  setup: "x2 y D' R D L' u R",
  focus: { centers: ['w'], wings: ['w'] },
  sceneRot: { x: Math.PI / 5, y: -Math.PI / 7, z: 0 },
  phases: [
    {
      ...edgeStage(t('用已有的底面块', 'Use an existing bottom edge'), "R' u' L D' R'"),
      note: t('以已有的底面块作为参考，确定另外三条白棱的位置。',
        'Use an edge that already has white facing down as a reference to see where the other three white edges go.'),
      openingCalloutMs: 13700,
      beforeTurnCallouts: [{
        targetStickers: ['R1'],
        position: { tail: 'top', x: 0.40816065898279114, y: 0.8657462744644168 },
        message: t('白红棱已经在底面，适合作为参考块。',
          'The white–red edge is already on the bottom, so it makes a good reference.'),
        timing: {
          start: { sceneId: 'reference-edges-scene-1', kind: 'opening', move: 0, fraction: 0.13 },
          end: { sceneId: 'reference-edges-scene-1', kind: 'opening', move: 0, fraction: 0.38913333333333333 },
        },
      }],
      observationPauses: [],
      teachingCues: [
        {
          id: 'f1d3b970-5ff6-4195-8426-fc85b86240b4', start: 0, end: 1, targetStickers: [], kind: 'callout',
          message: t('通过白红的位置确定其他棱块的位置',
            'Use the white–red edge to work out where the other edges go.'),
          timing: {
            start: { sceneId: 'reference-edges-scene-1', kind: 'opening', move: 0, fraction: 0.3938 },
            end: { sceneId: 'reference-edges-scene-1', kind: 'opening', move: 0, fraction: 0.6812666666666667 },
          },
          position: { tail: 'top', x: 0.418728648510584, y: 0.8657143470036078 },
        },
        {
          id: '5b6b35e5-8799-42ca-9b0a-1ce7db94b181', start: 0, end: 1, targetStickers: [], kind: 'callout',
          message: t('绿色在右，蓝色在左，橙色在对面',
            'Green goes on the right, blue on the left, and orange opposite red.'),
          timing: {
            start: { sceneId: 'reference-edges-scene-1', kind: 'opening', move: 0, fraction: 0.6937333333333333 },
            end: { sceneId: 'reference-edges-scene-1', kind: 'opening', move: 0, fraction: 1 },
          },
          position: { tail: 'top', x: 0.4117684620542128, y: 0.8737600671274863 },
        },
      ],
    },
    {
      ...edgeStage(t('新建参考块', 'Choose a new reference edge'), "B' R' D R F", "x2 y F' R' D' R B"),
      note: t('当以原始的底面块为参考块做十字较难时，可考虑新建另一个底面块，再以它为参考块。',
        'If the original reference edge makes the cross difficult to solve, try turning another white edge so that white faces down and use it as your new reference.'),
      observationPauses: [{ beforeMove: 0, durationMs: 15000 }, { beforeMove: 1, durationMs: 10000 }],
      teachingCues: [
        {
          id: 'blue-reference', kind: 'callout', start: 2, end: 3, targetStickers: ['B1'],
          message: t('白绿是底面块，用它做参考块，步骤长且不顺手',
            'White–green is on the bottom, but using it leads to a longer, awkward solution.'),
          timing: {
            start: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 0, fraction: 0 },
            end: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 0, fraction: 0.33126666666666665 },
          },
          position: { tail: 'top', x: 0.6935602311548162, y: 0.8263477878260592 },
        },
        {
          id: 'afda9d13-21e2-40d4-b61e-3456f75cfe06', kind: 'callout', start: 0, end: 1, targetStickers: [],
          message: t('考虑先还原白蓝，新建参考块',
            'Try solving white–blue first and using it as your new reference.'),
          timing: {
            start: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 0, fraction: 0.33753333333333335 },
            end: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 0, fraction: 0.625 },
          },
          position: { tail: 'bottom', x: 0.7697072251843811, y: 0.33676960944733564 },
        },
        {
          id: '2f2df3df-e529-4565-a735-ad8af8619410', kind: 'callout', start: 0, end: 1, targetStickers: [],
          message: t('对它而言，红右，橙左，绿在对面',
            'Red goes on the right, orange on the left, and green opposite blue.'),
          timing: {
            start: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 0, fraction: 0.6312666666666666 },
            end: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 0, fraction: 1 },
          },
          position: { tail: 'bottom', x: 0.763577152709045, y: 0.3285961794802209 },
        },
        {
          id: 'f3f7babd-7b2d-4426-810e-9b31f1b2d1dd', kind: 'callout', start: 2, end: 3, targetStickers: [],
          message: t('白蓝复原，作为新建参考块',
            'White–blue is now in place. Use it as the new reference.'),
          timing: {
            start: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 1, fraction: 0 },
            end: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 1, fraction: 0.5078 },
          },
          position: { tail: 'bottom', x: 0.5980651958749721, y: 0.4266773390855975 },
        },
        {
          id: '7d5c2068-5eea-4f0b-9bf9-98646468379e', kind: 'callout', start: 2, end: 3, targetStickers: [],
          message: t('由此开始的解法较白绿参考块简单',
            'Starting from white–blue is simpler than using white–green.'),
          timing: {
            start: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 1, fraction: 0.5251 },
            end: { sceneId: 'reference-edges-scene-2', kind: 'pause', move: 1, fraction: 1 },
          },
          position: { tail: 'bottom', x: 0.6041952683503081, y: 0.43280741156093355 },
        },
      ],
    },
  ],
}, { captionMode: 'narration', independentStages: true });

const priorityFocus = { centers: ['w', 'r', 'g', 'o', 'b'], wings: ['wr', 'wg'] } satisfies PieceFocus;
const priority = sectionFromDemo('priority', {
  title: t('白棱的优先顺序', 'Which white edge to solve first'),
  intro: t('十字棱块还原先后顺序选择很重要，下面给出初学者的推荐顺序，仅供参考，并非需要严格遵循。',
    'The order in which you solve the cross edges matters. Beginners can use the suggestions below as a guide. There’s no need to follow them strictly.'),
  setup: frontBottom + " R F'", focus: { centers: ['w'], wings: ['wr', 'wg'] },
  sceneRot: { x: Math.PI / 6, y: -Math.PI / 7, z: 0 },
  phases: [
    {
      ...edgeStage(t('中层块优先', 'Middle-layer edges first'), "F R'"),
      note: t('中层块都是好块，仅需 1 步还原，与顶层（或底层）块同时出现时，通常先还原中层块，有机会把其他坏块变成好块。',
        'All middle-layer cross edges are good edges and take just one move to solve. If you also have a cross edge in the top or bottom layer, it usually helps to solve the middle-layer edge first. That move can turn a bad edge into a good one.'),
      observationPauses: [{ beforeMove: 1, durationMs: 3600 }],
      teachingCues: [{
        id: 'two-edges-one-turn', kind: 'callout', start: 1, end: 2, targetStickers: ['U7'],
        message: t('白红棱归位了，白绿棱也变成了好块。',
          'White–red is solved, and white–green is now a good edge.'),
      }],
    },
    {
      ...edgeStage(t('非同色块优先', 'Non-matching edges first'), "L D R'", frontBottom + " R D' L'"),
      focus: priorityFocus,
      note: t('同时出现同色块和非同色块时，通常先还原非同色块，有助于减少最后的底层调整（ADF）。',
        'When you have both a matching and a non-matching edge, solving the non-matching one first can often save you a final bottom-layer adjustment (ADF).'),
      beforeTurnCallouts: [
        {
          targetStickers: ['F1'], position: { tail: 'top', x: .66, y: .75 },
          message: t('白绿棱是同色块，绿格对着绿中心。', 'Matching edge. Green matches the green center.'),
        },
        {
          targetStickers: ['R1'], position: { tail: 'bottom', x: .2, y: .41 },
          message: t('白红棱是非同色块，红格对着蓝中心。', 'Non-matching edge. Red doesn’t match the blue center.'),
        },
      ],
      openingCalloutMs: 3200,
      supplement: {
        label: t('如果先做同色块呢？', 'What if we start with the matching edge?'),
        moves: "R' D' L D",
        note: t('先做白绿棱，最后还要转一次底层才能对齐中心，共 4 步。',
          'Starting with white–green takes four moves, including a final bottom turn to line up the centers.'),
        pause: {
          afterMove: 3, durationMs: 4200, targetStickers: ['R1', 'F1'],
          message: t('两条白棱的相对位置正确，但侧色与中心没有对齐。',
            'The two edges are in the right order, but their side colors don’t match the centers yet.'),
        },
      },
      observationPauses: [{ beforeMove: 2, durationMs: 3600 }],
      teachingCues: [
        {
          id: 'red-aligned', kind: 'callout', start: 2, end: 3, targetStickers: ['R1'],
          message: t('还原白绿棱之前调整了底层，以保证它们的相对位置正确',
            'We turned the bottom layer before inserting the white–green edge so the two edges would be in the right order.'),
        },
        {
          id: 'turn-saved', kind: 'callout', start: 4, end: 4, targetStickers: ['R1', 'F1'],
          message: t('两棱块相对位置正确，且与中心对齐', 'Both edges are in the right order and line up with their centers.'),
        },
      ],
    },
  ],
}, { captionMode: 'narration', independentStages: true });

const offsetCross = frontBottom + " D'";
const alignmentFocus = { centers: ['w', 'r', 'g', 'o', 'b'], wings: ['w'] } satisfies PieceFocus;
const colorPairs = t('反色与邻色', 'Opposite and adjacent colors');
const colorOrder = t('颜色顺序', 'Color order');
const pseudoCross = t('伪十字', 'Pseudo Cross');

function centerPair(centers: string[], message: Text): Phase {
  return {
    title: message, moves: '', note: t('', ''), focus: { centers }, revealFocus: true,
    openingCalloutMs: 2600, beforeTurnCallouts: [{ targetStickers: [], message }],
  };
}

function revealSide(colors: string[], face: string, message: Text, x: number, y: number): Phase {
  return {
    title: message, moves: '', note: t('', ''), revealFocus: true,
    focus: { centers: ['w', ...colors], wings: colors.map(color => 'w' + color) },
    openingCalloutMs: 3400,
    beforeTurnCallouts: [{ targetStickers: [face + '4', face + '1'], message, position: { tail: 'bottom', x, y } }],
  };
}

const relativePositions = sectionFromDemo('relative', {
  title: relative,
  intro: t('', ''), setup: frontBottom, focus: { centers: ['r', 'o'] },
  sceneRot: { x: Math.PI / 5, y: -Math.PI / 7, z: 0 },
  phases: [
    {
      ...centerPair(['r', 'o'], t('红橙互为反色', 'Red and orange are opposite colors')),
      stageTitle: { label: colorPairs, showOnCube: false, summary: t(
        '位置相对的两种颜色称为反色，位置相邻的两种颜色称为邻色。',
        'Colors on opposite faces are opposite colors. Colors on faces that share an edge are adjacent colors.') },
    },
    centerPair(['b', 'g'], t('蓝绿互为反色', 'Blue and green are opposite colors')),
    centerPair(['r', 'g'], t('红绿互为邻色', 'Red and green are adjacent colors')),
    centerPair(['g', 'o'], t('绿橙互为邻色', 'Green and orange are adjacent colors')),
    centerPair(['o', 'b'], t('橙蓝互为邻色', 'Orange and blue are adjacent colors')),
    centerPair(['b', 'r'], t('蓝红互为邻色', 'Blue and red are adjacent colors')),
    {
      title: colorOrder, moves: '', setup: frontBottom, focus: { centers: ['w'] },
      note: t('', ''), openingCalloutMs: 2600, observationPauses: [],
      stageTitle: { label: colorOrder, showOnCube: false, summary: t(
        '白底朝下时，逆时针方向观察，侧面中心颜色顺序是红、绿、橙、蓝。',
        'With white on the bottom, look down from above. Going counterclockwise, the side centers are red, green, orange, and blue.') },
      beforeTurnCallouts: [{ targetStickers: [], message: t('白色中心朝下，逆时针记忆颜色顺序',
        'Keep the white center on the bottom and memorize the colors counterclockwise') }],
    },
    revealSide(['r'], 'R', t('从红色开始', 'Start with red'),
      0.38501324989623575, 0.563582291034769),
    revealSide(['r', 'g'], 'F', t('红的右边是绿', 'Green is to the right of red'),
      0.7354490597362792, 0.4859347063471792),
    revealSide(['r', 'g', 'o'], 'L', t('绿的右边是橙', 'Orange is to the right of green'),
      0.6082819833338655, 0.30407588957887677),
    revealSide(['r', 'g', 'o', 'b'], 'B', t('橙的右边是蓝', 'Blue is to the right of orange'),
      0.27317135468216214, 0.3592465418569011),
    {
      title: t('转动底层', 'Turn the bottom layer'), note: t('', ''),
      moves: 'D', showAlg: true, setup: offsetCross, focus: alignmentFocus,
      stageTitle: { label: pseudoCross, showOnCube: false, summary: t(
        '四条白棱的相对位置正确，侧色没对齐中心，叫伪十字。这个例子中，转底层（D）或转上两层（u）都能完成ADF（底层调整，Adjust D Face）。',
        'In a pseudo cross, the four white edges are in the correct order but their side colors don’t match the centers. In this example, you can make the final adjustment (ADF, Adjust D Face) by turning the bottom layer (D) or the top two layers (u).') },
      openingCalloutMs: 12000,
      beforeTurnCallouts: [
        {
          targetStickers: [],
          message: t('回忆刚刚记忆的顺序，红绿橙蓝', 'Recall the color order you just learned: red, green, orange, blue'),
          timing: {
            start: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0 },
            end: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.125 },
          },
        },
        {
          targetStickers: [],
          message: t('从红色棱块开始，逆时针检查顺序', 'Start with the red edge and check the order counterclockwise'),
          position: { tail: 'bottom', x: 0.27336291944701635, y: 0.4941081363142939 },
          timing: {
            start: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.125 },
            end: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.25 },
          },
        },
      ],
      teachingCues: [
        {
          id: 'a838f6c9-08c2-4fef-b31f-026c779b6304', start: 0, end: 1, targetStickers: [], kind: 'callout',
          message: t('红', 'Red'),
          position: { tail: 'left', x: 0.3327492437182722, y: 0.5245043261709397 },
          timing: {
            start: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.25 },
            end: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.375 },
          },
        },
        {
          id: '1db79adc-7aca-4733-bb6b-06f90b7bff73', start: 0, end: 1, targetStickers: [], kind: 'callout',
          message: t('绿', 'Green'),
          position: { tail: 'left', x: 0.46761083817566496, y: 0.8044443025446186 },
          timing: {
            start: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.375 },
            end: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.5 },
          },
        },
        {
          id: '29e66a51-e909-4f89-ac18-d0a5589b0a74', start: 0, end: 1, targetStickers: [], kind: 'callout',
          message: t('橙', 'Orange'),
          position: { tail: 'left', x: 0.772039176989879, y: 0.6695827080872258 },
          timing: {
            start: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.5 },
            end: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.625 },
          },
        },
        {
          id: '9f606be9-fc5c-4ba3-ad16-c0616d1c7263', start: 0, end: 1, targetStickers: [], kind: 'callout',
          message: t('蓝', 'Blue'),
          position: { tail: 'left', x: 0.6678598723699755, y: 0.5122441812202676 },
          timing: {
            start: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.625 },
            end: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.75 },
          },
        },
        {
          id: 'pseudo-cross-summary', start: 0, end: 1, targetStickers: [], kind: 'callout',
          message: t('棱块相对位置正确，与中心块颜色未对齐，是伪十字',
            'The edges are in order but don’t match the centers yet, so this is a pseudo cross'),
          timing: {
            start: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.75 },
            end: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.875 },
          },
        },
        {
          id: 'pseudo-cross-align-bottom', start: 0, end: 1, targetStickers: [], kind: 'callout',
          message: t('可转动底层对齐中心', 'Turn the bottom layer to align the edges with the centers'),
          timing: {
            start: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 0.875 },
            end: { sceneId: 'relative-scene-12', kind: 'opening', move: 0, fraction: 1 },
          },
        },
      ],
    },
    {
      title: t('转动上两层', 'Turn the top two layers'), note: t('', ''),
      moves: 'u', showAlg: true, setup: offsetCross, focus: alignmentFocus,
      openingCalloutMs: 3900,
      beforeTurnCallouts: [{
        targetStickers: [],
        message: t('回到同一个伪十字，这次转上两层，把绿中心移到白绿棱上方',
          'From the same pseudo cross, turn the top two layers to bring the green center above the white–green edge'),
      }],
    },
  ],
}, { captionMode: 'narration', independentStages: true });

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

export const crossDocument: StudioDocument = {
  version: 1,
  title: PAGE_META['tutorial/3x3-cross'].title,
  chapters: [
    { id: 'basics', title: t('十字基础', 'Cross basics'), sections: [
      outline('cross', '十字', 'Cross'),
      outline('white-down', '白心朝下', 'White center down'),
      outline('find', '找到十字', 'Find the cross edges'),
    ] },
    { id: 'edge-types', title: t('好块与坏块', 'Good and bad edges'), sections: [
      { ...edgePositionGallery('good-bad', t('好块、坏块、底面块', 'Good, bad and bottom edges')), dialogParentId: edgeTurns.id },
      edgeTurns,
      referenceEdges,
      priority,
    ] },
    { id: 'relative', title: t('位置关系', 'Position relationships'), sections: [
      relativePositions,
      edgePairs,
      outline('seesaw', '跷跷板', 'Seesaw'),
      outline('v-shape', 'V 形', 'V shape'),
    ] },
    { id: 'techniques', title: techniques, sections: [
      outline('replace', '替换', 'Replacement'),
      outline('down', '往下放，坏变好', 'Move down and turn bad edges good'),
      outline('independent', '独立', 'Independent moves'),
      outline('hide', '藏移回', 'Hide, move, undo'),
      outline('relocate', '迁移', 'Relocation'),
    ] },
    { id: 'links', title: t('连带', 'Linked moves'), sections: [
      outline('link', '连带', 'Linked moves'),
      outline('reverse-link', '逆连带', 'Reverse links'),
      outline('generators', '流数', 'Generator count'),
      outline('more-links', '更多连带实例', 'More linked moves'),
    ] },
    { id: 'special', title: t('特殊十字', 'Special cases'), sections: [
      outline('incorrect', '错误十字', 'Incorrect crosses'),
      outline('two-gen', '二流十字', '2-gen cross'),
    ] },
    { id: 'practice', title: t('实例与训练', 'Examples and practice'), sections: [
      outline('examples', '十字实例', 'Cross examples'),
      outline('training', '十字训练', 'Cross training'),
      outline('blind', '十字盲拧', 'Blindfolded cross'),
    ] },
    { id: 'advanced', title: t('进阶拓展', 'Advanced topics'), sections: [
      outline('cross-plus-one', 'Cross+1', 'Cross+1'),
      outline('xcross', 'XCross', 'XCross'),
      outline('multi-cross', 'Cross+2 至 Cross+4', 'Cross+2 to Cross+4'),
    ] },
    { id: 'collection', title: t('新版内容合集', 'Collected lessons'), sections: [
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
          t('跟踪蓝白与蓝橙在底层的位置变化，再用 R′ 将蓝红放进右下。', 'Track blue–white and blue–orange on the bottom, then insert blue–red at lower right with R′.')),
        phase('D2', t('一次对齐四条棱', 'Align all four edges together'),
          t('这是 Feliks 的 5.04 秒比赛复盘。底色是蓝，共 5 步。重播时预判第一段和第二段之间的状态。', 'This is Feliks’s 5.04-second competition solve. It is a five-move blue cross. Replay it and predict the state between the first two stages.')),
      ]),
      demonstration('competition', t('王艺衡的原解', 'Yiheng’s competition solution'), yiheng, whiteSetup, white, yihengTurns),
      demonstration('no-rotation', t('同题，保持起手朝向', 'Same scramble, same grip orientation'),
        t('这是同一打乱的教学对照。两条解都做几遍，比较转体、前层指法和收尾是否顺畅。',
          'This is a teaching variation on the same scramble. Try both and compare the rotation, front-face finger tricks, and smoothness of the finish.'), whiteSetup, white, [
          ...yihengOpening,
          phase("F D' F", t('用原来朝向的前面收尾', 'Finish on the original front face'),
            t('把比赛解里转体后的 R 换回原来朝向的 F。两条都是 7 个面转动。选你能连贯做完的一条。', 'Those R turns after the rotation are F turns in the original grip. Both versions use 7 face turns. Choose the one you can execute continuously.')),
        ]),
      observe('untimed', t('先 2+2，再 3+1', 'Start with 2+2, then 3+1'),
        t('白上绿前打乱，再做 x2 y′。不限时先想好两棱，闭眼做完这一段，再睁眼规划剩下两棱。重摆同题，改成先想三棱。最后一次想完四棱，包括最后的底层对齐。',
          'Scramble with white on top and green in front, then do x2 y′. Take your time to plan two edges, close your eyes to execute that part, then open them to plan the remaining two. Reset and try three plus one, then plan all four including final alignment.'),
        whiteSetup, white, whiteScramble),
      observe('timed', t('15 秒内想好五步蓝十字', 'Plan a five-move blue cross in 15 seconds'),
        t('用白上绿前打乱，再做 x y2。找齐四条蓝棱，确认起手和最后一次底层转动，再放下魔方。用实体魔方和计时器练习，起拧后一次做完。',
          'Scramble with white on top and green in front, then do x y2. Locate all four blue edges, check the starting grip and final bottom turn, then put the cube down. Use a real cube and timer, and execute in one go.'),
        blueSetup, blue, blueScramble),
      demonstration('review', t('核对规划', 'Check your plan'), feliks, blueSetup, blue, [
        phase("U' R2 D R' D2", t('五步，最后一次对齐', 'Five moves with a final alignment'),
          t('检查三件事：四条棱都对齐了吗？中途停了几次？第一次跟丢哪条棱？下次在观察时先跟踪它。', 'Check three things. Are all four edges aligned? How often did you pause? Which edge did you lose track of first? Follow that edge in your next inspection.')),
      ]),
    ] },
  ],
};

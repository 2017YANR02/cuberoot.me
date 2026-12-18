import { linkedMoves, reverseLink, moreLinks, incorrect, twoGen, grip } from './linked-demos';
import { countEdges, alignReference, threeReferences, traceEdge, migrationTurns } from './cross-supplements';
import { alignSeesaw, alignV, yellowReplay } from './cross-replays';
import { crossAdvanced, crossBasics, crossPractice } from './practice';
import { replacement, down, independentEdges, hideMoveUndo, relocation } from './technique-demos';
import { seesaw, vShape } from './pair-demos';
import { edgePairs } from './edge-pairs';
import { edgePositionGallery } from './edge-position-gallery';
import { PAGE_META } from '@/lib/page-meta';
import type { Phase, PieceFocus, Text } from '../components/course-template/lesson';
import {
  bilingual as t, sectionFromDemo, type StudioDocument,
} from '../components/course-template/studio/studio-model';

const relative = t('相对位置', 'Relative positions');
const techniques = t('十字技巧', 'Cross techniques');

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
      note: t('中层块都是好块，转 1 步就能让白格朝下。与顶层或底层的白棱同时出现时，通常先做中层块，还有机会把坏块变成好块。',
        'Every white edge in the middle layer is a good edge. One move turns white down. If another white edge is in the top or bottom layer, try the middle one first. That move may also turn a bad edge into a good one.'),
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
      note: t('把中层白棱的侧色和同一面的中心比较。颜色相同叫同色块，不同叫非同色块。两种都有时，先做非同色块，往往能省去最后的底层调整（ADF）。',
        'A middle-layer white edge is matching if its side color matches the center on that face. Otherwise it is non-matching. When you have both, starting with the non-matching edge can save a final bottom-layer adjustment (ADF).'),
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

export const crossDocument: StudioDocument = {
  version: 1,
  title: PAGE_META['tutorial/3x3-cross'].title,
  chapters: [
    { id: 'basics', title: t('十字基础', 'Cross basics'), sections: crossBasics },
    { id: 'edge-types', title: t('好块与坏块', 'Good and bad edges'), sections: [
      edgePositionGallery('good-bad', t('好块、坏块、底面块', 'Good, bad and bottom edges')),
      edgeTurns,
      countEdges,
    ] },
    { id: 'relative', title: t('位置关系', 'Position relationships'), sections: [
      relativePositions,
      incorrect,
      edgePairs,
      seesaw,
      alignSeesaw,
      vShape,
      alignV,
      referenceEdges,
      alignReference,
      priority,
    ] },
    { id: 'techniques', title: techniques, sections: [
      independentEdges,
      down,
      hideMoveUndo,
      traceEdge,
      relocation,
      migrationTurns,
      yellowReplay,
      replacement,
      threeReferences,
    ] },
    { id: 'links', title: t('连带', 'Linked moves'), sections: [
      linkedMoves, reverseLink, moreLinks,
    ] },
    { id: 'special', title: t('解法优化', 'Optimizing solutions'), sections: [
      twoGen, grip,
    ] },
    { id: 'practice', title: t('实例与训练', 'Examples and practice'), sections: crossPractice },
    { id: 'advanced', title: t('进阶拓展', 'Advanced topics'), sections: crossAdvanced },
  ],
};

import { Alg } from 'cubing/alg';
import catalog from './alg-snapshot.json';
import { NONSTANDARD_INTRO_EDGE_STICKERS, NONSTANDARD_INTRO_PAIR_STICKERS, type NonstandardIntroScene } from './nonstandard-intro';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { orientedFaceColors } from '@/lib/cube-orientation';

export const NONSTANDARD_TREATMENT_TITLE = { zh: '处理非标', en: 'Handling non-standard cases' };
export const NONSTANDARD_TREATMENT_1_TITLE = { zh: '处理非标1', en: 'Handling non-standard cases 1' };
export const NONSTANDARD_TREATMENT_2_TITLE = { zh: '处理非标2', en: 'Handling non-standard cases 2' };

const t = catalog.cases.find(item => item.name === 'T')!;
const a = catalog.cases.find(item => item.name === 'A+')!;
const moves = Array.from(new Alg(t.algs[0][0].alg).expand().childAlgNodes(), move => move.toString());
const prefix = moves.slice(0, -3).join(' ');
const insertion = moves.slice(-3).join(' ');
// The same relative T pattern at FL, with the original FR pair identities.
// This is not a whole-cube rotation: centers and the solved cross stay fixed.
// With FL brought to the viewer's right front, these are the same hand moves
// as T's prefix: y' (U' R' F R F') y in the original fixed cube coordinates.
const adjacentPrefix = "U' F' L F L'";
const adjacentSetup = `${a.setup} U ${new Alg(adjacentPrefix).invert().toString()}`;
const standardEnd = `${t.setup} ${prefix}`;
const adjacentEnd = `${adjacentSetup} ${adjacentPrefix}`;
const normalReference = {
  setup: t.setup,
  label: { zh: 'T', en: 'T' },
  alg: t.algs[0][0].alg,
  segments: [prefix, insertion],
};
const transform = { zh: '前段转化', en: 'Transform' };
const finish = { zh: '三步复原', en: 'Three-move finish' };
const pairedLabel = { zh: 'A+', en: 'A+' };
const solved = {
  setup: '',
  label: { zh: '复原', en: 'Solved' },
  alt: { zh: '目标棱角已还原', en: 'Target pair solved' },
};

/** Fixed, editable shots: recognize the relative pattern, transform, align, insert. */
const scenes: NonstandardIntroScene[] = [
  {
    caption: { zh: 'F2L · T\n标态 F2L 与公式完全一致', en: 'F2L · T\nThe standard F2L case\nmatches the algorithm exactly' },
    setup: t.setup, alg: '', duration: 6500, highlight: [],
    bubble: { zh: '和公式库中的状态完全一样', en: 'Exactly the same case as in the algorithm library' },
  },
  {
    caption: { zh: '按公式做前段转化\n得到熟悉的 A+', en: 'Perform the first part of the algorithm\nThis gives us the familiar A+' },
    setup: t.setup, alg: prefix, duration: 6500, highlight: [], continuePrevious: true,
    moveStart: 2000, moveGap: 450, activeReferenceSegment: 0,
  },
  {
    caption: { zh: '棱角组合好了，也已经对准目标槽\n接上 A+ 的三步，完成还原', en: 'The pair is joined and aligned with its target slot\nFinish with the three moves of A+' },
    setup: standardEnd, alg: insertion, duration: 6000, highlight: [], continuePrevious: true,
    moveStart: 2000, moveGap: 500, activeReferenceSegment: 1,
  },
  {
    caption: { zh: '现在来观察这个状态\n按照定义，它属于非标态', en: 'Now look at this state\nBy definition, it is a non-standard case' },
    setup: adjacentSetup, alg: '', duration: 8500, highlight: [], fadePairTransition: true,
    viewTurn: { from: 0, to: Math.PI / 2, start: 600, duration: 2600 },
    bubbleTarget: 'edge', bubbleAt: 3400,
  },
  {
    caption: { zh: '棱角的相对位置和 T 相同\n前段按公式处理', en: 'The edge and corner have the same relative positions as in T\nFollow the first part of the algorithm' },
    setup: adjacentSetup, alg: '', duration: 6500, highlight: [],
    continuePrevious: true, viewYaw: Math.PI / 2,
    bubble: { zh: '棱角相对位置与公式相同', en: 'The pair has the same relative positions as in the algorithm' },
  },
  {
    caption: { zh: '保持这个朝向\n在右前方做 T 的前段', en: 'Keep this orientation\nPerform T’s first part at the front right' },
    setup: adjacentSetup, alg: adjacentPrefix, duration: 6500, highlight: [], continuePrevious: true,
    viewYaw: Math.PI / 2, moveStart: 2000, moveGap: 450, activeReferenceSegment: 0,
  },
  {
    caption: { zh: '棱角已经组合好了\n把它们真正的目标槽转回右前方', en: 'The edge and corner are now paired\nBring their own target slot back to the front right' },
    setup: adjacentEnd, alg: '', duration: 6500, highlight: [], continuePrevious: true,
    viewTurn: { from: Math.PI / 2, to: 0, start: 1200, duration: 2600 },
  },
  {
    caption: { zh: '和 A+ 相比\n只差一步顶面调整', en: 'Compared with A+\nOnly one U-layer adjustment remains' },
    setup: adjacentEnd, alg: '', duration: 5500, highlight: [], continuePrevious: true,
  },
  {
    caption: { zh: '转动 U\'，对准 A+ 的起始朝向', en: 'Turn U\' to align the pair for A+' },
    setup: adjacentEnd, alg: "U'", duration: 4500, highlight: [], continuePrevious: true,
    moveStart: 1800,
  },
  {
    caption: { zh: '再用熟悉的三步，把棱角送回自己的 FR 槽', en: 'Use the familiar three moves\nto insert the pair into its own FR slot' },
    setup: `${adjacentEnd} U'`, alg: insertion, duration: 6000, highlight: [], continuePrevious: true,
    moveStart: 1800, moveGap: 500, activeReferenceSegment: 1,
  },
  {
    caption: {
      zh: '识别 case，主要看目标棱块与角块的相对位置\n记忆公式，重点记住状态的转化过程\n中间灵活插入顶层调整，应对非标',
      en: 'Recognize cases by the relative positions of the target edge and corner\nLearn algorithms by remembering how one state becomes another\nAdd U-layer adjustments along the way to handle non-standard cases',
    },
    setup: `${adjacentEnd} U' ${insertion}`, alg: '', duration: 6500, highlight: [], continuePrevious: true,
    comparisonSummary: [
      {
        start: { setup: t.setup, label: { zh: '标态 T', en: 'Standard T' } },
        steps: [
          { action: transform, result: { setup: standardEnd, label: pairedLabel } },
          { action: finish, result: solved },
        ],
      },
      {
        start: { setup: `${adjacentSetup} y'`, label: { zh: '非标 T', en: 'Non-standard T' } },
        steps: [
          { action: transform, result: {
            setup: adjacentEnd, label: pairedLabel, note: { zh: '待对位', en: 'To align' },
            alt: { zh: 'A+，待顶面调整', en: 'A+, before U-layer alignment' },
          } },
          { action: finish, adjustment: { zh: "U' 调整", en: "U' adjustment" }, result: solved },
        ],
      },
    ],
  },
];

// Keep timing stable even during still shots: changing it remounts the renderer.
export function nonstandardTreatmentScenes(orientation: string): readonly NonstandardIntroScene[] {
  const colors = orientedFaceColors(orientation);
  const front = CUBE_COLOR_NAMES[colors.F], right = CUBE_COLOR_NAMES[colors.R];
  return scenes.map(scene => ({
    ...scene, moveDuration: 800, reference: normalReference,
    bubble: scene.bubbleTarget === 'edge' ? {
      zh: `${front.zh}${right.zh}棱块位于其他槽内，非标态`,
      en: `The ${front.en}-${right.en} edge is in another slot: a non-standard case`,
    } : scene.bubble,
  }));
}

export function separateSlotsTreatmentScenes(): NonstandardIntroScene[] {
  // Start with the corner slot at FR so both pieces are visible without a camera regrip.
  const setup = "R U R' y' R U R' y y2 R U R' y";
  const extractCorner = "R U R'";
  const extractEdge = "R U' R'";
  const cornerAlg = `${extractCorner} y'`;
  const edgeAlg = `y' ${extractEdge} y`;
  const startingCase = { setup, label: { zh: '无法按标态处理', en: 'No matching standard case' } };
  const moveDuration = 800;
  const moveGap = 2250;
  const cornerStart = 12600;
  const edgeStart = 6500;
  const resultDelay = 1200;
  const resultHold = 5700;
  const edge = NONSTANDARD_INTRO_EDGE_STICKERS;
  const pair = NONSTANDARD_INTRO_PAIR_STICKERS;
  const corner = pair.slice(edge.length);
  const opening = {
    zh: '这组棱角分别在不同的错槽里',
    en: 'The edge and corner are in two different wrong slots',
  };
  const restart = {
    zh: '回到同一个起点，这次先取棱块',
    en: 'Return to the same starting state and take out the edge first',
  };

  return [
    {
      caption: opening,
      setup, alg: cornerAlg, duration: cornerStart + 3 * moveGap + resultDelay + resultHold,
      highlight: pair, moveStart: cornerStart, moveGap, moveDuration,
      beats: [
        { at: 0, caption: opening, highlight: pair },
        { at: 4300, highlight: pair, caption: {
          zh: '这种情况既不是标态\n也没有办法像上节那样看成标态来处理',
          en: 'This is a non-standard case\nThe shortcut from the previous lesson does not apply yet',
        } },
        { at: 10300, highlight: corner, caption: {
          zh: `做 ${extractCorner}，把角块取到顶层`,
          en: `Do ${extractCorner} to bring the corner to the top`,
        } },
        { at: cornerStart + 2 * moveGap + 250, highlight: pair, caption: {
          zh: '角块已在顶层，把棱块所在的槽转到右前方',
          en: 'The corner is on top. Bring the slot holding the edge to the front right.',
        } },
        { at: cornerStart + 3 * moveGap + resultDelay, highlight: pair, caption: {
          zh: '这时棱角的相对位置和 F2L-S 一样，可以按上节的方法处理',
          en: 'The pair now matches F2L-S, so use the approach from the previous lesson',
        } },
      ],
    },
    {
      caption: restart,
      setup, alg: edgeAlg, duration: edgeStart + 4 * moveGap + resultDelay + resultHold,
      highlight: pair, moveStart: edgeStart, moveGap, moveDuration,
      beats: [
        { at: 0, caption: restart, highlight: pair },
        { at: 4200, highlight: edge, caption: {
          zh: '先把棱块所在的错槽转到右前方',
          en: 'Bring the slot holding the edge to the front right',
        } },
        { at: edgeStart + 250, highlight: edge, caption: {
          zh: `做 ${extractEdge}，把右前方的棱块取到顶层`,
          en: `Do ${extractEdge} to bring the front-right edge to the top`,
        } },
        { at: edgeStart + 3 * moveGap + 250, highlight: pair, caption: {
          zh: '棱块已在顶层，把角块所在的槽转到右前方',
          en: 'The edge is on top. Bring the slot holding the corner to the front right.',
        } },
        { at: edgeStart + 4 * moveGap + resultDelay, highlight: pair, caption: {
          zh: '这时棱角的相对位置和 F2L-J+ 一样，也可以按上节的方法处理',
          en: 'The pair now matches F2L-J+, so the same approach works here too',
        } },
      ],
    },
    {
      caption: {
        zh: '棱角的相对位置无法按标态处理时，把任意一块取到顶层\n再把另一块所在的槽当作右前槽，按标态的思路继续',
        en: 'When the pair does not match a standard case, bring either piece to the top layer\nTreat the slot holding the other piece as front-right and apply the matching standard case',
      },
      setup: `${setup} ${edgeAlg}`, alg: '', duration: 9500, highlight: [],
      comparisonSummary: [
        {
          start: startingCase,
          steps: [{
            action: { zh: '先取角块', en: 'Corner first' },
            result: { setup: `${setup} ${cornerAlg}`, label: { zh: '角在顶层、棱在槽内', en: 'Corner on top · Edge in a slot' } },
          }],
        },
        {
          start: startingCase,
          steps: [{
            action: { zh: '先取棱块', en: 'Edge first' },
            result: { setup: `${setup} ${edgeAlg}`, label: { zh: '棱在顶层、角在槽内', en: 'Edge on top · Corner in a slot' } },
          }],
        },
      ],
    },
  ];
}

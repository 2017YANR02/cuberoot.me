import type { Demo, Phase, Text } from '../tutorial/components/course-template/lesson';
import { createPieceFocus } from '../tutorial/components/course-template/piece-focus';

export const cube = { order: 3 as const, orientation: '', scheme: 'wrgyob', ...createPieceFocus(3, 'wrgyob') };
export const grip = "z2 y'"; // Yellow up, red front, green right.
export const t = (zh: string, en: string): Text => ({ zh, en });

// The simulator follows home sticker IDs, even when the edge moves to a different layer.
const red = 'R3';
const green = 'F5';
const yellow = 'D5';
const front = 'R4';
const right = 'F4';
const back = 'L4';
const whiteRedGreen = [...cube.focusedStickers('', { corners: ['wrg'] })];
const cue = (message: Text, ...targetStickers: string[]) => ({ message, targetStickers });
type Cue = ReturnType<typeof cue>;

function step(title: Text, moves: string, note: Text, before: Cue, result?: Cue): Phase {
  return {
    title, moves, note, stageTitle: { label: title, showOnCube: false },
    beforeTurnCallouts: [before], openingCalloutMs: 2600,
    ...(result && {
      callout: { ...result, afterTurn: true },
      teachingCues: [{ kind: 'highlight', id: 'arrival', start: moves.split(' ').length,
        end: moves.split(' ').length, targetStickers: result.targetStickers }],
    }),
  };
}

const pair = { centers: 'all', wings: ['rg'] } as const;
const yellowEdge = { centers: 'all', wings: ['yr'] } as const;

export const lessons = {
  follow: {
    title: t('盯住红绿棱', 'Follow the red-green edge'),
    intro: t('带两种颜色的小块叫棱。盯住红绿棱，看看哪种颜色朝上。',
      'An edge is a piece with two colors. Follow the red-green edge. Which color ends up on top?'),
    setup: grip, focus: pair,
    phases: [
      step(t('转右面', 'Turn the right face'), 'R',
        t('右面往上转，红绿棱就到了顶层。', 'Turn the right face up to lift the edge to the top layer.'),
        cue(t('这两格在同一块上', 'Two stickers, one edge'), red, green)),
      step(t('转顶层', 'Turn the top layer'), 'U',
        t('红格朝上，绿格转到了前面。', 'The two stickers travel together. Red stays on top while green moves to the front.'),
        cue(t('看红色这一格', 'Watch the red sticker'), red)),
      step(t('换条路走', 'Try another path'), "U' R' F'",
        t('从正面转上来，绿格朝上。位置相同，色向变了。', 'Lift it from the front instead. Same spot, green on top. The orientation changed.'),
        cue(t('记住，红格朝上', 'Red is on top'), red), cue(t('同一个位置，绿格朝上了', 'Same spot, green on top'), green)),
    ],
  },
  home: {
    title: t('哪些是 F2L 棱？', 'Which edges are F2L edges?'),
    intro: t('没有黄、也没有白的四条棱，就是 F2L 棱。',
      'The four edges with neither yellow nor white are the F2L edges.'),
    setup: grip, focus: { centers: 'all', wings: ['rg', 'rb', 'og', 'ob'] },
    phases: [
      step(t('先看红绿棱', 'Find red-green'), 'y2',
        t('红绿棱的家在红心和绿心之间，这里叫右前槽。', 'The red-green edge belongs between the red and green centers. This is the front-right slot.'),
        cue(t('红绿棱的家', 'Home for red-green'), red, green)),
      step(t('看看背面', 'Look around the back'), 'y2',
        t('把整个魔方转半圈。橙蓝棱也在自己的两个中心之间。', 'Turn the cube halfway. The orange-blue edge also sits between its two centers.'),
        cue(t('这里是橙蓝棱', 'Orange-blue edge'), 'L3', 'B5'), cue(t('四条棱都在中层', 'All four are in the middle'), red, green)),
    ],
  },
  top: {
    title: t('顶层看朝上的一格', 'Look at the top sticker'),
    intro: t('顶层叫 U 层。把棱朝上的一格（U 格）和正面的中心（F 心）比一比。', 'The top layer is U. Compare the top sticker of the edge with the front center (F).'),
    setup: grip + ' R', focus: pair,
    phases: [
      step(t('同色', 'Same color'), 'y2',
        t('红对红，色向正确。棱还没归位，色向也可以是对的。', 'Red matches red. An edge can be oriented even before it reaches its slot.'),
        cue(t('红对红', 'Red matches red'), red, front)),
      step(t('反色', 'Opposite colors'), "y'",
        t('红和橙相对，色向也正确。蓝和绿也是反色。', 'Red and orange are opposites, so the edge is still oriented. Blue and green are opposites too.'),
        cue(t('红对橙也正确', 'Red and orange also work'), red, back)),
      step(t('邻色', 'Adjacent colors'), "y'",
        t('红和绿相邻，色向错误。', 'Red and green are neighbors. The edge is misoriented until the red center comes back.'),
        cue(t('红对绿，色向错误', 'Red and green do not match'), red, right),
        cue(t('同色或反色都正确', 'Same or opposite works'), red, front)),
    ],
  },
  middle: {
    title: t('到了中层，看哪一格？', 'Which sticker in the middle?'),
    intro: t('中层叫 E 层。看朝前的 F 格或朝后的 B 格，和 F 心比。', 'The middle layer is E. Use the front sticker (F) or the back sticker (B), and compare it with the front center.'),
    setup: grip + ' R', focus: pair,
    phases: [
      step(t('从顶层下来', 'Down from the top'), "R'",
        t('盯着朝上的红格。它跟着右面往下转。', 'Follow the red sticker as the right face turns down.'),
        cue(t('现在看 U 格', 'Start at the top'), red)),
      step(t('在右前槽', 'Front-right slot'), 'R2',
        t('红格朝前，和 F 心同色，色向正确。', 'Red now faces front. It matches the red center, so the edge is oriented.'),
        cue(t('F 格和 F 心同色', 'Two reds on the front'), red, front)),
      step(t('邻槽，换个角度看', 'Adjacent slot'), 'B2 y2',
        t('右后槽可以比右格和右心，左后槽就比左格和左心。', 'Is the back out of sight? At back right, compare the right sticker and center. At back left, use the left pair.'),
        cue(t('右边两个绿，正确', 'Both green on the right'), green, right),
        cue(t('对角槽，红对橙也正确', 'Opposite slot, red and orange'), red, back)),
    ],
  },
  yellow: {
    title: t('黄棱只看一格', 'One sticker for yellow edges'),
    intro: t('带黄色的棱叫黄棱。顶层看 U 格，中层看 F 格或 B 格。这一格是黄色就对，不用比中心。', 'For an edge with yellow, look in the same place as before. Skip the center. Is the sticker yellow?'),
    setup: grip, focus: yellowEdge,
    phases: [
      step(t('在顶层', 'On top'), 'F',
        t('黄格朝上，色向正确。转一下正面，看看黄色去了哪里。', 'Yellow faces up, so the edge is oriented. Turn the front face and follow yellow.'),
        cue(t('U 格是黄色', 'Yellow on top'), yellow)),
      step(t('在中层', 'In the middle'), "F'",
        t('黄格朝右，朝前的却是红格。色向错误。转回去试试。', 'Yellow faces right. The front sticker is red, so the edge is misoriented. Turn it back.'),
        cue(t('F 格是红色', 'Red in front'), 'R7'), cue(t('黄色回到上面了', 'Yellow is back on top'), yellow)),
    ],
  },
  spin: {
    title: t('转顶层和转体，哪里不同？', 'Turn the top or rotate the cube?'),
    intro: t('U 只转顶层。y 转体是把整个魔方转四分之一圈，右面转到前面。', 'U turns just the top. A y rotation turns the whole cube a quarter turn, bringing the right face to the front.'),
    setup: grip + ' R', focus: pair,
    phases: [
      step(t('只转顶层', 'Top layer only'), "U U'",
        t('红格在上，红心在前。转动顶层，两个红色仍然相同。', 'Red is on top and the front center is red. A top turn keeps the match.'),
        cue(t('盯住这两个红色', 'Watch the two reds'), red, front)),
      step(t('整个转过去', 'Rotate the whole cube'), 'y',
        t('红格还在上面，F 心却换成了绿色。顶层 F2L 棱的色向变了。', 'Red stays on top, but the front center becomes green. This changes the orientation of a top-layer F2L edge.'),
        cue(t('这次看 F 心', 'Watch the front center'), front)),
      step(t('再转四分之一圈', 'One more quarter turn'), 'y',
        t('绿心换成橙心，红和橙是反色。两次 y 就是 y2，色向和开始一样。', 'Green gives way to orange, opposite red. Two y rotations make y2 and restore the original orientation.'),
        cue(t('红对绿，错误', 'Red and green are neighbors'), red, right),
        cue(t('红对橙，正确', 'Red and orange are opposites'), red, back)),
    ],
  },
  slots: {
    title: t('中层的 F2L 棱会变吗？', 'What about a middle-layer F2L edge?'),
    intro: t('这次把红绿棱留在中层。先猜猜，整个魔方转过去，色向还对吗？', 'Keep the red-green edge in the middle. Will it still be oriented after a rotation?'),
    setup: grip, focus: pair,
    phases: [
      step(t('转过去', 'Rotate'), 'y',
        t('红格和红心一起转走，绿格和绿心一起来到正面。', 'The red sticker and center turn away together. The green sticker and center move to the front together.'),
        cue(t('两个红色一起走', 'Both reds move together'), red, front)),
      step(t('反向转回来', 'Rotate back'), "y'",
        t("y 和 y' 都不改变中层 F2L 棱的色向。", "Neither y nor y' changes a middle-layer F2L edge's orientation."),
        cue(t('两个绿色仍然同色', 'Both green, still oriented'), green, right), cue(t('色向没变', 'Still oriented'), red, front)),
    ],
  },
  spinYellow: {
    title: t('黄棱刚好相反', 'Yellow edges work the other way'),
    intro: t("做 y 或 y' 转体，黄棱在顶层色向不变，在中层才会变。y2 不改变任何棱的色向。", "With y or y', only middle-layer yellow edges change orientation. A y2 rotation preserves every edge's orientation."),
    setup: grip, focus: yellowEdge,
    phases: [
      step(t('顶层', 'Top layer'), "y' y",
        t('整个魔方左右转，黄色一直朝上。', 'Rotate the cube back and forth. Yellow stays on top.'),
        cue(t('盯住黄格', 'Follow yellow'), yellow)),
      step(t('移到中层', 'Move to the middle'), 'F',
        t('转一下正面，黄格朝右，红格朝前。', 'Turn the front face to put yellow on the right. Red now faces front.'),
        cue(t('让它到右前槽', 'Move it to front right'), yellow)),
      step(t('中层', 'Middle layer'), 'y',
        t('转体后黄格朝前，色向从错误变成正确。', 'Now rotate the cube. Yellow faces front, so the edge becomes oriented.'),
        cue(t('右面的黄格会去哪儿？', 'Where will yellow go?'), yellow), cue(t('黄格朝前了', 'Yellow faces front'), yellow)),
    ],
  },
  flip: {
    title: t('哪些转动会改变色向？', 'Which turns change orientation?'),
    intro: t('F2L色向指F2L棱关于FB轴的色向。F 是正面，B 是背面。',
      'F2L orientation is measured relative to the FB axis, through the front and back centers. Compare a half turn with a quarter turn.'),
    setup: grip, focus: pair,
    phases: [
      step(t('正面转半圈', 'Half turn'), 'F2',
        t('红格从右边到了左边，仍然朝前。F2 不改变色向。', 'Red moves from right to left but still faces front. F2 preserves orientation.'),
        cue(t('红色朝前', 'Red faces front'), red, front)),
      step(t('再转四分之一圈', 'Quarter turn'), 'F',
        t('绿格到了上面。转 F 或 B 四分之一圈，会改变转到的棱的色向。', 'Green comes to the top. A quarter turn of F or B changes the orientation of the edges it moves.'),
        cue(t('红格仍然朝前', 'Red still faces front'), red, front)),
      step(t('换成右面和顶层', 'Right and top turns'), "U' R'",
        t('绿对红，色向错误。只转 U 和 R，色向不会改变。', 'Green and red are neighbors. The edge stays misoriented through U and R turns.'),
        cue(t('绿格朝上', 'Green faces up'), green, front), cue(t('绿对红，还是错误', 'Still misoriented'), green, front)),
    ],
  },
  solve: {
    title: t('怎样少一次转体？', 'Can you save a rotation?'),
    intro: t('实战中，如果容易观察、公式也不难，优先做色向正确的一组，减少不必要的转体。', 'When a pair is easy to see and solve, choosing an oriented edge can save a rotation.'),
    setup: grip + " R U R'", focus: { ...pair, corners: ['wrg'], wings: ['rg', 'wr', 'wg', 'wb', 'wo'] },
    phases: [
      step(t('找到红绿棱', 'Find the red-green edge'), 'R',
        t('上面是红格，正面是红心。色向正确，可以直接打开右前槽。', 'Red on top matches the front center. Open the front-right slot without rotating.'),
        cue(t('两个红色，正确', 'Red matches red'), red, front)),
      step(t('把角棱对移过来', 'Bring the pair over'), "U'",
        t('让红绿棱和白红绿角一起到右前槽上方。', 'Move the red-green edge and the white-red-green corner over the slot.'),
        cue(t('一起移动', 'Move them together'), red, ...whiteRedGreen)),
      step(t('放进槽里', 'Insert the pair'), "R'",
        t('只转右面和顶层，角和棱就一起归位了。', 'The pair goes in with only right and top turns.'),
        cue(t('一起放下去', 'Bring them down'), red), cue(t('角和棱都归位了', 'The pair is solved'), red, ...whiteRedGreen)),
    ],
  },
} satisfies Record<string, Demo>;

const setup = lessons.solve.setup + " y'";
const visible = cube.focusedStickers(setup, lessons.solve.focus);
const mutedStickers = [...cube.focusedStickers('', { wings: 'all', corners: 'all' })].filter(id => !visible.has(id));
const steps = [
  { notation: 'y', cue: t('转体', 'Rotate') },
  { notation: 'R', cue: t('上', 'Up') },
  { notation: "U'", cue: t('右', 'Right') },
  { notation: "R'", cue: t('下', 'Down') },
];
const solution = steps.map(step => step.notation).join(' ');
const stateKey = (history: readonly string[]) => history.join(' ');

export const insertion = {
  id: 'insert',
  title: t('动手还原一组', 'Solve a pair yourself'),
  exercise: {
    setup, solution, goal: t('把红绿棱和白红绿角放进右前槽', 'Insert the red-green pair at front right'),
    stateKey, isComplete: (history: readonly string[]) => stateKey(history) === solution,
  },
  guided: {
    view: { x: .55, y: -.68, z: 0 }, mutedStickers,
    recognition: {
      progressLabel: t('判断色向', 'Check orientation'),
      heading: t('红绿棱的色向正确吗？', 'Is the red-green edge oriented?'),
      prompt: t('红格朝上。现在正面的中心是什么颜色？', 'Red faces up. What color is the front center now?'),
      choices: [t('色向正确', 'Oriented'), t('色向错误', 'Misoriented')], answer: 1,
      explanation: t('红和蓝是邻色。转体让红心来到正面，再用刚才的三步。', 'Red and blue are neighbors. Bring red to the front, then use the three moves you just saw.'),
    },
    algorithm: {
      progressLabel: t('转体和入槽', 'Rotate and insert'),
      heading: t('轮到你转了', 'Your turn'),
      prompt: t('顺着箭头轻轻拖一格就松手。卡住了可以看演示。', 'Drag about one sticker along the arrows, then let go. Watch the demo if you get stuck.'),
      showPracticeCues: true, steps, demoSetup: setup,
      helpLabel: t('看演示', 'Watch demo'),
    },
    completion: t('红绿棱和白红绿角一起归位了！', 'The edge and corner are home together!'),
  },
};

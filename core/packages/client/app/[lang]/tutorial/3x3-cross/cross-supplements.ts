import type { PieceFocus } from '../components/course-template/lesson';
import { singlePhaseDemo } from '../components/course-template/studio/gallery-demo';
import { bilingual as t, sectionFromDemo } from '../components/course-template/studio/studio-model';
import { cue, observe, stickers } from './cross-gallery';
import { stages } from './stages';

const white: PieceFocus = { centers: ['w'], wings: ['w'] };
const countPrompt = observe([], '先数坏块，再算有几个好块', 'Count the bad edges first. How many good edges remain?');

export const countEdges = stages('count-edges', t('数一数坏块', 'Count the bad edges'),
  t('先不看侧色，只数顶层和底层侧面有几个白格。用 4 减去坏块数，就得到好块数。随手打乱练习时，试着先做好块，再做坏块。',
    'Ignore the side colors. Count white stickers facing sideways in the top and bottom layers. Subtract that count from four to get the number of good edges. On a random scramble, try solving the good edges first.'), white, [
    { label: t('白格朝向', 'Which way does white face?'), setup: "x2 y R' F' R", moves: "R' F R",
      note: t('已经朝下的白格也算好块。', 'An edge with white already facing down counts as good.'),
      showAlg: false, openingCalloutMs: 4000, beforeTurnCallouts: [countPrompt,
        observe([stickers.red], '白红棱在顶层，白格朝右，是坏块', 'White–red is in the top layer. White faces right, so it is bad'),
        observe([], '红是唯一的坏块，另外 3 条都是好块', 'Only red is bad. The other three are good')] },
    { label: t('分辨顶面和侧面', 'Top or side?'), setup: "x2 y B2 L' R F'", moves: "F R' L B2",
      note: t('顶层两条白棱，白格朝向不同。', 'Two edges are in the top layer. Their white stickers face different ways.'),
      showAlg: false, openingCalloutMs: 4000, beforeTurnCallouts: [countPrompt,
        observe([stickers.green], '白绿棱在顶层，白格朝前，是坏块', 'White–green is in the top layer. White faces front, so it is bad'),
        observe([stickers.blue], '白蓝棱在底层，白格也朝前，也是坏块', 'White–blue is in the bottom layer. White faces front, so it is bad too'),
        observe([], '2 个坏块，2 个好块', 'Two bad edges, two good edges')] },
    { label: t('都在底层', 'All in the bottom layer'), setup: 'x2 y F L B R F', moves: "F' R' B' L' F'",
      note: t('到了底层，白格也可能朝向侧面。', 'A white sticker can face sideways even in the bottom layer.'),
      showAlg: false, openingCalloutMs: 4000, beforeTurnCallouts: [countPrompt,
        observe([stickers.green], '白绿棱在底层，白格朝前，是坏块', 'White–green is on the bottom layer with white facing front. It is bad'),
        observe([stickers.orange], '白橙棱的白格朝右，也是坏块', 'White faces right on white–orange. It is bad too'),
        observe([stickers.blue], '看后面，白蓝棱的白格朝后，是坏块', 'Look behind. White faces back on white–blue, so it is bad'),
        observe([stickers.red], '左边还有白红棱，白格朝左，是坏块', 'White faces left on white–red. That makes it bad too'),
        observe([], '四个白格全朝侧面，4 个坏块，0 个好块', 'All four face sideways. Four bad edges, no good edges')] },
  ]);

export const alignReference = sectionFromDemo('red-reference', {
  title: t('白红作参考，最后怎样对齐？', 'How do we finish with red as the reference?'),
  intro: t('前三条棱的相对位置正确，最后一条就只剩一个位置。接着第一个例子看，四条棱都已放好，只差对齐中心。',
    'Once three edges are in order, only one slot remains for the fourth. In the first example, all four are in place. Only the final alignment remains.'),
  setup: "x2 y D'", focus: { centers: 'all', wings: ['w'] },
  phases: [{ moves: 'D', showAlg: true, title: t('一起对齐中心', 'Align all four edges'),
    note: t('转动底层，让红从左边回到前面。', 'Turn the bottom to bring red from the left to the front.'),
    beforeTurnCallouts: [observe(['R1', 'R4'], '红中心在前，底层往哪边转？', 'Red is in front. Which way should the bottom turn?')], openingCalloutMs: 3500 }],
}, { kind: 'animation', captionMode: 'steps', dialogParentId: 'reference-edges' });

export const threeReferences = sectionFromDemo('three-references', singlePhaseDemo({
  setup: "x2 y D' R' D' R D2 R'", focus: white,
}, {
  label: t('三条底面块，两两错位', 'Three bottom edges, no correct pair'),
  note: t('任选一条作参考。这里保留红，先用绿替换蓝，再用蓝替换橙。', 'Choose any one as a reference. Keep red, replace blue with green, then replace orange with blue.'),
  moves: "R D2 R' D R D",
  beforeTurnCallouts: [
    observe(['R1', 'L1'], '红和橙应该相对，现在却挨在一起', 'Red and orange should be opposite, but they are neighbors'),
    observe(['B1'], '蓝和橙不该相对，蓝也应该在红的左边', 'Blue belongs left of red, next to orange'),
    observe(['R1'], '选红作参考，它右边的位置应该留给绿', 'Use red as the reference. Green belongs on its right'),
  ],
  pauses: [
    cue(1, 'blue', '绿换出了蓝，把蓝该去的位置转到右边', 'Green frees blue. Bring the slot for blue to the right'),
    cue(2, 'orange', '橙占着蓝的位置，用蓝把橙换出来', 'Orange is in the way. Insert blue to free orange'),
    cue(3, 'orange', '三条棱顺序已对，把唯一的空位转到橙下方', 'Three edges are in order. Bring the only gap under orange'),
    cue(5, 'red', '四条白棱的顺序已经正确，最后让红回到前面', 'All four are in order. Bring red back to the front'),
  ],
}), { dialogParentId: 'replace' });

const startAtFront = observe([stickers.red], '从前下开始，只跟踪白红棱', 'Track just white–red, starting at the front bottom');
const firstTwo = [
  cue(3, 'red', '第一轮到了左前方，下一轮哪一步会带动它？', 'Front left after one round. Which turn will move it next?'),
  cue(6, 'red', '现在到了前上方，下一次 F 会把它带到右前方', 'Now at the top front. The next F takes it to the front right'),
];

// The front-right slot is visited during F. The final right turn moves the
// edge again, so distinguish that intermediate position from a round boundary.
export const traceEdge = stages('trace-edge', t('预判一条棱的去向', 'Predict where an edge goes'),
  t('把三步看成一组。每组开始前，先猜白红棱会停在哪里。只跟踪这一条棱，暂时不用还原十字。',
    'Treat three turns as one unit. Predict where white–red will stop after each repetition. Focus on tracking this edge, without solving the cross.'),
  { centers: ['w'], wings: ['wr'] }, [
    { label: t('最后转四分之一圈', 'Finish with a quarter turn'), setup: 'x2 y', moves: Array(3).fill("R' F R").join('\n'),
      note: t('前两轮都只有 F 带动它。第三轮，最后的 R 也会带动它。', 'Only F moves the edge in the first two rounds. In the third, the last R moves it too.'),
      beforeTurnCallouts: [startAtFront],
      pauses: [...firstTwo, cue(8, 'red', '它到了右前方，还要跟着 R 走到右上方', 'At the front right, it now follows R to the top right')] },
    { label: t('最后转半圈', 'Finish with a half turn'), setup: 'x2 y', moves: Array(5).fill("R' F R2").join('\n'),
      note: t('从第三轮开始，留意每一轮结束时白红棱在右面的哪个位置。', 'From the third round on, track where the edge ends up on the right face.'),
      beforeTurnCallouts: [startAtFront], pauses: [...firstTwo,
        cue(8, 'red', '同样到了右前方，换成 R2 会去哪里？', 'At the front right again. Where will R2 take it?'),
        cue(9, 'red', '这次到了右后方，下一轮会到右下方', 'This time it lands at the back right. Next stop, bottom right'),
        cue(12, 'red', '到了右下方，再做一组就回到右前方', 'At the bottom right. One more round takes it to the front right'),
      ] },
  ], 'hide');

export const migrationTurns = stages('migration-turns', t('转半圈和转四分之一圈', 'Half turns and quarter turns'),
  t('先看白格在哪一层，再看它转完以后朝哪里。', 'Check the layer of each white sticker, then watch which way it faces after the turn.'),
  { centers: ['w'], wings: ['wr', 'wg'] }, [
    { label: t('半圈换边', 'A half turn swaps sides'), setup: "x2 y F' R2", moves: 'R2',
      note: t('红从右后到右前，仍在中层。绿从顶面到底面。反过来再转半圈，绿就从底面回到顶面。', 'Red goes from back right to front right in the middle. Green goes from top to bottom. Another half turn would take it back up.'),
      beforeTurnCallouts: [observe([stickers.red], '红换了位置，白格还会留在中层吗？', 'Will the white sticker on red stay in the middle?')] },
    { label: t('四分之一圈换层', 'A quarter turn changes layers'), setup: "x2 y B R' D R' F' R'", moves: 'R',
      note: t('绿从中层到顶层，白格朝上，仍然是好块。红也从顶层到了中层。', 'Green moves up with white facing up, so it stays good. Red moves from the top into the middle.'),
      beforeTurnCallouts: [observe([stickers.green], '绿到了顶层，白格会朝上还是朝侧面？', 'When green reaches the top layer, will white face up or sideways?')] },
  ], 'relocate');

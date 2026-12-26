import { algOf, demonstrationEndingAt, flip, fullCubeFocus, reductionSideCenterTurns, walkthrough, type Demo, type Phase } from '../4x4-beginner/lesson-data';
import { bilingual as t } from '../components/course-template/studio/studio-model';

const firstEightTitle = t('前八棱', 'First eight edges');
const lastFourTitle = t('后四棱', 'Last four edges');
const firstEightIntro = t('在中间一圈合棱，把配好的棱放进顶层或底层。两层各存四条，存满后一次恢复侧中心。',
  'Pair wings in the middle ring and store each pair on the top or bottom. Fill all eight storage slots before restoring the side centers.');
const lastFourIntro = t('顶层和底层各有四条已配棱。处理剩下四条时，每轮都转回双层，让中心归位。',
  'The top and bottom each hold four paired edges. For the last four, turn the wide layer back after each exchange to restore the centers.');
const edgeFocus = { centers: 'all', wings: 'all' } satisfies Demo['focus'];

const rounds = [
  { label: t('白橙棱', 'White–orange'), turn: '2U2', store: "x2 R U R' x2", layer: 'bottom', slots: ['B4', 'R7'] },
  { label: t('白红棱', 'White–red'), turn: '2U', store: "y U' R U2 R' y'", layer: 'top', slots: ['B4', 'R7'] },
  { label: t('黄绿棱', 'Yellow–green'), turn: '2U2', store: "U' F' U' F", layer: 'top', slots: ['F7', 'R4'] },
  { label: t('黄蓝棱', 'Yellow–blue'), turn: '2U2', store: "x2 y' U F' U' F y x2", layer: 'bottom', slots: ['B7', 'L4'] },
  { label: t('白蓝棱', 'White–blue'), turn: '2U2', store: "x2 y' U R U R' y x2", layer: 'bottom', slots: ['B7', 'L4'] },
  { label: t('黄橙棱', 'Yellow–orange'), turn: '2U', store: "y U2 R U' R' y'", layer: 'top', slots: ['B4', 'R7'] },
  { label: t('白绿棱', 'White–green'), turn: '2U', store: "y2 U F' U' F y2", layer: 'top', slots: ['B7', 'L4'] },
  { label: t('黄红棱', 'Yellow–red'), turn: '2U2', store: "x2 U F' U' F x2", layer: 'bottom', slots: ['B4', 'R7'] },
] as const;

const firstEightPhases: Phase[] = rounds.flatMap(({ label, turn, store, layer, slots }, index) => {
  const count = index + 1;
  const storeNote = layer === 'top'
    ? t('把配好的棱放到顶层，换一条未配棱下来', 'Store the pair on top and bring an unpaired edge down')
    : t('把配好的棱放到底层，换一条未配棱上来', 'Store the pair on the bottom and bring an unpaired edge up');
  return [
    { title: label, moves: turn,
      ...(index === 0 || index === 4 ? { stageTitle: {
        label: index === 0 ? t('先存四条', 'Store four edges') : t('存满八条', 'Fill all eight slots'),
        summary: index === 0 ? t('上内层转动合棱，外层转动把配好的棱移走。',
          'Use the upper inner layer to pair the wings and outer turns to store the pair.')
          : t('继续用顶层和底层的空位存棱，等八个位置全部存满才恢复中心。',
            'Keep using the free top and bottom slots. Restore the centers once all eight slots are filled.'),
      } } : {}),
      note: t(`只转上内层，让${label.zh.slice(0, -1)}两翼合在一起`, `Turn only the upper inner layer to join the ${label.en.toLowerCase()} wings`),
      callout: { afterTurn: true, message: t(`${label.zh}配好了`, `${label.en} is paired`), targetStickers: slots } },
    { title: t(`存好第 ${count} 条`, `Store pair ${count}`), moves: store, note: storeNote,
      beforeTurnCallouts: index < 2 ? [{ message: storeNote, targetPieceSlots: slots }] : undefined },
  ];
});
firstEightPhases.push({
  title: t('恢复侧中心', 'Restore the side centers'), moves: "2U'",
  note: t('顶层和底层各存满四条。转回上内层，让侧中心归位。',
    'Each outer layer holds four pairs. Turn the upper inner layer back to restore the side centers.'),
  callout: { afterTurn: true, message: t('前八条已配好，后四条留在中间', 'Eight are paired, with four left in the middle'), targetStickers: [] },
});

const lastFourPhases: readonly Phase[] = [
  { title: t('摆好绿橙和红绿两对', 'Set up green–orange and red–green'), moves: "Uw'",
    stageTitle: { label: t('先合两条', 'Join two pairs'), summary: t('转双层、翻右前棱、再转回双层，让两对翼棱同时合上。',
      'Turn both top layers, flip the front-right edge, then turn both layers back to join two pairs.') },
    note: t('逆转上面两层，把需要交换的两颗翼棱带到右前',
      'Turn both top layers counterclockwise to bring the two wings to exchange to front right') },
  { title: t('翻右前棱', 'Flip the front-right edge'), moves: flip, showAlg: true,
    note: t('翻右前棱，让两颗翼棱交换上下位置', 'Flip the front-right edge to exchange the upper and lower wings') },
  { title: t('转回双层', 'Turn both layers back'), moves: 'Uw',
    note: t('绿橙和红绿同时合上，侧中心也回到原位', 'Green–orange and red–green pair up and the side centers return'),
    callout: { afterTurn: true, message: t('中间还剩两条未配棱', 'Two unpaired edges remain in the middle'), targetStickers: [] } },
  { title: t('把未配棱转到前面', 'Bring the unpaired edges to the front'), moves: 'y2',
    stageTitle: { label: t('合上最后两条', 'Join the final two'), summary: t('把剩下两条转到前面，用同样的翻棱手法合上蓝橙和红蓝。',
      'Bring the last two to the front and use the same flip to pair blue–orange and red–blue.') },
    note: t('水平转体半圈，让未配好的两条棱朝向自己', 'Rotate the cube halfway horizontally to face the last two unpaired edges') },
  { title: t('转双层并翻棱', 'Offset the layers and flip'), moves: ["Uw'", flip], showAlg: true,
    note: t('逆转上面两层，翻右前棱，把同色的两翼摆好', 'Turn both top layers counterclockwise and flip the front-right edge to line up the matches') },
  { title: t('恢复中心并转回原朝向', 'Restore the centers and original orientation'), moves: ['Uw', 'y2'],
    note: t('转回双层，合上最后两条。再转体半圈，回到原来的拿法。',
      'Turn both top layers back to pair the last two. Rotate the cube halfway to return to the original orientation.'),
    callout: { afterTurn: true, message: t('十二条棱都已配好', 'All twelve edges are paired'), targetStickers: [] } },
];

const whiteCross: Phase = {
  title: t('按三阶做白十字', 'Build the white cross as on a 3×3'),
  moves: "R2 U' F2",
  note: t('把每组中心和每对翼棱各看成一块。只用外层转动，配齐底面白十字。',
    'Treat each center and each wing pair as one piece. Use outer turns to finish the white cross on the bottom.'),
};

const finishPhases = [whiteCross, ...walkthrough.phases.slice(-2)];
export const reductionFinish = demonstrationEndingAt('', {
  title: t('按三阶复原', 'Finish as a 3×3'),
  intro: t('先做底十字，再复原前两层和顶层；看到四阶特殊情况时用对应公式。',
    'Build the bottom cross, then solve the first two layers and the last layer. Apply the matching parity algorithm if needed.'),
  focus: fullCubeFocus,
  phases: finishPhases,
});

export const lastFour = demonstrationEndingAt(reductionFinish.setup, {
  title: lastFourTitle, intro: lastFourIntro, focus: edgeFocus, phases: lastFourPhases,
});

export const firstEight = demonstrationEndingAt(lastFour.setup, {
  title: firstEightTitle, intro: firstEightIntro, focus: edgeFocus, phases: firstEightPhases,
});

const whiteOnLeft: Phase = {
  title: t('把白中心转到左边', 'Turn the white center to the left'),
  moves: 'z',
  note: t('把白、黄中心转到左右两面，留出顶面和前面拼侧中心',
    'Move white and yellow to the left and right to free the top and front for the side centers'),
};
const whiteDown: Phase = {
  title: t('白中心朝下准备配棱', 'Hold white down to start pairing'),
  moves: "x' z'",
  note: t('确认六个中心都已拼好，再把白转到底面，开始配棱',
    'Check that all six centers are solved, then turn white to the bottom and start pairing'),
};

const orange = t('拼橙色中心', 'Build the orange center');
const blue = t('拼蓝色中心', 'Build the blue center');
const redGreen = t('拼红、绿中心', 'Build the red and green centers');
const { orangeBars, joinOrange, moveSideCenter, firstBlueBar, joinBlue } = reductionSideCenterTurns;
const sideCenterPhases: readonly Phase[] = [
  { title: orange, moves: orangeBars,
    stageTitle: { label: orange, summary: t('先在顶面和前面各拼一条橙条，再把两条合上。',
      'Build one orange bar on the top and one on the front, then join them.') },
    note: t('用右双层把橙块送到前面，再转左内层和顶面，把两条橙条上下对齐。',
      'Use both right layers to bring the orange pieces forward. Turn the inner left slice and the top to line up the orange bars.') },
  { title: t('合上两条橙条', 'Join the orange bars'), moves: joinOrange,
    note: t('把前面的橙条送到顶面，转顶面半圈，再转回右双层合成橙中心。',
      'Lift the front orange bar to the top, turn the top halfway, then undo the wide turn to finish orange.') },
  { title: t('把橙中心移到背面', 'Move orange to the back'), moves: moveSideCenter,
    stageTitle: { label: blue, summary: t('把橙中心移到背面，再在顶面拼蓝色中心。',
      'Move orange to the back and build the blue center on top.') },
    note: t('转右边三层，把拼好的橙中心移到背面，腾出顶面和前面。',
      'Turn the three right layers to move orange to the back and free the top and front.') },
  { title: t('拼第一条蓝条', 'Build the first blue bar'), moves: firstBlueBar,
    note: t('用右双层和顶面调整，把两块蓝色中心组成一条',
      'Use both right layers and the top to join two blue center pieces into a bar') },
  { title: t('合成蓝中心', 'Complete the blue center'), moves: joinBlue,
    note: t('用左内层送入另一条蓝条，转顶面摆正，再转回左内层。',
      'Bring up the other blue bar with the inner left slice, align it on top, then restore the slice.') },
  { title: t('让红、绿中心相邻', 'Bring red and green together'), moves: moveSideCenter,
    stageTitle: { label: redGreen, summary: t('把剩下的两色摆到顶面和前面，合好红色时，绿色也一起归位。',
      'Put the last two colors on the top and front. Completing red also completes green.') },
    note: t('用右边三层换位，把剩下的两色放到顶面和前面',
      'Turn the three right layers to bring the remaining colors to the top and front') },
  { title: t('对齐红条并合上', 'Line up and join the red bars'), moves: joinOrange,
    note: t('把前面的红条送上去，调整顶面并转回双层。红、绿中心同时完成。',
      'Lift the front red bar, adjust the top, then undo the wide turn. Red and green finish together.') },
];

export const reductionSideCenters = demonstrationEndingAt(firstEight.setup, {
  title: t('拼四个侧中心', 'Build the four side centers'),
  intro: t('完成白黄中心后，依次拼橙、蓝和最后两个中心。',
    'With white and yellow complete, build orange, blue, and then the final two centers.'),
  focus: { centers: 'all' },
  phases: [whiteOnLeft, ...sideCenterPhases, whiteDown],
});

export const reductionWalkthrough = demonstrationEndingAt('', {
  title: t('八四法完整示范', 'Full 8–4 walkthrough'),
  intro: t('先拼完六个中心，再配前八棱和后四棱，最后按三阶方法复原。',
    'Solve all six centers, pair the first eight and last four edges, then finish as a 3×3.'),
  focus: fullCubeFocus,
  phases: [
    ...walkthrough.phases.slice(0, 2),
    { title: reductionSideCenters.title, note: reductionSideCenters.intro, moves: reductionSideCenters.phases.map(phase => algOf(phase.moves)) },
    { title: firstEightTitle, note: firstEightIntro, moves: firstEightPhases.map(phase => algOf(phase.moves)) },
    { title: lastFourTitle, note: lastFourIntro, moves: lastFourPhases.map(phase => algOf(phase.moves)) },
    ...finishPhases,
  ],
});

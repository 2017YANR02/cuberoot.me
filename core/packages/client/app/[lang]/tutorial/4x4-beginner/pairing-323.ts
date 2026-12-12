import { algOf, demonstrationEndingAt, flip, fullCubeFocus, walkthrough, type Demo, type Phase } from './lesson-data';
import { bilingual as t } from '../components/course-template/studio/studio-model';

const three = t('先配三条', 'Pair the first three');
const two = t('再配两条', 'Pair two more');
const last = t('最后三条', 'Pair the last three');
const open = t('错开上内层', 'Offset the upper inner layer');
const close = t('转回双层', 'Turn both layers back');
const restore = t('转回上面两层，恢复中心', 'Turn both top layers back to restore the centers');
const firstSummary = t('先错开上内层，把三对同色翼棱依次摆到转回时会相遇的位置，一次合上三条。',
  'Offset the upper inner layer. Set up three matching pairs so they all meet when you turn the slice back.');
const twoSummary = t('先腾出工作棱位。暂时错开中心，配好一条并送到顶层，再转回双层合上第二条。',
  'Clear the working slots. Offset the centers, store one pair on top, then turn the slice back to join the second pair.');
const lastSummary = t('先配好一条并移到顶层，再翻棱交换右前两翼。转回双层时，最后两条同时合上。',
  'Pair one edge and store it on top, then flip the front-right edge to exchange two wings. Turning back pairs the final two.');
const firstColors = ['by', 'bo', 'yo'];
const secondColors = ['gy', 'go'];
const lastColors = ['ry', 'rg', 'br'];
const focusFor = (...wings: string[]): Demo['focus'] => ({ centers: 'all', wings: ['w', ...wings] });

const phases: readonly Phase[] = [
  { title: open, moves: "Uw'", stageTitle: { label: three, summary: firstSummary },
    note: t('白十字朝下。先逆转上面两层，让同一条棱上的上下两个翼棱位错开。',
      'Hold the white cross on the bottom. Turn both top layers counterclockwise to offset the upper and lower wing slots.'),
    beforeTurnCallouts: [{ message: t('白十字留在底面', 'Keep the white cross on the bottom'), targetStickers: [] }] },
  { title: t('摆蓝黄两翼', 'Set up blue–yellow'), moves: "y U' F' U F y'", focus: focusFor('by'),
    note: t('先找两颗蓝黄翼棱。把其中一颗放入上内层，让它在双层转回时与另一颗相遇。',
      'Find both blue–yellow wings. Put one in the upper inner layer so it meets the other wing when the slice returns.'),
    beforeTurnCallouts: [{ message: t('先摆蓝黄两翼，双层留到最后再转回', 'Set up blue–yellow first and leave the wide layer offset'), targetStickers: [] }] },
  { title: t('摆蓝橙两翼', 'Set up blue–orange'), moves: "y' U2 F' U F y", focus: focusFor('by', 'bo'),
    note: t('保留蓝黄两翼的摆位，再用另一个棱位摆好蓝橙两翼',
      'Leave the blue–yellow setup in place and use another slot for blue–orange'),
    beforeTurnCallouts: [{ message: t('保留蓝黄的摆位，再摆蓝橙', 'Keep the blue–yellow setup and position blue–orange'), targetStickers: [] }] },
  { title: t('摆黄橙两翼', 'Set up yellow–orange'), moves: "U F' U F", focus: focusFor(...firstColors),
    note: t('同样摆好黄橙两翼。三对都摆好后，再转回双层。',
      'Set up yellow–orange in the same way. Wait until all three pairs are ready before turning back.'),
    beforeTurnCallouts: [{ message: t('摆好黄橙，就能一起合三条', 'Set up yellow–orange to finish all three together'), targetStickers: [] }] },
  { title: close, moves: 'Uw', note: t('上面两层顺转，蓝橙、蓝黄、黄橙三条棱同时配好',
    'Turn both top layers clockwise to pair blue–orange, blue–yellow, and yellow–orange at once'),
    callout: { afterTurn: true, message: t('第一组三条配好了', 'The first three are paired'), targetStickers: [] } },
  { title: t('腾出配棱位置', 'Clear the working slots'), moves: ["y R U2 R' y'", "R U R'"],
    stageTitle: { label: two, summary: twoSummary }, focus: focusFor(...firstColors, ...secondColors),
    note: t('把黄橙和蓝黄移到顶层，给接下来要配的翼棱留出位置',
      'Move yellow–orange and blue–yellow to the top to make room for the next wings') },
  { title: open, moves: "Uw'", note: t('转上面两层，把绿黄翼棱合到右后；绿橙两翼留待转回时合上',
    'Turn both top layers to pair green–yellow at back right. Green–orange will join on the return turn') },
  { title: t('移走刚配好的棱', 'Store the new pair'), moves: "y R U R' y'",
    note: t('把绿黄棱换到顶层，让另一条棱进入工作位',
      'Move the green–yellow pair to the top and bring another edge into the working slot'),
    beforeTurnCallouts: [{ message: t('先把绿黄棱送到顶层', 'Store the green–yellow pair on top first'), targetPieceSlots: ['B4', 'R7'] }] },
  { title: close, moves: 'Uw', note: t('转回上面两层，配好绿橙棱并恢复侧中心',
    'Turn both top layers back to pair green–orange and restore the side centers'),
    callout: { afterTurn: true, message: t('又配好了两条', 'Two more edges are paired'), targetStickers: [] } },
  { title: open, moves: "Uw'", stageTitle: { label: last, summary: lastSummary },
    focus: focusFor(...firstColors, ...secondColors, ...lastColors),
    note: t('左前和右前还有没配好的翼棱。转上面两层，先让红黄两翼合上。',
      'Unpaired wings remain at front left and right. Turn both top layers to pair red–yellow first.') },
  { title: t('把红黄棱送上去', 'Store red–yellow on top'), moves: "R U R'",
    note: t('把红黄棱送到顶层，换下还没配好的棱',
      'Lift red–yellow to the top and bring down an unpaired edge') },
  { title: t('翻右前棱', 'Flip the front-right edge'), moves: flip, showAlg: true,
    note: t('翻右前棱，把红绿、红蓝两翼摆到转回时能各自合上的位置',
      'Flip the front-right edge so red–green and red–blue will each match on the return turn'),
    beforeTurnCallouts: [{ message: t('翻右前棱，交换上下两翼', 'Flip front right to swap its two wings'), targetPieceSlots: ['F7', 'F11'] }] },
  { title: close, moves: 'Uw', note: restore,
    callout: { afterTurn: true, message: t('最后两条同时合上，底十字也在', 'The final two pairs join and the bottom cross stays solved'), targetStickers: [] } },
];

const threeByThree = walkthrough.phases.slice(-2);
const reducedForFinish = demonstrationEndingAt('', {
  title: threeByThree[0].title,
  intro: threeByThree[0].note,
  focus: fullCubeFocus,
  phases: threeByThree,
}).setup;

export const pairing323 = demonstrationEndingAt(reducedForFinish, {
  title: t('后八棱 3–2–3', '3–2–3 for the last eight edges'),
  intro: t('底十字已完成。剩下八条按三条、两条、三条配完。',
    'The bottom cross is solved. Pair the last eight edges in groups of three, two, and three.'),
  focus: focusFor(),
  phases,
});

export const yauWalkthrough = demonstrationEndingAt('', {
  ...walkthrough,
  title: t('Yau 完整示范', 'Full Yau walkthrough'),
  intro: t('从打乱到复原，底十字完成后用 3–2–3 配完剩下八条棱。',
    'Follow a full solve, using 3–2–3 for the eight edges left after the bottom cross.'),
  phases: [
    ...walkthrough.phases.slice(0, 5),
    { title: three, note: firstSummary, moves: phases.slice(0, 5).map(phase => algOf(phase.moves)) },
    { title: two, note: twoSummary, moves: phases.slice(5, 9).map(phase => algOf(phase.moves)) },
    { title: last, note: lastSummary, moves: phases.slice(9).map(phase => algOf(phase.moves)) },
    ...threeByThree,
  ],
});

export const after323 = reducedForFinish;

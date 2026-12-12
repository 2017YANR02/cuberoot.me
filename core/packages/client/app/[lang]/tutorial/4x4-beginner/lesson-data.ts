import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { HOME_SCENE_ROT } from '@cuberoot/puzzle-render-core/engine/viewControls';
import { algOf, type Demo, type Phase, type PieceFocus, type Text } from '../components/course-template/lesson';

export { algOf, type Demo, type Phase, type PieceFocus, type Text } from '../components/course-template/lesson';

export const ORIENTATION = "z2 y'";
export const SCHEME = 'ygrwbo';

const inverse = (alg: string) => invertMoveString(alg).replaceAll("2'", '2');

export function demonstrationEndingAt(endSetup: string, demo: Omit<Demo, 'setup'>): Demo {
  const turns = demo.phases.map(phase => algOf(phase.moves)).join(' ');
  return { ...demo, setup: [endSetup, inverse(turns)].filter(Boolean).join(' ') };
}

type Lesson = Phase & { id: string; intro: Text; focus: PieceFocus };

function sequence(endSetup: string, lessons: readonly Lesson[], keepPairedWings?: 'sequence' | 'lesson') {
  const setupAt = (index: number) => [endSetup, inverse(lessons.slice(index).map(({ moves }) => algOf(moves)).join(' '))]
    .filter(Boolean).join(' ');
  const firstSetup = keepPairedWings === 'sequence' ? setupAt(0) : undefined;
  return lessons.map(({ id, intro, focus, ...phase }, index) => {
    const setup = setupAt(index);
    const pairedWingsFrom = keepPairedWings === 'lesson' ? setup : firstSetup;
    return {
      id,
      demo: {
        title: phase.title,
        intro,
        focus: pairedWingsFrom === undefined ? focus : { ...focus, pairedWingsFrom },
        setup,
        phases: [phase],
      } satisfies Demo,
    };
  });
}

export const white = sequence('x2', [
  { id: 'white-bar', title: { zh: '拼第一条白条', en: 'Make the first white bar' },
    focus: { at: ['F5', 'U6'] },
    intro: { zh: '找顶面和前面的白色中心块。', en: 'Find the white center pieces on the top and front.' },
    moves: "Lw'",
    note: { zh: '把左边两层一起转，让两块白色在顶面并排。', en: 'Turn both left layers to bring the two white pieces together on top.' } },
  { id: 'white-bar-two', title: { zh: '拼第二条白条', en: 'Make the second white bar' },
    stageTitle: { label: { zh: '拼第二条', en: 'Make the second bar' },
      summary: { zh: '转上面两层，把右面的白块送到前面拼成第二条。', en: 'Turn both top layers to bring the right white piece to the front and make the second bar.' } },
    focus: { centers: ['w'] },
    intro: { zh: '看前面中心的右下格和右面中心的右上格，这两块都是白色。', en: 'Look for the white center pieces at lower right on the front and upper right on the right face.' },
    moves: 'Uw',
    note: { zh: '把上面两层一起转，让右面的白块来到前面，和原来的白块拼成一条。', en: 'Turn both top layers to bring the right piece to the front, directly above the other one.' } },
  { id: 'first', title: { zh: '拼白色中心', en: 'Build the white center' },
    stageTitle: { label: { zh: '合并两条白条', en: 'Join the two white bars' },
      summary: { zh: '两条中心可以很直观地合在一起', en: 'It’s easy to see how the two center bars fit together.' } },
    focus: { centers: ['w'] },
    intro: { zh: '顶面和前面的白条都在各自的右列。', en: 'Each white bar is in the right column of its face.' },
    moves: 'U2 Rw',
    note: { zh: '先把顶面的白条转到左列，再转右边两层，让前面的白条到顶面右列。', en: 'Move the top white bar to the left column, then turn both right layers to bring the front bar into the top right column.' } },
]);

const whiteBarEnd = white[1].demo.setup;
const wideTurnExample = {
  title: { zh: '示例1', en: 'Example 1' },
  note: { zh: '利用双层转动组好第一条中心', en: 'Use a wide turn to make the first center bar.' },
};
const adjustThenTurnExample = {
  title: { zh: '示例2', en: 'Example 2' },
  note: { zh: '有时需要先调整位置，再进行双层转动', en: 'Sometimes you need to adjust the pieces before making the wide turn.' },
};
const separateCentersExample = {
  title: { zh: '示例3', en: 'Example 3' },
  note: { zh: '把两块中心先分开，调整位置，再复原', en: 'Separate the two center pieces, adjust their positions, then bring them back together.' },
};

export const firstWhiteBar: Demo = {
  title: white[0].demo.title,
  intro: { zh: '先看两块白块在哪，再想转过去会落在哪一格。', en: 'Find both white pieces and predict where the moving piece will land.' },
  setup: white[0].demo.setup,
  focus: white[0].demo.focus,
  phases: [
    {
      moves: "Lw'",
      ...wideTurnExample,
      stageTitle: { label: wideTurnExample.title, summary: wideTurnExample.note },
      callout: { message: { zh: '双层转动把两块中心组合在一起', en: 'Use a wide turn to join the two center pieces' }, targetStickers: ['D9'] },
    },
    {
      setup: whiteBarEnd + ' ' + inverse("F Lw'"),
      focus: { at: ['F9', 'U6'] },
      moves: "Lw'",
      ...adjustThenTurnExample,
      stageTitle: { label: adjustThenTurnExample.title, summary: adjustThenTurnExample.note },
      callout: { message: { zh: '同样做双层转动', en: 'Try the same wide turn' }, targetStickers: ['D9'] },
    },
    {
      moves: 'Lw',
      ...adjustThenTurnExample,
      callout: { message: { zh: '这次组合在了斜对角', en: 'This time, the two pieces end up diagonally opposite each other' }, targetStickers: ['D9'] },
    },
    {
      moves: 'F',
      ...adjustThenTurnExample,
      callout: { message: { zh: '需要先调整块的位置', en: 'Adjust the position of this piece first' }, targetStickers: ['D9'] },
    },
    {
      moves: "Lw'",
      ...adjustThenTurnExample,
      callout: { message: { zh: '调整后就可以转双层组合了', en: 'Now use a wide turn to join the two pieces' }, targetStickers: ['D9'] },
    },
    {
      setup: whiteBarEnd + ' ' + inverse("Rw' U Rw"),
      focus: { at: ['U6', 'U9'] },
      moves: "Rw'",
      ...separateCentersExample,
      stageTitle: { label: separateCentersExample.title, summary: separateCentersExample.note },
      callout: { message: { zh: '先把这块移到前面', en: 'Move this piece to the front face first' }, targetStickers: ['D5'] },
    },
    {
      moves: 'U',
      ...separateCentersExample,
      callout: { message: { zh: '把这块摆到左上格', en: 'Move this to the upper-left slot' }, targetStickers: ['D9'] },
    },
    {
      moves: 'Rw',
      ...separateCentersExample,
      callout: { message: { zh: '把前面的白块转回顶面，拼成一条', en: 'Bring the front white piece back to the top to form a bar' }, targetStickers: ['D5'] },
    },
  ],
};

const secondWhiteBarSide = {
  title: wideTurnExample.title,
  note: { zh: '可以选择在第一条白条之外的其他面拼第二条白条。', en: 'You can build the second white bar on a different face from the first.' },
};
const secondWhiteBarFromBottom = {
  title: adjustThenTurnExample.title,
  note: { zh: '注意保护之前已经拼好的部分，不要破坏。', en: 'Keep the pieces you’ve already put together intact.' },
};
export const secondWhiteBar: Demo = {
  ...white[1].demo,
  intro: { zh: '拼第二条白条时，保持顶面第一条完整。', en: 'Keep the first bar together on top while making the second bar.' },
  setup: white[1].demo.setup + ' U2 R2',
  sceneRot: HOME_SCENE_ROT,
  phases: [
    { ...secondWhiteBarSide, moves: 'R2',
      stageTitle: { label: secondWhiteBarSide.title, summary: secondWhiteBarSide.note },
      callout: { message: { zh: '先调整白块的位置', en: 'Adjust the white piece first' }, targetStickers: ['D6'] } },
    { ...secondWhiteBarSide, moves: 'Uw',
      callout: { message: { zh: '再转双层，让两块对齐', en: 'Then use a wide turn to line up the two pieces' }, targetStickers: ['D6', 'D10'] } },
    { ...secondWhiteBarFromBottom, moves: "Lw'",
      setup: white[2].demo.setup + " F Lw U'",
      stageTitle: { label: secondWhiteBarFromBottom.title, summary: secondWhiteBarFromBottom.note },
      inspection: {
        from: { ...HOME_SCENE_ROT, x: -Math.PI / 5 },
        note: { zh: '先看底面的白块。', en: 'First look at the white piece underneath.' },
      },
      beforeTurnCallouts: [
        { message: { zh: '另一块白色在底面', en: 'The other white piece is on the bottom face' }, targetPieceSlots: ['D9'] },
        { message: { zh: '试试直接用双层把它带上来', en: 'Try bringing it up with a wide turn' }, targetPieceSlots: ['F10'] },
      ] },
    { ...secondWhiteBarFromBottom, moves: 'Lw',
      callout: { message: { zh: '顶面的白条被拆开了，先撤回这一步', en: 'The top bar broke apart. Undo that turn' }, targetStickers: ['D5'] } },
    { ...secondWhiteBarFromBottom, moves: 'U',
      callout: { message: { zh: '先转顶面，把第一条白条移到右列', en: 'Turn the top first to park the first bar in the right column' }, targetStickers: ['D9', 'D5'] } },
    { ...secondWhiteBarFromBottom, moves: "Lw'",
      callout: { message: { zh: '转左边两层合条，右边的白条留在原位', en: 'Turn both left layers to join the pieces. The bar on the right stays put' }, targetStickers: ['D9', 'D5'] } },
  ],
};

export const yellow = sequence('', [
  { id: 'yellow-bar-two', title: { zh: '拼第二条黄条', en: 'Make the second yellow bar' },
    stageTitle: { label: { zh: '拼第二条', en: 'Make the second bar' },
      summary: { zh: '第一条留在顶面，转上面两层，在前面拼出第二条。', en: 'Keep the first bar on top and turn both top layers to make the second bar on the front.' } },
    focus: { centers: ['w', 'y'] },
    intro: { zh: '第一条在顶面。找前面和右面的两块黄块。', en: 'The first bar is on top. Find the other yellow pieces on the front and right.' },
    moves: 'Uw',
    note: { zh: '第一条在顶面。转上面两层，把右面的黄块送到前面，拼出第二条。', en: 'With the first bar on top, turn both top layers to bring the right yellow piece to the front and make the second bar.' } },
  { id: 'opposite', title: { zh: '拼黄色中心', en: 'Build the yellow center' },
    stageTitle: { label: { zh: '合并两条黄条', en: 'Join the two yellow bars' },
      summary: { zh: '在顶面合成黄色中心，同时恢复白底。', en: 'Join the bars on top to complete the yellow center while restoring the white center underneath.' } },
    focus: { centers: ['w', 'y'] },
    intro: { zh: '把白色中心放在底面，在它的对面拼黄色。', en: 'Hold the finished white center down and build yellow opposite it.' },
    moves: ['Rw U2', "Rw'"],
    note: { zh: '把黄条移到顶面，再回切，把白底恢复成同色。', en: 'Move the yellow bar onto the top, then restore the white center by undoing the slice.' } },
]);

const yellowBarEnd = yellow[0].demo.setup;
const sideYellowExample = {
  title: { zh: '示例1', en: 'Example 1' },
  note: { zh: '先把白中心放到底面，再找两块黄中心拼成一条，把拼好的黄条放到顶面。', en: 'Put the white center on the bottom. Find two yellow center pieces, join them into a bar, and bring the bar to the top.' },
};
const diagonalYellowExample = {
  title: { zh: '示例2', en: 'Example 2' },
  note: { zh: '顶面两块黄中心在斜对角。先分开，调整位置，再合成一条。', en: 'The two yellow pieces are diagonal on top. Separate them, adjust, then bring them together.' },
};
const splitYellowExample = {
  title: { zh: '示例3', en: 'Example 3' },
  note: { zh: '一块在顶面，一块在侧面。把侧面的黄块送到顶面拼成一条，再恢复白底。', en: 'One yellow piece is on top and one is on the side. Lift the side piece to make a bar, then restore white.' },
};
const moveYellowBarAside = {
  message: { zh: '把黄条转开，给白块留出回去的位置', en: 'Move the yellow bar aside so the white pieces can return' },
  targetStickers: ['U6', 'U10'],
};

export const firstYellowBar: Demo = {
  title: { zh: '拼第一条黄条', en: 'Make the first yellow bar' },
  intro: { zh: '先把拼好的白中心放到底面。', en: 'Start by putting the finished white center on the bottom.' },
  setup: yellowBarEnd + ' ' + inverse("Uw Rw U2 Rw' U") + ' x',
  focus: { centers: ['w'] },
  sceneRot: { ...HOME_SCENE_ROT, x: Math.PI / 18 },
  phases: [
    { ...sideYellowExample, moves: "x'", stageTitle: { label: sideYellowExample.title, summary: sideYellowExample.note },
      sceneRotAfterTurn: HOME_SCENE_ROT,
      beforeTurnCallouts: [
        { message: { zh: '先把白中心翻到底面', en: 'First, rotate the white center to the bottom' },
          targetStickers: ['D5', 'D6', 'D9', 'D10'] },
      ] },
    { ...sideYellowExample, moves: 'Uw', focus: { centers: ['w'], at: ['F10', 'R6'] }, revealFocus: true,
      callout: { message: { zh: '把两块黄中心在前面拼成一条', en: 'Join the two yellow center pieces into a bar on the front' }, targetStickers: ['U6', 'U10'] } },
    { ...sideYellowExample, moves: 'Rw',
      callout: { message: { zh: '把侧面的黄条送到顶面', en: 'Lift the side bar to the top' }, targetStickers: ['U6', 'U10'] } },
    { ...sideYellowExample, moves: 'U2', callout: moveYellowBarAside },
    { ...sideYellowExample, moves: "Rw'" },
    { ...diagonalYellowExample, setup: yellowBarEnd + ' ' + inverse("Rw U Rw'"),
      stageTitle: { label: diagonalYellowExample.title, summary: diagonalYellowExample.note },
      focus: { centers: ['w'], at: ['U6', 'U9'] }, moves: 'Rw',
      callout: { message: { zh: '先移开其中一块', en: 'Move one piece aside first' }, targetStickers: ['U10'] } },
    { ...diagonalYellowExample, moves: 'U',
      callout: { message: { zh: '把留下的这块转到左上格', en: 'Turn the remaining piece to the upper-left slot' }, targetStickers: ['U6'] } },
    { ...diagonalYellowExample, moves: "Rw'" },
    { ...splitYellowExample, setup: yellowBarEnd + ' ' + inverse("Rw U Rw' U"),
      stageTitle: { label: splitYellowExample.title, summary: splitYellowExample.note },
      focus: { centers: ['w'], at: ['U9', 'F10'] }, moves: 'Rw',
      callout: { message: { zh: '这块送上去后，会正好并排', en: 'This piece will line up once it moves to the top' }, targetStickers: ['U6'] } },
    { ...splitYellowExample, moves: 'U', callout: moveYellowBarAside },
    { ...splitYellowExample, moves: "Rw' U" },
  ],
};

const directSecondYellowBar = {
  title: sideYellowExample.title,
  note: { zh: '先调整右面的黄块，再转上面两层，在前面合条。', en: 'Adjust the yellow piece on the right, then turn both top layers to join the pieces on the front.' },
};
const fillSecondYellowBar = {
  title: diagonalYellowExample.title,
  note: { zh: '顶面有三块黄中心。先摆好侧面的黄块，再把它和顶面落单的一块拼成条。', en: 'Three yellow pieces are on top. Position the side piece, then pair it with the lone piece on top.' },
};
const oppositeSecondYellowBar = {
  title: splitYellowExample.title,
  note: { zh: '两块黄中心分在相对的侧面。转上面两层半圈，把它们带到同一面。', en: 'The yellow pieces are on opposite side faces. Turn both top layers halfway to bring them onto the same face.' },
};
const fillSecondYellowBarTurns = ['Rw', "U'", "Rw'"] as const;
export const secondYellowBar: Demo = {
  ...yellow[0].demo,
  setup: yellow[0].demo.setup + ' R',
  sceneRot: HOME_SCENE_ROT,
  phases: [
    { ...directSecondYellowBar, moves: "R'",
      stageTitle: { label: directSecondYellowBar.title,
        summary: { zh: '前面学过的拼条方法可以继续使用。', en: 'Use the same bar-building method you learned earlier.' } },
      callout: { message: { zh: '转右面调整黄块位置', en: 'Turn the right face to reposition the yellow piece' }, targetStickers: ['U9'] } },
    { ...directSecondYellowBar, moves: yellow[0].demo.phases[0].moves,
      callout: { message: { zh: '转上面两层合条', en: 'Turn both top layers to complete the bar' }, targetStickers: ['U9', 'U5'] } },
    { ...fillSecondYellowBar, moves: 'F',
      setup: inverse(algOf(fillSecondYellowBarTurns)) + " F'",
      stageTitle: { label: fillSecondYellowBar.title, summary: {
        zh: '顶面有三块黄中心。把顶面的一颗中心块与侧面中心块组合，拼成两条或直接拼好黄中心。',
        en: 'Three yellow center pieces are on top. Pair one of them with the side piece to make two bars or complete the yellow center directly.',
      } },
      callout: { message: { zh: '先转前面，把黄块摆到右列', en: 'Turn the front face to move the yellow piece to the right column' }, targetStickers: ['U5'] } },
    { ...fillSecondYellowBar, moves: fillSecondYellowBarTurns[0],
      callout: { message: { zh: '把前面的黄块送上去，和落单的黄块合条', en: 'Lift the front piece to join the lone yellow piece on top' }, targetStickers: ['U5', 'U9'] } },
    { ...fillSecondYellowBar, moves: fillSecondYellowBarTurns[1],
      callout: { message: { zh: '把新黄条转到左列，腾出右列', en: 'Move the new bar to the left column to clear the right column' }, targetStickers: ['U5', 'U9'] } },
    { ...fillSecondYellowBar, moves: fillSecondYellowBarTurns[2],
      callout: { message: { zh: '转回双层，合成黄中心并恢复白底', en: 'Undo the wide turn to complete yellow and restore white' }, targetStickers: ['U5', 'U9'] } },
    { ...oppositeSecondYellowBar, moves: 'Uw2',
      setup: yellow[1].demo.setup + ' Uw2',
      stageTitle: { label: oppositeSecondYellowBar.title, summary: {
        zh: '两块黄中心分在相对的侧面，组合方法类似，只是观察难度有所增加。',
        en: 'The two yellow center pieces are on opposite side faces. Pair them the same way. The two pieces are harder to see at once.',
      } },
      inspection: {
        from: { ...HOME_SCENE_ROT, y: -3 * Math.PI / 4 },
        note: { zh: '先转体观察背面的黄中心块。', en: 'Rotate the cube to spot the yellow piece at the back.' },
      },
      beforeTurnCallouts: [
        { message: { zh: '另一块黄中心在背面', en: 'The other yellow piece is on the back' }, targetPieceSlots: ['B6'] },
        { message: { zh: '转上面两层半圈，就能在前面合条', en: 'Turn both top layers halfway to join the pieces at the front' }, targetPieceSlots: ['F10'] },
      ] },
  ],
};

const partialCrossFocus = { centers: ['w', 'y'], wings: ['wb', 'wr', 'wg'] } satisfies PieceFocus;
export const sideFocus = { centers: 'all', wings: partialCrossFocus.wings } satisfies PieceFocus;
const sideCentersEnd = 'B z x2 x';
const joinTopCenter = ['Rw', 'U2', "Rw'"] as const;
const cycleSideCenters = '3Rw';
const liftSecondSideBar = "2L'";
const redSideBarTurns = ['Rw2', liftSecondSideBar, "U'"] as const;
const greenSideBarTurns = ["Rw U' Rw'", liftSecondSideBar, "U'", '2L'] as const;
const lastSideTurns = [cycleSideCenters, ...joinTopCenter];
const lastSideSetup = sideCentersEnd + ' ' + inverse(algOf(lastSideTurns));
const sideCenterTurns = [
  [...redSideBarTurns, ...joinTopCenter],
  [cycleSideCenters, ...greenSideBarTurns],
  lastSideTurns,
].flat();
export const reductionSideCenterTurns = {
  orangeBars: redSideBarTurns,
  joinOrange: joinTopCenter,
  moveSideCenter: cycleSideCenters,
  firstBlueBar: greenSideBarTurns[0],
  joinBlue: greenSideBarTurns.slice(1),
};

const fillSideTitle = { zh: '已有三块同色中心时', en: 'When three center pieces already match' };
const fillSideCenter = demonstrationEndingAt(sideCentersEnd, {
  title: fillSideTitle,
  intro: { zh: '白中心朝左，缺口朝上。顶面的橙色中心只差一格。', en: 'Hold white left with the gap on top. The orange center on top is one piece short.' },
  focus: sideFocus,
  phases: [
    { title: fillSideTitle, moves: 'U',
      note: { zh: '缺口朝上。顶面已有三块橙色，转顶面把竖条摆到右列，另一块留在左上。', en: 'With the gap up, turn the three orange pieces so the bar is on the right and the third piece is at upper left.' } },
    { title: fillSideTitle, moves: 'Rw',
      note: { zh: '同转右边两层，从前面送一块橙色上去，和左上那块并排。', en: 'Turn both right layers to lift the front orange piece beside the one at upper left.' } },
    { title: fillSideTitle, moves: "U' Rw'",
      note: { zh: '把新橙条转到左列，再转回右双层，让原来的竖条归位。', en: 'Turn the new bar to the left column, then reverse the wide turn to restore the original bar.' } },
  ],
});

const thirdCenterSetup = sideCentersEnd + ' ' + inverse(algOf(sideCenterTurns));
const turnGapUp = 'x2';
export const crossCheckpoint = thirdCenterSetup + ' ' + turnGapUp;
const frontGapSlots = ['F4', 'F8'] as const;
const crossRounds = [
  { color: { zh: '白蓝棱', en: 'white–blue edge' }, preparation: [
    { title: { zh: '观察白蓝翼棱', en: 'Look at the white–blue wings' }, moves: "U'",
      stageTitle: { label: { zh: '第一条棱', en: 'First edge' }, colors: ['U', 'B'],
        summary: { zh: '学会把白黄中心旁边的棱移开', en: 'Learn to move wings away from the white and yellow centers' } },
      beforeTurnCallouts: [
        { message: { zh: '这颗翼棱在白中心所在的面', en: 'This wing is on the same face as the white center' },
          targetStickers: ['L14', 'D4'], position: { x: 0.3518809819213045, y: 0.1688524858442706 } },
        { message: { zh: '这颗翼棱不在白、黄中心所在的面', en: 'This wing is on neither the white nor the yellow center face' }, targetStickers: ['L13', 'D8'] },
        { message: { zh: '把这颗翼棱转离白、黄中心面', en: 'Move this wing clear of the white and yellow faces' }, targetStickers: ['L14', 'D4'] },
      ],
      note: { zh: '先看两颗白蓝翼棱分别在哪个面。', en: 'First, check which face each white–blue wing is on.' } },
  ] },
  { color: { zh: '白红棱', en: 'white–red edge' }, preparation: [
    { title: { zh: '找两颗白红翼棱', en: 'Find the white–red wings' }, moves: 'U2',
      stageTitle: { label: { zh: '第二条棱', en: 'Second edge' }, colors: ['U', 'R'],
        summary: { zh: '学会错开同一层的棱', en: 'Learn to move wings in the same inner layer apart' } },
      beforeTurnCallouts: [
        { message: { zh: '两颗棱块在同一层，需要先错开', en: 'Both wings are in the same inner layer. Move them into different layers first' },
          targetStickers: ['D1', 'D2', 'F13', 'F14'] },
      ],
      note: { zh: '蓝色和红色相邻，接着配白红棱。顶面转半圈，把顶后的翼棱带到顶前左内层。', en: 'Red is next to blue, so pair white–red next. Turn the top halfway to bring the back wing to the front in the left inner slice.' } },
  ], completion: [
    { title: { zh: '合拢白红棱', en: 'Pair the white–red edge' }, moves: 'Rw',
      callout: { message: { zh: '两棱块错开了，可以用双层转动对齐', en: 'The wings are now in different layers. A wide turn will line them up' },
        targetStickers: ['D1', 'D2', 'F13', 'F14'], afterTurn: true },
      note: { zh: '两颗翼棱分在左右内层。转右边两层，在顶前合棱。', en: 'The wings are in different inner slices. Turn both right layers to pair them at top front.' } },
    { title: { zh: '摆对两条白棱的位置', en: 'Line up the two white edges' }, moves: "L2'",
      beforeTurnCallouts: [
        { message: { zh: '尽量在此时就拼对两组棱的相对位置', en: 'Try to get these two edge pairs in the right relative positions now' },
          targetStickers: ['D1', 'D2', 'F13', 'F14', 'L13', 'L14', 'D8', 'D4'] },
      ],
      note: { zh: '左面转半圈，把白蓝棱挪到左后，空出左上。', en: 'Turn the left face halfway to move white–blue to back left and free the top-left slot.' } },
    { title: { zh: '归位白红棱', en: 'Insert the white–red edge' }, moves: 'U',
      note: { zh: '转顶面，把白红棱直接放到左上，挨着白蓝棱。', en: 'Turn the top to insert white–red at top left next to white–blue.' } },
  ] },
  { color: { zh: '白绿棱', en: 'white–green edge' }, preparation: [
    { title: { zh: '先保护左上的白红棱', en: 'Protect the top-left white–red edge' }, moves: "L'",
      stageTitle: { label: { zh: '第三条棱', en: 'Third edge' }, colors: ['U', 'F'],
        summary: { zh: '学会保护已经拼好的棱', en: 'Learn to protect edges you have already paired' } },
      beforeTurnCallouts: [
        { message: { zh: '两颗白绿翼棱在同一个内层', en: 'Both white–green wings are in the same inner slice' },
          targetStickers: ['R14', 'D11', 'R13', 'D7'] },
        { message: { zh: '直接转顶面会带走这条白红棱', en: 'Turning the top now would move this white–red edge' },
          targetStickers: ['F13', 'F14', 'D1', 'D2'] },
      ],
      note: { zh: '先转左外层，把白红棱暂时挪到左后，避开顶层。', en: 'Turn the left face to park the white–red pair at back left, clear of the top layer.' } },
    { title: { zh: '错开同层的白绿翼棱', en: 'Separate the white–green wings' }, moves: 'U2',
      callout: { message: { zh: '白红棱让开了，可以自由转动顶层', en: 'The white–red edge is out of the way. You can turn the top layer freely now' },
        targetStickers: ['F13', 'F14', 'D1', 'D2'], afterTurn: true },
      note: { zh: '顶面转半圈，把顶后的白绿翼棱移到顶前左内层。', en: 'Turn the top halfway to bring the back white–green wing to the front in the left inner slice.' } },
  ], completion: [
    { title: { zh: '合拢白绿棱', en: 'Pair the white–green edge' }, moves: 'Rw',
      callout: { message: { zh: '双层转动对齐白绿棱', en: 'Use a wide turn to line up the white–green wings' },
        targetStickers: ['R14', 'D11', 'R13', 'D7'], afterTurn: true },
      note: { zh: '白绿两翼已经错开。转右边两层，在顶前合棱。', en: 'The white–green wings are in different layers. Turn both right layers to pair them at top front.' } },
    { title: { zh: '调整三条白棱的相对位置', en: 'Line up the three white edges' }, moves: "L F'",
      callout: { message: { zh: '白绿棱配好了，现在调整三条白棱的相对位置', en: 'White–green is paired. Now put the three white edges in the right order' },
        targetStickers: ['R14', 'D11', 'R13', 'D7'], afterTurn: true },
      note: { zh: '转回左面，让白蓝和白红棱归位。再转前面，把白绿棱放到左前。', en: 'Turn the left face back to restore white–blue and white–red, then turn the front to insert white–green at front left.' } },
  ] },
] satisfies readonly { color: Text; preparation: readonly Phase[]; completion?: readonly Phase[] }[];
const crossPhases = crossRounds.flatMap(({ color, preparation, completion }, index): Phase[] => {
  const wings = partialCrossFocus.wings.slice(0, index + 1);
  const focus = { ...partialCrossFocus, wings };
  const pairAndInsert = completion ?? [
    { title: { zh: `合拢${color.zh}`, en: `Pair the ${color.en}` },
      moves: 'Rw',
      callout: index === 0 ? {
        message: { zh: '双层转动对齐白蓝棱', en: 'Use a wide turn to line up the white–blue wings' },
        targetStickers: ['L14', 'D4', 'L13', 'D8'], afterTurn: true,
      } : undefined,
      note: index === 0
        ? { zh: '两翼都离开白、黄中心所在的面了。一起转右边两层，在顶前合棱。', en: 'Both wings are off the white and yellow center faces. Turn both right layers to pair them at top front.' }
        : { zh: '一起转右边两层，在顶前合棱。', en: 'Turn both right layers together to pair the edge at top front.' } },
    { title: { zh: `归位${color.zh}`, en: `Insert the ${color.en}` },
      moves: "F'",
      note: { zh: '转前面，把配好的白棱放到白中心旁的左前棱位。', en: 'Turn the front to insert the paired white edge at front left beside the white center.' } },
  ];
  return [...preparation, ...pairAndInsert].map(phase => ({ ...phase, focus }));
});

export const partialCross: Demo = {
  title: { zh: '前三条白棱', en: 'First three white edges' },
  intro: { zh: '依次拼好白蓝、白红、白绿棱。', en: 'Solve the white–blue, white–red, and white–green edges.' },
  setup: crossCheckpoint + ' ' + inverse(crossPhases.map(({ moves }) => algOf(moves)).join(' ')),
  focus: crossPhases[0].focus ?? partialCrossFocus,
  phases: crossPhases,
  sceneRot: { x: Math.PI / 6, y: Math.PI / 9, z: 0 },
};

export const flip = "R U R' F R' F' R";
const flippedPair = ["Uw'", flip, 'Uw'] as const;
const pairTurns = ["Uw'", "R U R'", 'Uw'] as const;
const lastTwoSetup = inverse(flippedPair.join(' '));
const edgeRounds = [
  { before: "y'", after: 'y' },
  { before: 'y2 U', after: 'y2' },
  { before: 'y', after: "y'" },
  { before: 'y', after: "y'" },
  { before: "y'", after: 'y' },
  { before: 'U', after: '' },
];
const edgeSetupAt = (round: number) => lastTwoSetup + ' ' + inverse(edgeRounds.slice(round)
  .map(({ before, after }) => [before, ...pairTurns, after].filter(Boolean).join(' ')).join(' '));
const pairingSetup = edgeSetupAt(0);
export const pairEdgesSectionId = 'pair-edges';

const lastWhiteEdgeTitle = { zh: '最后一条白棱', en: 'Last white edge' };
const lastWhiteEdge = demonstrationEndingAt(pairingSetup + ' ' + inverse(pairTurns[1]), {
  title: lastWhiteEdgeTitle,
  intro: { zh: '白十字朝下，缺口朝前。', en: 'Hold the white cross down with its gap at the front.' },
  focus: { centers: 'all', wings: ['w'] },
  phases: [
    { title: lastWhiteEdgeTitle, moves: 'F',
      stageTitle: { label: { zh: '补完白十字', en: 'Finish the white cross' },
        summary: { zh: '配好最后一条白棱，恢复侧中心后，把白棱放进底面缺口。', en: 'Pair the last white edge, restore the side centers, and insert the edge into the bottom gap.' } },
      note: { zh: '白十字朝下、缺口朝前。转前面，把底前的白色翼棱带出来。', en: 'Hold the cross down with its gap forward. Turn the front to lift the white wing out of the bottom layer.' } },
    { title: lastWhiteEdgeTitle, moves: pairTurns[0],
      note: { zh: '白色两翼一上一下。转上面两层，让它们在右前合在一起。', en: 'The white wings are in different layers. Turn both top layers to join them at front right.' } },
    { title: lastWhiteEdgeTitle, moves: pairTurns[1],
      note: { zh: '把配好的白棱送到顶层，换一条还没配好的棱下来。', en: 'Lift the completed white pair to the top and bring an unpaired edge down in its place.' } },
    { title: lastWhiteEdgeTitle, moves: pairTurns[2],
      note: { zh: '转回上面两层，恢复侧中心。刚配好的白棱留在顶层。', en: 'Turn both top layers back to restore the side centers. The white pair stays on top.' } },
    { title: lastWhiteEdgeTitle, moves: "U' F2",
      note: { zh: '把白棱对准顶前，再转前面半圈，放进底面的缺口。', en: 'Line up the white pair at top front, then turn the front halfway to fill the gap.' } },
  ],
});

const lastCentersTitle = { zh: '最后两个中心', en: 'Last two centers' };
const topCenterView = { x: Math.PI / 4, y: Math.PI / 4, z: 0 };
const sideCenterView = { x: Math.PI / 6, y: Math.PI / 6, z: 0 };
const [fillSideStart, ...fillSideRest] = fillSideCenter.phases;
const finalCenterBars = { zh: '示例1', en: 'Example 1' };
const finalCenterThreePlusOne = { zh: '示例2', en: 'Example 2' };
const finalCenterDiagonals = { zh: '示例3', en: 'Example 3' };
const finalCenterMoveSummary = {
  zh: "拼中心的动作可以拆解为：顶面调整（如果需要的话）+Rw+顶面调整+Rw'",
  en: "Break the center moves into these steps: adjust the top if needed + Rw + adjust the top + Rw'.",
};
const makeDiagonalBars = "Rw U' Rw'";
const alignDiagonalBars = ["3Rw U 3Rw'", "U'"] as const;
const finalCenterDiagonalTurns = [makeDiagonalBars, ...alignDiagonalBars, ...joinTopCenter];
const firstSideBarTitle = { zh: '拼第一条', en: 'Make the first bar' };
const secondSideBarTitle = { zh: '拼第二条', en: 'Make the second bar' };
const alignSideBarsTitle = { zh: '对齐两条', en: 'Line up the two bars' };
const joinSideBarsTitle = { zh: '合成中心', en: 'Join the bars' };
const buildSecondSideBar: Phase = { title: secondSideBarTitle, moves: liftSecondSideBar,
  note: { zh: '只转从左数第二层。把前面左下的中心块送到顶面，与顶面那块拼成第二条。', en: 'Turn only the second layer from the left. Lift the lower-left center piece from the front to join the piece on top.' } };
const buildRedSideBars: readonly Phase[] = [
  { title: firstSideBarTitle, moves: redSideBarTurns[0],
    note: { zh: '右边两层转半圈，在前面右列拼出第一条红条。', en: 'Turn the two right layers halfway to make the first red bar in the front right column.' } },
  buildSecondSideBar,
  { title: alignSideBarsTitle, moves: redSideBarTurns[2],
    note: { zh: '转顶面，把横着的红条摆到右列。前面的红条已经在右列。', en: 'Turn the top to line up the horizontal red bar in the right column. The front bar is already in the right column.' } },
];
const buildGreenSideBars: readonly Phase[] = [
  { title: firstSideBarTitle, moves: greenSideBarTurns[0],
    note: { zh: '先用右双层把绿块送上去。顶面逆时针转四分之一圈，再转回右双层，绿条就留在顶面。', en: 'Lift the green piece with a right wide turn. Turn the top a quarter turn counterclockwise, then undo the wide turn to leave a green bar on top.' } },
  { title: secondSideBarTitle, moves: greenSideBarTurns[1],
    note: { zh: '转左内层，把前面的绿块送到顶面，和留在右边的绿块拼成一条。', en: 'Turn the inner left layer to bring the front green piece up beside the green piece on the right.' } },
  { title: alignSideBarsTitle, moves: greenSideBarTurns[2],
    note: { zh: '顶面逆时针转四分之一圈，把绿条移到右列，给另外两块腾出左列。', en: 'Turn the top a quarter turn counterclockwise to park the green bar in the right column and free the left column.' } },
  { title: joinSideBarsTitle, moves: greenSideBarTurns[3],
    note: { zh: '转回左内层，另外两块绿中心回到顶面，背面的红中心也恢复了。', en: 'Undo the inner left turn to bring the other two green pieces back to the top and restore the red center at the back.' } },
];
const joinSideBars: readonly Phase[] = [
  { title: joinSideBarsTitle, moves: joinTopCenter[0],
    note: { zh: '两条都拼好了。转右边两层，把前面那条送到顶面。', en: 'Both bars are ready. Turn both right layers to lift the front bar to the top.' } },
  { title: joinSideBarsTitle, moves: joinTopCenter[1],
    note: { zh: '顶面转半圈，把刚送上去的那条摆到左列。', en: 'Turn the top halfway to park the bar you just lifted in the left column.' } },
  { title: joinSideBarsTitle, moves: joinTopCenter[2],
    note: { zh: '转回右边两层，另一条就会回到右列，两条合成一面中心。', en: 'Reverse the wide turn. The other bar returns in the right column to complete the center.' } },
];

export const firstThreeWhiteEdges: Demo = {
  ...partialCross,
  phases: [...partialCross.phases, {
    title: { zh: '检查前三条白棱', en: 'Check the three white edges' },
    moves: 'x',
    sceneRotAfterTurn: topCenterView,
    focus: partialCrossFocus,
    note: { zh: '核对白蓝、白红、白绿三条棱，再沿白黄中心轴转体，让空着的棱位朝前。', en: 'Check the white–blue, white–red, and white–green edges, then rotate around the white and yellow centers to bring the open slot to the front.' },
  }],
};

export const crossSections = [
  { id: 'first-three', demo: firstThreeWhiteEdges },
  { id: 'red-center', demo: {
    title: { zh: '第三中心', en: 'Third center' },
    intro: { zh: '强烈建议第三、第四中心选相邻色，这里先拼红色，再拼绿色。', en: 'We strongly recommend choosing adjacent colors for the third and fourth centers. Here, we do red, then green.' },
    setup: thirdCenterSetup + " x'",
    focus: { ...sideFocus, centers: ['w', 'y'] },
    sceneRot: sideCenterView,
    phases: [
      { title: { zh: '找到白棱缺口', en: 'Find the gap in the white cross' }, moves: "L'",
        stageTitle: { label: { zh: '朝向调整', en: 'Position the gap' },
          summary: { zh: '只转左面，把缺口移到左上，顶面就可以自由转动。', en: 'Turn only the left face to move the gap to the top left so the top can turn freely.' } },
        beforeTurnCallouts: [
          { message: { zh: '缺口是还没配好白棱的棱位', en: 'The gap is the slot still missing its white edge' }, targetPieceSlots: frontGapSlots },
          { message: { zh: '把缺口移到上方', en: 'Move the gap to the top' }, targetPieceSlots: frontGapSlots },
        ],
        note: { zh: '白中心朝左，先看左前圈出的棱位。', en: 'Hold white on the left and look at the outlined front-left slot.' } },
      { title: { zh: '摆好红色中心块', en: 'Position the red center pieces' }, moves: cycleSideCenters,
        stageTitle: { label: { zh: '拼第三中心', en: 'Build the third center' }, revealCenters: ['r'],
          summary: { zh: '拼好两条红条，再在顶面合成红色中心。', en: 'Build two red bars and join them on top to complete the red center.' } },
        focus: { ...sideFocus, centers: ['w', 'y', 'r'] },
        note: { zh: '缺口朝上，转顶面也不会带走三条白棱。转右边三层，摆好红色中心块。', en: 'With the gap up, you can turn the top without moving the three paired white edges. Turn the three right layers to position the red center pieces.' } },
      ...buildRedSideBars,
      ...joinSideBars,
    ],
  } },
  { id: 'green-center', demo: demonstrationEndingAt(lastSideSetup, {
    title: { zh: '第四中心', en: 'Fourth center' },
    intro: { zh: '白中心朝左，缺口继续朝上。', en: 'Keep white on the left and the gap at the top.' },
    focus: { ...sideFocus, centers: ['w', 'y', 'r', 'o', 'g'] },
    sceneRot: sideCenterView,
    phases: [
      { title: { zh: '比较中心颜色', en: 'Compare center colors' }, moves: '',
        stageTitle: { label: { zh: '选中心策略', en: 'Choose the center color' },
          summary: { zh: '优先选红色的邻色，再把红中心移到背面，方便观察顶面和前面。', en: 'Choose a color next to red, then move the red center to the back for a clear view of the top and front.' } },
        centerPreview: { from: 'o', to: 'g',
          result: { message: { zh: '绿色是红色的邻色，可以继续', en: 'Green is next to red. You can continue' }, targetStickers: ['R10', 'R5'] } },
        beforeTurnCallouts: [
          { message: { zh: '橙色和红色是对色', en: 'Orange and red are opposite colors' }, targetStickers: ['B5'] },
          { message: { zh: '优先选红色的邻色', en: 'Choose a color next to red' }, targetStickers: ['B5'] },
        ],
        note: { zh: '选好相邻色，再把已拼好的中心放到背面，留出最开阔的观察视野。', en: 'Choose an adjacent color, then move the finished center to the back for the clearest view.' } },
      { title: { zh: '给绿色中心留出顶面', en: 'Make room for the green center' }, moves: cycleSideCenters,
        focus: { ...sideFocus, centers: ['w', 'y', 'r', 'g'] },
        beforeTurnCallouts: [
          { message: { zh: '把拼好的红中心移到背面', en: 'Move the finished red center to the back' }, targetStickers: ['F9', 'F5', 'F10', 'F6'] },
          { message: { zh: '这样顶面和前面都看得清', en: 'This gives you a clear view of the top and front' }, targetStickers: ['F9', 'F5', 'F10', 'F6'] },
        ],
        note: { zh: '右边三层一起转，把红中心移到背面。这样顶面和前面都看得清，便于观察绿色中心块。', en: 'Turn the three right layers together to move red to the back. This keeps the top and front clear so you can see the green center pieces.' } },
      { ...buildGreenSideBars[0], stageTitle: { label: { zh: '拼第四中心', en: 'Build the fourth center' },
        summary: { zh: '在顶面拼好两条绿条，再合成绿色中心。', en: 'Build two green bars on top and join them to complete the green center.' } } },
      ...buildGreenSideBars.slice(1),
    ],
  }) },
  { id: 'last-side-centers', demo: {
    setup: lastSideSetup + ' ' + cycleSideCenters + " U'",
    focus: sideFocus,
    setupCutFadeFocus: { centers: ['o', 'b'] },
    intro: { zh: '观察顶面和前面的同色中心块怎么排列。', en: 'Look at how the matching center pieces are arranged on the top and front faces.' },
    title: lastCentersTitle,
    sceneRot: sideCenterView,
    phases: [
      { title: alignSideBarsTitle, stageTitle: { label: finalCenterBars, summary: finalCenterMoveSummary }, moves: 'U',
        note: { zh: '顶面的橙条是横的，前面的橙条是竖的。转顶面，把横条摆到右列。', en: 'The orange bar on top is horizontal and the one in front is vertical. Turn the top to put its bar in the right column.' } },
      ...joinSideBars,
      { ...fillSideStart, stageTitle: { label: finalCenterThreePlusOne, summary: finalCenterMoveSummary }, setup: fillSideCenter.setup, focus: fillSideCenter.focus },
      ...fillSideRest,
      { title: { zh: '把斜对角的块拼成条', en: 'Build bars from the diagonal pieces' },
        stageTitle: { label: finalCenterDiagonals,
          summary: { zh: '更复杂的情况可以考虑先转化成较简单的情况', en: 'For a more complex case, try turning it into a simpler one first.' } },
        setup: sideCentersEnd + ' ' + inverse(algOf(finalCenterDiagonalTurns)),
        moves: makeDiagonalBars,
        note: { zh: '顶面和前面的橙块都在斜对角。转右双层，顶面逆时针转四分之一圈，再转回双层，两面各拼出一条横条。', en: 'The orange pieces are diagonal on both faces. Turn both right layers, turn the top a quarter turn counterclockwise, then reverse the wide turn to make one horizontal bar on each face.' } },
      { title: alignSideBarsTitle, moves: alignDiagonalBars[0],
        note: { zh: '用右边三层把前面的横条送到顶面，转顶面把它摆成竖条，再转回右边三层。', en: 'Lift the front bar with the three right layers, turn the top to make the bar vertical, then reverse the three-layer turn.' } },
      { title: alignSideBarsTitle, moves: alignDiagonalBars[1],
        note: { zh: '转顶面，把顶面的横条也摆到右列。现在两条都对齐了。', en: 'Turn the top to put its horizontal bar in the right column too. Both bars are lined up now.' } },
      ...joinSideBars,
    ],
  } },
  { id: 'last-cross', demo: lastWhiteEdge },
] satisfies readonly { id: string; demo: Demo }[];

const pairEdgesTitle = { zh: '配棱-异层', en: 'Edge pairing: different layers' };
const pairingRightView = { x: Math.PI / 12, y: -Math.PI / 5, z: 0 };
const pairingFrontLeftView = { x: Math.PI / 12, y: Math.PI / 5, z: 0 };
const blueYellowPlacement = ["F'", 'U', 'F'] as const;
// At the comparison checkpoint, the paired red–yellow edge is at top front
// and an unpaired edge is at top back.
const edgeReplacementCheckpoint = edgeSetupAt(1) + " y' " + inverse(algOf(pairTurns.slice(1))) + " L U' L'";
const pairEdgesSetup = edgeReplacementCheckpoint + ' ' + inverse(algOf([...blueYellowPlacement, pairTurns[0]]));
const pairEdgesWingSlots = ['R2', 'L7'];
const pairEdgesFocus: Demo['focus'] = { centers: 'all', wings: ['w'], at: pairEdgesWingSlots };
const replacementFocus: Demo['focus'] = { centers: 'all', wings: ['w', 'by'], at: ['F1', 'F2', 'B1', 'B2'] };
const pairedBlueYellowNote = { zh: '新配好的蓝黄棱留在顶层', en: 'The newly paired blue–yellow edge stays on top' };
export const pairRemainingEdges: Demo = {
  title: pairEdgesTitle,
  intro: { zh: '白十字朝下，看到哪对同色翼棱，就先配哪对。', en: 'Hold the white cross down and pair whichever two matching wings you spot first.' },
  setup: pairEdgesSetup,
  focus: pairEdgesFocus,
  // The two top replacement edges occupy these additional slots in the opening setup.
  setupCutFadeFocus: { at: [...pairEdgesWingSlots, 'F7', 'F11', 'B1', 'B2'] },
  sceneRot: pairingRightView,
  phases: [
    { title: pairEdgesTitle, moves: blueYellowPlacement[0],
      stageTitle: {
        label: { zh: '同色棱摆放到不同层', en: 'Position and pair the wings' },
        summary: {
          zh: '把同色翼棱错开摆到左右，一上一下，转双层就能组合到一起。',
          en: 'Position the matching wings at front left and front right. Here they are in different inner layers, so turning both top layers pairs them.',
        },
      },
      beforeTurnCallouts: [
        { message: { zh: '这两颗翼棱都是蓝黄', en: 'Both wings are blue–yellow' },
          targetPieceSlots: pairEdgesWingSlots, position: { tail: 'left', x: 0.7250430161943319, y: 0.2719888245033113 } },
      ],
      note: { zh: '看到哪对同色翼棱，就先配哪对。以蓝黄为例，一块在顶层，先把要放它的位置抬上来。', en: 'Pair whichever matching wings you spot first. Here, one blue–yellow wing is on top. Raise its destination.' } },
    { title: pairEdgesTitle, moves: blueYellowPlacement[1],
      beforeTurnCallouts: [
        { message: { zh: '转顶面，把翼棱送进抬起来的空位', en: 'Turn the top to move the wing into the raised slot' }, targetStickers: [] },
      ],
      note: { zh: '转顶面，把顶层的翼棱送进去。', en: 'Turn the top to move the wing into the raised slot.' } },
    { title: pairEdgesTitle, moves: blueYellowPlacement[2],
      beforeTurnCallouts: [
        { message: { zh: '转回前面，让翼棱进入中层', en: 'Turn the front face back to put the wing in the middle layer' }, targetStickers: [],
          position: { tail: 'left', x: 0.6181604251012145, y: 0.522075055187638 } },
      ],
      note: { zh: '转回左面，把翼棱送入中层，恢复白十字。', en: 'Turn the left face back to put the wing in the middle and restore the white cross.' } },
    { title: pairEdgesTitle, moves: '',
      beforeTurnCallouts: [
        { message: { zh: '此时两棱处于左前和右前，上下错开', en: 'The wings are now at front left and front right, one in each inner layer' }, targetStickers: [],
          position: { tail: 'bottom', x: 0.24736842105263157, y: 0.35933360927152314 } },
      ],
      note: { zh: '两翼已经摆在左前和右前，一上一下', en: 'The wings are at front left and front right, one in each inner layer' } },
    { title: pairEdgesTitle, moves: pairTurns[0],
      beforeTurnCallouts: [
        { message: { zh: '转上面两层合棱', en: 'Turn both top layers to pair the edge' }, targetStickers: [],
          position: { tail: 'left', x: 0.616540991902834, y: 0.5375275938189845 } },
      ],
      note: { zh: '这对一上一下。转上面两层，让两翼合成一条棱。', en: 'These wings are in different layers. Turn both top layers to pair them.' } },
    { title: pairEdgesTitle, moves: '',
      callout: { message: { zh: '蓝黄棱组合好了', en: 'The blue–yellow edge is paired' }, targetStickers: ['L1', 'L2', 'U4', 'U8'], afterTurn: true,
        position: { tail: 'left', x: 0.616540991902834, y: 0.563207091611479 } },
      note: { zh: '蓝黄棱组合好了。', en: 'The blue–yellow edge is paired.' } },
    { title: pairEdgesTitle, moves: 'R',
      stageTitle: {
        label: { zh: '错误示范', en: 'Wrong choice' },
        summary: { zh: '换下已配好的棱，转回双层时会把它拆开。', en: 'Bringing down a paired edge splits it apart when you undo the wide turn.' },
      },
      focus: replacementFocus, revealFocus: true,
      beforeTurnCallouts: [
        { message: { zh: '现在需要移走这组棱，再复原中心', en: 'Move this paired edge out of the way, then restore the centers' }, targetStickers: [],
          position: { tail: 'left', x: 0.6278770242914978, y: 0.5772626931567328 } },
      ],
      note: { zh: '顶前的红黄棱已配好，顶后那条还没配好。先把蓝黄棱送上去。', en: 'The red–yellow edge at top front is paired. The edge at top back is unpaired. Lift blue–yellow to the top.' } },
    { title: pairEdgesTitle, moves: "U' R'",
      beforeTurnCallouts: [
        { message: { zh: '先试着随意换一组棱', en: 'First, try swapping in any edge' }, targetStickers: [],
          position: { tail: 'left', x: 0.726826923076923, y: 0.3101545253863135 } },
      ],
      observationPauses: [{ beforeMove: 2, durationMs: 2000 }],
      teachingCues: [
        { id: 'b702aee3-85c0-4059-a010-a3b4c34bdd31', kind: 'callout', start: 2, end: 3, targetStickers: [],
          message: { zh: '现在尝试转双层恢复中心', en: 'Now try undoing the wide turn to restore the centers' },
          position: { tail: 'left', x: 0.616540991902834, y: 0.5684326710816777 } },
      ],
      note: { zh: '错误示范：把已配好的红黄棱换下来。', en: 'Wrong choice: bring the paired red–yellow edge down.' } },
    { title: pairEdgesTitle, moves: pairTurns[2],
      note: { zh: '转回双层，看看红黄两翼会怎样。', en: 'Turn the wide layer back and watch the red–yellow wings.' } },
    { title: pairEdgesTitle, moves: '',
      callout: { message: { zh: '红黄棱被拆开了', en: 'Red–yellow split apart' }, targetStickers: ['U13', 'F1', 'F2', 'U14'], afterTurn: true },
      note: { zh: '红黄棱被拆开了', en: 'The red–yellow edge split apart' } },
    { title: pairEdgesTitle, moves: algOf(blueYellowPlacement),
      setup: pairEdgesSetup, focus: pairEdgesFocus,
      stageTitle: {
        label: { zh: '换下未配棱', en: 'Bring down an unpaired edge' },
        summary: { zh: '用未配棱换走刚合好的棱，再转回双层恢复中心。', en: 'Swap in an unpaired edge to move the new pair out of the way, then undo the wide turn to restore the centers.' },
      },
      note: { zh: '', en: '' } },
    { title: pairEdgesTitle, moves: pairTurns[0], note: { zh: '', en: '' } },
    { title: pairEdgesTitle, moves: 'R', focus: replacementFocus, revealFocus: true, note: { zh: '', en: '' } },
    { title: pairEdgesTitle, moves: "U R'",
      beforeTurnCallouts: [
        { message: { zh: '这次换下顶后的未配棱，红黄棱留在顶层', en: 'Bring down the unpaired edge at top back. Leave red–yellow on top' }, targetStickers: [] },
      ],
      note: { zh: '这次换下还没配好的那条，把红黄棱留在顶层。', en: 'This time, bring the unpaired edge down and keep red–yellow on top.' } },
    { title: pairEdgesTitle, moves: pairTurns[2],
      beforeTurnCallouts: [
        { message: { zh: '转回双层恢复中心，看看两组配好的棱', en: 'Undo the wide turn to restore the centers and check both pairs' }, targetStickers: [] },
      ],
      note: { zh: '转回双层恢复中心。红黄棱和蓝黄棱都保持成对。', en: 'Turn the wide layer back to restore the centers. Red–yellow and blue–yellow both stay paired.' } },
    { title: pairEdgesTitle, moves: '',
      sceneRotBeforeTurn: pairingFrontLeftView,
      callout: { message: pairedBlueYellowNote, targetStickers: ['L1', 'L2', 'U4', 'U8'], afterTurn: true },
      note: pairedBlueYellowNote },
  ],
};

const sameSliceTitle = { zh: '配棱-同层', en: 'Edge pairing: same layer' };
const lastTwoTitle = { zh: '最后两条未配棱', en: 'The last two unpaired edges' };
const sameSliceSetup = edgeSetupAt(4) + ' y ' + inverse(algOf(flippedPair));
export const pairSameSlice: Demo = {
  title: sameSliceTitle,
  intro: { zh: '两翼在同一内层时，用翻棱公式换位。', en: 'Use the edge flip when the two wings are in the same inner layer.' },
  setup: sameSliceSetup,
  focus: { centers: 'all', wings: ['w', 'go'], pairedWingsFrom: sameSliceSetup },
  sceneRot: pairingRightView,
  phases: [
    { title: { zh: '两翼在同一内层', en: 'Wings in the same layer' }, moves: flippedPair[0],
      stageTitle: {
        label: { zh: '同层配棱', en: 'Pair wings in the same layer' },
        summary: {
          zh: '同色两翼在同一内层时，先用双层转动摆位，再翻右前棱把两翼错开。转回双层就能合棱。',
          en: 'When matching wings are in the same inner layer, set up with a wide turn, then flip the front-right edge to separate the wings into different layers. Undo the wide turn to pair them.',
        },
      },
      beforeTurnCallouts: [
        { message: { zh: '绿橙两翼都在上内层。转上面两层，准备翻右前棱', en: 'Both green–orange wings are in the upper inner layer. Turn both top layers to set up the flip' }, targetStickers: [] },
      ],
      inspection: {
        from: pairingFrontLeftView,
        note: { zh: '先看左前和右前的两颗绿橙翼棱。两颗都在上内层。', en: 'Look at both green–orange wings, at front left and front right. Both are in the upper inner layer.' },
      },
      note: { zh: '绿橙两翼都在上内层。转上面两层，准备翻右前棱。', en: 'Both green–orange wings are in the upper inner layer. Turn both top layers to set up the flip.' } },
    { title: { zh: '翻右前棱', en: 'Flip the front-right edge' }, moves: ["R U R'", "F R' F' R"], showAlg: true,
      beforeTurnCallouts: [
        { message: { zh: '翻右前棱，把绿橙翼棱翻到下内层', en: 'Flip the front-right edge to move the green–orange wing into the lower inner layer' }, targetStickers: [] },
      ],
      note: { zh: '翻右前棱，把绿橙翼棱翻到下内层。', en: 'Move the green–orange wing down.' } },
    { title: { zh: '转回双层合棱', en: 'Turn back to pair the edge' }, moves: flippedPair[2],
      beforeTurnCallouts: [
        { message: { zh: '转回双层，合上绿橙两翼并恢复中心', en: 'Undo the wide turn to pair green–orange and restore the centers' }, targetStickers: [] },
      ],
      note: { zh: '转回双层，两块绿橙翼棱合上，中心也恢复了。', en: 'Undo the wide turn to join the green–orange wings and restore the centers.' } },
    { title: { zh: '顶层没有未配棱可换', en: 'No unpaired edge on top' },
      setup: lastTwoSetup + ' ' + inverse(flip), focus: { centers: 'all', wings: 'all' }, moves: flip,
      stageTitle: {
        label: lastTwoTitle,
        summary: {
          zh: '把两对同色翼棱分别摆在上、下内层。用翻棱公式交换右前两块，再转回双层，两条棱就能一起合上。',
          en: 'Set up one matching pair in the upper inner layer and the other in the lower one. Use the edge flip to swap the front-right wings, then undo the wide turn to join both pairs.',
        },
      },
      beforeTurnCallouts: [
        { message: { zh: '剩下红绿和红蓝两对。先翻右前，让同色两翼回到同一内层', en: 'Red–green and red–blue are left. Flip front right to bring matching wings into the same inner layer' }, targetStickers: [] },
      ],
      inspection: {
        from: pairingFrontLeftView,
        note: { zh: '看左前和右前。还没配好的两对分别是红绿和红蓝。', en: 'Look at front left and front right. The unpaired wings belong to the red–green and red–blue edges.' },
      },
      note: { zh: '两翼在不同层，但顶层没有未配棱可换。先翻右前，把同色两翼调到同一内层。', en: 'If no unpaired edge can come down, flip front right to move the matching wings into the same inner layer.' } },
    { title: lastTwoTitle, moves: flippedPair[0],
      beforeTurnCallouts: [
        { message: { zh: '转上面两层，让右前各有一颗红绿和红蓝翼棱', en: 'Turn both top layers to bring one red–green wing and one red–blue wing to front right' }, targetStickers: [] },
      ],
      note: { zh: '只剩两条时，一对摆在上内层，另一对摆在下内层。转上面两层，让右前各有一块。', en: 'For the last two edges, place one pair in each inner layer. Turn both top layers to bring one of each to front right.' } },
    { title: lastTwoTitle, moves: flip,
      beforeTurnCallouts: [
        { message: { zh: '再翻右前棱，交换这两颗翼棱', en: 'Flip the front-right edge again to swap these two wings' }, targetStickers: [] },
      ],
      note: { zh: '再用刚学过的翻棱公式，交换右前这两块。', en: 'Use the same edge flip to swap the two front-right wings.' } },
    { title: lastTwoTitle, moves: flippedPair[2],
      beforeTurnCallouts: [
        { message: { zh: '转回双层，同时合上最后两条棱', en: 'Undo the wide turn to join the last two pairs together' }, targetStickers: [] },
      ],
      note: { zh: '转回双层，两对翼棱一起合上。检查十二条棱是否都已配好。', en: 'Undo the wide turn to join both pairs. Check that all twelve edges are paired.' } },
  ],
};

const reducedCubeFocus = { centers: 'all', wings: 'all' } satisfies PieceFocus;
const ollFocus = { ...reducedCubeFocus, corners: ['w'] } satisfies PieceFocus;
export const fullCubeFocus = { ...reducedCubeFocus, corners: 'all' } satisfies PieceFocus;

// Center swaps from J Perm's 4×4 tutorial, under Step 6.
const swapAdjacentCenters = "Rw' F2 Rw2 U2 Rw'";
const swapOppositeCenters = 'Rw2 U2 D2 Rw2';
const checkCenterOrderTitle = { zh: '判断中心位置', en: 'Check center positions' };
const swapAdjacentCentersTitle = { zh: '交换相邻中心', en: 'Swap adjacent centers' };
const swapOppositeCentersTitle = { zh: '交换相对中心', en: 'Swap opposite centers' };
const centerSwapFocus = { centers: 'all' } satisfies PieceFocus;
const centerOrderObservation = {
  title: checkCenterOrderTitle,
  moves: '',
  focus: { ...centerSwapFocus, at: ['U15'] },
  note: {
    zh: '先检查每对对色中心是否位于相对的两面，再找一颗与相邻三个中心同色的角块，核对三种颜色的排列顺序。',
    en: 'First check that each pair of opposite colors is on opposite faces. Then find a corner with the same three colors as three adjacent centers and compare their color order.',
  },
} satisfies Phase;
export const fixCenterOrder: Demo = {
  title: { zh: '中心位置交换', en: 'Swap center positions' },
  intro: { zh: '用角块核对三个中心的颜色顺序。', en: 'Use a corner to check the order of the three center colors.' },
  setup: '',
  focus: centerSwapFocus,
  sceneRot: { x: Math.PI / 6, y: -Math.PI / 5, z: 0 },
  phases: [
    { ...centerOrderObservation,
      stageTitle: { label: checkCenterOrderTitle },
      beforeTurnCallouts: [
        { message: { zh: '正确：黄、红、绿都对上了', en: 'Correct: yellow, red, and green match' }, targetStickers: ['U15', 'F3', 'R0'],
          position: { tail: 'left', x: 0.6314836763279817, y: 0.41951093380614657 } },
      ] },
    { ...centerOrderObservation,
      setup: inverse(swapAdjacentCenters),
      beforeTurnCallouts: [
        { message: { zh: '错误：黄、红中心对调了', en: 'Incorrect: yellow and red centers are swapped' }, targetStickers: ['U15', 'F3'],
          position: { tail: 'left', x: 0.5797651115181554, y: 0.33440455082742315 } },
      ] },
    { title: swapAdjacentCentersTitle,
      stageTitle: { label: swapAdjacentCentersTitle },
      focus: centerSwapFocus,
      moves: swapAdjacentCenters, showAlg: true,
      note: {
        zh: '本例的黄色应在顶面，红色应在前面。把要交换的相邻中心放在顶面和前面。',
        en: 'In this example, yellow belongs on top and red in front. Put the two centers you want to swap on the top and front.',
      } },
    { title: swapOppositeCentersTitle,
      stageTitle: { label: swapOppositeCentersTitle },
      setup: inverse(swapOppositeCenters), moves: swapOppositeCenters, showAlg: true,
      note: {
        zh: '要交换的中心也可能正对。做完后，已配好的棱仍然成对。',
        en: 'The centers you need to swap may also be on opposite faces. Any edges already paired stay paired after the swap.',
      } },
  ],
};

export const oll = sequence('', [
  { id: 'oll', title: { zh: '翻棱特殊情况', en: 'OLL parity' },
    focus: ollFocus,
    intro: { zh: '顶色朝上的顶棱有奇数条时，把要翻的棱放在顶前。', en: 'If an odd number of top edges show the top color, put a flipped edge at top front.' },
    moves: "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'",
    note: { zh: '注意公式中有 x 转体整颗魔方。', en: 'The algorithm includes an x rotation of the whole cube.' } },
]);

export const pll = sequence('U2', [
  { id: 'pll', title: { zh: '换棱特殊情况', en: 'PLL parity' },
    focus: fullCubeFocus,
    intro: { zh: '顶色已翻好，只剩两棱或两角互换。', en: 'Only two edges or two corners are swapped.' },
    moves: '2R2 U2 2R2 Uw2 2R2 Uw2', showAlg: false,
    note: { zh: '注意 2R2 只转右内层半圈。', en: 'Note that 2R2 turns only the inner right slice by half a turn.' } },
]);

const chapterMoves = (lessons: readonly { demo: Demo }[]) =>
  lessons.flatMap(({ demo }) => demo.phases.map(phase => algOf(phase.moves)));

export const walkthrough = demonstrationEndingAt('', {
  title: { zh: '完整示范', en: 'Full walkthrough' },
  intro: { zh: '从打乱到复原，完整走一遍 Yau Method。', en: 'Follow the Yau method from a scramble to a solved cube.' },
  focus: fullCubeFocus,
  phases: [
    { title: { zh: '拼白色中心', en: 'Build the white center' },
      moves: chapterMoves(white),
      note: { zh: '从打乱状态开始。先拼两条白条，再合成白色中心。', en: 'Start from the scramble. Build two white bars and join them.' } },
    { title: { zh: '拼黄色中心', en: 'Build the yellow center' },
      moves: ["x2 Rw U Rw'", ...chapterMoves(yellow)],
      note: { zh: '白中心朝下，在对面拼两条黄条，再合成黄色中心。', en: 'Hold white down. Build and join two yellow bars on the opposite face.' } },
    { title: partialCross.title,
      moves: ['z', ...partialCross.phases.map(phase => algOf(phase.moves))],
      note: { zh: '把白中心转到左面。每配好一条白棱，就放到白中心旁，留出第四个位置。', en: 'Turn the white center to the left. Insert each white pair beside it and leave the fourth slot open.' } },
    { title: { zh: '拼四个侧中心', en: 'Build the four side centers' },
      moves: [turnGapUp, ...sideCenterTurns],
      note: { zh: '白中心朝左、缺口朝上。用右边两层和顶层在顶面合条，需要换位置时就一起转右边三层。', en: 'Hold white left with the gap up. Join bars on top using the top and both right layers, and turn all three right layers together to move the centers into position.' } },
    { title: lastWhiteEdgeTitle,
      moves: ["x' z'", ...lastWhiteEdge.phases.map(phase => algOf(phase.moves))],
      note: { zh: '把白中心转到底面、缺口朝前。配好最后一条白棱，补完十字。', en: 'Turn white down with the gap in front. Pair and insert the last white edge.' } },
    { title: { zh: '配其余棱', en: 'Pair the remaining edges' },
      moves: [pairTurns[1], ...edgeRounds.map(({ before, after }) => [before, ...pairTurns, after].filter(Boolean).join(' '))],
      note: { zh: '白十字朝下，找同色的两翼。合棱、换入未配棱，再转回双层。', en: 'Keep the white cross down. Join matching wings, swap in an unpaired edge, and restore the wide layer.' } },
    { title: lastTwoTitle,
      moves: flippedPair,
      note: { zh: '只剩两条时，先翻右前，再把双层转回，最后两条一起合上。', en: 'For the last two edges, flip front right and undo the wide turn to pair both.' } },
    { title: { zh: '按三阶方法复原', en: 'Solve as a 3×3' },
      moves: "R U R' U R U' R' U' F' U F2 R U R' U' F' R U R' U R U2 R' R U' R U R U R U' R' U' R2",
      note: { zh: '十二条棱都配好了。只转外层，用三阶方法复原前两层和顶层。', en: 'All twelve edges are paired. Use outer-layer turns and your usual 3×3 method for the first two layers and the last layer.' } },
    { title: pll[0].demo.title,
      moves: [...chapterMoves(pll), "U'"],
      note: { zh: '这次遇到了换棱特殊情况。用对应公式，再对齐顶层，六面就复原了。', en: 'This solve has PLL parity. Apply the parity algorithm, then align the top layer to finish.' } },
  ],
});

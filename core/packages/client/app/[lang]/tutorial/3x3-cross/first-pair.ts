import type { DemoPause, PieceFocus, Text } from '../components/course-template/lesson';
import { bilingual as t, sectionFromDemo } from '../components/course-template/studio/studio-model';
import { observe } from './cross-gallery';
import { stages } from './stages';

// Leave the other three slots unsolved so the first pair can be checked in isolation.
// White down, red in front. U8 is white on white-red-green, R3 is red on red-green.
const mixSlots = ["L U L'", "B U' B'", "L' U' L"];
const trackingMoves = "R U R' F2 R2";
const predictionMoves = "R U' R' F2 R2";
const otherSlots = 'x2 y ' + mixSlots.join(' ');
const joined = otherSlots + ' ' + trackingMoves;
const split = otherSlots + ' ' + predictionMoves;
const corner = 'U8';
const edge = 'R3';
const pair: PieceFocus = { centers: ['w', 'r', 'g'], wings: ['w', 'rg'], corners: ['wrg'] };
const frontSlots: PieceFocus = { centers: ['w', 'r', 'g', 'b'], wings: ['w', 'rg', 'rb'], corners: ['wrg', 'wrb'] };
const allSlots: PieceFocus = { centers: ['w', 'r', 'g', 'o', 'b'], wings: ['w', 'rg', 'rb', 'og', 'ob'], corners: ['w'] };

function stop(afterMove: number, targetStickers: string[], zh: string, en: string): DemoPause {
  return { afterMove, durationMs: 3500, targetStickers, message: t(zh, en) };
}

export const tracking = stages('track-first', t('跟踪第一组 F2L', 'Track the first F2L pair'),
  t('建议先掌握 F2L 的基本还原方法，再学习本章。做完十字，再还原第一组 F2L，整个过程叫 Cross+1。用同一个十字练三次，先盯角块的白格，再盯棱块的红格，最后同时跟踪两块。',
    'We recommend learning basic F2L before starting this chapter. Cross+1 means solving the cross and then the first F2L pair. Try this cross three times. Track white on the corner, then red on the edge, then both.'), pair, [
    { label: t('跟踪角块', 'Track the corner'), setup: joined, moves: 'R2 F2',
      focus: { ...pair, wings: ['w'] },
      note: t('白红绿角从右后上出发。每转一步，看看白格朝哪边。', 'Start at the upper back right. Watch which way white faces after each turn.'),
      beforeTurnCallouts: [observe([corner], '盯住白红绿角朝右的白格', 'Watch the white sticker facing right on the corner')],
      pause: stop(1, [corner], '白格仍朝右，接下来会跟着前面转到左边', 'White still faces right. F2 will move it to the left') },
    { label: t('跟踪棱块', 'Track the edge'), setup: joined, moves: 'R2 F2',
      focus: { centers: pair.centers, wings: pair.wings },
      note: t('红绿棱在前下方，红格朝下。哪一步会带动它？', 'The red–green edge is at the front bottom with red facing down. Which turn moves it?'),
      beforeTurnCallouts: [observe([edge], '这次只看红绿棱的红格', 'This time follow red on the red–green edge')],
      pause: stop(1, [edge], '右面没碰到它，前面转半圈会让红格朝上', 'R2 leaves it alone. F2 turns red face up') },
    { label: t('跟踪一组', 'Track both pieces'), setup: joined, moves: "R2 F2\nR U' R'",
      note: t('两块的红格都朝上，绿格都朝前。它们已经配对，直接送入右前槽。', 'Both red stickers face up and both green stickers face front. Insert the joined pair into the front-right slot.'),
      beforeTurnCallouts: [observe([corner, edge], '角块先动，哪一步会让两块一起动？', 'The corner moves first. Which turn will move both pieces?')],
      pauses: [
        stop(1, [corner, edge], '它们在前下方连在一起了，转 F2 一起送上去', 'They are joined at the front bottom. F2 lifts them together'),
        stop(2, [corner, edge], '十字完成，两块在左前上方，接下来打开右前槽', 'Cross complete. The pair is at the top left in front. Open the front-right slot'),
        stop(4, [corner], '两块已经对准右前槽，一起送下去', 'The pair is lined up. Bring both pieces down'),
      ] },
  ]);

const predictId = 'predict-first';
export const predictFirst = sectionFromDemo(predictId, {
  title: t('预判与盲拧', 'Predict and solve blind'),
  intro: t("白红绿角在左前下，白格朝左。红绿棱在后上方，红格朝上。\n想象做完 R2 F2，两块的位置和朝向会怎样？先猜一块，再猜两块。想好后闭眼连做十字和第一组，再核对。",
    "White faces left on the lower front left corner. Red faces up on the top back edge.\nPredict one piece after R2 F2, then both. Try Cross+1 blind."),
  setup: split, focus: pair, phases: [],
}, { kind: 'observation' });

export const pairSetups = stages('pair-setups', t('用实物摆题', 'Set up'),
  t('从复原状态开始，白底红前。前三组依次打乱左后、右后和左前槽，最后一组摆出练习局面。',
    'Start solved, white down and red in front. The first three groups disturb the other slots. The last group sets up the pair.'), allSlots, [
    { label: t('预判与盲拧', 'Prediction and blind practice'), setup: 'x2 y', moves: [...mixSlots, predictionMoves].join('\n'),
      note: t('摆好后，先找到左前下的白红绿角。', 'Find the white–red–green corner at the lower front left.') },
    { label: t('跟踪与预控', 'Tracking and influence'), setup: 'x2 y', moves: [...mixSlots, trackingMoves].join('\n'),
      note: t("最后一组把 U' 换成 U。十字没变，看看角和棱去了哪里。", "Change U' to U in the last group. The cross is unchanged. Where did the corner and edge go?") },
  ], predictId);

export const checkPrediction = stages('check-first', t('核对预判', 'Check prediction'),
  t('在脑中只转动落在当前一层的块。十字完成后，先核对两块的位置和朝向，再看它们怎样配对。',
    'Mentally move only the pieces in the layer that turns. When the cross is done, check both pieces and their stickers before watching them pair up.'), pair, [
    { label: t('哪一块没动？', 'Which piece stayed put?'), setup: split, moves: 'R2 F2',
      note: t('红绿棱一直在后上方。角块从左前下到了右前上，白格朝右。', 'The edge stays at the top back. The corner moves from the lower front left to the upper front right with white facing right.'),
      beforeTurnCallouts: [observe([edge], '红绿棱在后上方，既不在右面也不在前面', 'The edge at the top back is on neither the right nor the front face')],
      pause: stop(1, [corner], '左前下的角块没跟着 R2 走，接下来只看 F2', 'R2 left the corner at the lower front left. Now follow F2') },
    { label: t('十字接第一组', 'Connect the cross to the pair'), setup: split, moves: "R2 F2\nR U R'",
      note: t('用 R 把角块送到红绿棱旁，转 U 对准槽口，再一起放下。', 'R joins the corner to the edge. U lines up the pair, then insert both pieces.'),
      beforeTurnCallouts: [observe([], '还记得第一组从哪一步开始吗？', 'Do you remember the first turn for the pair?')],
      pauses: [stop(3, [corner, edge], '配对完成，把它们转到右前方', 'The pair is joined. Bring it to the front right')] },
  ], predictId);

export const influence = sectionFromDemo('influence', {
  title: t('预控第一组', 'Influence the first pair'),
  intro: t('回到跟踪练习。两个半圈换个顺序，十字都能完成，第一组却不一样。提前选择能让第一组更好做的顺序，就是预控。试着闭眼把它们连起来做。',
    'Revisit the tracking example. Either order of the two half turns solves the cross, but the first pair changes. Choose the order that leaves an easier pair, then try the full sequence with your eyes closed.'),
  setup: joined, focus: pair, phases: [
    { title: t('先放白绿', 'Insert white–green first'), moves: 'R2 F2', showAlg: true,
      note: t('先转右面，让角块靠近红绿棱。再转前面，两块一起到顶层，形成合并基态。', 'R2 brings the corner next to the red–green edge. F2 lifts them to the top as a joined pair.'),
      beforeTurnCallouts: [observe([corner], '角块在右后上，先把它带到红绿棱旁边', 'Bring the corner from the top back right to the red–green edge')],
      openingCalloutMs: 3500,
      observationPauses: [{ beforeMove: 1, durationMs: 3500 }],
      teachingCues: [{ kind: 'callout', id: 'joined-before-insert', start: 1, end: 2, targetStickers: [corner, edge],
        message: t('两块已经相连，转前面时它们会一起走', 'The pieces are joined. The front turn moves them together') }],
      supplement: {
        label: t('如果先放白红呢？', 'What if white–red goes first?'), moves: 'F2 R2',
        note: t('十字仍然正确，但红绿棱在顶层，角块留在右前槽里，白格还朝右。', 'The cross is solved, but the edge is on top and the corner is twisted in the front-right slot.'),
        pause: stop(1, [edge], '棱先到了顶层，转右面时只有角块会跟着走', 'The edge is already on top. Only the corner follows R2'),
      } },
    { title: t('三步入槽', 'Insert in three moves'), moves: "R U' R'", showAlg: true,
      note: t('十字最后一步就看到了第一组，不用停下来重新找。', 'The pair is visible on the last cross turn. Continue without pausing to search.'),
      openingCalloutMs: 3200, beforeTurnCallouts: [observe([corner, edge], '两块已经配好，直接入槽', 'The pair is ready to insert')] },
  ],
}, { captionMode: 'steps', showPhaseMarkers: true });

export const extendOne = sectionFromDemo('one-with-cross', {
  title: t('最后一步同时入槽', 'Solve the pair on the last cross turn'),
  intro: t('看左前方连在一起的白红绿角和红绿棱。能不能让还原白红棱的那一步，也把它们送进右前槽？',
    'The white–red–green corner and red–green edge are joined at the front left. Can the move that solves white–red insert both pieces too?'),
  setup: otherSlots + ' F2 R2', focus: pair,
  phases: [
    { title: t('保留配对', 'Keep the pair together'), moves: 'R2', showAlg: true,
      note: t('先放白绿，左边的两块都不动。', 'Insert white–green without touching the pair on the left.'),
      beforeTurnCallouts: [observe([corner, edge], '这两块都在前面，先别转 F2', 'Both pieces are on the front. Save F2 for last')], openingCalloutMs: 3500 },
    { title: t('一起还原', 'Finish both'), moves: 'F2', showAlg: true,
      note: t('十字完成的同时，第一组也归位了。', 'The first pair goes in as the cross is completed.'),
      beforeTurnCallouts: [observe(['R1', corner, edge], '最后一个半圈会同时还原这三块', 'One half turn solves all three pieces')], openingCalloutMs: 3500 },
  ],
}, { captionMode: 'steps', dialogParentId: 'xcross' });

function insert(title: Text, moves: string, note: Text, focus: PieceFocus) {
  return { title, moves, note, focus, showAlg: true, openingCalloutMs: 1800 };
}

export const crossPlusN = sectionFromDemo('more-after-cross', {
  title: t('Cross+2 到 Cross+4', 'Cross+2 through Cross+4'),
  intro: t('从第一组开始，每次多预判一组。练 Cross+2 时，在第二组入槽就停下检查，熟练后再加第三组和第四组。',
    'Plan one more pair each time. For Cross+2, stop and check after the second pair. Add the third and fourth pairs as your planning improves.'),
  setup: joined, focus: pair,
  phases: [
    insert(t('Cross+1', 'Cross+1'), "R2 F2 R U' R'",
      t('先把红绿这一组放入右前槽。', 'Solve the cross and insert red–green at the front right.'), pair),
    insert(t('Cross+2', 'Cross+2'), "L' U L",
      t('再看红蓝。把这一组送到左前槽，右前槽保持不动。', 'Insert red–blue at the front left, leaving the front-right pair in place.'), frontSlots),
    insert(t('Cross+3', 'Cross+3'), "B U B'",
      t('把橙绿送进右后槽。观察顶层转动时，下一组会去哪里。', 'Insert orange–green at the back right. Watch where the top turn sends the last pair.'), allSlots),
    insert(t('Cross+4', 'Cross+4'), "L U' L'",
      t('橙蓝进入左后槽，前两层完成。', 'Orange–blue goes into the back left to complete the first two layers.'), allSlots),
  ],
}, { captionMode: 'steps', showPhaseMarkers: true, dialogParentId: 'multi-cross' });

export const extendedCrosses = stages('more-with-cross', t('XXcross 到 XXXXcross', 'XXcross through XXXXcross'),
  t('把画面停在十字刚完成的那一步，数一数有几组 F2L 已经归位。每多完成一组，名称里就多一个 X。',
    'Stop on the move that completes the cross. Count the F2L pairs already solved. Each solved pair adds one X.'), allSlots, [
    { label: t('XXcross', 'XXcross'), setup: "x2 y L U L' B U' B' F2 R2", moves: 'R2 F2',
      note: t('十字完成时，前面两个槽都好了。', 'Both front slots are solved when the cross is complete.'),
      beforeTurnCallouts: [observe([], '先看红绿和红蓝两组', 'Follow the red–green and red–blue pairs')],
      pause: stop(1, ['U8', 'U2'], '两组分别在前面的两侧，转半圈一起入槽', 'One pair is on each side of the front face. F2 inserts both') },
    { label: t('XXXcross', 'XXXcross'), setup: "x2 y L U L' F2 R2 B2", moves: 'B2 R2 F2',
      note: t('右后槽先完成，最后一步再完成前面两组。', 'The back-right slot is solved first. The last move solves both front slots.'),
      pause: stop(2, ['U6', 'L5'], '右后的橙绿已经归位，还能再放下几组？', 'Orange–green is solved at the back right. How many more pairs can go in?') },
    { label: t('XXXXcross', 'XXXXcross'), setup: 'x2 y F2 B2 L2 R2', moves: 'R2 L2 B2 F2',
      note: t('十字最后一条棱归位时，四个槽也全部完成。', 'All four slots are solved as the final cross edge goes in.'),
      pause: stop(3, ['U6', 'U0'], '后面两组已经归位，前面两组等着最后一步', 'Both back slots are solved. Both front pairs are ready for the last move') },
  ], 'multi-cross');
